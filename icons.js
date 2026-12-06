/* Line icons share a 24-unit drawing grid. */
const glyphs = {
  brand: '<g transform="rotate(24 12 12)" stroke-width="1.7"><ellipse cx="12" cy="4.3" rx="7.1" ry="2.8"/><path d="M19.1 4.3c0 3.5-14.2 4.5-14.2 7.6 0 3.8 14.2 2.7 14.2-.9 0-3.1-14.2 3.7-14.2 7.1 0 3.6 14.2 2.5 14.2-.9 0-1.9-6.2.7-10.3 4.8"/></g>',
  box:'<path d="m12 2.8 8.9 5.1v9.5L12 22l-8.9-4.6V7.9L12 2.8Zm-8.6 5.3L12 13l8.6-4.9M12 13v8.6m-4.3-16L16.4 11"/>',
  book:'<path d="M12 6.2C9.5 4.4 6.1 4 3 4.7v14.5c3.3-.7 6.5-.2 9 1.3 2.5-1.5 5.7-2 9-1.3V4.7c-3.1-.7-6.5-.3-9 1.5Zm0 0v14"/>',
  history:'<path d="M3 6v5h5M3.5 10a8.5 8.5 0 1 1 .8 6M12 7v5l3.5 2"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.6 2.6 0 0 1 5.1.7c0 1.8-2.7 1.8-2.7 4M12 17h.01"/>',
  ruler:'<path d="m3 15 12-12 6 6L9 21l-6-6Zm10-10 3 3m-6 0 2 2m-5 1 3 3m-6 0 2 2"/>',
  sliders:'<path d="M4 6h6m4 0h6M4 12h2m4 0h10M4 18h9m4 0h3"/><circle cx="12" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="15" cy="18" r="2"/>',
  chevron:'<path d="m6.5 9 5.5 5.5L17.5 9"/>',
  reset:'<path d="M3 4v6h6M3.6 9.1A8.3 8.3 0 1 1 4.2 16"/>',play:'<path d="m7 4 13 8-13 8Z" fill="currentColor" stroke="none"/>',pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-8.5 9L12 17l8.5-5m-17 4 8.5 5 8.5-5"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',focus:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><circle cx="12" cy="12" r="3.5"/>',
  rotate:'<path d="M5 7.5c-1.7.9-2.6 2-2.6 3.4 0 3.2 4.4 5.3 9.6 5.3s9.6-2.1 9.6-5.3c0-2.2-2.3-4-5.9-4.8M8.8 13l3.2 3.3L8.8 20"/>',
  flag:'<path d="M5 21V3m0 1.3c4-3.5 7.1 2.8 14.2-.5v10c-6.5 3.8-10.2-2.8-14.2.5"/>',
  switch:'<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4 4-4-4 4-4"/>',
  activity:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',
  force:'<path d="M12 3v12m-4-4 4 4 4-4M4 19h16"/>',
  move:'<path d="M7 3v18m-3-3 3 3 3-3M4 6l3-3 3 3m4-3h6m-6 18h6m-3-14v10"/>',
  stress:'<path d="m13.2 2-9 12h7l-.5 8L20 9.7h-7.3l.5-7.7Z"/>',
  shield:'<path d="m12 2.8 8.2 3.8v5.2c0 4.7-3.4 7.9-8.2 10-4.8-2.1-8.2-5.3-8.2-10V6.6L12 2.8Z"/><path d="m8.5 12 2.4 2.5 4.6-5"/>',
  check:'<path d="m4.5 12 5 5 10-11"/>',alert:'<path d="m12 3 9.5 17h-19L12 3Z"/><path d="M12 9v4m0 3h.01"/>',
  gauge:'<path d="M4.5 18a9 9 0 1 1 15 0h-15Zm7.5-5 4-4"/>',
  compression:'<path d="M5 3h13c3.4.1.7 2.4-4 4L7 9c-4.2 1.2-4.4-1.6.5-2.4l9.6-1.7m.6 3C22 9.2 12 11.8 7 13c-4 1-3.6-1.2.3-2.4l10.3-2.8m.2 4.1c4.2 1.3-7.1 4.1-11.1 5.1-3.5.7-3.5-1.4.7-2.5l10.2-2.6m-.1 4c4.1 1.3-6.7 4.2-11.2 5.1H19"/>',
  extension:'<path d="M9.5 5.8V4.4a2.5 2.5 0 1 1 5 0v1M6 7.8l12-2m-12 5 12-2m-12 5 12-2m-12 5 12-2m-12 5 12-2M14.5 18.3v1.1a2.5 2.5 0 1 1-5 0v-.8"/>',
  torsion:'<path d="m2 20 5.7-7.8M16.9 9 22 3"/><ellipse cx="12" cy="12" rx="6.5" ry="5.8" transform="rotate(-30 12 12)"/><ellipse cx="12.6" cy="11.4" rx="4.1" ry="3.6" transform="rotate(-30 12.6 11.4)"/>',
  spring:'<path d="M5 4h14L5 9h14L5 14h14L5 20h14"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  hinge:'<path d="M3 5h7v14H3zm11-2 7 3v13l-7 2zM11 5h2m-2 5h2m-2 5h2m-2 4h2"/>',machine:'<path d="M3 19h18M6 19V6h12v5H9m6 0v4m-3 0h6"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(glyphs[name] || '')+'</svg>';
}
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML=icon(el.dataset.icon));
