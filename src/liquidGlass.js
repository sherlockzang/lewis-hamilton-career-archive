import { useLens } from './useLens.js';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Elastic iOS 27 Liquid Glass sliding droplet indicator with pointer drag-scrubbing,
 * stretch-morph animation and glint sweep across segmented pills and nav bars.
 */
export function useLiquidDroplet({ keys, activeKey, onSelect, disabled = false, deps = [] }) {
  const containerRef = useRef(null);
  const itemRefs = useRef({});
  const setItemRef = useCallback(key => el => {
    if (el) itemRefs.current[key] = el;
    else delete itemRefs.current[key];
  }, []);

  const [rect, setRect] = useState({ left: 0, top: 0, width: 0, height: 0 });
  const [scrubPos, setScrubPos] = useState(null);
  const [scrubTarget, setScrubTarget] = useState(null);
  const suppressNextClickRef = useRef(false);
  const dragRef = useRef(null);

  const measure = useCallback(() => {
    const activeEl = activeKey != null ? itemRefs.current[activeKey] : null;
    if (!activeEl) {
      setRect({ left: 0, top: 0, width: 0, height: 0 });
      return;
    }
    setRect({
      left: activeEl.offsetLeft,
      top: activeEl.offsetTop,
      width: activeEl.offsetWidth,
      height: activeEl.offsetHeight,
    });
  }, [activeKey]);

  useLayoutEffect(() => {
    measure();
  }, [measure, ...deps]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  const findNearestKey = useCallback((localX, localY) => {
    let best = activeKey;
    let bestDist = Infinity;
    for (const k of keys) {
      const btn = itemRefs.current[k];
      if (!btn) continue;
      const cx = btn.offsetLeft + btn.offsetWidth * 0.5;
      const cy = btn.offsetTop + btn.offsetHeight * 0.5;
      const dist = Math.hypot(localX - cx, localY - cy);
      if (dist < bestDist) {
        bestDist = dist;
        best = k;
      }
    }
    return best;
  }, [keys, activeKey]);

  const onPointerDown = useCallback(event => {
    if (disabled) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const activeEl = activeKey != null ? itemRefs.current[activeKey] : null;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      isScrubbing: false,
      w: activeEl?.offsetWidth ?? rect.width,
      h: activeEl?.offsetHeight ?? rect.height,
    };
  }, [disabled, activeKey, rect.width, rect.height]);

  const onPointerMove = useCallback(event => {
    const d = dragRef.current;
    const el = containerRef.current;
    if (!d || !el || d.pointerId !== event.pointerId) return;

    const dist = Math.abs(event.clientX - d.startX);
    if (!d.isScrubbing && dist < Math.abs(event.clientY - d.startY)) return;
    if (!d.isScrubbing && dist > 6) {
      d.isScrubbing = true;
      suppressNextClickRef.current = true;
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    }

    if (d.isScrubbing) {
      const box = el.getBoundingClientRect();
      const localX = event.clientX - box.left;
      const localY = event.clientY - box.top;
      const target = findNearestKey(localX, localY);
      const targetEl = target != null ? itemRefs.current[target] : null;
      const w = targetEl?.offsetWidth || d.w || 64;
      const h = targetEl?.offsetHeight || d.h || 32;
      const top = targetEl ? targetEl.offsetTop : Math.max(3, Math.min(box.height - h - 3, localY - h * 0.5));
      const left = Math.max(3, Math.min(box.width - w - 3, localX - w * 0.5));
      el.style.setProperty('--lens-x', `${Math.round(20 + 60 * localX / box.width)}%`);
      setScrubPos({ left, top });
      d.target = target;
      setScrubTarget(target);
    }
  }, [findNearestKey]);

  const endScrub = useCallback(event => {
    const d = dragRef.current;
    const el = containerRef.current;
    if (!d || d.pointerId !== event.pointerId) return;

    if (d.isScrubbing) {
      const finalTarget = d.target;
      setScrubPos(null);
      setScrubTarget(null);
      try {
        if (el?.hasPointerCapture(event.pointerId)) {
          el.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore
      }
      if (event.type !== 'pointercancel' && finalTarget != null && finalTarget !== activeKey) {
        onSelect?.(finalTarget);
      }
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 60);
    }
    dragRef.current = null;
  }, [activeKey, onSelect]);

  const isScrubbing = scrubPos !== null;
  const highlightedKey = scrubTarget ?? activeKey;
  const targetEl = scrubTarget != null ? itemRefs.current[scrubTarget] : null;
  const dx = scrubPos ? scrubPos.left : rect.left;
  const dy = scrubPos ? scrubPos.top : rect.top;
  const dw = targetEl ? targetEl.offsetWidth : rect.width;
  const dh = targetEl ? targetEl.offsetHeight : rect.height;

  useLens(containerRef, dx, dw, isScrubbing);
  const dropletStyle = {
    height: dh > 0 ? `${dh}px` : undefined,
    top: dy,
    opacity: dw > 0 ? 1 : 0,
  };

  const dropletClassName = `lg-active-droplet${isScrubbing ? ' is-scrubbing' : ''}`;

  return {
    containerRef,
    setItemRef,
    measure,
    highlightedKey,
    isScrubbing,
    suppressNextClickRef,
    dropletStyle,
    dropletClassName,
    handlers: {
      onDragStart: event => event.preventDefault(),
      onPointerDown,
      onPointerMove,
      onPointerUp: endScrub,
      onPointerCancel: endScrub,
    },
  };
}

