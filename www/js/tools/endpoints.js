(() => {
  const arc = t => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
  const tri = x => 1 - Math.abs(2 * (x - Math.floor(x)) - 1);
  const rnd = (seed, i) => { const x = Math.sin(seed * 999 + i * 127.1) * 43758.5453; return x - Math.floor(x); };
  DS.ends = {
    straight: ['Según la forma', []], flat: ['Recto', []], round: ['Redondeado', ['size']], semi: ['Semicircular', []],
    concave: ['Cóncavo', ['size']], point: ['Punta', ['size', 'curve']], diagonal: ['Diagonal', ['size', 'flip']],
    notch: ['Recortado', ['size']], teeth: ['Dentado', ['size', 'count']], wave: ['Ondulado', ['size', 'count']],
    irregular: ['Irregular', ['size', 'count', 'seed']], fade: ['Transparente', ['size']]
  };
  DS.endShapes = ['rounded-rectangle', 'wave', 'scallop', 'zigzag'];
  DS.endDefaults = { type: 'straight', size: 50, curve: 0, count: 3, flip: false, seed: 1 };
  DS.depth = (e, L, T) => Math.min(e.type === 'semi' ? T / 2 : T * e.size / 100, L / 2);

  // Distance from the tip to the outline at height t (0..1); never beyond depth d.
  const inset = (e, t, d, T) => {
    switch (e.type) {
      case 'round': {
        const r = Math.min(d / 2, T / 2), y = Math.min(t, 1 - t) * T;
        return y < r ? r - Math.sqrt(r * r - (r - y) ** 2) : 0;
      }
      case 'semi': return d * (1 - arc(t));
      case 'concave': return d * arc(t);
      case 'point': return d * Math.abs(2 * t - 1) ** (2 ** (e.curve / 50));
      case 'diagonal': return d * (e.flip ? 1 - t : t);
      case 'notch': return d * (1 - Math.abs(2 * t - 1));
      case 'teeth': return d * tri(t * e.count);
      case 'wave': return d * (1 - Math.cos(2 * Math.PI * e.count * t)) / 2;
      default: return 0;
    }
  };
  const profile = (e, L, T) => {
    const d = DS.depth(e, L, T);
    if (e.type === 'irregular') {
      const n = e.count * 3, v = Array.from({ length: n + 1 }, (_, i) => rnd(e.seed, i));
      const min = Math.min(...v), range = Math.max(...v) - min || 1;
      return v.map((x, i) => [d * (x - min) / range, T * i / n]);
    }
    const linear = ['teeth', 'wave', 'diagonal', 'notch'].includes(e.type);
    const N = e.type === 'teeth' ? e.count * 2 : e.type === 'wave' ? e.count * 24 : 96;
    return Array.from({ length: N + 1 }, (_, i) => {
      const t = linear ? i / N : (1 - Math.cos(Math.PI * i / N)) / 2;
      return [inset(e, t, d, T), T * t];
    });
  };
  DS.endLines = (ends, L, T, left, right) => {
    const line = pts => 'M' + pts.map(p => p.map(n => +n.toFixed(2)).join(' ')).join('L');
    return (left ? line(profile(ends.start, L, T)) : '') + (right ? line(profile(ends.end, L, T).map(([x, y]) => [L - x, y])) : '');
  };
  DS.endsPath = (ends, L, T) => {
    const right = profile(ends.end, L, T).map(([x, y]) => [L - x, y]);
    const left = profile(ends.start, L, T).reverse();
    return 'M' + [...right, ...left].map(p => p.map(n => +n.toFixed(2)).join(' ')).join('L') + 'Z';
  };

  const base = DS.normalize;
  DS.normalize = p => {
    base(p);
    const o = DS.obj(p);
    o.ends = DS.withDefaults(o.ends, { linked: false });
    o.ends.start = DS.withDefaults(o.ends.start, DS.endDefaults);
    o.ends.end = DS.withDefaults(o.ends.end, DS.endDefaults);
    return p;
  };

  DS.endsUI = (p, changed) => {
    const box = document.querySelector('#ends'), o = DS.obj(p), again = () => DS.endsUI(p, changed);
    box.replaceChildren();
    if (!DS.endShapes.includes(o.type)) {
      box.textContent = 'Esta forma ya define sus extremos. Elige Rectángulo, Ondas, Festón o Zigzag para personalizarlos.';
      return;
    }
    const el = html => { const l = document.createElement('label'); l.innerHTML = html; box.append(l); return l; };
    const sync = () => { if (o.ends.linked) o.ends.end = { ...o.ends.start }; changed(); };
    const link = el('Extremos iguales<input type="checkbox">').querySelector('input');
    link.checked = o.ends.linked;
    link.onchange = () => { o.ends.linked = link.checked; sync(); again(); };
    const v = p.orientation === 'vertical';
    for (const side of o.ends.linked ? ['start'] : ['start', 'end']) {
      const e = o.ends[side];
      const name = o.ends.linked ? 'Ambos extremos' : side === 'start' ? (v ? 'Extremo superior' : 'Extremo izquierdo') : (v ? 'Extremo inferior' : 'Extremo derecho');
      const s = el(`${name}<select>${Object.entries(DS.ends).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('')}</select>`).querySelector('select');
      s.value = e.type;
      s.onchange = () => { e.type = s.value; sync(); again(); };
      for (const k of DS.ends[e.type][1]) {
        if (k === 'flip') {
          const c = el('Invertir inclinación<input type="checkbox">').querySelector('input');
          c.checked = e.flip;
          c.onchange = () => { e.flip = c.checked; sync(); };
        } else if (k === 'seed') {
          const b = Object.assign(document.createElement('button'), { textContent: 'Otra variación', onclick: () => { e.seed++; sync(); } });
          box.append(b);
        } else {
          const [text, min, max] = { size: ['Tamaño (%)', 5, 200], curve: ['Curvatura', -100, 100], count: ['Cantidad', 1, 12] }[k];
          const [r, n] = el(`${text}<input type="range" min="${min}" max="${max}"><input type="number" aria-label="${text}">`).querySelectorAll('input');
          const set = raw => { e[k] = Math.min(max, Math.max(min, Math.round(+raw) || 0)); r.value = n.value = e[k]; sync(); };
          r.value = n.value = e[k];
          r.oninput = () => set(r.value);
          n.onchange = () => set(n.value);
        }
      }
    }
  };
})();
