(() => {
  const f = n => +n.toFixed(2);
  const poly = pts => 'M' + pts.map(p => p.map(f).join(' ')).join('L') + 'Z';
  const rect = (L, T, radii) => {
    const [a, b, c, d] = radii.map(r => f(Math.max(0, Math.min(r, L / 2, T / 2))));
    return `M${a} 0L${f(L - b)} 0A${b} ${b} 0 0 1 ${L} ${b}L${L} ${f(T - c)}A${c} ${c} 0 0 1 ${f(L - c)} ${T}L${d} ${T}A${d} ${d} 0 0 1 0 ${f(T - d)}L0 ${a}A${a} ${a} 0 0 1 ${a} 0Z`;
  };
  const tip = (L, T, q) => Math.min(T * q.tip / 100, L / 2);
  const edges = wave => (L, T, q) => {
    const mirror = q.mode === 'mirror';
    const d = T * q.depth / 100 * (mirror ? .45 : .7);
    const steps = q.count * (wave ? 24 : 2);
    const top = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const y = wave ? (1 - Math.cos(t * q.count * 2 * Math.PI + q.phase * Math.PI / 180)) / 2 : (i % 2 ? 0 : 1);
      return [t * L, y * d];
    });
    return poly([...top, ...top.map(([x, y]) => [x, mirror ? T - y : y + T - d]).reverse()]);
  };
  const scallop = (L, T, q) => {
    const w = L / q.count, d = f(T * q.depth / 100 * .4);
    let s = `M0 ${d}`;
    for (let i = 1; i <= q.count; i++) s += `A${f(w / 2)} ${d} 0 0 1 ${f(i * w)} ${d}`;
    s += `L${L} ${f(T - d)}`;
    for (let i = q.count - 1; i >= 0; i--) s += `A${f(w / 2)} ${d} 0 0 1 ${f(i * w)} ${f(T - d)}`;
    return s + 'Z';
  };
  const corners = ['all', 'tl', 'tr', 'br', 'bl'];
  DS.shapes = {
    'rounded-rectangle': ['Rectángulo', corners, (L, T, q) => rect(L, T, [q.tl, q.tr, q.br, q.bl])],
    capsule: ['Cápsula', ['round'], (L, T, q) => rect(L, T, Array(4).fill(Math.min(L, T) / 2 * q.round / 100))],
    oval: ['Óvalo', [], (L, T) => `M0 ${T / 2}A${L / 2} ${T / 2} 0 0 1 ${L} ${T / 2}A${L / 2} ${T / 2} 0 0 1 0 ${T / 2}Z`],
    points: ['Puntas', ['tip'], (L, T, q) => { const t = tip(L, T, q); return poly([[t, 0], [L - t, 0], [L, T / 2], [L - t, T], [t, T], [0, T / 2]]); }],
    ribbon: ['Cinta', ['tip'], (L, T, q) => { const t = tip(L, T, q); return poly([[0, 0], [L, 0], [L - t, T / 2], [L, T], [0, T], [t, T / 2]]); }],
    arrow: ['Flecha', ['tip', 'shaft'], (L, T, q) => { const h = tip(L, T, q), a = T * (1 - q.shaft / 100) / 2; return poly([[0, a], [L - h, a], [L - h, 0], [L, T / 2], [L - h, T], [L - h, T - a], [0, T - a]]); }],
    diagonal: ['Diagonal', ['tip'], (L, T, q) => { const t = tip(L, T, q); return poly([[t, 0], [L, 0], [L - t, T], [0, T]]); }],
    trapezoid: ['Trapecio', ['tip'], (L, T, q) => { const t = tip(L, T, q); return poly([[t, 0], [L - t, 0], [L, T], [0, T]]); }],
    diamond: ['Rombo', [], (L, T) => poly([[L / 2, 0], [L, T / 2], [L / 2, T], [0, T / 2]])],
    wave: ['Ondas', ['count', 'depth', 'phase', 'mode'], edges(true)],
    scallop: ['Festón', ['count', 'depth'], scallop],
    zigzag: ['Zigzag', ['count', 'depth', 'mode'], edges(false)]
  };
  DS.params = {
    all: ['Todas las esquinas', 0], tl: ['Superior izquierda', 0], tr: ['Superior derecha', 0],
    br: ['Inferior derecha', 0], bl: ['Inferior izquierda', 0], round: ['Redondeo (%)', 0, 100],
    tip: ['Tamaño del extremo (%)', 0, 200], shaft: ['Grosor del cuerpo (%)', 10, 100],
    count: ['Repeticiones', 1, 100], depth: ['Profundidad (%)', 0, 100], phase: ['Fase (grados)', 0, 360]
  };
  DS.defaults = { tl: 0, tr: 0, br: 0, bl: 0, round: 100, tip: 50, shaft: 50, count: 8, depth: 60, phase: 0, mode: 'mirror' };
  DS.path = (o, L, T) => DS.shapes[o.type][2](L, T, o.params);
  DS.withDefaults = (target = {}, defaults) => { for (const k in defaults) target[k] ??= defaults[k]; return target; };
  DS.normalize = p => {
    const o = DS.obj(p);
    if (!o.params) { const r = o.radius ?? 0; o.params = { tl: r, tr: r, br: r, bl: r }; delete o.radius; }
    DS.withDefaults(o.params, DS.defaults);
    return p;
  };
})();
