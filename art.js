// Semua ilustrasi digambar sendiri (SVG), jadi ringan, tajam, dan tetap tampil saat offline.
(() => {
  const B = "#5C3A32", O = "#E89B62", T = "#5DB5AC", S = "#B2D3C2", C = "#FBEBDD", P = "#FFF6EE";
  const svg = (vb, body) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${body}</svg>`;
  const line = `stroke="${B}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const wave = (y, color, cls) => {
    let d = `M-80 ${y}`;
    for (let x = -80; x < 520; x += 80) d += `q20 -9 40 0t40 0`;
    return `<g class="${cls}"><path d="${d}V300H-80Z" fill="${color}"/></g>`;
  };
  const cloud = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="cloud"><path d="M0 18q-2-12 11-12 4-12 18-7 12-5 15 8 13-1 11 11z" fill="#fff" ${line}/></g></g>`;
  const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${O}" ${line}/><circle class="sun" cx="${x}" cy="${y}" r="${r + 8}" fill="none" stroke="${O}" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>`;

  // Keluarga naik jukung di sungai, dengan rumah Banjar di tepinya.
  const river = svg("0 0 400 250", `
    <rect width="400" height="250" fill="${P}"/>
    ${sun(338, 52, 22)}${cloud(34, 28)}${cloud(176, 46, .75)}
    <path d="M0 150q60-34 130-6t140-14 130 8v60H0z" fill="${S}"/>
    <g ${line}>
      <path d="M42 150v22M62 150v22M92 150v22M112 150v22" fill="none"/>
      <rect x="36" y="114" width="82" height="38" fill="${C}"/>
      <path d="M30 116l18-16h58l18 16z" fill="${O}"/>
      <path d="M56 100l21-46 21 46z" fill="${B}"/>
      <path d="M71 56l-7-10M83 56l7-10" fill="none"/>
      <rect x="69" y="127" width="16" height="25" fill="${B}"/>
      <rect x="45" y="126" width="14" height="12" fill="${T}"/><rect x="95" y="126" width="14" height="12" fill="${T}"/>
    </g>
    ${wave(168, T, "wave slow")}
    <g class="bob">
      <g ${line}>
        <path d="M178 160c-4-30 34-30 32 0z" fill="${T}"/><circle cx="194" cy="130" r="12" fill="#E9B48F"/>
        <path d="M182 128q2-17 20-12 6 4 4 12-12 0-16-7-2 6-8 7z" fill="${B}"/>
        <path d="M225 162c-6-36 40-36 34 0z" fill="${O}"/>
        <path d="M227 142c-6-40 36-40 30 0l-6 6h-18z" fill="${B}"/><circle cx="242" cy="128" r="10" fill="#E9B48F"/>
        <path d="M268 164c-2-24 28-24 26 0z" fill="#E98E86"/><circle cx="281" cy="141" r="10" fill="#E9B48F"/>
        <path d="M271 138q3-14 20-6l2 8q-12 2-14-7-3 6-8 5z" fill="${B}"/>
        <circle cx="270" cy="133" r="4" fill="${O}"/>
        <path d="M136 158q30 6 60 6h110q22 0 40-14-8 38-48 42h-102q-42-2-60-34z" fill="#B97A55"/>
        <path d="M152 174q90 12 182-2" fill="none"/>
        <circle cx="318" cy="156" r="8" fill="${O}"/><circle cx="306" cy="158" r="7" fill="#F2C94C"/><circle cx="162" cy="156" r="8" fill="#7FA95B"/>
        <path d="M172 134l-30 68" fill="none" stroke-width="4"/><path d="M146 191l-12 20q6 6 12 1l8-18z" fill="${O}"/>
      </g>
    </g>
    ${wave(200, "#76C3BA", "wave")}${wave(228, S, "wave slow")}
  `);

  const regions = {
    Banjarmasin: svg("0 0 130 92", `<rect width="130" height="92" fill="${S}"/>${sun(100, 24, 10)}${wave(62, T, "wave slow")}
      <g class="bob" ${line}><path d="M22 52q20 6 44 6t42-8q-8 22-26 22H46Q28 70 22 52z" fill="#B97A55"/><path d="M46 56q4-24 30-2z" fill="${O}"/><circle cx="60" cy="34" r="7" fill="#E9B48F"/><path d="M44 32q16-18 32 0z" fill="#F2C94C"/></g>`),
    Banjarbaru: svg("0 0 130 92", `<rect width="130" height="92" fill="${C}"/>${cloud(70, 8, .7)}
      <path d="M0 70q34-24 70-6t60-6v34H0z" fill="${S}"/>
      <g ${line}><path d="M32 48v30M98 54v22" fill="none"/><circle cx="32" cy="38" r="18" fill="${T}"/><circle cx="98" cy="46" r="13" fill="#7FA95B"/>
      <path d="M50 54l18-14 18 14z" fill="${O}"/><path d="M55 54v22M81 54v22M50 76h36" fill="none"/></g>`),
    Martapura: svg("0 0 130 92", `<rect width="130" height="92" fill="${P}"/>
      <g ${line}><rect x="14" y="52" width="48" height="32" fill="${S}"/><path d="M20 52c-4-24 18-22 18-32 0 10 22 8 18 32z" fill="${T}"/><path d="M70 84V34l6-12 6 12v50z" fill="${C}"/>
      <path d="M32 84V68q6-10 12 0v16z" fill="${B}"/><path d="M90 48h22l10 12-21 24-21-24z" fill="#CFEAF2"/><path d="M80 60h42M90 48l11 36 11-36" fill="none"/></g>
      <path class="twinkle" d="M114 24l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="${O}"/>`),
    Lainnya: svg("0 0 130 92", `<rect width="130" height="92" fill="${C}"/>${sun(104, 22, 9)}<path d="M0 68q40-20 80 0t50-4v28H0z" fill="${S}"/>
      <g ${line}><path d="M65 76S44 54 44 38a21 21 0 1 1 42 0c0 16-21 38-21 38z" fill="${O}"/><circle cx="65" cy="38" r="8" fill="${P}"/></g>`)
  };

  const flower = (x, y) => `<g transform="translate(${x} ${y})" fill="#fff"><circle cy="-6" r="4"/><circle cx="6" r="4"/><circle cy="6" r="4"/><circle cx="-6" r="4"/><circle r="4" fill="${O}"/></g>`;
  const scene = (inner) => svg("0 0 140 110", `<rect width="140" height="110" fill="${S}"/>${flower(22, 30)}${flower(118, 84)}<path class="twinkle" d="M116 20l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff"/><g ${line}>${inner}</g>`);
  const cats = {
    "Tempat Makan": scene(`<ellipse cx="70" cy="80" rx="46" ry="10" fill="${P}"/><path d="M36 56h68q-4 26-34 26T36 56z" fill="${O}"/><ellipse cx="70" cy="56" rx="34" ry="9" fill="#F2C94C"/><circle cx="60" cy="54" r="5" fill="#C85A3C"/><circle cx="80" cy="56" r="5" fill="#7FA95B"/><path class="cloud" d="M58 40q-8-8 0-16M76 40q-8-10 0-20" fill="none"/>`),
    "Rekreasi": scene(`<path d="M70 28v62" fill="none"/><path d="M26 56q6-40 44-38 40 2 44 38-11-10-22 0-11-10-22 0-11-10-22 0-11-10-22 0z" fill="${O}"/><path d="M30 92q40-12 80 0z" fill="${C}"/><circle cx="104" cy="70" r="9" fill="#E98E86"/>`),
    "Wisata Religi": scene(`<rect x="38" y="58" width="64" height="32" fill="${P}"/><path d="M44 58c-6-30 26-28 26-40 0 12 32 10 26 40z" fill="${T}"/><path d="M70 18v-8" fill="none"/><path d="M22 90V44l6-12 6 12v46zM106 90V44l6-12 6 12v46z" fill="${C}"/><path d="M62 90V74q8-12 16 0v16z" fill="${B}"/>`),
    "Oleh-oleh": scene(`<path d="M40 48h60l8 44H32z" fill="${C}"/><path d="M54 54V40a16 16 0 0 1 32 0v14" fill="none"/><path d="M60 64h20l8 9-18 17-18-17z" fill="#CFEAF2"/><path d="M52 73h36" fill="none"/>`),
    "Penginapan": scene(`<rect x="38" y="52" width="64" height="38" fill="${C}"/><path d="M30 54l40-32 40 32z" fill="${O}"/><rect x="62" y="68" width="16" height="22" fill="${B}"/><rect x="46" y="62" width="11" height="11" fill="${T}"/><rect x="83" y="62" width="11" height="11" fill="${T}"/>`),
    "Lainnya": scene(`<path d="M70 92S44 66 44 46a26 26 0 1 1 52 0c0 20-26 46-26 46z" fill="${O}"/><circle cx="70" cy="46" r="10" fill="${P}"/>`)
  };

  const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const icons = {
    "Tempat Makan": icon('<path d="M6 3v18M3 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 6-3 10h3"/>'),
    "Rekreasi": icon('<path d="M3 12a9 9 0 0 1 18 0zM12 12v8a2 2 0 0 0 4 0"/>'),
    "Wisata Religi": icon('<path d="M5 21v-8h14v8M7 13c-1-6 5-5 5-10 0 5 6 4 5 10M3 21h18"/>'),
    "Oleh-oleh": icon('<path d="M5 8h14l1 13H4zM9 11V7a3 3 0 0 1 6 0v4"/>'),
    "Penginapan": icon('<path d="M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6"/>'),
    "Lainnya": icon('<path d="M12 22s-7-7-7-12a7 7 0 0 1 14 0c0 5-7 12-7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
    home: icon('<path d="M3 11l9-8 9 8M5 10v11h14V10"/>'),
    heart: icon('<path d="M12 20S3 14.5 3 8.5C3 4 9 3 12 7c3-4 9-3 9 1.500 0 6-9 11.500-9 11.500z"/>'),
    plus: icon('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
    share: icon('<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="M9 11l6-4M9 13l6 4"/>'),
    refresh: icon('<path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/>'),
    search: icon('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z"/></svg>'
  };
  const heartShape = "M12 20S3 14.5 3 8.5C3 4 9 3 12 7c3-4 9-3 9 1.5 0 6-9 11.5-9 11.5z";
  const squiggle = (cls, d) => `<svg class="squiggle ${cls}" viewBox="0 0 54 70" fill="none" ${line} aria-hidden="true"><path d="${d}"/></svg>`;

  window.ART = {
    river, regions, cats, icons, heartShape,
    squiggleA: squiggle("a", "M44 6C18 2 46 30 28 38S22 52 16 62M14 50l2 12 12-3"),
    squiggleB: squiggle("b", "M8 4c-4 30 22 8 24 28s-6 20 12 32M32 62l12 2 1-13")
  };
})();
