/**
 * Pieni selainympäristö testeille: window, document, location, history ja fetch, joka vain kirjaa pyynnöt (ei verkkoa).
 */
export function browser({ url = "https://kauppa.boggo.app/", referrer = "", dataset = {}, navigator = {}, doNotTrack } = {}) {
  const sent = [];
  const logs = [];
  const listeners = {};
  const head = { children: [], appendChild: (el) => head.children.push(el) };
  const location = {};
  const go = (to) => {
    const u = new URL(to, location.href || url);
    Object.assign(location, { href: u.href, pathname: u.pathname, search: u.search, hostname: u.hostname, hash: u.hash });
  };
  go(url);
  const history = {
    pushState: (_s, _t, to) => go(to),
    replaceState: (_s, _t, to) => go(to),
  };
  const w = {
    location,
    history,
    navigator: { ...navigator },
    doNotTrack,
    console: { log: (...a) => logs.push(a) },
    addEventListener: (type, fn) => (listeners[type] = listeners[type] || []).push(fn),
    fetch: (to, init) => {
      sent.push({ to, init, body: JSON.parse(init.body) });
      return Promise.resolve({ status: 204 });
    },
    URL,
    URLSearchParams,
    JSON,
    String,
  };
  w.window = w;
  // Skriptitagi, jonka skripti näkee document.currentScriptinä (testi voi lisätä sen myös document.scripts-listaan).
  const tag = { src: "/_boggo/insights/script.js", dataset, getAttribute(n) { return this[n]; } };
  w.document = {
    referrer,
    currentScript: tag,
    head,
    scripts: [],
    createElement: (tag) => ({ tag, dataset: {}, getAttribute(n) { return this[n]; } }),
  };
  return {
    w,
    tag,
    sent,
    logs,
    head,
    navigate: (to) => w.history.pushState(null, "", to),
    replace: (to) => w.history.replaceState(null, "", to),
    back: (to) => {
      go(to);
      for (const fn of listeners.popstate || []) fn();
    },
  };
}
