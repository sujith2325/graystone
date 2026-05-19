import { useState, useEffect, useRef, useMemo } from 'react';

export function useVirtualizer({ count, getScrollElement, estimateSize, overscan = 3 }) {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  useEffect(() => {
    const el = getScrollElement();
    if (!el) return;

    const handleScroll = () => {
      setScrollTop(el.scrollTop);
    };

    const resizeObserver = new ResizeObserver((entries) => {
      if (entries[0]) {
        setContainerHeight(entries[0].contentRect.height);
      }
    });

    el.addEventListener('scroll', handleScroll, { passive: true });
    resizeObserver.observe(el);
    
    // Initial sync
    setContainerHeight(el.clientHeight);
    setScrollTop(el.scrollTop);

    return () => {
      el.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
    };
  }, [getScrollElement]);

  const virtualItems = useMemo(() => {
    const itemHeight = estimateSize();
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(count - 1, Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan);

    const items = [];
    for (let i = startIndex; i <= endIndex; i++) {
      items.push({
        index: i,
        start: i * itemHeight,
        size: itemHeight,
      });
    }

    return items;
  }, [scrollTop, containerHeight, count, estimateSize, overscan]);

  const totalSize = count * estimateSize();

  return {
    virtualItems,
    totalSize,
  };
}
