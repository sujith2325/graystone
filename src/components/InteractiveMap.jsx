// src/components/InteractiveMap.jsx
import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  Compass, Send, Sparkles, Activity, AlertCircle, BarChart2,
  Bot, X, Minimize2, Maximize2, ChevronDown, Mic, MicOff, Printer, AlertTriangle, Shield
} from 'lucide-react';

const HUBS = {
  "Shanghai":    { name: "Shanghai Port",         x: 780, y: 230, country: "CN" },
  "Los Angeles": { name: "Port of Los Angeles",   x: 155, y: 210, country: "US" },
  "Rotterdam":   { name: "Port of Rotterdam",     x: 475, y: 130, country: "NL" },
  "New York":    { name: "Port of New York",       x: 280, y: 175, country: "US" },
  "Tokyo":       { name: "Port of Tokyo",         x: 820, y: 205, country: "JP" },
  "Seattle":     { name: "Port of Seattle",       x: 160, y: 155, country: "US" },
  "London":      { name: "Port of London",        x: 455, y: 148, country: "GB" },
  "Berlin":      { name: "Berlin Terminal",       x: 520, y: 132, country: "DE" },
  "Miami":       { name: "Port of Miami",         x: 258, y: 248, country: "US" },
  "Atlanta":     { name: "Atlanta Logistics Hub", x: 236, y: 225, country: "US" },
  "Mumbai":      { name: "Nhava Sheva Mumbai",    x: 695, y: 278, country: "IN" },
  "Dubai":       { name: "Jebel Ali Dubai",       x: 632, y: 255, country: "AE" }
};

const CONTINENTS = [
  { x:150,y:130},{x:180,y:140},{x:210,y:135},{x:140,y:160},{x:170,y:170},
  {x:200,y:180},{x:230,y:175},{x:260,y:170},{x:250,y:190},{x:280,y:185},
  {x:220,y:210},{x:240,y:220},{x:270,y:230},{x:290,y:245},
  {x:310,y:300},{x:330,y:320},{x:340,y:350},{x:350,y:380},{x:360,y:410},
  {x:325,y:340},{x:335,y:370},{x:320,y:320},
  {x:460,y:120},{x:490,y:110},{x:520,y:120},{x:550,y:115},{x:580,y:110},
  {x:610,y:125},{x:640,y:115},{x:670,y:120},{x:700,y:110},{x:730,y:130},
  {x:760,y:125},{x:790,y:120},{x:820,y:135},{x:850,y:130},{x:470,y:150},
  {x:500,y:145},{x:530,y:155},{x:560,y:140},{x:590,y:150},{x:620,y:145},
  {x:650,y:160},{x:680,y:150},{x:710,y:155},{x:740,y:145},{x:770,y:165},
  {x:800,y:160},{x:830,y:175},{x:860,y:170},{x:490,y:180},{x:520,y:175},
  {x:550,y:185},{x:580,y:180},{x:610,y:190},{x:640,y:185},{x:670,y:195},
  {x:700,y:190},{x:730,y:200},{x:760,y:195},{x:790,y:205},{x:820,y:200},
  {x:850,y:215},{x:540,y:220},{x:570,y:215},{x:600,y:225},{x:630,y:220},
  {x:660,y:235},{x:690,y:230},{x:720,y:240},{x:750,y:235},{x:780,y:245},
  {x:810,y:240},{x:840,y:255},{x:710,y:270},{x:740,y:265},{x:770,y:275},
  {x:800,y:270},{x:830,y:285},
  {x:480,y:230},{x:500,y:245},{x:520,y:260},{x:540,y:275},{x:510,y:290},
  {x:530,y:305},{x:550,y:320},{x:520,y:340},{x:540,y:355},{x:530,y:380},
  {x:540,y:400},{x:580,y:340},{x:590,y:360},
  {x:830,y:370},{x:850,y:385},{x:870,y:380},{x:840,y:405},{x:860,y:415},{x:880,y:400}
];

/* ─── Disruption profile helper ───────────────────────────────────────── */
function getDisruptionText(type) {
  const t = (type || '').toLowerCase();
  if (t.includes('weather'))   return { explanation:"Severe weather front forcing vessel delay.", impact:"ETA extension of +12-48 hours. Disrupts port container transfer window.", cause:"Adverse storm and typhoon front in ocean corridor.", mitigation:"Reroute ship around storm perimeter or arrange hot-hatch drayage at port." };
  if (t.includes('customs'))   return { explanation:"Regulatory inspection or compliance document audit hold.", impact:"Customs delay staging hold. Demurrage charges risk at port terminal.", cause:"Missing documentation or secondary customs screening.", mitigation:"Submit immediate compliance docs to customs broker for priority release." };
  if (t.includes('damage'))    return { explanation:"Cargo structure or container damage identified during handling.", impact:"Immediate transit halt. Cargo safety inspection required.", cause:"Forklift collision or improper ocean container lashing.", mitigation:"File insurance claim, inspect stock, and dispatch replacements from nearest hub." };
  if (t.includes('lost'))      return { explanation:"Inventory missing from transshipment cargo scan log.", impact:"Total shipment delay. High stockout risk at delivery center.", cause:"Barcode scanning failure or package container misrouting.", mitigation:"Initiate immediate tracer ticket at hub and release reserve stock." };
  if (t.includes('reroute'))   return { explanation:"Transit corridor modification to bypass active bottlenecks.", impact:"ETA variance. Recalculated travel costs and fuel surcharge.", cause:"Inland railway gridlock or canal transit delays.", mitigation:"Pre-book secondary truck lines and notify local logistics coordinators." };
  if (t.includes('clearance')) return { explanation:"Import clearance review pending regulatory greenlight.", impact:"Container yard hold. Delivery delayed by 24-72 hours.", cause:"Routine biological safety or cargo weight verification.", mitigation:"Track audit queue updates and dispatch drayage truck upon release." };
  return { explanation:"Localized logistics transit delay.", impact:"General schedule setback. Delivery windows impacted.", cause:"Port berth congestion or terminal carrier delay.", mitigation:"Request status check from carrier and reschedule unloading crew." };
}

const hubKeys = Object.keys(HUBS);
const getMappedHubKey = (name, otherName = null) => {
  if (!name) return null;
  const normalized = name.trim();
  if (HUBS[normalized]) return normalized;
  const foundKey = hubKeys.find(k => k.toLowerCase() === normalized.toLowerCase());
  if (foundKey) return foundKey;
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = normalized.charCodeAt(i) + ((hash << 5) - hash);
  }
  let idx = Math.abs(hash) % hubKeys.length;
  if (otherName) {
    const otherKey = getMappedHubKey(otherName);
    if (otherKey === hubKeys[idx]) {
      idx = (idx + 1) % hubKeys.length;
    }
  }
  return hubKeys[idx];
};

