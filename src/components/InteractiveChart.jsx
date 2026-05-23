// src/components/InteractiveChart.jsx
import { useState, useMemo, useRef } from 'react';
import { BarChart2, X, ZoomIn } from 'lucide-react';

// Deterministic day-bucket function — must match the one in trendData computation
function getDayIndex(exc, index) {
  const idNum = exc.id ? parseInt(exc.id.replace(/\D/g, '')) || index : index;
  const bucket = idNum % 100;
  if (bucket < 15) return 0;
  else if (bucket < 33) return 1;
  else if (bucket < 55) return 2;
  else if (bucket < 75) return 3;
  else if (bucket < 90) return 4;
  else if (bucket < 96) return 5;
  else return 6;
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function InteractiveChart({ exceptions = [], selectedException = null, onClearSelection }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);

  // SVG Dimension Constants
  const width = 850;
  const height = 240;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  // Compute which day the selected exception falls on
  const selectedDayIndex = useMemo(() => {
    if (!selectedException) return null;
    const idx = exceptions.findIndex(e => e.id === selectedException.id);
    return getDayIndex(selectedException, idx >= 0 ? idx : 0);
  }, [selectedException, exceptions]);

  // Build trendData — full dataset always (for background context)
  const trendData = useMemo(() => {
    const base = DAY_LABELS.map(day => ({ day, delay: 0, customs: 0, weather: 0, total: 0 }));

    if (exceptions.length > 0) {
      exceptions.forEach((exc, index) => {
        const dayIndex = getDayIndex(exc, index);
        base[dayIndex].total++;
        const type = exc.type;
        if (type === 'Delay' || type === 'Damage' || type === 'Lost') {
          base[dayIndex].delay++;
        } else if (type === 'Customs' || type === 'Clearance') {
          base[dayIndex].customs++;
        } else {
          base[dayIndex].weather++;
        }
      });
    } else {
      // Fallback baseline
      const defaults = [4, 6, 7, 8, 6, 2, 3];
      base.forEach((b, i) => {
        b.total = defaults[i];
        b.delay = Math.floor(defaults[i] * 0.5);
        b.customs = Math.floor(defaults[i] * 0.3);
        b.weather = defaults[i] - b.delay - b.customs;
      });
    }
    return base;
  }, [exceptions]);

  const maxValue = useMemo(() => {
    const max = Math.max(...trendData.map(d => d.total));
    return max === 0 ? 10 : Math.ceil(max * 1.25);
  }, [trendData]);

  // SVG points for full dataset
  const points = useMemo(() => {
    const usableWidth = width - paddingLeft - paddingRight;
    const usableHeight = height - paddingTop - paddingBottom;
    return trendData.map((d, index) => {
      const x = trendData.length > 1
        ? paddingLeft + (index * usableWidth) / (trendData.length - 1)
        : paddingLeft + usableWidth / 2;
      const y = paddingTop + usableHeight - (d.total * usableHeight) / maxValue;
      return { x, y, ...d };
    });
  }, [trendData, maxValue]);

  // Bezier line path
  const linePath = useMemo(() => {
    if (points.length < 2) return '';
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i], p1 = points[i + 1];
      const cp1x = p0.x + (p1.x - p0.x) / 2;
      const cp2x = p0.x + (p1.x - p0.x) / 2;
      path += ` C ${cp1x} ${p0.y}, ${cp2x} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return path;
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length < 2) return '';
    const bottomY = height - paddingBottom;
    return `${linePath} L ${points[points.length - 1].x} ${bottomY} L ${points[0].x} ${bottomY} Z`;
  }, [points, linePath]);

  // Mouse handlers
  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    let closestIdx = 0, minDiff = Infinity;
    points.forEach((pt, index) => {
      const diff = Math.abs(pt.x - mouseX);
      if (diff < minDiff) { minDiff = diff; closestIdx = index; }
    });
    setHoveredIndex(closestIdx);
    const tooltipX = points[closestIdx].x + 15 > width - 180
      ? points[closestIdx].x - 195
      : points[closestIdx].x + 15;
    setTooltipPos({ x: tooltipX, y: points[closestIdx].y - 50 });
  };
  const handleMouseLeave = () => setHoveredIndex(null);
  const hoveredData = hoveredIndex !== null ? points[hoveredIndex] : null;

  // Focused point for selected exception
  const focusedPoint = selectedDayIndex !== null ? points[selectedDayIndex] : null;

  // Type color for selected exception
  const excTypeColor = (type) => {
    if (!type) return 'var(--accent-primary)';
    const t = type.toLowerCase();
    if (t.includes('delay') || t.includes('damage') || t.includes('lost')) return 'var(--danger)';
    if (t.includes('customs') || t.includes('clearance')) return 'var(--warning)';
    return 'var(--accent-primary)';
  };

  const isFiltered = !!selectedException;

  return (
    <div
      className="card p-6 flex flex-col relative select-none w-full"
      style={{
        border: isFiltered ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-color)',
        background: 'var(--bg-surface)',
        transition: 'border-color 0.3s'
      }}
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-medium flex items-center gap-2">
            <BarChart2 size={18} style={{ color: 'var(--accent-primary)' }} />
            Weekly Disruption Trends
            {isFiltered && (
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full ml-1 animate-fade-in"
                style={{ background: 'var(--accent-light)', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)' }}
              >
                <ZoomIn size={11} style={{ display: 'inline', marginRight: 3 }} />
                Focused: {selectedException.id}
              </span>
            )}
          </h3>
          <p className="text-xs text-secondary mt-0.5">
            {isFiltered
              ? `Showing which day "${selectedException.id}" (${selectedException.type}) falls in — highlighted on the chart.`
              : 'Interactive volume distribution of logistical exceptions resolved or active.'}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {isFiltered && (
            <button
              onClick={onClearSelection}
              className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-md transition-all hover:scale-105"
              style={{ background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}
            >
              <X size={12} />
              Clear Selection
            </button>
          )}
          <div className="flex gap-4 text-xs font-semibold text-secondary">
            <span className="flex items-center gap-1.5">
              <span style={{ background: 'var(--accent-primary)', width: '10px', height: '3px', display: 'inline-block' }}></span>
              Volume Trend
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: 'var(--danger)' }}></span>
              Delays
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: 'var(--warning)' }}></span>
              Customs
            </span>
          </div>
        </div>
      </div>

      {/* Selected Exception Info Banner */}
      {isFiltered && selectedException && (
        <div
          className="mb-4 p-3 rounded-lg flex items-center gap-4 animate-fade-in"
          style={{
            background: 'var(--accent-light, rgba(59,130,246,0.08))',
            border: '1px solid var(--accent-primary)',
            borderLeft: `4px solid ${excTypeColor(selectedException.type)}`
          }}
        >
          <div style={{ flex: 1 }}>
            <p className="text-xs font-semibold mb-0.5" style={{ color: excTypeColor(selectedException.type) }}>
              {selectedException.id} — {selectedException.type}
            </p>
            <p className="text-xs text-secondary">
              {selectedException.origin} → {selectedException.dest}
              {selectedException.vehicle ? ` · ${selectedException.vehicle}` : ''}
              {selectedException.delay_hours > 0 ? ` · +${selectedException.delay_hours}h delay` : ''}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-secondary">Mapped to day</p>
            <p className="font-bold text-sm" style={{ color: 'var(--accent-primary)' }}>
              {focusedPoint ? focusedPoint.day : '—'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-secondary">Day total</p>
            <p className="font-bold text-sm" style={{ color: excTypeColor(selectedException.type) }}>
              {focusedPoint ? focusedPoint.total : 0} exceptions
            </p>
          </div>
        </div>
      )}

      {/* SVG Chart */}
      <div
        ref={containerRef}
        className="relative w-full overflow-hidden"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto"
          style={{ background: 'transparent' }}
        >
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity={isFiltered ? '0.10' : '0.32'} />
              <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.00" />
            </linearGradient>
            <linearGradient id="focusGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.45" />
              <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.00" />
            </linearGradient>
            <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="strongGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = paddingTop + ratio * (height - paddingTop - paddingBottom);
            const val = Math.round(maxValue * (1 - ratio));
            return (
              <g key={`grid-${i}`}>
                <line x1={paddingLeft} y1={y} x2={width - paddingRight} y2={y}
                  stroke="var(--border-color)" strokeWidth="0.5" strokeOpacity="0.25" />
                <text x={paddingLeft - 10} y={y + 4}
                  fill="var(--text-secondary)" fontSize="10" textAnchor="end" opacity="0.7">
                  {val}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line x1={paddingLeft} y1={paddingTop} x2={paddingLeft} y2={height - paddingBottom}
            stroke="var(--border-color)" strokeWidth="0.5" strokeOpacity="0.5" />
          <line x1={paddingLeft} y1={height - paddingBottom} x2={width - paddingRight} y2={height - paddingBottom}
            stroke="var(--border-color)" strokeWidth="0.5" strokeOpacity="0.5" />

          {/* Spotlight column for focused day */}
          {isFiltered && focusedPoint && (() => {
            const colWidth = (width - paddingLeft - paddingRight) / (points.length - 1);
            const colX = focusedPoint.x - colWidth / 2;
            return (
              <rect
                x={colX}
                y={paddingTop}
                width={colWidth}
                height={height - paddingTop - paddingBottom}
                fill={excTypeColor(selectedException?.type)}
                fillOpacity="0.08"
                rx="4"
              />
            );
          })()}

          {/* Background area fill — dimmed when filtered */}
          {points.length >= 2 && (
            <path d={areaPath} fill="url(#chartGradient)" />
          )}

          {/* Main bezier line — dimmed when filtered */}
          {points.length >= 2 && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth={isFiltered ? '1.5' : '2.5'}
              strokeLinecap="round"
              strokeOpacity={isFiltered ? '0.35' : '1'}
            />
          )}

          {/* X Axis Labels */}
          {points.map((pt, index) => (
            <text
              key={`label-${index}`}
              x={pt.x}
              y={height - paddingBottom + 18}
              fill={isFiltered && selectedDayIndex === index ? 'var(--accent-primary)' : 'var(--text-secondary)'}
              fontSize={isFiltered && selectedDayIndex === index ? '12' : '11'}
              fontWeight={isFiltered && selectedDayIndex === index ? '700' : '500'}
              textAnchor="middle"
              opacity={isFiltered && selectedDayIndex !== index ? '0.4' : '0.9'}
            >
              {pt.day}
            </text>
          ))}

          {/* Hover vertical tracking line (only in non-filtered mode) */}
          {!isFiltered && hoveredData && (
            <line
              x1={hoveredData.x} y1={paddingTop}
              x2={hoveredData.x} y2={height - paddingBottom}
              stroke="var(--accent-primary)" strokeWidth="1.5"
              strokeDasharray="4 4" strokeOpacity="0.7"
              pointerEvents="none"
            />
          )}

          {/* Data point dots */}
          {points.map((pt, index) => {
            const isHovered = hoveredIndex === index && !isFiltered;
            const isFocused = isFiltered && selectedDayIndex === index;
            const dimmed = isFiltered && selectedDayIndex !== index;
            return (
              <g key={`pt-${index}`}>
                {/* Transparent hover target */}
                <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" style={{ cursor: 'pointer' }} />
                {/* Outer halo */}
                <circle
                  cx={pt.x} cy={pt.y}
                  r={isFocused ? '12' : isHovered ? '8' : '5'}
                  fill={isFocused ? excTypeColor(selectedException?.type) : 'var(--accent-primary)'}
                  fillOpacity={isFocused ? '0.25' : isHovered ? '0.4' : dimmed ? '0.05' : '0.15'}
                  pointerEvents="none"
                />
                {/* Core dot */}
                <circle
                  cx={pt.x} cy={pt.y}
                  r={isFocused ? '6' : isHovered ? '4.5' : '3'}
                  fill={isFocused ? excTypeColor(selectedException?.type) : 'var(--accent-primary)'}
                  fillOpacity={dimmed ? '0.25' : '1'}
                  stroke="var(--bg-surface)"
                  strokeWidth="1.5"
                  filter={isFocused ? 'url(#strongGlow)' : undefined}
                  pointerEvents="none"
                />
                {/* Pulsing ring for focused point */}
                {isFocused && (
                  <circle
                    cx={pt.x} cy={pt.y} r="16"
                    fill="none"
                    stroke={excTypeColor(selectedException?.type)}
                    strokeWidth="1"
                    strokeOpacity="0.5"
                    strokeDasharray="3 3"
                  />
                )}
              </g>
            );
          })}

          {/* Vertical focus line for selected day */}
          {isFiltered && focusedPoint && (
            <line
              x1={focusedPoint.x} y1={paddingTop}
              x2={focusedPoint.x} y2={height - paddingBottom}
              stroke={excTypeColor(selectedException?.type)}
              strokeWidth="1.5"
              strokeDasharray="4 3"
              strokeOpacity="0.6"
              pointerEvents="none"
            />
          )}
        </svg>

        {/* Hover Tooltip — only in normal mode */}
        {!isFiltered && hoveredData && (
          <div
            className="absolute rounded-md shadow-2xl p-4 border pointer-events-none z-10 animate-fade-in"
            style={{
              top: `${tooltipPos.y}px`,
              left: `${tooltipPos.x}px`,
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-color)',
              minWidth: '180px',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.35)'
            }}
          >
            <div className="flex justify-between items-center mb-2 pb-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
              <span className="font-bold text-xs">{hoveredData.day} Exceptions</span>
              <span className="text-[10px] font-bold" style={{ color: 'var(--accent-primary)' }}>Vol: {hoveredData.total}</span>
            </div>
            <div className="space-y-1 text-xs">
              <p className="flex justify-between text-secondary">
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--danger)' }}></span>Delays/Damages:</span>
                <strong className="text-primary">{hoveredData.delay}</strong>
              </p>
              <p className="flex justify-between text-secondary">
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--warning)' }}></span>Customs Review:</span>
                <strong className="text-primary">{hoveredData.customs}</strong>
              </p>
              <p className="flex justify-between text-secondary">
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--accent-primary)' }}></span>Weather/Other:</span>
                <strong className="text-primary">{hoveredData.weather}</strong>
              </p>
            </div>
          </div>
        )}

        {/* Focused point tooltip — pinned, always visible when filtered */}
        {isFiltered && focusedPoint && (
          <div
            className="absolute rounded-md shadow-2xl p-3 border pointer-events-none z-10 animate-fade-in"
            style={{
              top: `${Math.max(4, focusedPoint.y - 100)}px`,
              left: `${focusedPoint.x + 15 > width - 160 ? focusedPoint.x - 175 : focusedPoint.x + 15}px`,
              background: 'var(--bg-surface)',
              borderColor: excTypeColor(selectedException?.type),
              borderWidth: '1.5px',
              minWidth: '160px',
              backdropFilter: 'blur(12px)',
              boxShadow: `0 8px 20px -4px rgba(0,0,0,0.4)`
            }}
          >
            <p className="font-bold text-xs mb-1" style={{ color: excTypeColor(selectedException?.type) }}>
              {focusedPoint.day} — {focusedPoint.total} exception{focusedPoint.total !== 1 ? 's' : ''}
            </p>
            <div className="space-y-0.5 text-[11px] text-secondary">
              <p className="flex justify-between"><span>Delays:</span><strong className="text-primary">{focusedPoint.delay}</strong></p>
              <p className="flex justify-between"><span>Customs:</span><strong className="text-primary">{focusedPoint.customs}</strong></p>
              <p className="flex justify-between"><span>Weather/Other:</span><strong className="text-primary">{focusedPoint.weather}</strong></p>
            </div>
            <div className="mt-2 pt-2 border-t text-[10px]" style={{ borderColor: 'var(--border-color)', color: 'var(--accent-primary)' }}>
              ↑ {selectedException?.id} maps here
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
