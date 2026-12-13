// Gambar 3D: Microsoft Fluent Emoji (lisensi MIT, lihat LICENSE-gambar.txt). Ikon garis digambar sendiri.
(() => {
  const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  window.ART = {
    cats: { "Tempat Makan": "bowl.png", "Rekreasi": "beach.png", "Wisata Religi": "mosque.png", "Oleh-oleh": "bags.png", "Penginapan": "hotel.png", "Lainnya": "pin.png" },
    regions: { Banjarmasin: "canoe.png", Banjarbaru: "park.png", Martapura: "gem.png", Lainnya: "map.png" },
    tones: { "Tempat Makan": "peach", "Rekreasi": "sky", "Wisata Religi": "mint", "Oleh-oleh": "pink", "Penginapan": "lilac", "Lainnya": "butter",
      Banjarmasin: "sky", Banjarbaru: "mint", Martapura: "lilac" },
    icons: {
      home: icon('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z"/>'),
      heart: icon('<path d="M12 20S3.500 14.500 3.500 8.800C3.500 4.500 9.500 3.500 12 7.500c2.500-4 8.500-3 8.500 1.300C20.500 14.500 12 20 12 20z"/>'),
      plus: icon('<path d="M12 5v14M5 12h14"/>'),
      share: icon('<circle cx="6" cy="12" r="2.500"/><circle cx="17" cy="6" r="2.500"/><circle cx="17" cy="18" r="2.500"/><path d="M8.300 11l6.400-3.700M8.300 13l6.400 3.700"/>'),
      refresh: icon('<path d="M19 11a7 7 0 1 0-1.500 5.500M19 5v6h-6"/>'),
      help: icon('<circle cx="12" cy="12" r="9"/><path d="M9.600 9.400a2.400 2.400 0 1 1 3.400 2.200c-.8.400-1 .9-1 1.600M12 17h.01"/>'),
      logout: icon('<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>'),
      search: icon('<circle cx="11" cy="11" r="6.500"/><path d="M20 20l-4-4"/>'),
      play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z"/></svg>'
    },
    heartShape: "M12 20S3 14.500 3 8.500C3 4 9 3 12 7c3-4 9-3 9 1.500 0 6-9 11.500-9 11.500z"
  };
})();