/**
 * Scroll-direction collapsible mobile Liquid Glass dock <-> circular Orb,
 * hardened against iOS Safari rubber-band bounce and browser chrome resize.
 */
export function useCollapsibleDock(resetKey) {
  const [isMinimized, setIsMinimized] = useState(false);
  const lastScrollYRef = useRef(0);
  const scrollAccumRef = useRef(0);
  const lastInnerHeightRef = useRef(typeof window !== 'undefined' ? window.innerHeight : 0);

  useEffect(() => {
    setIsMinimized(false);
  }, [resetKey]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const getMaxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    lastInnerHeightRef.current = window.innerHeight;
    lastScrollYRef.current = Math.max(0, Math.min(window.scrollY, getMaxScroll()));

    const onScroll = () => {
      const rawY = window.scrollY;
      const maxScroll = getMaxScroll();
      const clampedY = Math.max(0, Math.min(rawY, maxScroll));

      if (window.innerWidth >= 768) {
        setIsMinimized(false);
        lastInnerHeightRef.current = window.innerHeight;
        lastScrollYRef.current = clampedY;
        scrollAccumRef.current = 0;
        return;
      }

      if (Math.abs(window.innerHeight - lastInnerHeightRef.current) > 2) {
        lastInnerHeightRef.current = window.innerHeight;
        lastScrollYRef.current = clampedY;
        scrollAccumRef.current = 0;
        return;
      }

      const delta = clampedY - lastScrollYRef.current;
      lastScrollYRef.current = clampedY;

      if (clampedY <= 36) {
        scrollAccumRef.current = 0;
        setIsMinimized(false);
        return;
      }

      if (rawY > maxScroll || (delta < 0 && clampedY >= maxScroll - 20)) {
        scrollAccumRef.current = 0;
        return;
      }

      if ((delta > 0 && scrollAccumRef.current < 0) || (delta < 0 && scrollAccumRef.current > 0)) {
        scrollAccumRef.current = 0;
      }
      scrollAccumRef.current += delta;

      if (scrollAccumRef.current > 22 && clampedY > 52) {
        scrollAccumRef.current = 0;
        setIsMinimized(true);
      } else if (scrollAccumRef.current < -32 && clampedY < maxScroll - 20) {
        scrollAccumRef.current = 0;
        setIsMinimized(false);
      }
    };

    const onResize = () => {
      if (window.innerWidth >= 768) setIsMinimized(false);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return [isMinimized, setIsMinimized];
}