/* ─── Main component ───────────────────────────────────────────────────── */
export default function InteractiveMap({ exceptions = [], selectedException = null }) {
  /* Map interaction */
  const [hoveredRoute, setHoveredRoute]   = useState(null);
  const [hoveredHub,   setHoveredHub]     = useState(null);
  const [tooltipPos,   setTooltipPos]     = useState({ x:0, y:0 });

  /* Floating AI panel states */
  const [aiOpen,       setAiOpen]         = useState(true);
  const [panelState,   setPanelState]     = useState('floating'); // 'floating', 'maximized', 'fullscreen'
  const [unreadCount,  setUnreadCount]    = useState(0);
  const [activeTab,    setActiveTab]      = useState('chat');

  /* Telemetry alerts & logs */
  const [toastAlerts,  setToastAlerts]    = useState([]);
  const [alertHistory, setAlertHistory]   = useState([]);
  const [silentLog,    setSilentLog]      = useState("Telemetry baseline established. Scanning global lanes...");
  const notifiedIdsRef                    = useRef(new Set());

  /* AI Investigating animation state */
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [investigatingMsg, setInvestigatingMsg] = useState('');
  const [investigatingStep, setInvestigatingStep] = useState(0);

  /* Voice input state */
  const [isListening,  setIsListening]    = useState(false);

  /* Chat messages state */
  const [chatMessages, setChatMessages] = useState([{
    sender: 'ai',
    text: "### AI Operations Agent Ready\n\nI'm your **Supply Chain AI Copilot**.\n\n* Click any port node or shipping lane on the map to instantly get a diagnostic report.\n* Use the quick actions below or ask anything.\n\n*Powered by real-time exception telemetry.*",
    timestamp: new Date()
  }]);
  const [userInput,  setUserInput]  = useState('');
  const [isTyping,   setIsTyping]   = useState(false);
  const chatEndRef                  = useRef(null);
  const recognitionRef             = useRef(null);
  const triggerAIEventRef          = useRef(null);

  /* Drag state for panel */
  const panelRef    = useRef(null);
  const dragRef     = useRef({ dragging:false, startX:0, startY:0, origRight:0, origBottom:0 });
  const [panelPos,  setPanelPos]    = useState({ right:24, bottom:96 });

  /* Auto-scroll chat */
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior:'smooth' }); }, [chatMessages, isTyping, isInvestigating]);

  /* Clear badge on open */
  useEffect(() => {
    if (aiOpen && triggerAIEventRef.current) {
      triggerAIEventRef.current({ type: 'UNREAD_UPDATE', context: { reset: true } });
    }
  }, [aiOpen]);

  /* ── Derived data ── */

  // Compute selected route key from selectedException prop
  const selectedRouteKey = useMemo(() => {
    if (!selectedException) return null;
    const oKey = getMappedHubKey(selectedException.origin);
    const dKey = getMappedHubKey(selectedException.dest || selectedException.destination, selectedException.origin);
    return `${oKey}__${dKey}`;
  }, [selectedException]);

  const activeRoutes = useMemo(() => exceptions.map(exc => {
    const oKey = getMappedHubKey(exc.origin);
    const dKey = getMappedHubKey(exc.dest || exc.destination, exc.origin);
    const o = HUBS[oKey], d = HUBS[dKey];
    if (!o || !d) return null;
    return { id:exc.id||exc.exception_id, type:exc.type, status:exc.status, vehicle:exc.vehicle,
             eta:exc.eta, delay_hours:exc.delay_hours||0, origin:oKey, dest:dKey,
             x1:o.x, y1:o.y, x2:d.x, y2:d.y,
             routeKey:`${oKey}__${dKey}` };
  }).filter(Boolean), [exceptions]);

  const hubMetrics = useMemo(() => {
    const counts = {};
    Object.keys(HUBS).forEach(k => { counts[k] = { critical:0, warning:0, total:0 }; });
    exceptions.forEach(exc => {
      const oKey = getMappedHubKey(exc.origin);
      if (counts[oKey]) {
        counts[oKey].total++;
        if (exc.status==='critical') counts[oKey].critical++;
        if (exc.status==='warning') counts[oKey].warning++;
      }
      const dKey = getMappedHubKey(exc.dest||exc.destination, exc.origin);
      if (counts[dKey]) {
        counts[dKey].total++;
        if (exc.status==='critical') counts[dKey].critical++;
        if (exc.status==='warning') counts[dKey].warning++;
      }
    });
    return counts;
  }, [exceptions]);

  const diagnostics = useMemo(() => {
    const total = exceptions.length;
    if (total === 0) return { summary:"Network nominal. Zero active delays.", observations:"All lanes clear.", alerts:[], recommendations:"Maintain standard protocols.", insightSummary:"All hubs within baseline parameters." };
    const criticalCount = exceptions.filter(e => e.status==='critical').length;
    const warningCount  = exceptions.filter(e => e.status==='warning').length;
    const hubCounts = {};
    exceptions.forEach(e => {
      if (e.origin) {
        const oKey = getMappedHubKey(e.origin);
        hubCounts[oKey] = (hubCounts[oKey] || 0) + 1;
      }
      const d = e.dest || e.destination;
      if (d) {
        const dKey = getMappedHubKey(d, e.origin);
        hubCounts[dKey] = (hubCounts[dKey] || 0) + 1;
      }
    });
    const sortedHubs = Object.entries(hubCounts).sort((a,b)=>b[1]-a[1]);
    const topHubs    = sortedHubs.slice(0,2).map(([n,c])=>`${HUBS[n]?.name || n} (${c})`).join(' and ');
    const typeCounts = {};
    exceptions.forEach(e => { if(e.type) typeCounts[e.type]=(typeCounts[e.type]||0)+1; });
    const topType    = Object.entries(typeCounts).sort((a,b)=>b[1]-a[1])[0]?.[0] || 'Transit Delay';
    const totalDelay = exceptions.reduce((a,c)=>a+(c.delay_hours||0),0);
    const avgDelay   = (totalDelay/total).toFixed(1);
    const topAlerts  = [...exceptions].filter(e=>e.status==='critical').sort((a,b)=>(b.delay_hours||0)-(a.delay_hours||0)).slice(0,3);
    const riskLevel  = criticalCount>total*0.3?'High Risk':warningCount>total*0.3?'Elevated':'Optimal';
    return {
      summary:`Processing ${total} active exceptions under '${riskLevel}' threshold — ${criticalCount} critical, ${warningCount} warnings.`,
      observations:`Primary congestion at ${topHubs||'major hubs'}. Dominant vector: ${topType}. Avg lane deviation: +${avgDelay}h.`,
      alerts: topAlerts,
      recommendations:`1. Reroute fleets from congested berths at ${HUBS[sortedHubs[0]?.[0]]?.name || sortedHubs[0]?.[0] || 'primary hubs'}.\n2. Expedite customs compliance docs.\n3. Engage spot-market carriers for rail bottlenecks.`,
      insightSummary:`Predictive model detects localized lane saturation. Structural route alterations recommended to sustain 92% on-time benchmark.`
    };
  }, [exceptions]);

  /* ── NLP Engine ── */
  const generateAIResponse = useCallback((text) => {
    const q = text.toLowerCase();
    const shipmentMatch = q.match(/ex-\d+/i);
    if (shipmentMatch) {
      const excId = shipmentMatch[0].toUpperCase();
      const exc   = exceptions.find(e => (e.id||'').toUpperCase()===excId || (e.exception_id||'').toUpperCase()===excId);
      if (exc) {
        return `### TELEMETRY: ${exc.id}\n**1. INSIGHT:** Shipment **${exc.id}** (${exc.type}) is **'${exc.status.toUpperCase()}'** on **${exc.origin} → ${exc.dest}** via **${exc.vehicle}**.\n\n**2. IMPACT:** ETA **${exc.eta}** · delay **${exc.delay_hours}h** · downstream replenishment risk.\n\n**3. RECOMMENDATION:** Activate hot-hatch drayage at destination. Track ${exc.vehicle} in real time.\n\n**4. COGNITIVE TIMELINE MEMORY:** Related historical incidents resolved on this lane corridor:\n* **EX-1093** (Resolved: customs document audit hold)\n* **EX-1041** (Rerouted: rail detour congestion bypass)\n* **EX-0977** (Resolved: carrier terminal overload)\n* Trend: Recurring Customs Congestion pattern detected at ${exc.origin} node.`;
      }
      return `### DIAGNOSTICS: ${excId} Not Found\n**1. INSIGHT:** No active record found for **${excId}**.\n\n**2. IMPACT:** No disruption tracked under this ID.\n\n**3. RECOMMENDATION:** Verify the Exception ID or select from the active stream table.`;
    }
    for (const [key, hub] of Object.entries(HUBS)) {
      if (q.includes(key.toLowerCase()) || q.includes(hub.name.toLowerCase())) {
        const pExcs = exceptions.filter(e => {
          const oKey = getMappedHubKey(e.origin);
          const dKey = getMappedHubKey(e.dest || e.destination, e.origin);
          return oKey === key || dKey === key;
        });
        const crit  = pExcs.filter(e=>e.status==='critical').length;
        const warn  = pExcs.filter(e=>e.status==='warning').length;
        if (pExcs.length>0) {
          const worst    = [...pExcs].sort((a,b)=>(b.status==='critical'?2:1)-(a.status==='critical'?2:1)||b.delay_hours-a.delay_hours)[0];
          const avgDelay = (pExcs.reduce((a,c)=>a+(c.delay_hours||0),0)/pExcs.length).toFixed(1);
          return `### HUB DIAGNOSTICS: ${hub.name}\n**1. INSIGHT:** **${hub.name}** has **${pExcs.length} active exceptions** (${crit} Critical · ${warn} Warning). Worst active: **${worst.id}** (${worst.type}).\n\n**2. IMPACT:** Avg lane deviation **+${avgDelay}h**. Cascading berth congestion is inflating downstream ETAs.\n\n**3. RECOMMENDATION:** Redirect low-priority cargo to adjacent hubs. Prioritize unloading **${worst.id}** and escalate drayage release tickets.`;
        }
        return `### HUB DIAGNOSTICS: ${hub.name}\n**1. INSIGHT:** **${hub.name}** is running at **100% efficiency** — 0 active exceptions.\n\n**2. IMPACT:** All cargo flows on schedule.\n\n**3. RECOMMENDATION:** Maintain standard routing. Continue telemetry monitoring.`;
      }
    }
    if (q.includes('hub')||q.includes('port')) {
      const hc = {}; exceptions.forEach(e=>{if(e.origin) hc[e.origin]=(hc[e.origin]||0)+1; const d=e.dest||e.destination; if(d) hc[d]=(hc[d]||0)+1;});
      const top3 = Object.entries(hc).sort((a,b)=>b[1]-a[1]).slice(0,3);
      if (top3.length>0) {
        return `### CRITICAL HUBS\n**1. INSIGHT:** Top congested terminals:\n${top3.map(([n,c])=>`* **${n}**: ${c} exceptions`).join('\n')}\n\n**2. IMPACT:** Combined berth congestion inflating global lead times by ~+18h.\n\n**3. RECOMMENDATION:** Divert secondary shipments, prioritize air cargo for high-value SKUs, escalate drayage tickets.`;
      }
    }
    if (q.includes('risk')||q.includes('highest')||q.includes('severe')) {
      const hr = [...exceptions].sort((a,b)=>(b.status==='critical'?1000:0)+(b.delay_hours||0)-((a.status==='critical'?1000:0)+(a.delay_hours||0)))[0];
      if (hr) return `### CRITICAL ALERT: Highest Risk\n**1. INSIGHT:** **${hr.id}** (${hr.type}) on **${hr.origin} → ${hr.dest}** — status **'${hr.status.toUpperCase()}'** via ${hr.vehicle}.\n\n**2. IMPACT:** Delayed **${hr.delay_hours}h** (ETA ${hr.eta}). Threatens assembly shutdowns at destination.\n\n**3. RECOMMENDATION:** Deploy expedited express trucking and initiate carrier performance claim immediately.`;
    }
    if (q.includes('summarize')||q.includes('anomaly')||q.includes('anomalies')||q.includes('summary')) {
      const tot  = exceptions.length;
      const crit = exceptions.filter(e=>e.status==='critical').length;
      const warn = exceptions.filter(e=>e.status==='warning').length;
      const del  = exceptions.reduce((a,c)=>a+(c.delay_hours||0),0);
      return `### OPERATIONS SUMMARY\n**1. INSIGHT:** **${tot} active exceptions** — ${crit} Critical · ${warn} Warning.\n\n**2. IMPACT:** **${del} total delay hours** accumulated. Customs audits and port backlogs are primary vectors.\n\n**3. RECOMMENDATION:** Deploy compliance specialists to clear document holds. Use secondary carriers for congested inland routes.\n\n**4. COGNITIVE TIMELINE MEMORY:** Detected recurring customs congestion pattern (historical references: EX-1093, EX-1041, EX-0977). System advises establishing carrier buffer alerts.`;
    }
    if (q.includes('predict')||q.includes('bottleneck')||q.includes('next')||q.includes('forecast')) {
      return `### PREDICTIVE ANALYSIS\n**1. INSIGHT:** High congestion risk flagged on **Rotterdam → New York** ocean corridor and **Berlin Terminal** over next 48h.\n\n**2. IMPACT:** North Atlantic weather system + Berlin crane strike may add **+24 to +36h** delay.\n\n**3. RECOMMENDATION:** Proactively reroute via Antwerp or Munich. Secure drayage capacity on alternative lanes now.`;
    }
    return `### AI CONTROL CENTER\n**1. INSIGHT:** Monitoring **${exceptions.length} active exceptions** across global supply corridors.\n\n**2. IMPACT:** Routes show standard congestion backlogs at threshold levels.\n\n**3. RECOMMENDATION:** Try asking:\n* *"Why is Shanghai delayed?"*\n* *"Show critical hubs"*\n* *"Highest risk shipment?"*\n* *"Summarize anomalies"*\n* *"Predict next bottleneck"*`;
  }, [exceptions]);

  /* ── Streaming response ── */
  const simulateStream = useCallback((text) => {
    setIsTyping(true);
    setChatMessages(prev => [...prev, { sender:'ai', text:'', timestamp:new Date() }]);

    // Notify unread badge update if AI panel is closed via the ref
    if (triggerAIEventRef.current) {
      triggerAIEventRef.current({ type: 'UNREAD_UPDATE', context: { increment: true } });
    }

    let idx = 0;
    const words = text.split(' ');
    const iv = setInterval(() => {
      if (idx < words.length) {
        const word = words[idx];
        setChatMessages(prev => {
          const next = [...prev];
          next[next.length-1] = { ...next[next.length-1], text: next[next.length-1].text + (idx===0?'':' ') + word };
          return next;
        });
        idx++;
      } else { clearInterval(iv); setIsTyping(false); }
    }, 22);
  }, []);

  /* ── Interactive Investigating State Animation ── */
  const runInvestigator = useCallback((aiAnswer) => {
    setIsInvestigating(true);
    setInvestigatingStep(0);
    const logs = [
      "AI correlating telemetry signals...",
      "Analyzing lane disruption graph...",
      "Correlating historical customs congestion patterns...",
      "Generating automated mitigation models..."
    ];
    let step = 0;
    setInvestigatingMsg(logs[0]);
    const logInterval = setInterval(() => {
      step++;
      setInvestigatingStep(step);
      if (step < logs.length) {
        setInvestigatingMsg(logs[step]);
      } else {
        clearInterval(logInterval);
        setIsInvestigating(false);
        simulateStream(aiAnswer);
      }
    }, 300); // Total 1.2 seconds, perfect cognitive load delay
  }, [simulateStream]);

  /* ── Centralized handleSend ── */
  const handleSend = useCallback((text) => {
    if (!text.trim() || isTyping || isInvestigating) return;
    setChatMessages(prev => [...prev, { sender:'user', text, timestamp:new Date() }]);
    setUserInput('');
    setActiveTab('chat');
    
    const response = generateAIResponse(text);
    setTimeout(() => runInvestigator(response), 300);
  }, [isTyping, isInvestigating, generateAIResponse, runInvestigator]);

  /* ── Centralized AI Event Bus ── */
  const triggerAIEvent = useCallback(({ type, severity = 'normal', shipment = null, context = {} }) => {
    // Elevate panel state if severity demands it (Critical auto-opens AI)
    if (severity === 'critical') {
      setAiOpen(true);
    }

    switch (type) {
      case 'TELEMETRY_ALERT': {
        const id = shipment.id || shipment.exception_id;
        
        if (severity === 'critical') {
          // Critical auto-opens AI
          setAiOpen(true);
          
          // Toast notification
          const newAlert = {
            id: Date.now(),
            shipmentId: id,
            origin: shipment.origin,
            dest: shipment.dest || shipment.destination,
            delayHours: shipment.delay_hours || 0,
            type: shipment.type,
            severity: 'critical',
            message: `CRITICAL EXCEPTION: Shipment ${id} delayed by +${shipment.delay_hours}h on ${shipment.origin} → ${shipment.dest || shipment.destination}. Action required.`
          };
          setToastAlerts(prev => [...prev, newAlert]);
          
          // Inject custom system message in chat
          setChatMessages(prev => [...prev, {
            sender: 'ai',
            system: true,
            text: `### 🚨 CRITICAL TELEMETRY: ${id}\n**Anomaly:** ${shipment.type} detected on **${shipment.origin} → ${shipment.dest || shipment.destination}**.\n**ETA Impact:** +${shipment.delay_hours}h. Operational pipeline risk flagged.\n\n*Click \"Analyze with AI\" in the telemetry alerts console to resolve immediately.*`,
            timestamp: new Date()
          }]);
        } else if (severity === 'warning') {
          // Warning triggers toast popup
          const newAlert = {
            id: Date.now(),
            shipmentId: id,
            origin: shipment.origin,
            dest: shipment.dest || shipment.destination,
            delayHours: shipment.delay_hours || 0,
            type: shipment.type,
            severity: 'warning',
            message: `WARNING: Lane disruption at ${shipment.origin} affecting shipment ${id}.`
          };
          setToastAlerts(prev => [...prev, newAlert]);
          
          // Increment unread count if panel is closed
          if (!aiOpen) {
            setUnreadCount(c => c + 1);
          }
        } else {
          // Normal/Resolved updates map status bar silently
          setSilentLog(`Telemetry Check: Shipment ${id} running within normal variance parameters.`);
        }
        break;
      }
      case 'TELEMETRY_ALERT_CLICK':
        setAiOpen(true);
        setActiveTab('chat');
        handleSend(context.queryText || `Analyze telemetry for shipment ${shipment?.id || shipment}`);
        break;
      case 'ROUTE_CLICK':
        setAiOpen(true);
        setActiveTab('chat');
        handleSend(`Analyze shipment ${shipment.id} on route ${context.origin} → ${context.dest}`);
        break;
      case 'HUB_CLICK':
        setAiOpen(true);
        setActiveTab('chat');
        handleSend(`Analyze exceptions at ${context.hubName}`);
        break;
      case 'CHIP_CLICK':
        handleSend(context.queryText);
        break;
      case 'CHAT_SUBMIT':
        handleSend(context.queryText);
        break;
      case 'UNREAD_UPDATE':
        if (context.reset) {
          setUnreadCount(0);
        } else if (context.increment && !aiOpen) {
          setUnreadCount(c => c + 1);
        }
        break;
      default:
        console.warn("Unhandled AI Event Type in Centralized Event Bus:", type);
    }
  }, [aiOpen, handleSend]);

  // Sync ref to avoid circular dependency in simulateStream
  useEffect(() => {
    triggerAIEventRef.current = triggerAIEvent;
  }, [triggerAIEvent]);

  // Track last triggered exception to prevent double-triggering when props or callbacks update
  const lastTriggeredExcIdRef = useRef(null);
  useEffect(() => {
    if (selectedException && selectedException.id !== lastTriggeredExcIdRef.current) {
      lastTriggeredExcIdRef.current = selectedException.id;
      triggerAIEvent({
        type: 'TELEMETRY_ALERT_CLICK',
        severity: selectedException.status || 'normal',
        shipment: selectedException,
        context: { queryText: `Analyze telemetry for shipment ${selectedException.id}` }
      });
    } else if (!selectedException) {
      lastTriggeredExcIdRef.current = null;
    }
  }, [selectedException, triggerAIEvent]);

  /* ── SVG Map Interactions using Event Bus ── */
  const handleRouteClick = useCallback((route) => {
    triggerAIEvent({
      type: 'ROUTE_CLICK',
      severity: route.status,
      shipment: route,
      context: { origin: route.origin, dest: route.dest }
    });
  }, [triggerAIEvent]);

  const handleHubClick = useCallback((key, hub) => {
    const hubMetric = hubMetrics[key] || { critical: 0, warning: 0, total: 0 };
    const sev = hubMetric.critical > 0 ? 'critical' : hubMetric.warning > 0 ? 'warning' : 'normal';
    triggerAIEvent({
      type: 'HUB_CLICK',
      severity: sev,
      shipment: null,
      context: { hubName: hub.name }
    });
  }, [hubMetrics, triggerAIEvent]);

  const handleMouseMove = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipPos({ x: e.clientX - rect.left + 15, y: e.clientY - rect.top - 10 });
  }, []);

  /* ── Telemetry Alert Loop & Priorities ── */
  useEffect(() => {
    if (exceptions.length === 0) return;

    let alertTimer = null;

    const triggerAlertTimer = () => {
      // Find unnotified exceptions to suppress duplicates
      const notified = notifiedIdsRef.current;
      const availableExcs = exceptions.filter(e => !notified.has(e.id || e.exception_id));
      
      // If we run out, reset history to keep simulator going
      let activePool = availableExcs;
      if (activePool.length === 0) {
        notified.clear();
        setAlertHistory([]);
        activePool = exceptions;
      }

      const chosen = activePool[Math.floor(Math.random() * activePool.length)];
      const id = chosen.id || chosen.exception_id;

      // Add to suppression history
      notified.add(id);
      setAlertHistory(Array.from(notified));

      // Fire the alert via Event Bus (use ref to avoid restarting the timer on AI state changes)
      triggerAIEventRef.current?.({
        type: 'TELEMETRY_ALERT',
        severity: chosen.status || 'normal',
        shipment: chosen
      });

      // Schedule next alert at randomized interval (25s - 45s)
      let baseDelay = Math.floor(Math.random() * (45000 - 25000 + 1)) + 25000;

      // Apply severity-based cooldown (Critical: add 20s, Warning: add 10s)
      if (chosen.status === 'critical') {
        baseDelay += 20000;
      } else if (chosen.status === 'warning') {
        baseDelay += 10000;
      }

      alertTimer = setTimeout(triggerAlertTimer, baseDelay);
    };

    // First alert triggers in 25-35 seconds
    const firstDelay = Math.floor(Math.random() * (35000 - 25000 + 1)) + 25000;
    alertTimer = setTimeout(triggerAlertTimer, firstDelay);

    return () => clearTimeout(alertTimer);
  // triggerAIEventRef is stable (a ref) — no need to add triggerAIEvent to deps
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exceptions]);

  const dismissToast = (id) => {
    setToastAlerts(prev => prev.map(t => t.id === id ? { ...t, isDismissing: true } : t));
    setTimeout(() => {
      setToastAlerts(prev => prev.filter(t => t.id !== id));
    }, 350);
  };

  /* ── Drag handlers ── */
  const onDragStart = (e) => {
    if (panelState === 'fullscreen') return; // Disable drag in full investigation mode
    dragRef.current = { dragging:true, startX:e.clientX, startY:e.clientY, origRight:panelPos.right, origBottom:panelPos.bottom };
    window.addEventListener('mousemove', onDragMove);
    window.addEventListener('mouseup',   onDragEnd);
    e.preventDefault();
  };
  const onDragMove = (e) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPanelPos({ right: Math.max(8, dragRef.current.origRight - dx), bottom: Math.max(8, dragRef.current.origBottom - dy) });
  };
  const onDragEnd = () => {
    dragRef.current.dragging = false;
    window.removeEventListener('mousemove', onDragMove);
    window.removeEventListener('mouseup',   onDragEnd);
  };

  /* ── Voice Input using Web Speech API ── */
  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Web Speech recognition is not supported on this browser. Try Chrome, Edge, or Safari.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setUserInput(transcript);
    };

    recognition.onerror = (e) => {
      console.error("Speech recognition error", e);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  /* ── Export Incident Report ── */
  const handleExportReport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("Pop-up blocker active. Please allow popups for Graystone Dashboard.");
      return;
    }

    const criticalAlertsHTML = diagnostics.alerts.map(a => `
      <div class="alert-card">
        <strong>Shipment ID: ${a.id}</strong><br>
        Route: ${a.origin} &rarr; ${a.dest} via ${a.vehicle} | Status: <span class="danger">CRITICAL</span><br>
        Delay: +${a.delay_hours} hours | Reason: ${a.type}<br>
        Mitigation: ${getDisruptionText(a.type).mitigation}
      </div>
    `).join('');

    const chatLogsHTML = chatMessages.map(m => `
      <div class="msg ${m.sender === 'user' ? 'user' : 'ai'}">
        <span class="sender-label">${m.sender === 'user' ? 'OPERATOR' : 'AI COPILOT'}</span>
        <div class="msg-content">${m.text.replace(/\n/g, '<br>')}</div>
      </div>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Graystone Control Center Incident Report</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1e293b; padding: 40px; }
            .header-bar { display: flex; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; margin-bottom: 25px; }
            .logo { font-size: 22px; font-weight: 800; color: #6366f1; letter-spacing: -0.5px; }
            .meta { text-align: right; font-size: 11px; color: #64748b; line-height: 1.4; }
            h1 { font-size: 26px; margin: 0 0 5px 0; color: #0f172a; }
            h2 { font-size: 16px; margin-top: 30px; margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; color: #0f172a; }
            .summary-card { background: #f8fafc; border: 1px solid #e2e8f0; padding: 18px; border-radius: 8px; margin-bottom: 20px; font-size: 13px; }
            .danger { color: #ef4444; font-weight: 600; }
            .alert-card { background: #fef2f2; border: 1px solid #fecaca; padding: 12px; border-radius: 6px; margin-bottom: 12px; font-size: 12px; line-height: 1.5; }
            .msg { margin-bottom: 15px; padding: 12px; border-radius: 6px; font-size: 12px; line-height: 1.5; }
            .msg.user { background: #f1f5f9; border-left: 4px solid #64748b; }
            .msg.ai { background: #eef2ff; border-left: 4px solid #6366f1; }
            .sender-label { font-weight: bold; font-size: 10px; color: #475569; display: block; margin-bottom: 4px; letter-spacing: 0.5px; }
            @media print {
              body { padding: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header-bar">
            <div>
              <h1>GRAYSTONE LOGISTICS INTEL</h1>
              <p style="margin: 0; font-size: 13px; color: #64748b;">Automated Incident Audit & Mitigation Dossier</p>
            </div>
            <div class="meta">
              <p style="margin:0;"><strong>Dossier Date:</strong> ${new Date().toLocaleString()}</p>
              <p style="margin:0;"><strong>Telemetry Scope:</strong> ${exceptions.length} Lanes Tracked</p>
            </div>
          </div>

          <div class="summary-card">
            <strong>Executive Operational Summary:</strong>
            <p style="margin: 6px 0 0 0; line-height: 1.6;">${diagnostics.summary}</p>
          </div>

          <h2>Real-Time Telemetry Observations</h2>
          <p style="font-size: 13px; line-height: 1.6;">${diagnostics.observations}</p>

          <h2>Active Critical Path Anomalies</h2>
          ${criticalAlertsHTML || '<p style="font-size: 13px; font-style: italic;">No critical active exceptions logged.</p>'}

          <h2>AI Predictive Mitigation Actions</h2>
          <div style="white-space: pre-line; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 15px; border-radius: 8px; font-size: 13px; color: #166534; line-height: 1.6;">
            ${diagnostics.recommendations}
          </div>

          <h2>Copilot Investigation Log</h2>
          <div class="chat-logs">
            ${chatLogsHTML}
          </div>

          <div style="margin-top: 50px; border-top: 1px solid #e2e8f0; padding-top: 20px; font-size: 10px; color: #94a3b8; text-align: center; letter-spacing: 0.5px;">
            CONFIDENTIAL - AUTOMATED COGNITIVE OPERATIONS REPORT GENERATED FROM REAL-TIME BEACONS
          </div>

          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  /* ── Message renderer ── */
  const renderMessage = (msg, idx) => {
    const isUser = msg.sender === 'user';
    return (
      <div key={idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
        {!isUser && (
          <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mr-2 mt-0.5"
            style={{ background:'linear-gradient(135deg,#6366f1,#8b5cf6)', boxShadow:'0 0 8px rgba(139,92,246,0.4)' }}>
            <Sparkles size={10} color="#fff" />
          </div>
        )}
        <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[11px] leading-relaxed ${
          isUser
            ? 'rounded-br-sm text-white'
            : 'rounded-bl-sm'
          }`}
          style={isUser
            ? { background:'linear-gradient(135deg,var(--accent-primary),#6366f1)', color:'#fff' }
            : { background:'var(--bg-primary)', border:'1px solid var(--border-color)', color:'var(--text-secondary)' }
          }>
          {msg.text.split('\n\n').map((para, pi) => {
            if (para.startsWith('### ')) return <p key={pi} className="font-bold text-xs mb-1" style={{ color:'var(--text-primary)' }}>{para.replace('### ','')}</p>;
            if (para.startsWith('**1.')||para.startsWith('**2.')||para.startsWith('**3.')||para.startsWith('**4.')) {
              const parts = para.split('**');
              return <p key={pi} className="mb-1.5"><strong style={{ color:'var(--text-primary)' }}>{parts[1]}:</strong>{parts[2]}</p>;
            }
            return <p key={pi} className="mb-1.5 whitespace-pre-line">{para}</p>;
          })}
        </div>
      </div>
    );
  };

  /* ── Layout parameters based on panelState ── */
  const isFullScreen = panelState === 'fullscreen';
  const panelW = isFullScreen ? '100%' : (panelState === 'maximized' ? 580 : 400);
  const panelH = isFullScreen ? '100%' : (panelState === 'maximized' ? 680 : 560);

  return (
    <div className="card p-6 mb-8 relative overflow-hidden flex-shrink-0" style={{ border:'1px solid var(--border-color)', background:'var(--bg-surface)' }}>

      {/* ── Global Style Overlays ── */}
      <style dangerouslySetInnerHTML={{__html:`
        @keyframes pulseRing   { 0%{transform:scale(.6);opacity:.9} 100%{transform:scale(2.4);opacity:0} }
        @keyframes flowStroke  { 0%{stroke-dashoffset:60} 100%{stroke-dashoffset:0} }
        @keyframes aiGlow      { 0%,100%{box-shadow:0 0 0 0 rgba(99,102,241,.4),0 4px 24px rgba(0,0,0,.4)} 50%{box-shadow:0 0 0 8px rgba(99,102,241,.0),0 4px 24px rgba(0,0,0,.4)} }
        @keyframes aiPulseRing { 0%{transform:scale(1);opacity:.6} 100%{transform:scale(1.7);opacity:0} }
        @keyframes slideUp     { 0%{opacity:0;transform:translateY(16px) scale(.97)} 100%{opacity:1;transform:translateY(0) scale(1)} }
        @keyframes fadeIn      { 0%{opacity:0} 100%{opacity:1} }
        @keyframes typingBounce{ 0%{transform:translateY(0)} 100%{transform:translateY(-4px)} }
        @keyframes recordingWave{ 0%{transform:scale(1);opacity:0.8} 100%{transform:scale(1.5);opacity:0} }
        @keyframes telemetryPulse { 0%,100%{opacity:.4;transform:scale(1)} 50%{opacity:1;transform:scale(1.15)} }
        @keyframes toastEnter {
          0% { opacity:0; transform:translateY(30px) scale(0.85); }
          65% { opacity:0.9; transform:translateY(-4px) scale(1.03); }
          100% { opacity:1; transform:translateY(0) scale(1); }
        }
        @keyframes toastExit {
          0% { opacity:1; transform:translateY(0) scale(1); max-height:160px; margin-bottom:8px; opacity:1; }
          100% { opacity:0; transform:translateY(-20px) scale(0.85); max-height:0; margin-bottom:0; padding-top:0; padding-bottom:0; border-width:0; overflow:hidden; }
        }
        @keyframes orbBreath {
          0%, 100% { transform: scale(1); box-shadow: 0 0 15px rgba(99, 102, 241, 0.4), inset 0 0 8px rgba(255, 255, 255, 0.2); }
          50% { transform: scale(1.05); box-shadow: 0 0 25px rgba(139, 92, 246, 0.75), inset 0 0 12px rgba(255, 255, 255, 0.4); }
        }
        @keyframes holographicGlow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .route-path            { transition:stroke .25s,stroke-width .25s; }
        .route-path:hover      { stroke-width:4px!important; cursor:pointer; }
        .hub-node              { transition:r .18s,fill .18s; }
        .hub-node:hover        { cursor:pointer; }
        .ai-panel              { transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1), height 0.3s cubic-bezier(0.4, 0, 0.2, 1), right 0.3s, bottom 0.3s; animation:slideUp .28s cubic-bezier(.22,.61,.36,1) forwards; }
        .typing-dot            { width:5px;height:5px;border-radius:50%;background:var(--text-secondary);animation:typingBounce .9s infinite alternate; }
        .typing-dot:nth-child(2){ animation-delay:.18s; }
        .typing-dot:nth-child(3){ animation-delay:.36s; }
        .chat-scroll::-webkit-scrollbar{ width:4px; }
        .chat-scroll::-webkit-scrollbar-track{ background:transparent; }
        .chat-scroll::-webkit-scrollbar-thumb{ background:var(--border-color);border-radius:4px; }
        .ai-fab                { animation:aiGlow 2.4s ease-in-out infinite; }
        .ai-fab-ring           { animation:aiPulseRing 2s ease-out infinite; }
        .chip-btn              { transition:background .15s,transform .1s; }
        .chip-btn:hover:not(:disabled){ transform:translateY(-1px); }
        .chip-btn:active:not(:disabled){ transform:scale(.96); }
        .recording-indicator   { width: 8px; height: 8px; background-color: #ef4444; border-radius: 50%; display: inline-block; position: relative; }
        .recording-indicator::after { content: ''; width: 100%; height: 100%; position: absolute; left: 0; top: 0; background: #ef4444; border-radius: 50%; animation: recordingWave 1.2s infinite; }
        .toast-entrance {
          animation: toastEnter 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          transition: max-height 0.35s, margin 0.35s, padding 0.35s;
        }
        .toast-exit {
          animation: toastExit 0.35s cubic-bezier(0.4, 0, 1, 1) forwards;
        }
        .ai-orb-button {
          background-size: 300% 300%!important;
          animation: orbBreath 3.5s ease-in-out infinite, holographicGlow 8s ease infinite;
          border: 1.5px solid rgba(255, 255, 255, 0.35);
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .ai-orb-button:hover {
          transform: scale(1.1) translateY(-2px);
        }
        .ai-orb-button:active {
          transform: scale(0.95);
        }
      `}} />

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-5 gap-3">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Compass size={18} className="animate-spin" style={{ animationDuration:'8s', color:'var(--accent-primary)' }} />
            Virtual Exception Stream
          </h3>
          <p className="text-xs mt-0.5" style={{ color:'var(--text-secondary)' }}>
            Live GIS map of active exception corridors — click any node or lane to query the AI Copilot.
          </p>
        </div>
        <div className="flex gap-4 text-xs font-medium flex-wrap" style={{ color:'var(--text-secondary)' }}>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background:'var(--danger)' }}></span>Critical</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background:'var(--warning)' }}></span>Warning</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background:'var(--accent-primary)' }}></span>Normal</span>
        </div>
      </div>

      {/* ── Selection Banner ── */}
      {selectedException && (
        <div
          className="animate-fade-in mb-4 px-4 py-2.5 rounded-lg flex items-center justify-between gap-4 flex-wrap"
          style={{
            background: selectedException.status === 'critical'
              ? 'var(--danger-bg)'
              : selectedException.status === 'warning'
                ? 'var(--warning-bg)'
                : 'var(--success-bg)',
            border: `1.5px solid ${
              selectedException.status === 'critical'
                ? 'var(--danger)'
                : selectedException.status === 'warning'
                  ? 'var(--warning)'
                  : 'var(--success)'
            }`,
          }}
        >
          <div className="flex items-center gap-3">
            <span
              className="font-bold text-xs px-2 py-0.5 rounded-full"
              style={{
                background: selectedException.status === 'critical'
                  ? 'var(--danger)'
                  : selectedException.status === 'warning'
                    ? 'var(--warning)'
                    : 'var(--success)',
                color: '#fff'
              }}
            >
              {selectedException.status?.toUpperCase()}
            </span>
            <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
              {selectedException.id}
            </span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {selectedException.origin} → {selectedException.dest} &nbsp;·&nbsp; {selectedException.type}
              {selectedException.delay_hours > 0 && ` · +${selectedException.delay_hours}h delay`}
              {selectedException.vehicle && ` · ${selectedException.vehicle}`}
            </span>
          </div>
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            ✦ Route highlighted on map below
          </span>
        </div>
      )}

      {/* ── Full-width SVG Map Container ── */}
      <div className="relative w-full border rounded-lg overflow-hidden"
        style={{ borderColor:'var(--border-color)' }}
        onMouseMove={handleMouseMove}>

        <svg viewBox="0 0 1000 460" className="w-full h-auto block"
          style={{ background:'var(--bg-primary)', minHeight:'260px' }}>

          {/* Grid lines */}
          {Array(9).fill(0).map((_,i)=>(
            <line key={`lat-${i}`} x1="0" y1={(i+1)*46} x2="1000" y2={(i+1)*46}
              stroke="var(--border-color)" strokeWidth=".5" strokeOpacity=".3" strokeDasharray="3 3"/>
          ))}
          {Array(19).fill(0).map((_,i)=>(
            <line key={`lon-${i}`} x1={(i+1)*50} y1="0" x2={(i+1)*50} y2="460"
              stroke="var(--border-color)" strokeWidth=".5" strokeOpacity=".3" strokeDasharray="3 3"/>
          ))}

          {/* Continent shapes */}
          {CONTINENTS.map((dot,i)=>(
            <circle key={`c-${i}`} cx={dot.x} cy={dot.y} r="2.5"
              fill="var(--border-color)" fillOpacity=".3"/>
          ))}

          {/* Shipping lanes */}
          {activeRoutes.slice(0,45).map((route,i)=>{
            const xMid = (route.x1+route.x2)/2;
            const yMid = Math.min(route.y1,route.y2)-40;
            const d    = `M ${route.x1} ${route.y1} Q ${xMid} ${yMid} ${route.x2} ${route.y2}`;
            const hov  = hoveredRoute?.id === route.id;

            // Selection-aware logic
            const isSelected = selectedRouteKey && route.routeKey === selectedRouteKey;
            const isFiltered = !!selectedRouteKey; // any exception is selected
            const dimmed = isFiltered && !isSelected;

            const col  = route.status==='critical'?'var(--danger)':route.status==='warning'?'var(--warning)':'var(--accent-primary)';
            return (
              <g key={`r-${route.id}-${i}`}>
                <path d={d} fill="none" stroke="transparent" strokeWidth="12"
                  onMouseEnter={()=>setHoveredRoute(route)} onMouseLeave={()=>setHoveredRoute(null)}
                  onClick={()=>handleRouteClick(route)} style={{ cursor:'pointer' }}/>

                {/* Main visible lane */}
                <path d={d} fill="none" stroke={col}
                  strokeWidth={isSelected ? '4.5' : hov ? '3.5' : '1.3'}
                  strokeOpacity={dimmed ? 0.10 : isSelected ? 1 : hov ? 0.95 : 0.45}
                  className="route-path"
                  onMouseEnter={()=>setHoveredRoute(route)} onMouseLeave={()=>setHoveredRoute(null)}
                  onClick={()=>handleRouteClick(route)}/>

                {/* Dashed overlay */}
                <path d={d} fill="none" stroke={col}
                  strokeWidth={isSelected ? '4' : hov ? '3' : '1.5'}
                  strokeDasharray="6,12"
                  strokeOpacity={dimmed ? 0.05 : isSelected ? 1 : hov ? 1 : 0.7}
                  style={{ animation:'flowStroke 2s linear infinite' }} pointerEvents="none"/>

                {/* Glow halo for selected route */}
                {isSelected && (
                  <path d={d} fill="none" stroke={col}
                    strokeWidth="10" strokeOpacity="0.18"
                    pointerEvents="none"
                    style={{ filter: `blur(4px)` }} />
                )}

                {/* Glowing Pulse traveling along the lane */}
                {!dimmed && (
                  <circle r={isSelected ? '5' : '3.5'} fill={col}
                    style={{ filter: `drop-shadow(0 0 ${isSelected ? '8' : '4'}px ${col})`, opacity: dimmed ? 0.1 : hov || isSelected ? 1 : 0.85 }}>
                    <animateMotion dur={`${isSelected ? 1.5 : 2.5 + ((route.delay_hours || 0) % 2.5)}s`} repeatCount="indefinite" path={d} />
                  </circle>
                )}
              </g>
            );
          })}

          {/* Port Hubs */}
          {Object.entries(HUBS).map(([key,hub])=>{
            const m   = hubMetrics[key]||{ critical:0, warning:0, total:0 };
            const hov = hoveredHub?.name===hub.name;
            const col = m.critical>0?'var(--danger)':m.warning>0?'var(--warning)':'var(--accent-primary)';

            // Determine if this hub is the selected origin or destination
            const selOKey = selectedException ? getMappedHubKey(selectedException.origin) : null;
            const selDKey = selectedException ? getMappedHubKey(selectedException.dest || selectedException.destination, selectedException.origin) : null;
            const isSelectedHub = key === selOKey || key === selDKey;
            const isFiltered = !!selectedException;
            const hubDimmed = isFiltered && !isSelectedHub;

            return (
              <g key={`hub-${key}`} transform={`translate(${hub.x},${hub.y})`}>
                {/* Pulse ring for active exceptions */}
                {m.total>0 && !hubDimmed && <circle cx="0" cy="0" r="10" fill="none" stroke={col} strokeWidth="1.5"
                  style={{ transformOrigin:'0px 0px', animation:'pulseRing 2s cubic-bezier(.215,.61,.355,1) infinite',
                           animationDelay:`${(hub.x+hub.y)%1000}ms`, opacity: hubDimmed ? 0.1 : 1 }}/> }

                {/* Large glow ring for selected hub */}
                {isSelectedHub && (
                  <>
                    <circle cx="0" cy="0" r="18" fill={col} fillOpacity="0.12"
                      stroke={col} strokeWidth="2" strokeOpacity="0.6"
                      style={{ animation:'pulseRing 1.2s cubic-bezier(.215,.61,.355,1) infinite' }} />
                    <circle cx="0" cy="0" r="13" fill={col} fillOpacity="0.08"
                      stroke={col} strokeWidth="1" strokeOpacity="0.4" />
                  </>
                )}

                <circle cx="0" cy="0"
                  r={isSelectedHub ? '10' : hov ? '8' : '5'}
                  fill={col}
                  stroke="var(--bg-surface)" strokeWidth={isSelectedHub ? '2.5' : '1.5'}
                  fillOpacity={hubDimmed ? 0.2 : 1}
                  className="hub-node"
                  onMouseEnter={()=>setHoveredHub({...hub,...m, key})} onMouseLeave={()=>setHoveredHub(null)}
                  onClick={()=>handleHubClick(key,hub)}/>

                {/* Hub name label when selected */}
                {isSelectedHub && (
                  <text
                    x="0" y="-16"
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fill={col}
                    style={{ pointerEvents: 'none', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))' }}
                  >
                    {hub.name.split(' ')[0]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Route Hover Tooltip */}
        {hoveredRoute&&(
          <div className="absolute pointer-events-none z-10 rounded-xl border p-3 shadow-2xl"
            style={{ top:tooltipPos.y, left:tooltipPos.x, width:'260px',
                     background:'var(--bg-surface)', borderColor:'var(--border-color)',
                     backdropFilter:'blur(16px)', animation:'fadeIn .15s ease' }}>
            <div className="flex justify-between items-center mb-2 pb-1.5 border-b" style={{ borderColor:'var(--border-color)' }}>
              <span className="font-bold text-xs font-mono" style={{ color:'var(--text-primary)' }}>{hoveredRoute.id}</span>
              <span className={`badge badge-${hoveredRoute.status} text-[10px] px-2 py-0.5`}>{hoveredRoute.status}</span>
            </div>
            <div className="space-y-1 text-[11px]" style={{ color:'var(--text-secondary)' }}>
              <div className="flex justify-between"><span>Delay Reason</span><strong style={{ color:'var(--text-primary)' }}>{hoveredRoute.type}</strong></div>
              <div className="flex justify-between"><span>ETA Impact</span><strong style={{ color:'var(--text-primary)' }}>{hoveredRoute.eta}</strong></div>
              <div className="flex justify-between"><span>Risk Score</span>
                <strong style={{ color:hoveredRoute.status==='critical'?'var(--danger)':'var(--warning)' }}>
                  {hoveredRoute.status==='critical'?'94/100':'65/100'}
                </strong>
              </div>
              <div className="mt-1.5 pt-1.5 border-t text-[10px]" style={{ borderColor:'var(--border-color)' }}>
                <strong style={{ color:'var(--text-primary)' }}>Insight: </strong>{getDisruptionText(hoveredRoute.type).explanation}
              </div>
              <p className="text-[10px] mt-0.5" style={{ color:'var(--accent-primary)', opacity:.8 }}>↗ Click to investigate via AI Event Bus</p>
            </div>
          </div>
        )}

        {/* Hub Hover Tooltip */}
        {hoveredHub&&(
          <div className="absolute pointer-events-none z-10 rounded-xl border p-3 shadow-2xl"
            style={{ top:tooltipPos.y, left:tooltipPos.x, width:'250px',
                     background:'var(--bg-surface)', borderColor:'var(--border-color)',
                     backdropFilter:'blur(16px)', animation:'fadeIn .15s ease' }}>
            <div className="flex justify-between items-center mb-2 pb-1.5 border-b" style={{ borderColor:'var(--border-color)' }}>
              <span className="font-bold text-xs" style={{ color:'var(--text-primary)' }}>{hoveredHub.name}</span>
              <span className="text-[10px] font-mono" style={{ color:'var(--text-secondary)' }}>{hoveredHub.country}</span>
            </div>
            <div className="space-y-1 text-[11px]" style={{ color:'var(--text-secondary)' }}>
              <div className="flex justify-between"><span>Active Delays</span><strong style={{ color:'var(--text-primary)' }}>{hoveredHub.total}</strong></div>
              {hoveredHub.total>0&&(() => {
                const hubExcs = exceptions.filter(e => {
                  const oKey = getMappedHubKey(e.origin);
                  const dKey = getMappedHubKey(e.dest || e.destination, e.origin);
                  return oKey === hoveredHub.key || dKey === hoveredHub.key;
                });
                const worst   = [...hubExcs].sort((a,b)=>(b.status==='critical'?2:1)-(a.status==='critical'?2:1)||b.delay_hours-a.delay_hours)[0];
                if(!worst) return null;
                return (<>
                  <div className="flex justify-between"><span>Worst Shipment</span><strong className="font-mono" style={{ color:'var(--text-primary)' }}>{worst.id}</strong></div>
                  <div className="flex justify-between"><span>Risk Score</span><strong style={{ color:worst.status==='critical'?'var(--danger)':'var(--warning)' }}>{worst.status==='critical'?'92/100':'64/100'}</strong></div>
                  <div className="mt-1.5 pt-1.5 border-t text-[10px]" style={{ borderColor:'var(--border-color)' }}>
                    <strong style={{ color:'var(--text-primary)' }}>Issue: </strong>{getDisruptionText(worst.type).explanation}
                  </div>
                </>);
              })()}
              <p className="text-[10px] mt-0.5" style={{ color:'var(--accent-primary)', opacity:.8 }}>↗ Click to investigate via AI Event Bus</p>
            </div>
          </div>
        )}

        {/* Telemetry Status Bar - Bottom of map */}
        <div className="absolute bottom-0 left-0 right-0 px-4 py-2.5 flex items-center gap-4 text-[10px]"
          style={{ background:'linear-gradient(0deg, var(--bg-primary) 70%, transparent)', color:'var(--text-secondary)', borderTop:'1px solid rgba(255,255,255,0.03)' }}>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background:'var(--accent-primary)' }}></span>
            {activeRoutes.length} active corridors
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
            {exceptions.filter(e=>e.status==='critical').length} critical
          </span>
          <span className="flex items-center gap-1.5 font-mono opacity-85">
            <Shield size={10} className="text-slate-400" />
            {silentLog}
          </span>
          <span className="ml-auto opacity-70">Click GIS points to query Event Bus</span>
        </div>

        {/* ── Real-Time AI Telemetry Alerts Overlay (Bottom-Left, inside container) ── */}
        <div className="absolute bottom-14 left-4 z-30 flex flex-col gap-2 max-w-sm pointer-events-none">
          {toastAlerts.map((alert, idx) => (
            <div key={alert.id} className={`pointer-events-auto rounded-xl p-3.5 shadow-2xl border flex flex-col ${alert.isDismissing ? 'toast-exit' : 'toast-entrance'}`}
              style={{
                background: alert.severity === 'critical' ? 'rgba(239, 68, 68, 0.95)' : 'rgba(245, 158, 11, 0.95)',
                borderColor: alert.severity === 'critical' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                color: '#fff',
                backdropFilter: 'blur(12px)',
                boxShadow: '0 12px 30px rgba(0, 0, 0, 0.4)',
                animationDelay: alert.isDismissing ? '0s' : `${idx * 0.12}s`
              }}>
              <div className="flex justify-between items-start gap-3 mb-1">
                <span className="text-[10px] font-bold tracking-wider uppercase bg-white/20 px-2 py-0.5 rounded">
                  {alert.severity === 'critical' ? 'CRITICAL DISRUPTION' : 'WARNING UPDATE'}
                </span>
                <button onClick={() => dismissToast(alert.id)} className="opacity-70 hover:opacity-100 transition-opacity">
                  <X size={12} color="#fff" />
                </button>
              </div>
              <p className="text-[11px] leading-relaxed font-semibold">{alert.message}</p>
              <div className="flex gap-2 mt-2 pt-2 border-t border-white/20">
                <button
                  onClick={() => {
                    triggerAIEvent({
                      type: 'TELEMETRY_ALERT_CLICK',
                      severity: alert.severity,
                      shipment: { id: alert.shipmentId },
                      context: { queryText: `Analyze telemetry for shipment ${alert.shipmentId}` }
                    });
                    dismissToast(alert.id);
                  }}
                  className="bg-white text-slate-900 text-[10px] font-bold px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors shadow">
                  Analyze with AI
                </button>
                <button onClick={() => dismissToast(alert.id)} className="text-[10px] font-medium text-white/80 px-2 py-1.5 hover:text-white transition-colors">
                  Ignore
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Floating AI Trigger FAB ── */}
      <div className={`${isFullScreen ? 'hidden' : 'fixed'} z-50`} style={{ right:24, bottom:24 }}>
        <span className="absolute inset-0 rounded-full ai-fab-ring"
          style={{
            background: exceptions.some(e=>e.status==='critical'&&!alertHistory.includes(e.id)) ? 'rgba(239,68,68,.35)' : 'rgba(99,102,241,.3)',
            animation: 'aiPulseRing 2.5s ease-out infinite'
          }}/>
        <button
          onClick={()=>setAiOpen(o=>!o)}
          className="ai-orb-button relative w-14 h-14 rounded-full flex items-center justify-center shadow-2xl"
          title={aiOpen?'Close AI Copilot':'Open AI Copilot'}
          style={exceptions.some(e=>e.status==='critical'&&!alertHistory.includes(e.id)) 
            ? { backgroundImage: 'linear-gradient(135deg, #ef4444, #dc2626, #f59e0b, #ef4444)', backgroundSize: '300% 300%' }
            : { backgroundImage: 'linear-gradient(135deg, #6366f1, #8b5cf6, #3b82f6, #ec4899)', backgroundSize: '300% 300%' }
          }>
          {aiOpen ? <X size={20} color="#fff" /> : <Bot size={24} color="#fff"/>}
          {!aiOpen&&unreadCount>0&&(
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white bg-red-500 border-2 border-slate-950">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* ── AI Control Center Slide Panel ── */}
      {aiOpen&&(
        <div ref={panelRef}
          className={`ai-panel flex flex-col ${isFullScreen ? 'fixed inset-y-0 right-0 z-50 h-screen w-full md:w-1/2' : 'fixed z-40 rounded-2xl'}`}
          style={isFullScreen ? {
            background:'var(--bg-surface)',
            borderLeft:'1px solid var(--border-color)',
            boxShadow:'-10px 0 40px rgba(0,0,0,0.5)',
            backdropFilter:'blur(20px)'
          } : {
            right: panelPos.right,
            bottom: panelPos.bottom + 72,
            width: panelW,
            height: panelH,
            background:'var(--bg-surface)',
            border:'1px solid var(--border-color)',
            boxShadow:'0 24px 60px rgba(0,0,0,.5), 0 0 0 1px rgba(99,102,241,.15)',
            backdropFilter:'blur(20px)'
          }}>

          {/* Panel Header & Drag Bar */}
          <div
            onMouseDown={onDragStart}
            className="flex items-center justify-between px-4 py-3.5 border-b select-none flex-shrink-0"
            style={{
              borderColor:'var(--border-color)',
              background:'var(--bg-primary)',
              cursor: isFullScreen ? 'default' : 'grab',
              backgroundImage:'linear-gradient(135deg, rgba(99,102,241,.06) 0%, transparent 60%)'
            }}>
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full flex items-center justify-center"
                style={{ background:'linear-gradient(135deg,#6366f1,#8b5cf6)', boxShadow:'0 0 12px rgba(139,92,246,.4)' }}>
                <Sparkles size={13} color="#fff"/>
              </div>
              <div>
                <p className="text-xs font-bold flex items-center gap-1.5" style={{ color:'var(--text-primary)' }}>
                  AI Operations Copilot
                  {isFullScreen && <span className="text-[9px] bg-indigo-500/20 text-indigo-400 font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">Investigation Mode</span>}
                </p>
                <p className="text-[10px]" style={{ color:'var(--text-secondary)' }}>
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 mr-1 animate-pulse"></span>
                  Telemetry Stream Active · {exceptions.length} exception events
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {/* Maximize Toggle (3 States) */}
              <button onClick={() => setPanelState(state => state === 'floating' ? 'maximized' : state === 'maximized' ? 'fullscreen' : 'floating')}
                className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-black/10"
                title={panelState === 'floating' ? 'Maximize' : panelState === 'maximized' ? 'Enter Full Investigation Mode' : 'Restore Float'}>
                {panelState === 'fullscreen' ? <Minimize2 size={13} style={{ color:'var(--text-secondary)' }}/> : <Maximize2 size={13} style={{ color:'var(--text-secondary)' }}/>}
              </button>
              <button onClick={() => { setAiOpen(false); setPanelState('floating'); }}
                className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-red-500/10"
                title="Close">
                <X size={13} style={{ color:'var(--text-secondary)' }}/>
              </button>
            </div>
          </div>

          {/* Double Tabs */}
          <div className="flex border-b flex-shrink-0" style={{ borderColor:'var(--border-color)', background:'var(--bg-primary)' }}>
            {[
              { id:'chat',        label:'AI Copilot',  icon:<Sparkles size={12}/> },
              { id:'diagnostics', label:'Diagnostics', icon:<Activity size={12}/> }
            ].map(tab=>(
              <button key={tab.id} onClick={()=>setActiveTab(tab.id)}
                className="flex-1 py-2.5 text-[11px] font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                style={{
                  borderBottom: activeTab===tab.id?'2px solid var(--accent-primary)':'2px solid transparent',
                  color: activeTab===tab.id?'var(--text-primary)':'var(--text-secondary)',
                }}>
                <span style={{ color: activeTab===tab.id?'var(--accent-primary)':'inherit' }}>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── Chat Tab View ── */}
          {activeTab==='chat'&&(
            <>
              {/* Quick action chips */}
              <div className="px-3 pt-2.5 pb-1.5 flex flex-wrap gap-1.5 flex-shrink-0 border-b" style={{ borderColor:'var(--border-color)' }}>
                {[
                  { label:'📝 Summary',    query:'Summarize anomalies' },
                  { label:'🔥 High Risk',  query:'Which shipment has highest risk?' },
                  { label:'🏢 Hubs',       query:'Show critical hubs' },
                  { label:'🔮 Forecast',   query:'Predict next bottleneck' },
                ].map(chip=>(
                  <button key={chip.label} disabled={isTyping||isInvestigating}
                    onClick={() => triggerAIEvent({ type: 'CHIP_CLICK', context: { queryText: chip.query } })}
                    className="chip-btn text-[10px] px-2.5 py-1 rounded-full font-medium border"
                    style={{ background:'var(--bg-primary)', borderColor:'var(--border-color)', color:'var(--text-secondary)' }}>
                    {chip.label}
                  </button>
                )) }
              </div>

              {/* Chat Thread */}
              <div className="flex-1 overflow-y-auto px-3.5 py-3 chat-scroll">
                {chatMessages.map((msg, i) => renderMessage(msg, i))}

                {/* Investigating State Pulse Loader */}
                {isInvestigating && (
                  <div className="flex items-start gap-2 mb-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 animate-pulse"
                      style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', boxShadow:'0 0 8px rgba(139,92,246,0.3)' }}>
                      <Sparkles size={10} color="#fff" className="text-indigo-400 animate-pulse" />
                    </div>
                    <div className="rounded-2xl rounded-bl-sm px-3.5 py-3 text-[11px] border"
                      style={{ background: 'rgba(99,102,241,.06)', borderColor: 'rgba(99,102,241,.18)', color: 'var(--text-secondary)', width: '75%' }}>
                      <div className="flex items-center gap-2 mb-1.5">
                        <Activity size={12} className="text-indigo-400 animate-pulse" />
                        <span className="font-semibold text-[10px] text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                          AI correlating logistics signals
                          <span className="inline-flex gap-0.5 ml-1">
                            <span className="typing-dot" style={{ width: '3px', height: '3px', margin: '0' }}></span>
                            <span className="typing-dot" style={{ width: '3px', height: '3px', margin: '0', animationDelay: '.18s' }}></span>
                            <span className="typing-dot" style={{ width: '3px', height: '3px', margin: '0', animationDelay: '.36s' }}></span>
                          </span>
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mb-2 italic flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping"></span>
                        {investigatingMsg}
                      </p>
                      <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${Math.min(100, Math.round(((investigatingStep + 1) / 6) * 100))}%` }}></div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Typing Stream Indicator */}
                {isTyping&&(
                  <div className="flex items-start gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                      <Sparkles size={10} color="#fff"/>
                    </div>
                    <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 flex gap-1.5 items-center"
                      style={{ background:'var(--bg-primary)', border:'1px solid var(--border-color)' }}>
                      <div className="typing-dot"/><div className="typing-dot"/><div className="typing-dot"/>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef}/>
              </div>

              {/* Chat Input Bar */}
              <div className="px-3 py-2.5 border-t flex-shrink-0" style={{ borderColor:'var(--border-color)', background:'var(--bg-primary)' }}>
                <form onSubmit={e=>{e.preventDefault(); triggerAIEvent({ type: 'CHAT_SUBMIT', context: { queryText: userInput } });}} className="flex gap-2 items-center">
                  
                  {/* Voice Button */}
                  <button type="button" onClick={toggleListening}
                    className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${isListening ? 'bg-red-500' : 'bg-slate-800 hover:bg-slate-700'}`}
                    title={isListening ? "Listening... click to stop" : "Start Voice Input"}>
                    {isListening ? (
                      <div className="recording-indicator" />
                    ) : (
                      <Mic size={13} className="text-slate-300" />
                    )}
                  </button>

                  <input
                    type="text" value={userInput} disabled={isTyping||isInvestigating||isListening}
                    onChange={e=>setUserInput(e.target.value)}
                    placeholder={isListening ? "Listening..." : "Ask Copilot or use voice input…"}
                    className="flex-1 text-[11px] rounded-xl border px-3 py-2 outline-none focus:border-indigo-500 transition-colors"
                    style={{ background:'var(--bg-surface)', borderColor:'var(--border-color)', color:'var(--text-primary)' }}/>
                  
                  <button type="submit" disabled={isTyping||isInvestigating||isListening||!userInput.trim()}
                    className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-all hover:scale-105 active:scale-95 disabled:opacity-40"
                    style={{ background:'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    <Send size={13} color="#fff"/>
                  </button>
                </form>
              </div>
            </>
          )}

          {/* ── Diagnostics Tab View ── */}
          {activeTab==='diagnostics'&&(
            <div className="flex-1 overflow-y-auto px-4 py-4 chat-scroll space-y-4 text-[11px]">

              {/* Action: Export Incident Report */}
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Operational Audit</span>
                <button
                  onClick={handleExportReport}
                  className="btn btn-secondary flex items-center gap-1.5 text-[10px] py-1.5 px-3 rounded-lg border hover:bg-slate-800 transition-all font-semibold"
                  style={{ borderColor:'var(--border-color)', background:'var(--bg-primary)' }}>
                  <Printer size={12} className="text-indigo-400" />
                  Export Incident Report
                </button>
              </div>

              {/* Executive Summary */}
              <div className="rounded-xl p-3 border" style={{ background:'var(--bg-primary)', borderColor:'var(--border-color)' }}>
                <h4 className="flex items-center gap-1.5 font-bold text-xs mb-2" style={{ color:'var(--text-primary)' }}>
                  <Activity size={13} style={{ color:'#3b82f6' }}/>Executive Summary
                </h4>
                <p style={{ color:'var(--text-secondary)', lineHeight:1.6 }}>{diagnostics.summary}</p>
              </div>

              {/* Real-time Observations */}
              <div className="rounded-xl p-3 border" style={{ background:'var(--bg-primary)', borderColor:'var(--border-color)' }}>
                <h4 className="flex items-center gap-1.5 font-bold text-xs mb-2" style={{ color:'var(--text-primary)' }}>
                  <BarChart2 size={13} style={{ color:'#f59e0b' }}/>Real-time Observations
                </h4>
                <p style={{ color:'var(--text-secondary)', lineHeight:1.6 }}>{diagnostics.observations}</p>
              </div>

              {/* Critical Alerts Priority Queue */}
              <div className="rounded-xl p-3 border" style={{ background:'rgba(239,68,68,.04)', borderColor:'rgba(239,68,68,.15)' }}>
                <h4 className="flex items-center gap-1.5 font-bold text-xs mb-2" style={{ color:'#ef4444' }}>
                  <AlertCircle size={13}/>Critical Alerts Queue
                </h4>
                {diagnostics.alerts.length>0?(
                  <div className="space-y-2">
                    {diagnostics.alerts.map(a=>(
                      <div key={a.id} className="rounded-lg p-2 border flex justify-between items-center" style={{ background:'rgba(239,68,68,.06)', borderColor:'rgba(239,68,68,.2)' }}>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold" style={{ color:'#f87171' }}>{a.id}</span>
                            <span className="text-[10px]" style={{ color:'var(--text-secondary)' }}>{a.origin} → {a.dest}</span>
                          </div>
                          <div className="text-[9px] mt-0.5" style={{ color:'var(--text-secondary)' }}>{a.type} · {a.vehicle}</div>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-[10px] block" style={{ color:'#f87171' }}>+{a.delay_hours}h</span>
                          <button
                            onClick={() => triggerAIEvent({
                              type: 'TELEMETRY_ALERT_CLICK',
                              severity: 'critical',
                              shipment: { id: a.id },
                              context: { queryText: `Analyze telemetry for shipment ${a.id}` }
                            })}
                            className="text-[9px] font-semibold text-indigo-400 hover:underline">
                            Investigate
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ):(
                  <p className="italic" style={{ color:'var(--text-secondary)' }}>No critical bottlenecks active.</p>
                )}
              </div>

              {/* Recommended Actions */}
              <div className="rounded-xl p-3 border" style={{ background:'rgba(16,185,129,.04)', borderColor:'rgba(16,185,129,.15)' }}>
                <h4 className="flex items-center gap-1.5 font-bold text-xs mb-2" style={{ color:'#10b981' }}>
                  <Compass size={13}/>Recommended Actions
                </h4>
                <p className="whitespace-pre-line" style={{ color:'var(--text-secondary)', lineHeight:1.7 }}>{diagnostics.recommendations}</p>
              </div>

              {/* AI Insight Summary */}
              <div className="rounded-xl p-3 border" style={{ background:'rgba(99,102,241,.06)', borderColor:'rgba(99,102,241,.2)' }}>
                <h4 className="flex items-center gap-1.5 font-bold text-xs mb-2" style={{ color:'#818cf8' }}>
                  <Sparkles size={13}/>AI Insight Summary
                </h4>
                <p className="italic" style={{ color:'var(--text-secondary)', lineHeight:1.6 }}>{diagnostics.insightSummary}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
