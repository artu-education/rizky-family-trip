(() => {
  "use strict";
  const REGIONS = ["Banjarmasin", "Banjarbaru", "Martapura", "Lainnya"];
  const CATS = ["Tempat Makan", "Rekreasi", "Wisata Religi", "Oleh-oleh", "Penginapan", "Lainnya"];
  const API = (window.RFT_API_URL || "").trim();
  const DEMO = !API;
  const app = document.getElementById("app");
  const sheetRoot = document.getElementById("sheet-root");

  const store = {
    get(k, d) { try { const v = localStorage.getItem("rft." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("rft." + k, JSON.stringify(v)); } catch { /* penyimpanan penuh atau diblokir */ } },
    del(k) { try { localStorage.removeItem("rft." + k); } catch { /* abaikan */ } }
  };

  const state = { name: store.get("name", ""), code: String(window.RFT_KEY || "x"), loading: false, places: store.get("cache", []), region: "", cat: "", q: "", tab: "home" };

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
    { id: "c1", name: "Pasar Terapung Lok Baintan", region: "Martapura", cat: "Rekreasi", note: "Ini contoh isian. Datang pagi sekali.", by: "Contoh", maps: "", tiktok: "", picked: true },
    { id: "c2", name: "Masjid Sultan Suriansyah", region: "Banjarmasin", cat: "Wisata Religi", note: "Ini contoh isian.", by: "Contoh", maps: "", tiktok: "", picked: false }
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
    return json.places;
  }
  function demoCall(action, data) {
    let list = store.get("demo", SAMPLE);
    if (action === "add" && !list.some((p) => p.id === data.place.id)) list = [{ ...data.place, picked: false }, ...list];
    if (action === "pick") list = list.map((p) => (p.id === data.id ? { ...p, picked: data.picked } : p));
    if (action === "delete") list = list.filter((p) => p.id !== data.id);
    store.set("demo", list);
    return Promise.resolve(list);
  }
  function setPlaces(list) { state.places = Array.isArray(list) ? list : []; store.set("cache", state.places); }

  async function refresh(loud) {
    const btn = document.getElementById("refresh");
    if (btn) btn.classList.add("spin");
    try {
      state.loading = true;
      const list = await call("list");
      if (!state.name) return;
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

  function renderBody() {
    const body = document.getElementById("body");
    if (!body) return;
    const plan = state.tab === "plan";
    const q = state.q.trim().toLowerCase();
    const list = state.places.filter((p) => (!plan || p.picked) && (!state.region || p.region === state.region) && (!state.cat || p.cat === state.cat) &&
      (!q || [p.name, p.note, p.by, p.region, p.cat].join(" ").toLowerCase().includes(q)));
    const picked = state.places.filter((p) => p.picked).length;
    const stats = document.getElementById("stats");
    if (stats) stats.replaceChildren(h("span", {}, h("b", {}, String(state.places.length)), " tempat"), h("span", {}, h("b", {}, String(picked)), " rencana"));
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
          h("span", { className: "tags" }, h("small", { className: "tag " + (ART.tones[p.region] || "butter") }, p.region), h("small", {}, "oleh " + p.by))),
        p.picked && h("span", { className: "fav", title: "Masuk rencana", art: `<svg viewBox="0 0 24 24"><path d="${ART.heartShape}"/></svg>` }));
      card.style.animationDelay = Math.min(i, 8) * 55 + "ms";
      cards.append(card);
    });
    if (!list.length && !(state.loading && !state.places.length)) {
      const filtered = q || state.region || state.cat;
      cards.append(h("div", { className: "empty" }, pic(plan ? "heart.png" : "map.png"),
        h("p", {}, filtered ? "Belum ada tempat yang cocok dengan pilihan ini." : plan ? "Rencana masih kosong. Buka sebuah tempat lalu pilih Masukkan ke rencana." : "Belum ada rekomendasi. Jadilah yang pertama."),
        !plan && h("button", { className: "btn primary small", onclick: () => addForm() }, "Tambah tempat")));
    }
    body.replaceChildren(h("h2", {}, "Mau ke mana?"), regions, h("h2", {}, "Cari apa?"), chips,
      h("h2", {}, plan ? "Masuk rencana" : "Rekomendasi", list.length ? h("span", { className: "count" }, String(list.length)) : null), cards);
    body.querySelectorAll(".regions,.chips").forEach((e, i) => { e.scrollLeft = scrolls[i] || 0; });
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
    const pick = { region: state.region, cat: state.cat };
    const chooser = (key, options) => {
      const wrap = h("div", { className: "picks" });
      options.forEach((o) => wrap.append(h("button", { type: "button", className: "chip", "aria-pressed": String(pick[key] === o), onclick: (e) => {
        pick[key] = o; wrap.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === e.currentTarget)));
      } }, key === "cat" && pic(ART.cats[o]), o)));
      return wrap;
    };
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
        setPlaces(await call("add", { place: { id, name: name.value.trim(), region: pick.region, cat: pick.cat, maps: m, tiktok: t, note: note.value.trim(), by: state.name } }));
        closeSheet(); state.region = ""; state.cat = ""; state.q = ""; state.tab = "home"; home(); hearts(); toast("Tempat tersimpan");
      } catch (e) {
        if (e.auth) { toast("Kunci aplikasi tidak cocok. Hubungi Rizky."); return; }
        err.textContent = e.message; btn.disabled = false; btn.textContent = "Simpan tempat";
      }
    } },
      h("label", {}, "Nama tempat", name),
      h("div", { className: "group" }, "Wilayah", chooser("region", REGIONS)),
      h("div", { className: "group" }, "Jenis tempat", chooser("cat", CATS)),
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
      tt && tiktokBox(tt),
      h("div", { className: "actions" },
        link(maps || search, "btn sky wide", maps ? "Buka di Google Maps" : "Cari di Google Maps"),
        tt && link(tt, "btn wide", "Buka di TikTok"),
        h("button", { className: "btn primary wide", onclick: (e) => change(e.currentTarget, "pick", { id: p.id, picked: !p.picked }, () => { detail(p.id); if (!p.picked) { hearts(); toast("Masuk rencana"); } }) },
          p.picked ? "Keluarkan dari rencana" : "Masukkan ke rencana")),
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
