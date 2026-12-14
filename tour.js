// Panduan interaktif per tahap. Menyorot bagian yang harus diketuk atau diisi; bisa dilewati kapan saja.
(() => {
  "use strict";
  const KEY = "rft.tour2";
  const $ = (s) => document.querySelector(s);
  const FORM = '.sheet[aria-label="Tambah tempat"] form > :nth-child(';
  const done = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
  const markDone = () => { try { localStorage.setItem(KEY, "1"); } catch { /* abaikan */ } };
  const sheetGone = () => !$(".sheet");

  const STEPS = [
    { title: "Selamat datang!", text: "Yuk, belajar menambah tempat lalu menyusun rencana per hari. Cuma satu menit, dan boleh dilewati kapan saja.", next: "Mulai" },
    { sel: ".nav .fab", mode: "click", title: "Tambah tempat", text: "Ketuk tombol + yang disorot untuk menambah tempat baru." },
    { sel: FORM + "1)", mode: "cond", cond: () => ($(FORM + "1) input") || {}).value?.trim().length >= 2, back: 1,
      title: "Nama tempat", text: "Tulis nama tempatnya, misalnya Soto Banjar Bang Amat. Lanjut aktif setelah terisi." },
    { sel: FORM + "2)", mode: "cond", cond: () => !!$(FORM + "2) .chip[aria-pressed=true]"), back: 1,
      title: "Wilayah", text: "Ketuk salah satu wilayah: Banjarmasin, Banjarbaru, Martapura, atau Lainnya." },
    { sel: FORM + "3)", mode: "cond", cond: () => !!$(FORM + "3) .chip[aria-pressed=true]"), back: 1,
      title: "Jenis tempat", text: "Pilih jenisnya: tempat makan, rekreasi, wisata religi, oleh-oleh, atau penginapan." },
    { sel: FORM + "4)", mode: "next", back: 1, title: "Kisaran biaya (boleh dikosongkan)",
      text: "Pilih perkiraan biaya per orang. Nanti dijumlah otomatis di rencana dan dibandingkan dengan anggaran." },
    { sel: FORM + "5)", mode: "next", back: 1, title: "Link Google Maps (boleh dikosongkan)",
      text: "Buka tempatnya di Google Maps, ketuk Bagikan, Salin link, lalu tempel di sini. Link ini juga yang menentukan posisi titik di peta." },
    { sel: FORM + "6)", mode: "next", back: 1, title: "Link TikTok (boleh dikosongkan)",
      text: "Punya video TikTok tempat ini? Salin tautannya dan tempel di sini. Videonya bisa diputar langsung di aplikasi." },
    { sel: FORM + "7)", mode: "next", back: 1, title: "Ceritanya (boleh dikosongkan)",
      text: "Tulis kenapa tempat ini seru: menu favorit, jam buka, atau hal lain." },
    { sel: FORM + "9)", mode: "cond", cond: sheetGone, auto: true, back: 1, title: "Simpan",
      text: "Ketuk Simpan tempat. Ini menyimpan tempat sungguhan, jadi isi dengan tempat yang memang mau direkomendasikan." },
    { sel: "#body .card:not(.skeleton)", mode: "click", missing: 13, title: "Tempatmu sudah masuk",
      text: "Tempat barumu muncul di daftar. Ketuk kartunya untuk melihat rincian." },
    { sel: ".sheet .dayrow", mode: "click", missing: 12, title: "Masukkan ke rencana",
      text: "Ketuk hari untuk tempat ini, misalnya Hari 1. Di sini juga kisaran biayanya bisa diubah." },
    { sel: ".sheet .close", mode: "click", missing: 13, title: "Tutup rincian", text: "Ketuk tanda X untuk menutup." },
    { sel: ".nav .n-plan", mode: "click", before: () => $(".sheet .close")?.click(), title: "Tab Rencana",
      text: "Semua rencana ada di tab Rencana. Ketuk untuk melihatnya." },
    { sel: ".budget", mode: "next", title: "Anggaran",
      text: "Ketuk Atur untuk mengisi jumlah hari, jumlah orang, dan anggaran. Perkiraan biaya terhitung otomatis dan ada penanda kalau melebihi." },
    { sel: ".daytabs", mode: "next", title: "Pilih hari", text: "Geser dan ketuk Hari 1, Hari 2, dan seterusnya untuk melihat jadwal tiap hari." },
    { sel: ".routemap", mode: "next", title: "Peta jalur", text: "Titik-titik bernomor menunjukkan urutan tempat. Ketuk satu titik untuk melihat namanya." },
    { sel: ".routebtn", mode: "next", title: "Rute di Google Maps", text: "Ketuk ini untuk membuka rute hari tersebut di Google Maps sungguhan." },
    { sel: ".stops", mode: "next", title: "Jam dan urutan kunjungan", text: "Ketuk Atur jam untuk mengisi jam mulai dan selesai. Tempat yang punya jam otomatis terurut menurut jam, dan peta ikut menyesuaikan. Yang belum punya jam bisa digeser dengan panah." },
    { sel: ".nav .n-share", mode: "next", title: "Bagikan ke keluarga",
      text: "Tombol Bagikan mengirim link aplikasi ini lewat WhatsApp atau aplikasi lain, supaya keluarga ikut menambah tempat." },
    { title: "Selesai!", text: "Kamu sudah siap. Ketuk tombol ? di kanan atas kapan saja untuk membuka panduan ini lagi.", next: "Selesai", last: true }
  ];

  let root, blocks, ring, card, i = -1, raf = 0, missingSince = 0, enteredAt = 0, advancing = false;

  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };

  function build() {
    root = el("div", "tour"); root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Panduan penggunaan");
    blocks = [0, 1, 2, 3].map(() => el("div", "tour-block")); ring = el("div", "tour-ring");
    card = el("div", "tour-card"); card.setAttribute("aria-live", "polite");
    root.append(...blocks, ring, card); document.body.append(root);
  }

  function fillCard(s) {
    card.replaceChildren();
    const top = el("div", "tour-top");
    top.append(el("small", "", `Langkah ${i + 1} dari ${STEPS.length}`));
    const bar = el("i", "tour-bar"); const fill = el("b"); fill.style.width = ((i + 1) / STEPS.length) * 100 + "%"; bar.append(fill); top.append(bar);
    const actions = el("div", "tour-actions");
    if (!s.last) { const skip = el("button", "tour-skip", "Lewati"); skip.type = "button"; skip.onclick = end; actions.append(skip); }
    if (s.mode === "click") actions.append(el("span", "tour-hint", "Ketuk bagian yang disorot"));
    else if (!s.auto) { const nx = el("button", "tour-next", s.next || "Lanjut"); nx.type = "button"; nx.onclick = () => go(i + 1); card.nx = nx; actions.append(nx); }
    else actions.append(el("span", "tour-hint", "Lanjut otomatis setelah disimpan"));
    card.append(top, el("h3", "", s.title), el("p", "", s.text), actions);
  }

  function show(n) {
    if (n >= STEPS.length) return end();
    i = n; advancing = false; missingSince = 0; enteredAt = performance.now();
    const s = STEPS[i]; s.before && s.before(); fillCard(s);
    if (s.mode === "cond" && card.nx) card.nx.disabled = true;
    setTimeout(() => { const t = s.sel && $(s.sel); t && t.scrollIntoView({ block: "center", behavior: "smooth" }); }, 120);
  }
  const go = (n) => { if (!advancing) { advancing = true; show(n); } };

  function frame() {
    raf = requestAnimationFrame(frame);
    const s = STEPS[i]; if (!s) return;
    const vw = innerWidth, vh = innerHeight; let r = null;
    if (s.sel) { const t = $(s.sel); if (t) { const b = t.getBoundingClientRect(); if (b.width > 0 && b.height > 0) r = b; } }
    if (s.sel && !r) {
      if (!missingSince) missingSince = performance.now();
      if (performance.now() - missingSince > 1800) return go(s.missing ?? s.back ?? i + 1);
    } else missingSince = 0;

    if (r) {
      const p = 6, x = Math.max(r.left - p, 0), y = Math.max(r.top - p, 0), x2 = Math.min(r.right + p, vw), y2 = Math.min(r.bottom + p, vh);
      const set = (b, l, t, w, hh) => { b.style.cssText = `left:${l}px;top:${t}px;width:${Math.max(w, 0)}px;height:${Math.max(hh, 0)}px`; };
      set(blocks[0], 0, 0, vw, y); set(blocks[1], 0, y2, vw, vh - y2); set(blocks[2], 0, y, x, y2 - y); set(blocks[3], x2, y, vw - x2, y2 - y);
      ring.style.cssText = `display:block;left:${x}px;top:${y}px;width:${x2 - x}px;height:${y2 - y}px`;
      const below = vh - y2 > y;
      card.style.cssText = below ? `top:${y2 + 14}px;bottom:auto` : `bottom:${vh - y + 14}px;top:auto`;
    } else {
      blocks[0].style.cssText = `left:0;top:0;width:${vw}px;height:${vh}px`; blocks.slice(1).forEach((b) => (b.style.cssText = "display:none"));
      ring.style.display = "none"; card.style.cssText = "top:50%;bottom:auto;transform:translateY(-50%)";
    }
    if (r) card.style.transform = "";
    if (s.mode === "cond") {
      const ok = !!s.cond();
      if (card.nx) card.nx.disabled = !ok;
      if (ok && s.auto && performance.now() - enteredAt > 500) go(i + 1);
    }
  }

  function onClick(e) {
    const s = STEPS[i]; if (!s || s.mode !== "click" || advancing) return;
    if (e.target.closest(s.sel)) { advancing = true; setTimeout(() => show(i + 1), 450); }
  }

  function end() {
    markDone(); cancelAnimationFrame(raf); document.removeEventListener("click", onClick, true);
    root && root.remove(); root = null; i = -1;
  }

  function start() {
    if (root) return;
    $(".sheet .close")?.click(); scrollTo({ top: 0 });
    build(); document.addEventListener("click", onClick, true); show(0); raf = requestAnimationFrame(frame);
  }
  window.Tour = { start, maybeStart() { if (!done() && !root && $(".home")) start(); } };
})();
