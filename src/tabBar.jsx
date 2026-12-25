import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from './router.jsx';

// The WebGL glass is a separate download, for phones only. If it fails to load, the bar keeps its CSS look.
const TabBarGlass = lazy(() => import('./glass/TabBarGlass.jsx').catch(() => ({ default: () => null })));
const phones = '(max-width: 767px)';

function useIsPhone() {
  const [isPhone, setIsPhone] = useState(() => window.matchMedia(phones).matches);
  useEffect(() => {
    const query = window.matchMedia(phones);
    const update = () => setIsPhone(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return isPhone;
}

/**
 * Bottom tab bar on phones. `items`: { key, label, Icon, href } for a page, or { key, label, Icon, onPress }.
 * `minimized`: folded into a round button that shows the current section; a tap unfolds it.
 */
export function TabBar({ label, items, activeKey, minimized, onExpand, expandLabel }) {
  const bar = useRef(null);
  const isPhone = useIsPhone();
  const index = Math.max(0, items.findIndex(item => item.key === activeKey));

  return <nav className={'mobile-tabs' + (minimized ? ' is-minimized' : '')} aria-label={label}
    onClickCapture={event => {
      if (!minimized) return;
      event.preventDefault();
      event.stopPropagation();
      onExpand();
    }}>
    <div ref={bar} className="tab-bar" data-glass-host="" style={{ '--tab': index, '--tabs': items.length }}>
      {isPhone && <Suspense fallback={null}><TabBarGlass hostRef={bar} index={index} collapsed={minimized} /></Suspense>}
      <span className="tab-pill" data-glass-highlight="" aria-hidden="true" />
      {items.map(({ key, href, label: name, Icon, onPress }) => {
        const isActive = key === activeKey;
        const shared = {
          'data-tab': key,
          'aria-current': isActive ? 'page' : undefined,
          'aria-label': minimized && isActive ? expandLabel : undefined,
          tabIndex: minimized && !isActive ? -1 : undefined
        };
        const content = <>
          <span className="tab-icon" aria-hidden="true"><Icon size={26} strokeWidth={1.8} /></span>
          <span className="tab-label">{name}</span>
        </>;
        return href
          ? <Link key={key} href={href} restore nav {...shared}>{content}</Link>
          : <button key={key} type="button" onClick={onPress} {...shared}>{content}</button>;
      })}
    </div>
  </nav>;
}
