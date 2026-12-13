// Feedback form under Questions on every project page (shared; see design/README.md).
// Posts to the interest-form Worker (kind=feedback), which emails the owner. Nothing is public.
(() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  document.querySelectorAll("form.fbform").forEach(f => {
    const out = f.querySelector(".fbout"), btn = f.querySelector("button[type=submit]");
    const say = (kind, title, text) => {
      const icon = kind === "ok" ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : '<path d="M12 7v6M12 16.5v.5"/><circle cx="12" cy="12" r="9.5"/>';
      out.innerHTML = '<div class="fbmsg ' + kind + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icon + '</svg><div><b>' + esc(title) + '</b>' + esc(text) + '</div></div>';
    };
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const d = new FormData(f), email = String(d.get("email") || "").trim();
      if (!String(d.get("name") || "").trim() || !String(d.get("message") || "").trim()) { say("warn", "Nearly there", "Please fill in your name and your message."); return; }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say("warn", "Nearly there", "That email address doesn't look right."); return; }
      btn.disabled = true; btn.textContent = "Sending…"; out.innerHTML = "";
      try {
        const r = await fetch(f.action, { method: "POST", body: d, headers: { Accept: "application/json" } });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.ok) {
          f.querySelectorAll(".fbrow, label, button").forEach(el => el.hidden = true);
          say("ok", "Thanks, that's sent", email ? "I'll reply by email if I have questions." : "Thanks for taking the time.");
          return;
        }
        say("warn", "That didn't go through", r.status === 422 && j.message ? j.message : "Please try again in a minute.");
      } catch (err) {
        say("warn", "That didn't go through", "Check your connection, then try again.");
      }
      btn.disabled = false; btn.textContent = "Send feedback";
    });
  });
})();
