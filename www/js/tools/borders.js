DS.borderTypes = { none: 'Sin borde', solid: 'Sólido', dashed: 'Discontinuo', dotted: 'Punteado', double: 'Doble', glow: 'Luminoso' };
// Inner border: the stroke is clipped by the outline, so it never leaves the canvas.
DS.borderSVG = (b, d, L, T, id) => {
  if (b.type === 'none') return ['', ''];
  const w = Math.min(b.width, T / (b.type === 'double' ? 6 : 2));
  const line = (width, extra = '') => `<path d="${d}" fill="none" stroke="${b.color}" stroke-width="${width}" stroke-linejoin="round"${extra}/>`;
  let defs = '', lines = line(2 * w);
  if (b.type === 'dashed') lines = line(2 * w, ` stroke-dasharray="${3 * w} ${2 * w}"`);
  if (b.type === 'dotted') lines = line(2 * w, ` stroke-dasharray="${w} ${w}"`);
  if (b.type === 'double') {
    const ring = (color, k) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${k * w}"/>`;
    defs = `<mask id="${id}" maskUnits="userSpaceOnUse" x="${-6 * w}" y="${-6 * w}" width="${L + 12 * w}" height="${T + 12 * w}">${ring('#fff', 6)}${ring('#000', 4)}</mask>`;
    lines += line(6 * w, ` mask="url(#${id})"`);
  }
  if (b.type === 'glow') {
    defs = `<filter id="${id}" x="-20%" y="-100%" width="140%" height="300%"><feGaussianBlur stdDeviation="${w}"/></filter>`;
    lines = line(2 * w, ` filter="url(#${id})"`);
  }
  return [defs, `<g opacity="${b.opacity / 100}">${lines}</g>`];
};
DS.borderUI = (p, changed) => {
  const box = document.querySelector('#border'), b = DS.obj(p).border;
  box.replaceChildren();
  DS.select(box, 'Estilo', DS.borderTypes, b.type, v => { b.type = v; DS.borderUI(p, changed); changed(); });
  if (b.type === 'none') return;
  DS.color(box, 'Color del borde', b, 'color', changed);
  DS.slider(box, 'Grosor del borde (px)', b, 'width', 1, 60, changed);
  DS.slider(box, 'Opacidad (%)', b, 'opacity', 0, 100, changed);
};
