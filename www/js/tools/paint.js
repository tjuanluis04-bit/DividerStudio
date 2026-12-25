(() => {
  const f = n => +n.toFixed(2);
  const rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  DS.joints = { straight: 'Recta', diagonal: 'Diagonal', curve: 'Curva', round: 'Redondeada', wave: 'Ondulada', teeth: 'Dentada', irregular: 'Irregular', blend: 'Degradada' };
  const offset = (j, t, i) => {
    switch (j.type) {
      case 'diagonal': return t - .5;
      case 'curve': return Math.sin(Math.PI * t) - .5;
      case 'round': return Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) - .5;
      case 'wave': return Math.sin(2 * Math.PI * j.count * t) / 2;
      case 'teeth': return .5 - Math.abs(2 * (t * j.count % 1) - 1);
      case 'irregular': return rnd(i, Math.round(t * j.count * 4)) - .5;
      default: return 0;
    }
  };
  DS.fillSVG = (o, L, T, id) => {
    const rect = fill => `<rect width="${L}" height="${T}" fill="${fill}"/>`;
    if (o.paint === 'solid') return ['', rect(o.fill)];
    const stops = list => list.map(s => `<stop offset="${s.at}%" stop-color="${s.color}"/>`).join('');
    const linear = (angle, list) => {
      const r = angle * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), h = Math.abs(L / 2 * c) + Math.abs(T / 2 * s);
      return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(L / 2 - c * h)}" y1="${f(T / 2 - s * h)}" x2="${f(L / 2 + c * h)}" y2="${f(T / 2 + s * h)}">${stops(list)}</linearGradient>`;
    };
    const sorted = [...o.stops].sort((a, b) => a.at - b.at);
    if (o.paint === 'linear') return [linear(o.angle, sorted), rect(`url(#${id})`)];
    if (o.paint === 'radial') return [`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${L / 2}" cy="${T / 2}" r="${L / 2}">${stops(sorted)}</radialGradient>`, rect(`url(#${id})`)];
    const total = o.segments.reduce((sum, s) => sum + s.w, 0);
    let at = 0;
    const cuts = o.segments.map(s => { const start = at; at += s.w / total; return start; });
    const j = o.joint;
    if (j.type === 'blend') {
      const list = o.segments.flatMap((s, i) => {
        const a = cuts[i], b = cuts[i + 1] ?? 1, half = (b - a) * Math.min(j.size, 100) / 200;
        return [{ color: s.color, at: f((i ? a + half : 0) * 100) }, { color: s.color, at: f((i < cuts.length - 1 ? b - half : 1) * 100) }];
      });
      return [linear(0, list), rect(`url(#${id})`)];
    }
    const amp = Math.min(T * j.size / 100, L / 2);
    const N = j.type === 'straight' ? 1 : j.type === 'teeth' ? j.count * 2 : j.type === 'irregular' ? j.count * 4 : Math.max(48, j.count * 24);
    return ['', o.segments.map((s, i) => {
      if (!i) return rect(s.color);
      const pts = Array.from({ length: N + 1 }, (_, k) => `${f(cuts[i] * L + amp * offset(j, k / N, i))} ${f(k / N * T)}`);
      return `<path d="M${pts.join('L')}L${L + amp} ${T}L${L + amp} 0Z" fill="${s.color}"/>`;
    }).join('')];
  };

  const base = DS.normalize;
  DS.normalize = p => {
    base(p);
    const o = DS.obj(p);
    o.paint ??= 'solid';
    o.angle ??= 0;
    o.stops ??= [{ color: o.fill, at: 0 }, { color: '#8a72e8', at: 100 }];
    o.segments ??= [{ color: o.fill, w: 30 }, { color: '#8a72e8', w: 30 }, { color: '#f2a65a', w: 30 }];
    o.joint = DS.withDefaults(o.joint, { type: 'wave', size: 60, count: 2 });
    o.border = DS.withDefaults(o.border, { type: 'none', width: 3, color: '#ffffff', opacity: 100 });
    return p;
  };

  DS.el = (box, html) => { const l = document.createElement('label'); l.innerHTML = html; box.append(l); return l; };
  DS.btn = (box, text, onclick) => box.appendChild(Object.assign(document.createElement('button'), { textContent: text, onclick }));
  DS.select = (box, text, options, value, onchange) => {
    const s = DS.el(box, `${text}<select>${Object.entries(options).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>`).querySelector('select');
    s.value = value;
    s.onchange = () => onchange(s.value);
  };
  DS.slider = (box, text, obj, key, min, max, changed) => {
    const [r, n] = DS.el(box, `${text}<input type="range" min="${min}" max="${max}"><input type="number" aria-label="${text}">`).querySelectorAll('input');
    r.value = n.value = obj[key];
    const set = raw => { obj[key] = Math.min(max, Math.max(min, Math.round(+raw) || 0)); r.value = n.value = obj[key]; changed(); };
    r.oninput = () => set(r.value);
    n.onchange = () => set(n.value);
  };
  DS.color = (box, text, obj, key, changed) => {
    const [c, h] = DS.el(box, `${text}<input type="color"><input type="text" maxlength="7" aria-label="${text} en HEX">`).querySelectorAll('input');
    c.value = h.value = obj[key];
    c.oninput = () => { obj[key] = h.value = c.value; changed(); };
    h.onchange = () => {
      const v = h.value.trim().toLowerCase().replace(/^#?/, '#');
      if (/^#[0-9a-f]{6}$/.test(v)) { obj[key] = c.value = v; changed(); }
      h.value = obj[key];
    };
  };

  DS.paintUI = (p, changed) => {
    const box = document.querySelector('#paint'), o = DS.obj(p), again = () => DS.paintUI(p, changed);
    const act = fn => () => { fn(); again(); changed(); };
    box.replaceChildren();
    DS.select(box, 'Relleno', { solid: 'Color liso', linear: 'Degradado lineal', radial: 'Degradado radial', segments: 'Segmentos' }, o.paint, v => act(() => o.paint = v)());
    if (o.paint === 'solid') return DS.color(box, 'Color', o, 'fill', changed);
    const seg = o.paint === 'segments', list = seg ? o.segments : o.stops;
    list.forEach((item, i) => {
      DS.color(box, `${seg ? 'Segmento' : 'Color'} ${i + 1}`, item, 'color', changed);
      DS.slider(box, seg ? 'Proporción' : 'Posición (%)', item, seg ? 'w' : 'at', seg ? 1 : 0, 100, changed);
      const row = box.appendChild(Object.assign(document.createElement('div'), { className: 'row' }));
      if (i && seg) DS.btn(row, 'Mover antes', act(() => list.splice(i - 1, 0, ...list.splice(i, 1))));
      if (list.length < 12) DS.btn(row, 'Duplicar', act(() => list.splice(i + 1, 0, { ...item })));
      if (list.length > (seg ? 1 : 2)) DS.btn(row, 'Quitar', act(() => list.splice(i, 1)));
    });
    if (list.length < 12) DS.btn(box, seg ? 'Añadir segmento' : 'Añadir color', act(() => list.push(seg ? { color: '#e36b70', w: 30 } : { color: '#e36b70', at: 100 })));
    if (o.paint === 'linear') DS.slider(box, 'Ángulo (grados)', o, 'angle', 0, 360, changed);
    if (seg) {
      DS.select(box, 'Transición', DS.joints, o.joint.type, v => act(() => o.joint.type = v)());
      if (o.joint.type !== 'straight') DS.slider(box, 'Tamaño de la transición (%)', o.joint, 'size', 0, o.joint.type === 'blend' ? 100 : 200, changed);
      if (['wave', 'teeth', 'irregular'].includes(o.joint.type)) DS.slider(box, 'Cantidad', o.joint, 'count', 1, 12, changed);
    }
  };
})();
