(() => {
  "use strict";
  const REGIONS = ["Banjarmasin", "Banjarbaru", "Martapura", "Lainnya"];
  const CATS = ["Tempat Makan", "Rekreasi", "Wisata Religi", "Oleh-oleh", "Penginapan", "Lainnya"];
  const COST = [
    { l: "Belum tahu", lo: 0, hi: 0 }, { l: "Gratis", lo: 0, hi: 0 }, { l: "Di bawah 50 rb", lo: 0, hi: 50000 },
    { l: "50 - 150 rb", lo: 50000, hi: 150000 }, { l: "150 - 300 rb", lo: 150000, hi: 300000 },
    { l: "300 - 600 rb", lo: 300000, hi: 600000 }, { l: "Di atas 600 rb", lo: 600000, hi: 1000000 }
  ];
  const REGION_POS = { Banjarmasin: [-3.3194, 114.5908], Banjarbaru: [-3.4425, 114.833], Martapura: [-3.4143, 114.847], Lainnya: [-3.38, 114.72] };
  const API = (window.RFT_API_URL || "").trim();
  const DEMO = !API;
  const app = document.getElementById("app");
  const sheetRoot = document.getElementById("sheet-root");

  const store = {
    get(k, d) { try { const v = localStorage.getItem("rft." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("rft." + k, JSON.stringify(v)); } catch { /* penyimpanan penuh atau diblokir */ } },
    del(k) { try { localStorage.removeItem("rft." + k); } catch { /* abaikan */ } }
  };

  const state = { name: store.get("name", ""), code: String(window.RFT_KEY || "x"), loading: false, places: store.get("cache", []), region: "", cat: "", q: "", tab: "home", day: 1, trip: store.get("trip", { hari: 3, orang: 1, anggaran: 0 }) };

  // Pembuat elemen. Teks dari pengguna selalu lewat textContent, tidak pernah lewat innerHTML.
  function h(tag, props = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "art") el.innerHTML = v; // hanya untuk SVG bawaan dari art.js
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k in el && k !== "list" && k !== "form") el[k] = v;
      else el.setAttribute(k, v);
    }
    el.append(...kids.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return el;
  }

  const pic = (src, cls) => h("img", { src, className: cls || "", alt: "", draggable: false });

  let toastTimer;
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
  }

  /* ---------- Tautan ---------- */
  function pickUrl(text) {
    const m = String(text || "").match(/https?:\/\/[^\s<>"']+/i);
    return m ? m[0].replace(/^http:/i, "https:") : String(text || "").trim();
  }
  function safeUrl(raw, kind) {
    let u;
    try { u = new URL(raw); } catch { return ""; }
    if (u.protocol !== "https:" || u.username || u.password || u.port) return "";
    const host = u.hostname, path = u.pathname;
    if (kind === "tiktok") return ["tiktok.com", "www.tiktok.com", "m.tiktok.com", "vt.tiktok.com", "vm.tiktok.com"].includes(host) ? u.href : "";
    const ok = host === "maps.app.goo.gl" || host === "maps.google.com" || host === "share.google" ||
      (host === "goo.gl" && path.startsWith("/maps")) ||
      (["google.com", "www.google.com", "google.co.id", "www.google.co.id"].includes(host) && path.startsWith("/maps"));
    return ok ? u.href : "";
  }
  const tiktokId = (url) => (String(url).match(/\/(?:video|photo)\/(\d{8,25})/) || [])[1] || "";

  /* ---------- Data ---------- */
  const SAMPLE = [
    { id: "c1", name: "Pasar Terapung Lok Baintan", region: "Martapura", cat: "Rekreasi", note: "Ini contoh isian. Datang pagi sekali.", by: "Contoh", maps: "", tiktok: "", picked: true, hari: 1, biaya: 1, urut: 1 },
    { id: "c2", name: "Masjid Sultan Suriansyah", region: "Banjarmasin", cat: "Wisata Religi", note: "Ini contoh isian.", by: "Contoh", maps: "", tiktok: "", picked: false, hari: 0, biaya: 2 }
  ];

  async function call(action, data = {}) {
    if (DEMO) return demoCall(action, data);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 30000);
    let json;
    try {
      // text/plain supaya tidak ada preflight CORS; kode dikirim di badan permintaan, bukan di URL.
      const res = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, code: state.code, ...data }), signal: ctrl.signal, credentials: "omit" });
      json = await res.json();
    } catch {
      throw new Error("Belum tersambung. Cek internet lalu coba lagi.");
    } finally { clearTimeout(timer); }
    if (!json.ok) { const e = new Error(json.error || "Gagal menyimpan."); e.auth = json.auth === false; throw e; }
    if (json.trip) { state.trip = json.trip; store.set("trip", json.trip); }
    return json.places;
  }
  function demoCall(action, data) {
    let list = store.get("demo", SAMPLE);
    if (action === "add" && !list.some((p) => p.id === data.place.id)) list = [{ ...data.place, picked: false, hari: 0 }, ...list];
    if (action === "plan") list = list.map((p) => (p.id === data.id ? { ...p, hari: data.day, picked: data.day > 0, urut: Date.now() % 1e9 } : p));
    if (action === "order") list = list.map((p) => (data.ids.includes(p.id) ? { ...p, urut: data.ids.indexOf(p.id) + 1 } : p));
    if (action === "cost") list = list.map((p) => (p.id === data.id ? { ...p, biaya: data.cost } : p));
    if (action === "time") list = list.map((p) => (p.id === data.id ? { ...p, mulai: data.start, selesai: data.end } : p));
    if (action === "trip") { state.trip = data.trip; store.set("trip", data.trip); }
    if (action === "delete") list = list.filter((p) => p.id !== data.id);
    store.set("demo", list);
    return Promise.resolve(list);
  }
  // Simpan instan: tampilan langsung berubah, pengiriman ke Sheet berjalan berurutan di belakang layar.
  let pending = 0, chain = Promise.resolve(), failed = false;
  const savingEl = h("div", { className: "saving", role: "status" }, "Menyimpan...");
  document.body.append(savingEl);
  function mutate(apply, action, data) {
    apply(); setPlaces(state.places); renderBody();
    pending++; savingEl.classList.add("show");
    chain = chain.then(() => call(action, data)).then((list) => {
      pending--;
      if (!pending) { setPlaces(list); renderBody(); if (failed) { failed = false; refresh(false); } }
    }).catch((e) => {
      pending--; failed = true;
      toast(e.auth ? "Kunci aplikasi tidak cocok. Hubungi Rizky." : e.message || "Belum tersimpan. Coba lagi.");
      if (!pending) { failed = false; refresh(false); }
    }).finally(() => { if (!pending) savingEl.classList.remove("show"); });
    return chain;
  }
  const located = new Set();
  let locChain = Promise.resolve();
  function locateMissing() { // titik peta dicari di belakang layar, satu per satu
    if (DEMO) return;
    state.places.filter((p) => p.hari > 0 && p.maps && p.lat == null && !located.has(p.id)).forEach((p) => {
      located.add(p.id);
      locChain = locChain.then(() => call("locate", { id: p.id })).then((l) => { if (!pending) { setPlaces(l); renderBody(); } }).catch(() => {});
    });
  }
  function setPlaces(list) { state.places = Array.isArray(list) ? list : []; store.set("cache", state.places); }

  async function refresh(loud) {
    if (pending) return;
    const btn = document.getElementById("refresh");
    if (btn) btn.classList.add("spin");
    try {
      state.loading = true;
      const list = await call("list");
      if (!state.name || pending) return;
      setPlaces(list);
      renderBody();
      if (loud) toast("Daftar sudah terbaru");
    } catch (e) {
      if (loud || e.auth) toast(e.auth ? "Kunci aplikasi tidak cocok. Hubungi Rizky." : e.message);
    } finally { state.loading = false; if (btn) btn.classList.remove("spin"); }
  }

  /* ---------- Sambutan, nama, keluar ---------- */
  function welcome() {
    closeSheet(true);
    const scene = h("div", { className: "scene", "aria-hidden": "true" },
      h("span", { className: "blob" }), pic("sun.png", "s-sun"), pic("cloud.png", "s-cloud1"), pic("cloud.png", "s-cloud2"),
      pic("mosque.png", "s-mosque"), pic("park.png", "s-park"), h("span", { className: "pond" }), pic("canoe.png", "s-boat"),
      pic("blossom.png", "s-flower"), pic("luggage.png", "s-bag"), pic("sparkles.png", "s-spark"));
    app.replaceChildren(h("section", { className: "welcome" },
      h("div", { className: "brand" }, pic("logo.svg", "logo"), h("span", {}, "Rizky Family Trip")),
      scene,
      h("div", { className: "intro" },
        h("h1", {}, "Yuk, liburan bareng!"),
        h("p", {}, "Bagikan tempat seru di Banjarmasin, Banjarbaru, dan Martapura."),
        h("button", { className: "btn primary wide", onclick: askName }, "Ayo mulai"))));
  }

  function askName() {
    const name = h("input", { id: "n", maxLength: 24, autocomplete: "given-name", value: state.name, placeholder: "Contoh: Adik" });
    const err = h("p", { className: "err", role: "alert" });
    const enter = () => {
      const v = name.value.trim();
      if (!v) { err.textContent = "Isi nama panggilannya dulu ya."; return; }
      state.name = v; store.set("name", v); closeSheet(true); state.tab = "home"; home(); refresh(false);
    };
    openSheet("Kenalan dulu, yuk", h("form", { className: "form", novalidate: "", onsubmit: (e) => { e.preventDefault(); enter(); } },
      h("p", { className: "lead" }, "Nama ini muncul di tempat yang kamu rekomendasikan."),
      h("label", {}, "Nama panggilan", name), err,
      h("button", { className: "btn primary wide", type: "submit" }, "Masuk")));
  }

  function logout() {
    state.name = ""; state.places = []; store.del("name"); store.del("cache");
    state.region = ""; state.cat = ""; state.q = ""; state.tab = "home";
    welcome();
  }

  function askLogout() {
    openSheet("Keluar dari aplikasi?",
      h("p", { className: "lead" }, "Daftar tempat tetap aman. Kamu tinggal isi nama lagi untuk masuk."),
      h("div", { className: "actions" },
        h("button", { className: "btn primary wide", onclick: () => logout() }, "Ya, keluar"),
        h("button", { className: "btn wide", onclick: () => closeSheet() }, "Batal")));
  }

  /* ---------- Beranda ---------- */
  function home() {
    const search = h("input", { type: "search", placeholder: "Cari tempat atau nama", "aria-label": "Cari tempat", value: state.q, oninput: (e) => { state.q = e.target.value; renderBody(); } });
    const hour = new Date().getHours();
    const greet = hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam";
    app.replaceChildren(h("div", { className: "bg", "aria-hidden": "true" }), h("section", { className: "home" },
      h("div", { className: "head" },
        pic("logo.svg", "avatar"),
        h("div", { className: "hi" }, h("span", {}, greet), h("strong", {}, state.name)),
        h("button", { className: "iconbtn", "aria-label": "Buka panduan", art: ART.icons.help, onclick: () => window.Tour && Tour.start() }),
        h("button", { className: "iconbtn", id: "refresh", "aria-label": "Muat ulang daftar", art: ART.icons.refresh, onclick: () => refresh(true) })),
      h("div", { className: "hero-card" },
        h("div", { className: "hero-text" }, h("small", {}, "Rencana liburan"), h("b", {}, "Kalimantan Selatan"),
          h("div", { className: "stats", id: "stats" })),
        pic("luggage.png", "b-bag"), pic("canoe.png", "b-boat"), pic("sun.png", "b-sun"), pic("sparkles.png", "b-spark")),
      h("div", { className: "search" }, search, h("span", { art: ART.icons.search })),
      DEMO && h("p", { className: "demo" }, "Mode contoh: data masih tersimpan di HP ini saja."),
      h("div", { id: "body" })), nav());
    renderBody();
    setTimeout(() => window.Tour && Tour.maybeStart(), 800);
  }

  function nav() {
    const item = (key, label, ico, fn) => h("button", { className: "n-" + key, "data-tab": key, "aria-label": label, "aria-current": state.tab === key ? "page" : "false", onclick: fn }, h("span", { art: ico }), h("em", {}, label));
    const go = (tab) => () => { state.tab = tab; document.querySelectorAll(".nav button[data-tab]").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === tab ? "page" : "false")); renderBody(); scrollTo({ top: 0, behavior: "smooth" }); };
    return h("nav", { className: "nav" },
      item("home", "Beranda", ART.icons.home, go("home")),
      item("plan", "Rencana", ART.icons.heart, go("plan")),
      h("button", { className: "fab", "aria-label": "Tambah tempat", art: ART.icons.plus, onclick: () => addForm() }),
      item("share", "Bagikan", ART.icons.share, share),
      item("out", "Keluar", ART.icons.logout, askLogout));
  }

  function renderStats() {
    const stats = document.getElementById("stats");
    const picked = state.places.filter((p) => p.hari > 0).length;
    if (stats) stats.replaceChildren(h("span", {}, h("b", {}, String(state.places.length)), " tempat"), h("span", {}, h("b", {}, String(picked)), " rencana"));
  }

  function renderBody() {
    const body = document.getElementById("body");
    if (!body) return;
    const plan = state.tab === "plan";
    const homeEl = document.querySelector(".home"); if (homeEl) homeEl.classList.toggle("plan-mode", plan);
    if (plan) { renderStats(); return planView(body); }
    const q = state.q.trim().toLowerCase();
    const list = state.places.filter((p) => (!state.region || p.region === state.region) && (!state.cat || p.cat === state.cat) &&
      (!q || [p.name, p.note, p.by, p.region, p.cat].join(" ").toLowerCase().includes(q)));
    renderStats();
    const scrolls = [...body.querySelectorAll(".regions,.chips")].map((e) => e.scrollLeft);

    const regions = h("div", { className: "regions" }, REGIONS.map((r) => {
      const n = state.places.filter((p) => p.region === r).length;
      return h("button", { className: "region " + (ART.tones[r] || "butter"), "aria-pressed": String(state.region === r), onclick: () => { state.region = state.region === r ? "" : r; renderBody(); } },
        pic(ART.regions[r]), h("b", {}, r), h("small", {}, n ? n + " tempat" : "Belum ada"));
    }));
    const chips = h("div", { className: "chips" }, ["", ...CATS].map((c) =>
      h("button", { className: "chip", "aria-pressed": String(state.cat === c), onclick: () => { state.cat = c; renderBody(); } }, pic(c ? ART.cats[c] : "sparkles.png"), c || "Semua")));

    const cards = h("div", { className: "list" });
    if (state.loading && !state.places.length) {
      for (let i = 0; i < 3; i++) cards.append(h("div", { className: "card skeleton", "aria-hidden": "true" }, h("span", { className: "thumb" }), h("span", { className: "info" }, h("i", {}), h("i", { className: "short" }))));
    }
    list.forEach((p, i) => {
      const card = h("button", { className: "card", onclick: () => detail(p.id) },
        h("span", { className: "thumb " + (ART.tones[p.cat] || "butter") }, pic(ART.cats[p.cat] || "pin.png")),
        h("span", { className: "info" },
          h("small", { className: "kind" }, p.cat),
          h("h3", {}, p.name),
          h("span", { className: "tags" }, h("small", { className: "tag " + (ART.tones[p.region] || "butter") }, p.region), p.biaya > 0 && h("small", {}, COST[p.biaya].l), h("small", {}, "oleh " + p.by))),
        p.hari > 0 && h("span", { className: "fav", title: "Masuk Hari " + p.hari, art: `<svg viewBox="0 0 24 24"><path d="${ART.heartShape}"/></svg>` }));
      card.style.animationDelay = Math.min(i, 8) * 55 + "ms";
      cards.append(card);
    });
    if (!list.length && !(state.loading && !state.places.length)) {
      const filtered = q || state.region || state.cat;
      cards.append(h("div", { className: "empty" }, pic("map.png"),
        h("p", {}, filtered ? "Belum ada tempat yang cocok dengan pilihan ini." : "Belum ada rekomendasi. Jadilah yang pertama."),
        h("button", { className: "btn primary small", onclick: () => addForm() }, "Tambah tempat")));
    }
    body.replaceChildren(h("h2", {}, "Mau ke mana?"), regions, h("h2", {}, "Cari apa?"), chips,
      h("h2", {}, "Rekomendasi", list.length ? h("span", { className: "count" }, String(list.length)) : null), cards);
    body.querySelectorAll(".regions,.chips").forEach((e, i) => { e.scrollLeft = scrolls[i] || 0; });
  }

  /* ---------- Rencana per hari ---------- */
  const rp = (n) => n >= 1e6 ? "Rp " + (n / 1e6).toFixed(1).replace(".", ",").replace(/,0$/, "") + " jt" : n === 0 ? "Rp 0" : "Rp " + Math.round(n / 1000) + " rb";
  const daysCount = () => Math.max(state.trip.hari, ...state.places.map((p) => p.hari || 0));
  // Tempat yang punya jam diurutkan menurut jam mulai, lalu yang belum punya jam menurut urutan manual.
  const dayStops = (d) => state.places.filter((p) => p.hari === d).sort((a, b) =>
    (a.mulai ? 0 : 1) - (b.mulai ? 0 : 1) || (a.mulai && b.mulai && a.mulai !== b.mulai ? (a.mulai < b.mulai ? -1 : 1) : 0) || (a.urut || 0) - (b.urut || 0));
  const dot = (t) => String(t).replace(":", ".");
  const clock = (p) => !p.mulai ? "" : dot(p.mulai) + (p.selesai ? " - " + dot(p.selesai) : "");
  function sumCost(list) {
    const o = state.trip.orang || 1;
    return list.reduce((t, p) => { const c = COST[p.biaya || 0]; t.lo += c.lo * o; t.hi += c.hi * o; if (!p.biaya) t.unknown++; return t; }, { lo: 0, hi: 0, unknown: 0 });
  }
  function pos(p) {
    if (typeof p.lat === "number" && typeof p.lng === "number") return { lat: p.lat, lng: p.lng, exact: true };
    let x = 0; for (const c of String(p.id)) x = (x * 31 + c.charCodeAt(0)) >>> 0;
    const [la, ln] = REGION_POS[p.region] || REGION_POS.Lainnya;
    return { lat: la + ((x % 1000) / 1000 - 0.5) * 0.03, lng: ln + (((x >>> 10) % 1000) / 1000 - 0.5) * 0.03, exact: false };
  }
  const km = (a, b) => { const r = Math.PI / 180, dl = (b.lat - a.lat) * r, dg = (b.lng - a.lng) * r; const q = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dg / 2) ** 2; return 12742 * Math.asin(Math.sqrt(q)); };
  const routeUrl = (stops) => {
    const q = (p) => { const c = pos(p); return c.exact ? c.lat + "," + c.lng : p.name + " " + (p.region === "Lainnya" ? "Kalimantan Selatan" : p.region); };
    if (stops.length === 1) return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q(stops[0]));
    const s = stops.slice(0, 11);
    return "https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=" + encodeURIComponent(q(s[0])) + "&destination=" + encodeURIComponent(q(s[s.length - 1])) +
      (s.length > 2 ? "&waypoints=" + encodeURIComponent(s.slice(1, -1).map(q).join("|")) : "");
  };

  function routeMap(stops) {
    const W = 340, H = 210, PAD = 40;
    const pts = stops.map(pos);
    const lats = pts.map((p) => p.lat), lngs = pts.map((p) => p.lng);
    const cLat = (Math.min(...lats) + Math.max(...lats)) / 2, cLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
    const kx = Math.cos(cLat * Math.PI / 180);
    const hu = Math.max(Math.max(...lats) - Math.min(...lats), 0.04), wu = Math.max((Math.max(...lngs) - Math.min(...lngs)) * kx, 0.04);
    const sc = Math.min((W - 2 * PAD) / wu, (H - 2 * PAD) / hu);
    const xy = pts.map((p) => [W / 2 + (p.lng - cLng) * kx * sc, H / 2 - (p.lat - cLat) * sc]);
    for (let k = 0; k < 6; k++) for (let i = 0; i < xy.length; i++) for (let j = i + 1; j < xy.length; j++) {
      const dx = xy[j][0] - xy[i][0], dy = xy[j][1] - xy[i][1], dist = Math.hypot(dx, dy);
      if (dist < 30) { const ux = dist ? dx / dist : 1, uy = dist ? dy / dist : 0, m = (30 - dist) / 2; xy[i][0] -= ux * m; xy[i][1] -= uy * m; xy[j][0] += ux * m; xy[j][1] += uy * m; }
    }
    const f = (n) => n.toFixed(1);
    let d = `M${f(xy[0][0])} ${f(xy[0][1])}`;
    for (let i = 1; i < xy.length; i++) {
      const [ax, ay] = xy[i - 1], [bx, by] = xy[i], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, off = Math.min(26, len * 0.2) * (i % 2 ? 1 : -1);
      d += ` Q${f((ax + bx) / 2 - dy / len * off)} ${f((ay + by) / 2 + dx / len * off)} ${f(bx)} ${f(by)}`;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pins = xy.map(([x, y], i) => `<g transform="translate(${f(x)} ${f(y)})"><g class="pin${i === 0 ? " on" : ""}" data-i="${i}" style="animation-delay:${900 + i * 260}ms" tabindex="0" role="button"><circle class="halo" r="19"/><circle r="13" fill="${i === xy.length - 1 && xy.length > 1 ? "#EE86AE" : "#7C60D6"}"/><text y="4.6" text-anchor="middle">${i + 1}</text></g></g>`).join("");
    const dot = !still && xy.length > 1 ? `<circle r="6" fill="#fff" stroke="#EE86AE" stroke-width="3" opacity="0"><set attributeName="opacity" to="1" begin="1.6s"/><animateMotion dur="${Math.max(5, xy.length * 2.5)}s" begin="1.6s" repeatCount="indefinite" path="${d}"/></circle>` : "";
    const svg = `<svg viewBox="0 0 ${W} ${H}" class="${still ? "still" : ""}" role="img" aria-label="Peta jalur hari ini"><defs><pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#D8CDF2"/></pattern><mask id="rv"><path d="${d}" fill="none" stroke="#fff" stroke-width="12" pathLength="1" class="rv"/></mask></defs>
<rect width="${W}" height="${H}" fill="#F4EFFF"/><rect width="${W}" height="${H}" fill="url(#dots)"/>
<path d="M-10 168 C50 132 92 200 170 160 S290 120 350 152" fill="none" stroke="#D3E8FA" stroke-width="30" stroke-linecap="round"/>
<path d="M232 -10 C216 30 262 52 244 92 S270 140 300 150" fill="none" stroke="#D3E8FA" stroke-width="12" stroke-linecap="round"/>
<ellipse cx="62" cy="52" rx="58" ry="30" fill="#E3F6EC"/><ellipse cx="292" cy="186" rx="50" ry="22" fill="#E3F6EC"/><ellipse cx="170" cy="24" rx="44" ry="16" fill="#FFF0D6"/>
${xy.length > 1 ? `<g mask="url(#rv)"><path d="${d}" class="route" fill="none" stroke="#8C70E0" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="0.1 9"/></g>` : ""}${pins}${dot}</svg>`;

    const label = h("div", { className: "maplabel", "aria-live": "polite" });
    const wrap = h("div", { className: "routemap" }, h("div", { className: "mapsvg", art: svg }), label);
    const select = (i) => {
      wrap.querySelectorAll(".pin").forEach((g) => g.classList.toggle("on", Number(g.dataset.i) === i));
      const p = stops[i]; const c = COST[p.biaya || 0];
      label.replaceChildren(h("b", {}, String(i + 1)), h("span", {}, p.name), p.mulai ? h("small", {}, clock(p)) : p.biaya > 0 ? h("small", {}, c.l) : null);
    };
    wrap.querySelectorAll(".pin").forEach((g) => {
      const i = Number(g.dataset.i);
      g.setAttribute("aria-label", `Titik ${i + 1}: ${stops[i].name}`);
      g.addEventListener("click", () => select(i));
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(i); } });
    });
    select(0);
    return wrap;
  }

  function moveStop(day, idx, dir) {
    const stops = dayStops(day), j = idx + dir;
    if (j < 0 || j >= stops.length || stops[idx].mulai || stops[j].mulai) return;
    [stops[idx], stops[j]] = [stops[j], stops[idx]];
    mutate(() => { stops.forEach((p, i) => { p.urut = i + 1; }); }, "order", { ids: stops.map((p) => p.id) });
  }

  function planView(body) {
    const t = state.trip, n = daysCount();
    if (state.day > n || state.day < 1) state.day = 1;
    const planned = state.places.filter((p) => p.hari > 0), tot = sumCost(planned);

    let note, level = "";
    if (!planned.length) note = "Masukkan tempat ke rencana, lalu isi kisaran biayanya.";
    else if (!tot.hi) note = tot.unknown ? "Isi kisaran biaya di tempat yang masuk rencana." : "Semua tempat gratis.";
    else {
      note = `Perkiraan ${rp(tot.lo)} sampai ${rp(tot.hi)} untuk ${t.orang} orang.`;
      if (t.anggaran) { level = tot.hi <= t.anggaran ? "ok" : tot.lo > t.anggaran ? "over" : "warn"; note += level === "ok" ? " Masih aman." : level === "over" ? " Melebihi anggaran." : " Bisa melebihi anggaran."; }
      if (tot.unknown) note += ` ${tot.unknown} tempat belum ada kisaran.`;
    }
    const pct = t.anggaran ? Math.min(100, Math.round(((tot.lo + tot.hi) / 2 / t.anggaran) * 100)) : 0;
    const budget = h("div", { className: "budget " + level },
      h("div", { className: "b-top" }, h("div", {}, h("small", {}, `Anggaran trip, ${n} hari`), h("b", {}, t.anggaran ? rp(t.anggaran) : "Belum diisi")),
        h("button", { className: "btn small", onclick: tripSheet }, "Atur")),
      t.anggaran ? h("div", { className: "bar", "aria-hidden": "true" }, h("i", { style: `width:${pct}%` })) : null,
      h("p", { className: "b-note" }, note));

    const tabs = h("div", { className: "chips daytabs", role: "tablist" }, Array.from({ length: n }, (_, i) => i + 1).map((d) =>
      h("button", { className: "chip daychip", role: "tab", "aria-pressed": String(state.day === d), onclick: () => { state.day = d; renderBody(); } }, "Hari " + d,
        dayStops(d).length ? h("small", {}, String(dayStops(d).length)) : null)));

    const stops = dayStops(state.day);
    const parts = [budget, tabs];
    if (!stops.length) {
      parts.push(h("div", { className: "empty" }, pic("map.png"), h("p", {}, `Hari ${state.day} masih kosong. Buka sebuah tempat di Beranda, lalu pilih Hari ${state.day} di bagian Masukkan ke rencana.`)));
    } else {
      const c = sumCost(stops), pts = stops.map(pos), exact = pts.every((x) => x.exact);
      let dist = 0; for (let i = 1; i < pts.length; i++) dist += km(pts[i - 1], pts[i]);
      const timed = stops.filter((x) => x.mulai);
      const span = timed.length ? dot(timed[0].mulai) + " - " + dot(timed.map((x) => x.selesai || x.mulai).sort().pop()) : "";
      parts.push(routeMap(stops));
      if (!exact) parts.push(h("p", { className: "mapnote" }, "Titik tanpa link Google Maps ditaruh di perkiraan wilayahnya."));
      parts.push(h("a", { className: "btn sky wide routebtn", href: routeUrl(stops), target: "_blank", rel: "noopener noreferrer" }, stops.length > 1 ? "Buka rute di Google Maps" : "Buka di Google Maps"));
      parts.push(h("p", { className: "daysum" }, `${stops.length} tempat`, exact && stops.length > 1 ? ` · sekitar ${Math.max(1, Math.round(dist))} km garis lurus` : "", c.hi ? ` · ${rp(c.lo)} sampai ${rp(c.hi)}` : "", span ? ` · jam ${span}` : ""));
      parts.push(h("ol", { className: "stops" }, stops.map((p, i) => {
        const prev = stops[i - 1], clash = !!(prev && prev.selesai && p.mulai && p.mulai < prev.selesai);
        const arrow = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
        return h("li", { className: "stop" },
          h("b", { className: "no" }, String(i + 1)),
          h("div", { className: "s-body" },
            h("button", { className: "s-main", onclick: () => detail(p.id) }, h("strong", {}, p.name), h("small", {}, p.region + (p.biaya ? " \u00b7 " + COST[p.biaya].l : ""))),
            h("button", { className: "timechip" + (p.mulai ? " set" : "") + (clash ? " clash" : ""), "aria-label": (p.mulai ? "Ubah jam " : "Atur jam ") + p.name, onclick: () => timeSheet(p) },
              p.mulai ? clock(p) + (clash ? " (bentrok)" : "") : "Atur jam")),
          h("span", { className: "mv" },
            h("button", { "aria-label": "Naikkan " + p.name, disabled: i === 0 || !!p.mulai || !!prev.mulai, onclick: () => moveStop(state.day, i, -1), art: arrow("M6 15l6-6 6 6") }),
            h("button", { "aria-label": "Turunkan " + p.name, disabled: i === stops.length - 1 || !!p.mulai, onclick: () => moveStop(state.day, i, 1), art: arrow("M6 9l6 6 6-6") })));
      })));
    }
    const sc = body.querySelector(".daytabs");
    body.replaceChildren(h("h2", {}, "Rencana perjalanan"), ...parts);
    locateMissing();
    const nt = body.querySelector(".daytabs"); if (nt && sc) nt.scrollLeft = sc.scrollLeft;
  }

  function timeSheet(p) {
    const from = h("input", { type: "time", value: p.mulai || "", "aria-label": "Jam mulai" });
    const to = h("input", { type: "time", value: p.selesai || "", "aria-label": "Jam selesai" });
    const err = h("p", { className: "err", role: "alert" });
    const save = (a, b) => {
      mutate(() => { p.mulai = a; p.selesai = b; }, "time", { id: p.id, start: a, end: b });
      closeSheet(); toast(a ? "Jam tersimpan" : "Jam dihapus");
    };
    openSheet("Jam kunjungan", h("form", { className: "form", novalidate: "", onsubmit: (e) => {
      e.preventDefault(); err.textContent = "";
      if (!from.value && !to.value) { err.textContent = "Isi jam mulai dulu."; return; }
      if (!from.value) { err.textContent = "Jam mulai belum diisi."; return; }
      if (to.value && to.value < from.value) { err.textContent = "Jam selesai harus setelah jam mulai."; return; }
      save(from.value, to.value);
    } },
      h("p", { className: "lead" }, p.name + ". Urutan di hari ini otomatis mengikuti jam mulai."),
      h("label", {}, "Mulai jam", from), h("label", {}, "Selesai jam", h("span", { className: "hint" }, "Boleh dikosongkan"), to), err,
      h("button", { className: "btn primary wide", type: "submit" }, "Simpan jam"),
      p.mulai && h("button", { className: "btn wide", type: "button", onclick: () => save("", "") }, "Hapus jam")));
  }

  function tripSheet() {
    const t = state.trip;
    const num = (v, ph) => h("input", { inputMode: "numeric", maxLength: 10, value: v ? String(v) : "", placeholder: ph });
    const days = num(t.hari, "3"), people = num(t.orang, "1"), money = num(t.anggaran, "Contoh: 2000000");
    const err = h("p", { className: "err", role: "alert" });
    const btn = h("button", { className: "btn primary wide", type: "submit" }, "Simpan");
    openSheet("Atur trip", h("form", { className: "form", novalidate: "", onsubmit: async (e) => {
      e.preventDefault(); err.textContent = "";
      const d = parseInt(days.value, 10), o = parseInt(people.value, 10), m = parseInt(money.value.replace(/\D/g, "") || "0", 10);
      if (!(d >= 1 && d <= 7)) { err.textContent = "Jumlah hari antara 1 sampai 7."; return; }
      if (!(o >= 1 && o <= 50)) { err.textContent = "Jumlah orang antara 1 sampai 50."; return; }
      const trip = { hari: d, orang: o, anggaran: m };
      mutate(() => { state.trip = trip; store.set("trip", trip); }, "trip", { trip }); closeSheet(); toast("Tersimpan");
    } },
      h("label", {}, "Berapa hari", days), h("label", {}, "Berapa orang", people),
      h("label", {}, "Anggaran total (Rp)", h("span", { className: "hint" }, "Boleh dikosongkan"), money), err, btn));
  }

  /* ---------- Lembar bawah ---------- */
  let lastFocus;
  function openSheet(title, ...content) {
    if (!sheetRoot.firstChild) lastFocus = document.activeElement;
    const sheet = h("div", { className: "sheet", role: "dialog", "aria-modal": "true", "aria-label": title, tabIndex: -1 }, h("span", { className: "grab" }),
      h("header", {}, h("h2", {}, title), h("button", { className: "close", type: "button", "aria-label": "Tutup", onclick: () => closeSheet() }, "×")), content);
    sheetRoot.replaceChildren(h("div", { className: "backdrop", onclick: (e) => { if (e.target === e.currentTarget && !sheet.querySelector("form")) closeSheet(); } }, sheet));
    document.body.style.overflow = "hidden";
    sheet.focus({ preventScroll: true });
  }
  function closeSheet(silent) {
    sheetRoot.replaceChildren(); document.body.style.overflow = "";
    if (!silent && lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  }
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });

  /* ---------- Tambah ---------- */
  function addForm() {
    const pick = { region: state.region, cat: state.cat, biaya: 0 };
    const chooser = (key, options) => {
      const wrap = h("div", { className: "picks" });
      options.forEach((o) => wrap.append(h("button", { type: "button", className: "chip", "aria-pressed": String(pick[key] === o), onclick: (e) => {
        pick[key] = o; wrap.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === e.currentTarget)));
      } }, key === "cat" && pic(ART.cats[o]), o)));
      return wrap;
    };
    const costs = h("div", { className: "picks" });
    for (let i = 1; i < COST.length; i++) costs.append(h("button", { type: "button", className: "chip small", "aria-pressed": "false", onclick: (e) => {
      pick.biaya = pick.biaya === i ? 0 : i; costs.querySelectorAll(".chip").forEach((c, k) => c.setAttribute("aria-pressed", String(k + 1 === pick.biaya)));
    } }, COST[i].l));
    const name = h("input", { maxLength: 80, placeholder: "Nama tempatnya" });
    const maps = h("input", { maxLength: 600, inputMode: "url", placeholder: "Tempel link di sini" });
    const tiktok = h("input", { maxLength: 600, inputMode: "url", placeholder: "Tempel link di sini" });
    const note = h("textarea", { maxLength: 400, placeholder: "Menu enak, jam buka, kisaran harga..." });
    const err = h("p", { className: "err", role: "alert" });
    const btn = h("button", { className: "btn primary wide", type: "submit" }, "Simpan tempat");
    const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

    openSheet("Tambah tempat", h("form", { className: "form", novalidate: "", onsubmit: async (ev) => {
      ev.preventDefault(); err.textContent = "";
      const m = maps.value.trim() ? safeUrl(pickUrl(maps.value), "maps") : "";
      const t = tiktok.value.trim() ? safeUrl(pickUrl(tiktok.value), "tiktok") : "";
      if (!name.value.trim()) err.textContent = "Nama tempat belum diisi.";
      else if (!pick.region) err.textContent = "Pilih wilayahnya dulu.";
      else if (!pick.cat) err.textContent = "Pilih jenis tempatnya dulu.";
      else if (maps.value.trim() && !m) err.textContent = "Link Maps tidak dikenali. Di Google Maps, pilih Bagikan lalu Salin link.";
      else if (tiktok.value.trim() && !t) err.textContent = "Link TikTok tidak dikenali. Di TikTok, pilih Bagikan lalu Salin tautan.";
      if (err.textContent) return;
      btn.disabled = true; btn.textContent = "Menyimpan...";
      try {
        setPlaces(await call("add", { place: { id, name: name.value.trim(), region: pick.region, cat: pick.cat, maps: m, tiktok: t, note: note.value.trim(), by: state.name, biaya: pick.biaya } }));
        closeSheet(); state.region = ""; state.cat = ""; state.q = ""; state.tab = "home"; home(); hearts(); toast("Tempat tersimpan");
      } catch (e) {
        if (e.auth) { toast("Kunci aplikasi tidak cocok. Hubungi Rizky."); return; }
        err.textContent = e.message; btn.disabled = false; btn.textContent = "Simpan tempat";
      }
    } },
      h("label", {}, "Nama tempat", name),
      h("div", { className: "group" }, "Wilayah", chooser("region", REGIONS)),
      h("div", { className: "group" }, "Jenis tempat", chooser("cat", CATS)),
      h("div", { className: "group" }, "Kisaran biaya per orang", h("span", { className: "hint" }, "Boleh dikosongkan"), costs),
      h("label", {}, "Link Google Maps", h("span", { className: "hint" }, "Boleh dikosongkan"), maps),
      h("label", {}, "Link TikTok", h("span", { className: "hint" }, "Boleh dikosongkan"), tiktok),
      h("label", {}, "Kenapa seru ke sini?", note),
      err, btn));
  }

  function hearts() {
    for (let i = 0; i < 12; i++) {
      const el = h("span", { art: `<svg class="float" viewBox="0 0 24 24"><path d="${ART.heartShape}"/></svg>` }).firstChild;
      el.style.left = 8 + Math.random() * 84 + "vw"; el.style.bottom = 60 + Math.random() * 80 + "px"; el.style.animationDelay = Math.random() * 0.4 + "s";
      document.body.append(el); setTimeout(() => el.remove(), 1900);
    }
  }

  /* ---------- Rincian ---------- */
  function detail(id) {
    const p = state.places.find((x) => x.id === id);
    if (!p) return;
    const maps = p.maps && safeUrl(p.maps, "maps");
    const tt = p.tiktok && safeUrl(p.tiktok, "tiktok");
    const search = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.name + " " + (p.region === "Lainnya" ? "Kalimantan Selatan" : p.region));
    const link = (href, cls, text) => h("a", { className: cls, href, target: "_blank", rel: "noopener noreferrer" }, text);
    openSheet(p.name,
      h("div", { className: "hero " + (ART.tones[p.cat] || "butter") }, pic(ART.cats[p.cat] || "pin.png"), pic("sparkles.png", "h-spark")),
      h("p", { className: "meta" }, `${p.cat} di ${p.region}, rekomendasi dari ${p.by}`),
      p.note && h("p", { className: "note" }, p.note),
      h("div", { className: "group costrow" }, "Kisaran biaya per orang", h("div", { className: "picks" },
        COST.map((c, i) => i > 0 && h("button", { type: "button", className: "chip small", "aria-pressed": String(p.biaya === i),
          onclick: () => { const v = p.biaya === i ? 0 : i; mutate(() => { p.biaya = v; }, "cost", { id: p.id, cost: v }); detail(p.id); } }, c.l)))),
      tt && tiktokBox(tt),
      h("div", { className: "group dayrow" }, "Masukkan ke rencana", h("div", { className: "picks" },
        Array.from({ length: Math.max(state.trip.hari, p.hari || 0) }, (_, i) => i + 1).map((d) =>
          h("button", { type: "button", className: "chip small", "aria-pressed": String(p.hari === d),
            onclick: () => {
              const was = p.hari;
              mutate(() => { p.hari = d; p.picked = true; if (was !== d) p.urut = Math.floor(Date.now() / 1000); }, "plan", { id: p.id, day: d });
              state.day = d; detail(p.id); if (was !== d) { hearts(); toast("Masuk Hari " + d); } locateMissing();
            } }, "Hari " + d)))),
      h("div", { className: "actions" },
        link(maps || search, "btn sky wide", maps ? "Buka di Google Maps" : "Cari di Google Maps"),
        tt && link(tt, "btn wide", "Buka di TikTok"),
        p.hari > 0 && h("button", { className: "btn wide", onclick: () => { mutate(() => { p.hari = 0; p.picked = false; p.mulai = ""; p.selesai = ""; }, "plan", { id: p.id, day: 0 }); detail(p.id); toast("Keluar dari rencana"); } }, "Keluarkan dari rencana")),
      h("button", { className: "danger", onclick: (e) => {
        const b = e.currentTarget;
        if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Ketuk sekali lagi untuk menghapus"; return; }
        change(b, "delete", { id: p.id }, () => { closeSheet(); toast("Tempat dihapus"); });
      } }, "Hapus tempat ini"));
  }

  async function change(btn, action, data, done) {
    btn.disabled = true;
    try { setPlaces(await call(action, data)); renderBody(); done(); }
    catch (e) { if (e.auth) { toast("Kunci aplikasi tidak cocok. Hubungi Rizky."); return; } toast(e.message); btn.disabled = false; }
  }

  // Video TikTok baru dimuat setelah diketuk, jadi hemat kuota.
  function tiktokBox(url) {
    const vid = tiktokId(url);
    if (!vid) return null;
    const box = h("button", { className: "tt", type: "button", onclick: () => {
      box.replaceWith(h("iframe", { className: "player", src: "https://www.tiktok.com/player/v1/" + vid, title: "Video TikTok", allow: "autoplay; encrypted-media; fullscreen", sandbox: "allow-scripts allow-same-origin allow-popups" }));
    } }, h("span", {}, h("i", { art: ART.icons.play }), "Putar video TikTok"));
    fetch("https://www.tiktok.com/oembed?url=" + encodeURIComponent(url), { credentials: "omit" })
      .then((r) => r.json())
      .then((d) => { if (/^https:\/\//.test(d.thumbnail_url || "")) { const img = h("img", { src: d.thumbnail_url, alt: "", onerror: () => img.remove() }); box.prepend(img); } })
      .catch(() => { /* tanpa sampul tetap bisa diputar */ });
    return box;
  }

  async function share() {
    const url = location.origin + location.pathname;
    const text = "Bantu kasih rekomendasi tempat seru buat Rizky Family Trip ya. Buka link ini, isi nama, langsung bisa tambah.";
    try {
      if (navigator.share) await navigator.share({ title: "Rizky Family Trip", text, url });
      else { await navigator.clipboard.writeText(text + " " + url); toast("Link disalin"); }
    } catch (e) { if (e.name !== "AbortError") toast("Salin alamat web ini dari bilah browser."); }
  }

  if (state.name) { state.tab = "home"; home(); refresh(false); } else welcome();
  document.addEventListener("visibilitychange", () => { if (!document.hidden && state.name && !sheetRoot.firstChild) refresh(false); });
  setInterval(() => { if (!document.hidden && state.name && !DEMO && !sheetRoot.firstChild && document.activeElement.type !== "search") refresh(false); }, 60000);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
