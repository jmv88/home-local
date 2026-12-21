'use strict';
// Home's own icon set (owner 2026-12-11: drawn for Home, not taken from the internet). One style for all: 24 x 24 grid,
// 1.8 line, round ends and corners, the colour of the text (currentColor); small filled dots where a line is too thin.
// Loaded last: replaces the earlier icons in I (tabs, tiles) and the house engine's device icons (HS_IC).
(function () {
  const ln = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
  const dot = (x, y, r = 1.1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
  const rect = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const p = d => `<path d="${d}"/>`;
  const leaf = p('M5 19C5 10.5 10.5 5.2 19.5 4.5 19 13.5 13.6 19 5 19Z') + p('M5 19l8-8');
  const IC = {
    home: ln(p('M3.5 11.2 12 4l8.5 7.2') + p('M5.8 9.5V19.5a1 1 0 0 0 1 1h10.4a1 1 0 0 0 1-1V9.5') + p('M10 20.5v-5.5h4v5.5')),
    things: ln(rect(3.5, 3.5, 7, 7, 2) + rect(13.5, 3.5, 7, 7, 2) + rect(3.5, 13.5, 7, 7, 2) + rect(13.5, 13.5, 7, 7, 2)),
    plan: ln(rect(3.5, 5, 17, 15.5, 2.5) + p('M3.5 10h17') + p('M8 3v4M16 3v4') + dot(8, 14) + dot(12, 14) + dot(16, 14) + dot(8, 17.3) + dot(12, 17.3)),
    energy: ln(leaf), leaf: ln(leaf),
    log: ln(p('M7 3h7l4.5 4.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z') + p('M14 3v4.5h4.5') + p('M8.5 12.5h7M8.5 16h5')),
    settings: ln(p('M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1') + '<circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>'),
    batt: ln(rect(3, 8, 15, 8, 2) + p('M20.5 11v2') + '<rect x="5" y="10" width="4" height="4" rx="1" fill="currentColor" stroke="none"/>'),
    cam: ln(rect(3, 7, 12, 10, 2.5) + p('M15 10.5 21 7.5v9l-6-3') + dot(6.5, 10, 1)),
    bulb: ln(p('M9.2 18h5.6M10.2 21h3.6') + p('M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z')),
    fan: ln(rect(7, 3, 10, 18, 3) + '<circle cx="12" cy="9.5" r="2.6"/>' + p('M9.8 15.5h4.4M9.8 18h4.4')),
    dish: ln(rect(4, 3, 16, 18, 2) + p('M4 7.5h16') + p('M7.5 13.5h9M7.5 17.5h9') + p('M9 13.5v-2.6M12 13.5v-3M15 13.5v-2.6') + dot(7, 5.3, .9) + dot(9.5, 5.3, .9)),
    mic: ln(rect(9, 3, 6, 11, 3) + p('M5.5 11a6.5 6.5 0 0 0 13 0') + p('M12 17.5V21M9 21h6')),
    fire: ln(p('M12 21c-3.6 0-6-2.4-6-5.6 0-2.8 1.8-4.6 3.2-6.2.3 1.6 1.2 2.6 2.2 3 .2-3.2 1.6-5.8 4-8.2.2 3 1.4 4.6 2.2 6.2.6 1.2.9 2.3.9 3.2C18.5 18.6 15.6 21 12 21z') + p('M12 21c-1.5 0-2.5-1-2.5-2.4 0-1.4 1.1-2.3 2.5-3.6 1.4 1.3 2.5 2.2 2.5 3.6 0 1.4-1 2.4-2.5 2.4z')),
    sun: ln('<circle cx="12" cy="12" r="4"/>' + p('M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4')),
    speaker: ln(rect(6, 2.5, 12, 19, 2.5) + '<circle cx="12" cy="14.5" r="3.2"/>' + dot(12, 7, 1.1)),
    plug: ln(p('M9 3v4M15 3v4') + p('M6.5 7h11v4a5.5 5.5 0 0 1-11 0Z') + p('M12 16.5V21')),
    sensor: ln('<circle cx="12" cy="12" r="2.4"/>' + p('M8.3 8.3a5.2 5.2 0 0 0 0 7.4M15.7 8.3a5.2 5.2 0 0 1 0 7.4M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13')),
    blind: ln(p('M3.5 4h17') + p('M5.5 7.5h13M5.5 11h13M5.5 14.5h13') + p('M12 14.5V19') + '<circle cx="12" cy="20.2" r="1.2"/>'),
    vac: ln('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="9.5" r="2.2"/>' + p('M7.5 15.5h9')),
    lock: ln(rect(5, 10.5, 14, 10, 2.5) + p('M8 10.5V7.5a4 4 0 0 1 8 0v3') + p('M12 14.5v2.5')),
    wifi: ln(p('M2.8 9.2a13.5 13.5 0 0 1 18.4 0M5.8 12.6a9 9 0 0 1 12.4 0M8.9 16a4.6 4.6 0 0 1 6.2 0') + dot(12, 19.3, 1.4)),
    computer: ln(rect(3, 4, 18, 12, 2) + p('M9 20.5h6M12 16v4.5')),
    laptop: ln(rect(5, 5, 14, 10, 1.6) + p('M2.5 18.5h19')),
    tv: ln(rect(2.5, 5, 19, 12.5, 2) + p('M8 21h8') + p('M9.5 2.8 12 5l2.5-2.2')),
    printer: ln(p('M7 8V3.5h10V8') + rect(3.5, 8, 17, 8.5, 2) + p('M7 13.5h10V20.5H7Z') + dot(17, 11, 1)),
    router: ln(rect(3, 13, 18, 7, 2) + p('M7 13 5.6 5.5M17 13l1.4-7.5') + dot(7, 16.5, 1) + dot(10, 16.5, 1)),
    server: ln(rect(4, 3.5, 16, 7.5, 2) + rect(4, 13, 16, 7.5, 2) + dot(7.5, 7.25, 1) + dot(7.5, 16.75, 1) + p('M11 7.25h5.5M11 16.75h5.5')),
    qr: ln(rect(3.5, 3.5, 6.5, 6.5, 1.5) + rect(14, 3.5, 6.5, 6.5, 1.5) + rect(3.5, 14, 6.5, 6.5, 1.5) + dot(6.75, 6.75, 1.2) + dot(17.25, 6.75, 1.2) + dot(6.75, 17.25, 1.2) + p('M14 14h2.5v2.5M20.5 14v0M14 20.5h2.5M18.5 18.5h2v2')),
    wall: ln(rect(4.5, 3, 15, 18, 2.5) + p('M8 8h8M8 11.5h5') + dot(12, 17.5, 1)),
  };
  if (typeof I === 'object') Object.assign(I, IC);
  if (typeof HS_IC === 'object') Object.assign(HS_IC, { computer: IC.computer, laptop: IC.laptop, tv: IC.tv, printer: IC.printer, router: IC.router, server: IC.server });
  window.IC = IC;
})();
