(() => {
  const f = n => +n.toFixed(2);
  const rnd = (seed, i) => { const x = Math.sin(seed * 999 + i * 127.1) * 43758.5453; return x - Math.floor(x); };
  const curve = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n * 2 * Math.PI, i));
  const polar = (n, r) => curve(n, (t, i) => [Math.sin(t) * r(t, i), -Math.cos(t) * r(t, i)]);
  // Motifs as points around (0,0) with radius 1
  const shapes = {
    square: [[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]],
    triangle: polar(3, () => 1),
    diamond: [[0, -1], [.65, 0], [0, 1], [-.65, 0]],
    hexagon: polar(6, () => 1),
    star: polar(10, (t, i) => i % 2 ? .45 : 1),
    cross: [[-.3, -1], [.3, -1], [.3, -.3], [1, -.3], [1, .3], [.3, .3], [.3, 1], [-.3, 1], [-.3, .3], [-1, .3], [-1, -.3], [-.3, -.3]],
    semicircle: Array.from({ length: 17 }, (_, i) => [-Math.cos(Math.PI * i / 16), .5 - Math.sin(Math.PI * i / 16)]),
    heart: curve(32, t => [Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]),
    drop: curve(32, t => [Math.sin(t) * Math.sin(t / 2) * .9, -Math.cos(t)]),
    blob: polar(40, t => .8 + .2 * Math.sin(3 * t) + .12 * Math.sin(5 * t + 2)),
    flower: polar(48, t => .55 + .45 * Math.abs(Math.cos(3 * t))),
    dash: [[-1, -.25], [1, -.25], [1, .25], [-1, .25]],
    stripes: [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  };
  const strokes = {
    spiral: Array.from({ length: 49 }, (_, i) => [Math.cos(i / 48 * 4 * Math.PI) * i / 48, Math.sin(i / 48 * 4 * Math.PI) * i / 48]),
    chevron: [[-.5, -1], [.5, 0], [-.5, 1]]
  };
  // Seamless textures: [tile width, tile height, path]
  const tiles = {
    grid: s => [s, s, `M0 0H${s}M0 0V${s}`],
    checker: s => [s, s, `M0 0H${s / 2}V${s / 2}H0ZM${s / 2} ${s / 2}H${s}V${s}H${s / 2}Z`],
    honeycomb: s => { const a = s / 2, h = f(a * Math.sqrt(3)); return [3 * a, h, `M0 ${h / 2}L${a / 2} 0H${a * 1.5}L${2 * a} ${h / 2}L${a * 1.5} ${h}H${a / 2}ZM${2 * a} ${h / 2}H${3 * a}`]; },
    zigzags: s => [s, s, `M0 ${s * .75}L${s / 2} ${s * .25}L${s} ${s * .75}`],
    wavelines: s => [s, s, `M0 ${s / 2}Q${s / 4} 0 ${s / 2} ${s / 2}T${s} ${s / 2}`]
  };
  const circle = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
  const place = (pts, x, y, sx, sy, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    return 'M' + pts.map(([u, v]) => `${f(x + u * sx * c - v * sy * s)} ${f(y + u * sx * s + v * sy * c)}`).join('L');
  };
  const motif = (type, x, y, r, a, T) => {
    if (type === 'dot' || type === 'ring') return circle(x, y, r);
    if (type === 'concentric') return circle(x, y, r) + circle(x, y, r / 2);
    if (type === 'stripes') return place(shapes.stripes, x, T / 2, r, T * 2, a) + 'Z';
    if (strokes[type]) return place(strokes[type], x, y, r, r, a);
    return place(shapes[type], x, y, r, r, a) + 'Z';
  };

  DS.patternNames = { dot: 'Puntos', ring: 'Anillos', concentric: 'Concéntricos', square: 'Cuadrados', triangle: 'Triángulos', diamond: 'Rombos', hexagon: 'Hexágonos', star: 'Estrellas', cross: 'Cruces', semicircle: 'Arcos', heart: 'Corazones', drop: 'Gotas', blob: 'Manchas', flower: 'Flores', spiral: 'Espirales', chevron: 'Puntas', dash: 'Trazos', stripes: 'Rayas', grid: 'Cuadrícula', checker: 'Mosaico', honeycomb: 'Panal', zigzags: 'Zigzag', wavelines: 'Ondas' };
  DS.patternDefaults = { type: 'dot', color: '#ffffff', color2: '#151820', alt: false, size: 10, gap: 8, rotation: 0, opacity: 80, variation: 0, progression: 0, from: 0, to: 100, dy: 0, layout: 'rows', seed: 1 };

  DS.patternSVG = (list, L, T, id) => {
    let defs = '', out = '';
    list.forEach((q, i) => {
      const key = id + i, x0 = L * Math.min(q.from, q.to) / 100, W = L * Math.abs(q.to - q.from) / 100;
      if (!W) return;
      const area = `x="${f(x0)}" y="${-T}" width="${f(W)}" height="${3 * T}"`;
      defs += `<clipPath id="${key}r"><rect ${area}/></clipPath>`;
      let art = '';
      if (tiles[q.type]) {
        const [w, h, d] = tiles[q.type](Math.max(4, q.size + q.gap));
        const ink = q.type === 'checker' ? `fill="${q.color}"` : `fill="none" stroke="${q.color}" stroke-width="${Math.max(1, q.size / 6)}"`;
        defs += `<pattern id="${key}t" patternUnits="userSpaceOnUse" width="${w}" height="${h}" patternTransform="rotate(${q.rotation})"><path d="${d}" ${ink}/></pattern>`;
        art = `<rect ${area} fill="url(#${key}t)"/>`;
      } else {
        const stripes = q.type === 'stripes', span = W + (stripes ? 2 * T : 0), left = x0 - (stripes ? T : 0);
        let pitch = Math.max(3, q.size + q.gap);
        const grid = () => [Math.ceil(span / pitch), stripes || q.layout === 'line' ? 1 : Math.ceil(T / pitch)];
        let [cols, rows] = grid();
        // Cap the element count so dense patterns stay responsive
        if (cols * rows > 1500) { pitch *= Math.sqrt(cols * rows / 1500); [cols, rows] = grid(); }
        const d = ['', ''], v = q.variation / 100;
        for (let n = 0; n < cols * rows; n++) {
          const c = n % cols, r = Math.floor(n / cols), R = k => rnd(q.seed + k / 10, n);
          let x = left + (c + .5 + (r % 2 ? .5 : 0)) * pitch, y = T / 2 + (r - (rows - 1) / 2) * pitch;
          if (q.layout === 'random') { x = left + R(1) * span; y = R(2) * T; }
          if (q.layout === 'wave') y += Math.sin(c * .9) * Math.max(pitch / 2, T / 4);
          const u = Math.min(1, Math.max(0, (x - x0) / W));
          const radius = q.size / 2 * Math.max(0, 1 + q.progression / 100 * (2 * u - 1)) * (1 - v * R(3) * .8);
          if (radius < .25) continue;
          const angle = (q.rotation + (stripes ? 0 : v * (R(4) - .5) * 360)) * Math.PI / 180;
          d[q.layout === 'random' ? Math.floor(R(5) * 2) : (c + r) % 2] += motif(q.type, x, y, radius, angle, T);
        }
        const stroked = ['ring', 'concentric', 'spiral', 'chevron'].includes(q.type);
        art = d.map((path, k) => {
          if (!path) return '';
          const color = k && q.alt ? q.color2 : q.color;
          const ink = stroked ? `fill="none" stroke="${color}" stroke-width="${f(Math.max(1, q.size / 8))}" stroke-linecap="round" stroke-linejoin="round"` : `fill="${color}"`;
          return `<path d="${path}" ${ink}/>`;
        }).join('');
      }
      out += `<g transform="translate(0 ${f(q.dy * T / 100)})" opacity="${q.opacity / 100}"><g clip-path="url(#${key}r)">${art}</g></g>`;
    });
    return [defs, out];
  };

  const base = DS.normalize;
  DS.normalize = p => {
    base(p);
    const o = DS.obj(p);
    o.patterns ??= [];
    o.patterns.forEach(q => DS.withDefaults(q, DS.patternDefaults));
    return p;
  };

  DS.patternUI = (p, changed) => {
    const box = document.querySelector('#patterns'), list = DS.obj(p).patterns;
    const again = () => DS.patternUI(p, changed), act = fn => () => { fn(); again(); changed(); };
    const add = (tag, className) => box.appendChild(Object.assign(document.createElement(tag), { className }));
    box.replaceChildren();
    const i = DS.active = Math.max(0, Math.min(DS.active || 0, list.length - 1));
    const tabs = add('div', 'row');
    list.forEach((_, k) => DS.btn(tabs, `Patrón ${k + 1}`, () => { DS.active = k; again(); }).setAttribute('aria-pressed', k === i));
    if (list.length < 4) DS.btn(tabs, 'Añadir patrón', act(() => { DS.active = list.push({ ...DS.patternDefaults }) - 1; }));
    const q = list[i];
    if (!q) return;
    const gallery = add('div', 'gallery');
    for (const [type, name] of Object.entries(DS.patternNames)) {
      const b = DS.btn(gallery, '', act(() => q.type = type));
      const [defs, art] = DS.patternSVG([{ ...DS.patternDefaults, type, color: 'currentColor', size: 9, gap: 4, opacity: 100 }], 48, 24, 'thumb-' + type);
      b.innerHTML = `<svg viewBox="0 0 48 24" aria-hidden="true"><defs>${defs}</defs>${art}</svg>${name}`;
      b.setAttribute('aria-pressed', q.type === type);
    }
    const tile = !!tiles[q.type];
    DS.color(box, 'Color', q, 'color', changed);
    if (!tile) {
      const alt = DS.el(box, 'Alternar dos colores<input type="checkbox">').querySelector('input');
      alt.checked = q.alt;
      alt.onchange = act(() => q.alt = alt.checked);
      if (q.alt) DS.color(box, 'Segundo color', q, 'color2', changed);
      DS.select(box, 'Distribución', { rows: 'Regular', random: 'Aleatoria', wave: 'En onda', line: 'En una fila' }, q.layout, v => act(() => q.layout = v)());
    }
    [['size', 'Tamaño (px)', 2, 200], ['gap', 'Separación (px)', 0, 200], ['rotation', 'Rotación (grados)', 0, 360], ['opacity', 'Opacidad (%)', 0, 100],
      ['from', 'Desde (% del largo)', 0, 100], ['to', 'Hasta (% del largo)', 0, 100], ['dy', 'Desplazamiento vertical (%)', -100, 100],
      ...(tile ? [] : [['variation', 'Variación (%)', 0, 100], ['progression', 'Progresión de tamaño', -100, 100]])
    ].forEach(([key, text, min, max]) => DS.slider(box, text, q, key, min, max, changed));
    if (!tile && q.layout === 'random') DS.btn(box, 'Otra distribución', () => { q.seed++; changed(); });
    DS.btn(box, 'Quitar patrón', act(() => list.splice(i, 1)));
  };
})();
