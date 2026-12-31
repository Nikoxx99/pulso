// Pulso tracker. No cookies, no storage, nothing that identifies the visitor.
((d, w, l, n) => {
  const s = d.currentScript;
  const url = new URL("/b", s.src).href;
  const off = n.webdriver || (!s.hasAttribute("data-local") && !/\./.test(l.hostname)) || !/^http/.test(l.protocol);
  let path, ref = d.referrer, sent;
  const send = (k, name, props) => {
    if (off) return;
    // Only campaign parameters leave the page; the rest of the address stays here.
    const q = [...new URLSearchParams(l.search)].filter(([x]) => /^(utm_(source|medium|campaign)|ref)$/.test(x));
    n.sendBeacon(url, JSON.stringify({ k, h: l.hostname, u: path, q: "" + new URLSearchParams(q), r: ref, w: w.innerWidth, n: name || "", p: props ? JSON.stringify(props) : "" }));
  };
  const view = () => {
    if (path === l.pathname) return;
    path = l.pathname;
    sent = 0;
    send("v");
    ref = "";
  };
  // Calls made before this file loaded wait in pulso.q.
  const early = w.pulso?.q || [];
  w.pulso = (name, props) => { if (path) send("e", "" + name, props); else early.push([name, props]); };
  const start = () => {
    view();
    for (const a of early) w.pulso(...a);
    for (const m of ["pushState", "replaceState"]) {
      const f = history[m];
      history[m] = function () { f.apply(this, arguments); view(); };
    }
    w.addEventListener("popstate", view);
    w.addEventListener("pageshow", (e) => { if (e.persisted) { path = 0; view(); } });
    d.addEventListener("visibilitychange", () => { if (d.hidden && !sent) { sent = 1; send("l"); } });
    d.addEventListener("click", (e) => {
      const t = e.target.closest?.("[data-pulso]");
      if (t) w.pulso(t.getAttribute("data-pulso"));
    });
  };
  if (d.prerendering) d.addEventListener("prerenderingchange", start, { once: true });
  else start();
})(document, window, location, navigator);
