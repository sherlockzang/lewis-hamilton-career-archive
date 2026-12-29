import { createContext, useContext, useEffect, useState } from 'react';

const RouteContext = createContext(null);
export const useRoute = () => useContext(RouteContext);
const listPaths = new Set(['/races', '/wins', '/circuits', '/seasons', '/lab']);
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function appPath(pathname) {
  const underBase = basePath && (pathname === basePath || pathname.startsWith(basePath + '/'));
  return (underBase ? pathname.slice(basePath.length) : pathname).replace(/\/+$/, '') || '/';
}

function siteUrl(href) {
  const url = new URL(href, location.href);
  const inSite = url.pathname === basePath || url.pathname.startsWith(basePath + '/');
  if (url.origin === location.origin && basePath && !inSite) url.pathname = basePath + url.pathname;
  return url;
}

const current = () => ({ path: appPath(location.pathname), search: location.search, hash: location.hash, origin: history.state?.archiveOrigin });

export function Router({ children }) {
  const [route, setRoute] = useState(current);
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const changed = () => {
      const saved = history.state?.archivePosition;
      setRestored(false);
      setRoute(current());
      if (saved) requestAnimationFrame(() => {
        const links = document.querySelectorAll('main a[href]');
        const link = saved.link && Array.from(links).find(item => item.getAttribute('href') === saved.link && item.getClientRects().length);
        (link || document.querySelector('main'))?.focus({ preventScroll: true });
        window.scrollTo(0, saved.scroll);
      });
    };
    addEventListener('popstate', changed);
    return () => removeEventListener('popstate', changed);
  }, []);
  useEffect(() => {
    if (!listPaths.has(route.path)) return;
    const params = new URLSearchParams(route.search);
    params.delete('lang');
    try { sessionStorage.setItem('lh-view:' + route.path, params.toString()); } catch {}
  }, [route]);

  function navigate(href, { replace = false, scroll = true, restore = false } = {}) {
    const target = siteUrl(href);
    const targetPath = appPath(target.pathname);
    const parameters = new URLSearchParams(target.search);
    const locale = new URLSearchParams(location.search).get('lang');
    let recovered = false;
    if (restore && listPaths.has(targetPath) && ![...parameters.keys()].some(key => key !== 'lang')) {
      try {
        const saved = new URLSearchParams(sessionStorage.getItem('lh-view:' + targetPath) || '');
        saved.forEach((value, key) => parameters.set(key, value));
        recovered = saved.size > 0;
      } catch {}
    }
    if (!parameters.has('lang') && locale) parameters.set('lang', locale);
    target.search = parameters.toString();
    if (target.href === location.href) return;
    const pathChanged = targetPath !== route.path;
    const prior = history.state || {};
    let origin = prior.archiveOrigin;
    if (!replace && pathChanged) {
      const focusedLink = document.activeElement?.closest('main a[href]');
      history.replaceState({
        ...prior, archivePosition: { scroll: window.scrollY, link: focusedLink?.getAttribute('href') }
      }, '');
      origin = { path: route.path, href: route.path + location.search + location.hash, steps: 1 };
    } else if (!replace && origin) {
      origin = { ...origin, steps: origin.steps + 1 };
    }
    history[replace ? 'replaceState' : 'pushState']({ archiveOrigin: origin }, '', target);
    setRestored(recovered);
    setRoute(current());
    if (target.hash && scroll) {
      requestAnimationFrame(() => document.getElementById(decodeURIComponent(target.hash.slice(1)))?.scrollIntoView());
    } else if (scroll && pathChanged) {
      window.scrollTo(0, 0);
      requestAnimationFrame(() => document.querySelector('main')?.focus({ preventScroll: true }));
    }
  }

  const params = new URLSearchParams(route.search);
  function hrefFor(href) {
    const url = siteUrl(href);
    if (!url.searchParams.has('lang') && params.has('lang')) url.searchParams.set('lang', params.get('lang'));
    return url.pathname + url.search + url.hash;
  }
  function setParams(changes, options = {}) {
    const next = new URLSearchParams(location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '' || value === undefined || (Array.isArray(value) && !value.length)) next.delete(key);
      else next.set(key, String(value));
    }
    navigate(route.path + '?' + next + route.hash, { scroll: false, ...options });
  }
  return <RouteContext.Provider value={{ ...route, params, navigate, setParams, restored, hrefFor }}>{children}</RouteContext.Provider>;
}

export function Link({ href, restore = false, nav, onClick, ...props }) {
  const { navigate, hrefFor } = useRoute();
  const actual = hrefFor(href);
  return <a href={actual} {...props} onClick={event => {
    onClick?.(event);
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || props.target === '_blank') return;
    event.preventDefault();
    navigate(actual, { restore });
  }} />;
}
