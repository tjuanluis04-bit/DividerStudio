// One layer drawn in its own L x T box
DS.layerArt = (o, L, T, id) => {
  const { start, end } = o.ends, on = DS.endShapes.includes(o.type);
  const cut = e => on && !['straight', 'flat', 'fade'].includes(e.type);
  // Corner radius is ignored on a side that has its own end
  const body = on ? { ...o, params: { ...o.params, ...(start.type !== 'straight' && { tl: 0, bl: 0 }), ...(end.type !== 'straight' && { tr: 0, br: 0 }) } } : o;
  const d = DS.path(body, L, T);
  const [fillDefs, fill] = DS.fillSVG(o, L, T, id + 'f');
  const [patternDefs, patterns] = DS.patternSVG(o.patterns, L, T, id + 'p');
  const [borderDefs, border] = DS.borderSVG(o.border, d + DS.endLines(o.ends, L, T, cut(start), cut(end)), L, T, id + 'b');
  let defs = `${fillDefs}${patternDefs}${borderDefs}<clipPath id="${id}c"><path d="${d}"/></clipPath>`;
  let art = `<g clip-path="url(#${id}c)">${fill}${patterns}${border}</g>`;
  if (cut(start) || cut(end)) {
    defs += `<clipPath id="${id}e"><path d="${DS.endsPath(o.ends, L, T)}"/></clipPath>`;
    art = `<g clip-path="url(#${id}e)">${art}</g>`;
  }
  const a = on && start.type === 'fade' ? DS.depth(start, L, T) / L : 0;
  const b = on && end.type === 'fade' ? DS.depth(end, L, T) / L : 0;
  if (a || b) {
    const stop = (at, alpha) => `<stop offset="${at}" stop-color="#fff" stop-opacity="${alpha}"/>`;
    defs += `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${L}" y2="0">${stop(0, a ? 0 : 1)}${stop(a, 1)}${stop(1 - b, 1)}${stop(1, b ? 0 : 1)}</linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${L}" height="${T}"><rect width="${L}" height="${T}" fill="url(#${id}g)"/></mask>`;
    art = `<g mask="url(#${id}m)">${art}</g>`;
  }
  return [defs, art];
};
DS.svg = p => {
  DS.normalize(p);
  const v = p.orientation === 'vertical', L = p.length, T = p.thickness;
  const w = v ? T : L, h = v ? L : T;
  const uid = 'd' + (DS.renders = (DS.renders || 0) + 1);
  let defs = '', body = '';
  p.objects.forEach((o, i) => {
    if (!o.visible) return;
    const lw = L * o.w / 100, lh = T * o.h / 100;
    const [layerDefs, art] = DS.layerArt(o, lw, lh, uid + 'l' + i);
    defs += layerDefs;
    const flip = `${o.flipX ? `translate(${lw} 0) scale(-1 1) ` : ''}${o.flipY ? `translate(0 ${lh}) scale(1 -1)` : ''}`;
    const one = `<g transform="translate(${L * o.x / 100} ${T * o.y / 100}) rotate(${o.rotation} ${lw / 2} ${lh / 2}) ${flip}">${art}</g>`;
    let copies = one;
    if (o.mirrorH) copies += `<g transform="translate(${L} 0) scale(-1 1)">${one}</g>`;
    if (o.mirrorV) copies += `<g transform="translate(0 ${T}) scale(1 -1)">${one}</g>`;
    if (o.mirrorC) copies += `<g transform="rotate(180 ${L / 2} ${T / 2})">${one}</g>`;
    body += `<g data-layer="${i}" opacity="${o.opacity / 100}">${copies}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${defs}</defs><g data-root="1"${v ? ' transform="matrix(0 1 1 0 0 0)"' : ''}>${body}</g></svg>`;
};
