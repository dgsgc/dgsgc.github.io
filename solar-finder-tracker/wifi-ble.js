// First Wi-Fi set-up over Bluetooth, from a web page: Chrome on Android, or Chrome or Edge on a computer. The finder lists
// the networks it sees, you pick one and type its password, and it joins. No app, and the phone stays on its own Wi-Fi.
// Speaks Improv over Bluetooth (https://www.improv-wifi.com/ble/) with the firmware (0.9.8 or later). The password goes only
// to the finder, over an encrypted link: it's never sent to a website, stored or logged. MIT licence, no dependencies.
// The USB version is wifi-usb.js; the iPhone app does the same as this.
//
//   WifiBle(box, { name: "finder", onDone })
//     box      an empty element; the button, the list and the messages go in it
//     onDone   optional: ({ url, ssid }) after it joined
(() => {
  const id = n => "00467768-6228-2272-4663-27747826800" + n;
  const SERVICE = id(0), STATE = id(1), ERROR = id(2), RPC = id(3), RESULT = id(4);
  const CMD = { WIFI: 1, SCAN: 4 }, JOINED = 4, NO_JOIN = 3;
  const enc = new TextEncoder(), sleep = ms => new Promise(r => setTimeout(r, ms));
  const late = (p, ms, why) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(why)), ms); })]).finally(() => clearTimeout(t)); };
  const DROPPED = "The Bluetooth link dropped. Try again";

  function packet(cmd, data = []) {
    const b = [cmd, data.length, ...data];
    return new Uint8Array([...b, b.reduce((a, x) => a + x, 0) & 255]);
  }
  // { cmd, strings }, or null if it's cut short or damaged
  function parse(v) {
    const b = [...new Uint8Array(v.buffer, v.byteOffset, v.byteLength)], end = b.length - 1, out = [], dec = new TextDecoder();
    if (b.length < 3 || b.length !== b[1] + 3 || (b.slice(0, end).reduce((a, x) => a + x, 0) & 255) !== b[end]) return null;
    for (let i = 2; i < end; i += 1 + b[i]) { if (i + 1 + b[i] > end) return null; out.push(dec.decode(new Uint8Array(b.slice(i + 1, i + 1 + b[i])))); }
    return { cmd: b[0], strings: out };
  }

  class Finder {
    constructor(device) { this.device = device; this.got = []; this.wake = null; this.gone = false; this.off = () => { this.gone = true; this.ring(); }; }
    ring() { if (this.wake) { this.wake(); this.wake = null; } }
    async open() {
      this.device.addEventListener("gattserverdisconnected", this.off);
      const g = await late(this.device.gatt.connect(), 20000, "Couldn't connect to the finder. Move closer and try again");
      const s = await g.getPrimaryService(SERVICE);
      this.rpc = await s.getCharacteristic(RPC);
      this.result = await s.getCharacteristic(RESULT);
      const hear = async (c, f) => { c.addEventListener("characteristicvaluechanged", e => { f(e.target.value); this.ring(); }); await c.startNotifications(); };
      await hear(this.result, v => { const r = parse(v); if (r) this.got.push(r); else this.cut = true; });
      await hear(await s.getCharacteristic(ERROR), v => { if (v.getUint8(0)) this.got.push({ error: v.getUint8(0) }); });
      await hear(await s.getCharacteristic(STATE), v => { if (v.getUint8(0) === JOINED) this.got.push({ joined: true }); });
    }
    // The first question makes the phone ask to pair. Some phones fail that write while they ask, so it's sent again.
    async send(cmd, data) {
      this.got = []; this.cut = false;
      for (let k = 0; ; k++) {
        try { await late(this.rpc.writeValueWithResponse(packet(cmd, data)), 45000, "They didn't pair"); return; }
        catch (e) {
          if (this.gone) throw new Error(DROPPED);
          if (k === 4 || e.message === "They didn't pair") throw new Error("They didn't pair. Try again, then press Pair when you're asked");
          await sleep(2000);
          if (this.gone) throw new Error(DROPPED);
        }
      }
    }
    // The next answer `want` accepts, or null after `ms`
    async next(want, ms) {
      const end = Date.now() + ms;
      for (;;) {
        while (this.got.length) { const p = this.got.shift(); if (want(p)) return p; }
        if (this.gone) throw new Error(DROPPED);
        const left = end - Date.now(); if (left <= 0) return null;
        await Promise.race([new Promise(r => { this.wake = r; }), sleep(left)]);
      }
    }
    async scan() {
      const nets = new Map(); await this.send(CMD.SCAN);
      for (;;) {
        const p = await this.next(p => p.error || p.cmd === CMD.SCAN, 45000);
        if (!p) { if (nets.size || this.cut) break; throw new Error("The finder didn't answer. Switch it off and on, then try again"); }
        if (p.error) throw new Error("The finder couldn't look for networks. Is it busy? Try again in a moment");
        const [ssid, rssi, lock] = p.strings;
        if (ssid === undefined) break;
        if (!nets.has(ssid) || nets.get(ssid).rssi < +rssi) nets.set(ssid, { ssid, rssi: +rssi, lock: lock !== "NO" });
      }
      return [...nets.values()].sort((a, b) => b.rssi - a.rssi);
    }
    // Its address once it has joined, "" if it joined but the address didn't arrive, or null if it couldn't
    async join(ssid, pass) {
      const s = [...enc.encode(ssid)], w = [...enc.encode(pass)];
      await this.send(CMD.WIFI, [s.length, ...s, w.length, ...w]);
      let p = await this.next(p => p.error || p.joined || p.cmd === CMD.WIFI, 60000);
      if (!p) throw new Error("The finder didn't answer. Switch it off and on, then try again");
      if (p.error) { if (p.error === NO_JOIN) return null; throw new Error("The finder is busy. Try again in a moment"); }
      if (p.joined) {  // the address comes just after; a short link cuts it off, but it can still be read
        const r = await this.next(p => p.cmd === CMD.WIFI, 2000).catch(() => null);
        p = r || await this.result.readValue().then(parse).catch(() => null);
      }
      return p && p.cmd === CMD.WIFI && /^http:\/\/[\d.]+$/.test(p.strings[0] || "") ? p.strings[0] : "";
    }
    close() { this.device.removeEventListener("gattserverdisconnected", this.off); try { this.device.gatt.disconnect(); } catch (e) {} }
  }

  function el(tag, props = {}, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }
  const CSS = ".wble{margin-top:8px;max-width:420px}.wble label{display:block;margin:10px 0 4px;font-size:14px}" +
    ".wble .ibtn{font:inherit;font-weight:600;min-height:48px;padding:8px 20px;border:0;border-radius:6px;background:var(--accent,#f2802e);color:#1a0c02;cursor:pointer}.wble .ibtn:disabled{opacity:.5;cursor:default}.wble .ibtn.quiet{background:none;border:1px solid var(--line,#2a3038);color:inherit}.wble a.ibtn{display:inline-flex;align-items:center;text-decoration:none}" +
    ".wble :focus-visible{outline:2px solid var(--link,#7cb8ff);outline-offset:2px}" +
    ".wble select,.wble input[type=text],.wble input[type=password]{width:100%;box-sizing:border-box;font:inherit;font-size:16px;min-height:48px;padding:8px 10px;border-radius:6px;border:1px solid var(--line,#2a3038);background:var(--bg,#0f1216);color:var(--text,#e6e9ee)}" +
    ".wble .wshow{display:flex;align-items:center;gap:8px;min-height:44px;margin:4px 0 8px}.wble .wshow input{width:20px;height:20px}.wble .wmsg{margin:10px 0}.wble .wmsg:empty{margin:0}.wble .wmsg.bad{color:var(--alert,#ef6a62)}.wble .wmsg.ok{color:var(--ok,#4fb06d)}.wble .wbtns{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.wble [hidden]{display:none!important}";

  window.WifiBle = function (box, o = {}) {
    if (!document.getElementById("wble-css")) document.head.append(el("style", { id: "wble-css", textContent: CSS }));
    const name = o.name || "finder", ble = navigator.bluetooth; let link = null, last = null;
    const start = el("button", { type: "button", className: "ibtn", textContent: "Find my " + name });
    const msg = el("p", { className: "wmsg" }), form = el("div");
    msg.setAttribute("role", "status");
    box.classList.add("wble"); box.replaceChildren(start, msg, form);
    const say = (t, kind = "") => { msg.textContent = t; msg.className = "wmsg " + kind; };
    const end = () => { const l = link; link = null; if (l) l.close(); };
    const why = e => ((e && e.message || String(e)).replace(/\.$/, "") + ".");
    if (!ble || !ble.requestDevice) {
      start.hidden = true;
      say(/iPhone|iPad/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1
        ? "iPhones and iPads can't use Bluetooth from a web page. Use one of the other ways below."
        : "This browser can't use Bluetooth. Open this page in Chrome on an Android phone, or in Chrome or Edge on a computer.", "bad");
      return { close: end };
    }

    start.addEventListener("click", async () => {
      start.disabled = true; form.replaceChildren(); end();
      try {
        if (!last) {
          if (ble.getAvailability && !await ble.getAvailability()) { say("Bluetooth is off, or this browser isn't allowed to use it. Turn it on, then try again.", "bad"); return; }
          say("Choose SFT Finder in the list, then press Pair.");
          try { last = await ble.requestDevice({ filters: [{ services: [SERVICE] }] }); }
          catch (e) {
            say(e.name === "NotFoundError" ? "No " + name + " chosen. If it wasn't in the list, see below."
              : "The browser wouldn't open its Bluetooth list. Check it's allowed to find nearby devices in the phone's settings.", "bad");
            return;
          }
        }
        say("Connecting. If you're asked to pair, press Pair…");
        const f = link = new Finder(last);
        await f.open();
        say("Looking for Wi-Fi networks, about 10 seconds. If you're asked to pair, press Pair…");
        show(await f.scan());
        start.textContent = "Search again"; start.classList.add("quiet");
      } catch (e) { end(); last = null; start.textContent = "Try again"; start.classList.remove("quiet"); say(why(e.name === "NetworkError" || e.name === "NotFoundError" ? new Error("Couldn't connect to the " + name + ". Move closer and try again") : e), "bad"); }
      finally { start.disabled = false; }
    });

    function show(nets) {
      const other = "\u0000other";
      const pick = el("select", { id: "wble-net" }, ...nets.map(n => el("option", { value: n.ssid, textContent: n.ssid + "  (" + (n.rssi > -60 ? "strong" : n.rssi > -72 ? "good" : "weak") + (n.lock ? "" : ", no password") + ")" })), el("option", { value: other, textContent: "Another network…" }));
      const typed = el("input", { type: "text", id: "wble-name", maxLength: 32, autocomplete: "off", spellcheck: false }); typed.setAttribute("autocapitalize", "off");
      const pass = el("input", { type: "password", id: "wble-pass", maxLength: 63, autocomplete: "off" }); pass.setAttribute("autocapitalize", "off");
      const see = el("input", { type: "checkbox" }); see.addEventListener("change", () => { pass.type = see.checked ? "text" : "password"; });
      const nameRow = el("div", {}, el("label", { htmlFor: "wble-name", textContent: "Wi-Fi name, exactly as it's written (capitals matter)" }), typed);
      const passRow = el("div", {}, el("label", { htmlFor: "wble-pass", textContent: "Wi-Fi password" }), pass, el("label", { className: "wshow" }, see, "Show the password"));
      const go = el("button", { type: "submit", className: "ibtn", textContent: "Join" });
      const f = el("form", {}, el("label", { htmlFor: "wble-net", textContent: "Wi-Fi network" }), pick, nameRow, passRow, el("div", { className: "wbtns" }, go));
      const sync = () => { const n = nets.find(x => x.ssid === pick.value); nameRow.hidden = pick.value !== other; passRow.hidden = !!n && !n.lock; };
      pick.addEventListener("change", sync); sync();
      say(nets.length ? "Pick the network your ASIAIR or mount is on. 5 GHz-only networks aren't listed: the " + name + " can't use them." : "The " + name + " can't see any networks here. You can still type a name.");
      f.addEventListener("submit", async e => {
        e.preventDefault();
        const n = nets.find(x => x.ssid === pick.value), ssid = n ? n.ssid : typed.value, pw = passRow.hidden ? "" : pass.value;
        if (!ssid || enc.encode(ssid).length > 32) { say("Type the network's name (32 characters at most).", "bad"); return; }
        if (n && n.lock || pw) if (enc.encode(pw).length < 8 || enc.encode(pw).length > 63) { say("A Wi-Fi password has 8 to 63 characters.", "bad"); return; }
        go.disabled = start.disabled = true; say("Joining " + ssid + ", up to 40 seconds…");
        try {
          const at = await link.join(ssid, pw);
          if (at === null) {
            say(n ? "It couldn't join " + ssid + ". Check the password and try again."
                  : "It couldn't join " + ssid + " from here. If " + ssid + " is in range, check the name and password and try again. If it isn't, that's fine: they're saved, and the " + name + " joins it where it is.", "bad");
            go.disabled = false; return;
          }
          pass.value = ""; last = null; end();
          const url = at || "http://sft.local";
          say("Done. Your " + name + " is on " + ssid + ".", "ok");
          form.replaceChildren(el("p", { textContent: "Put this phone or computer on " + ssid + " too, then open the " + name + "'s page and bookmark it." }),
            el("div", { className: "wbtns" }, el("a", { className: "ibtn", href: url, textContent: "Open the " + name + "'s page" })), el("p", { className: "small", textContent: url.slice(7) }));
          start.hidden = true;
          if (o.onDone) o.onDone({ url, ssid });
        } catch (err) { end(); last = null; form.replaceChildren(); start.textContent = "Try again"; start.classList.remove("quiet"); say(why(err), "bad"); }
        finally { start.disabled = false; }
      });
      form.replaceChildren(f); (nets.length ? pick : typed).focus();
    }
    return { close: end };
  };
})();
