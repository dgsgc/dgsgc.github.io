// Tabs: shows one card at a time, starting with this visitor's own system. A link to a card opens its tab.
(() => {
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
  const os = /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && touch) ? "ios" : /Android/.test(ua) ? "android" : /Windows/.test(ua) ? "win" : /Macintosh/.test(ua) ? "mac" : /Linux|X11/.test(ua) ? "linux" : "";
  const byId = {};
  document.querySelectorAll("[data-tabs]").forEach((box, n) => {
    const cards = [...box.children], list = document.createElement("div");
    list.className = "tablist"; list.setAttribute("role", "tablist"); list.setAttribute("aria-label", box.dataset.tabs);
    const show = (i, focus) => cards.forEach((c, k) => {
      const b = list.children[k], on = k === i;
      c.hidden = !on; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    cards.forEach((c, i) => {
      const b = document.createElement("button");
      c.id = c.id || "tabs" + n + "-" + i; b.id = "tab-" + c.id; b.type = "button";
      if (c.dataset.icon) b.innerHTML = '<svg aria-hidden="true"><use href="#' + c.dataset.icon + '"/></svg>';
      b.append(c.dataset.tab);
      b.setAttribute("role", "tab"); b.setAttribute("aria-controls", c.id);
      c.setAttribute("role", "tabpanel"); c.setAttribute("aria-labelledby", b.id);
      b.addEventListener("click", () => show(i));
      b.addEventListener("keydown", e => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: cards.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); show((to + cards.length) % cards.length, true);
      });
      list.append(b); byId[c.id] = () => { show(i); list.scrollIntoView({ block: "center" }); };
    });
    box.before(list); box.classList.add("tabbed");
    show(Math.max(0, cards.findIndex(c => (c.dataset.os || "").split(" ").includes(os))));
  });
  const go = h => { const f = byId[h.slice(1)]; if (f) f(); return !!f; };
  if (location.hash) addEventListener("load", () => go(location.hash));
  addEventListener("hashchange", () => go(location.hash));
  document.querySelectorAll('a[href^="#"]').forEach(a => { if (byId[a.hash.slice(1)]) a.addEventListener("click", e => { e.preventDefault(); history.replaceState(null, "", a.hash); go(a.hash); }); });
})();
