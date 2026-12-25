(() => {
  DS.rng = seed => () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const hex = (h, s, l) => {
    const a = s * Math.min(l, 1 - l);
    const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
    return `#${f(0)}${f(8)}${f(4)}`;
  };
  DS.schemes = { analog: 'Análogos', complement: 'Complementarios', triad: 'Tríada', mono: 'Monocromática' };
  DS.palette = (scheme, R) => {
    const h = R() * 360;
    return Array.from({ length: 5 }, (_, i) => {
      const hue = { analog: h + i * 22, complement: h + (i % 2) * 180 + i * 6, triad: h + (i % 3) * 120, mono: h }[scheme] % 360;
      return hex(hue, .5 + R() * .35, .18 + .68 * (i + R() * .5) / 5);
    });
  };

  const keys = Object.keys;
  const full = { name: 'Completo', shapes: keys(DS.shapes), patterns: keys(DS.patternNames), paints: ['solid', 'linear', 'segments', 'segments'], joints: keys(DS.joints), ends: keys(DS.ends), endChance: .5 };
  DS.modes = {
    full,
    minimal: { name: 'Minimalista', shapes: ['rounded-rectangle', 'capsule', 'points'], patterns: [], paints: ['solid', 'solid', 'linear'], joints: ['straight'], ends: ['semi', 'point'], endChance: .3 },
    geometric: { name: 'Geométrico', shapes: ['rounded-rectangle', 'points', 'diagonal', 'trapezoid', 'zigzag'], patterns: ['square', 'triangle', 'diamond', 'hexagon', 'stripes', 'grid', 'checker', 'honeycomb', 'zigzags', 'cross'], paints: ['solid', 'segments'], joints: ['straight', 'diagonal', 'teeth'], ends: ['point', 'diagonal', 'notch', 'teeth'], endChance: .5 },
    organic: { name: 'Orgánico', shapes: ['capsule', 'wave', 'scallop', 'rounded-rectangle'], patterns: ['dot', 'blob', 'drop', 'ring', 'wavelines'], paints: ['segments', 'linear'], joints: ['wave', 'curve', 'round', 'irregular', 'blend'], ends: ['semi', 'wave', 'irregular'], endChance: .4 },
    ornamental: { name: 'Ornamental', shapes: ['rounded-rectangle', 'ribbon', 'scallop'], patterns: ['flower', 'spiral', 'concentric', 'star', 'heart', 'semicircle', 'chevron'], paints: ['solid', 'segments'], joints: ['curve', 'round'], ends: ['concave', 'notch', 'semi'], endChance: .6 },
    colorful: { ...full, name: 'Colorido', scheme: 'triad', paints: ['segments'] },
    mono: { ...full, name: 'Monocromático', scheme: 'mono' }
  };

  DS.generate = (seed, mode, p, sym) => {
    const R = DS.rng(seed), M = DS.modes[mode], T = p.thickness;
    const pick = list => list[Math.floor(R() * list.length)], int = (a, b) => Math.round(a + R() * (b - a));
    const colors = DS.palette(M.scheme || pick(keys(DS.schemes)), R);
    const type = pick(M.shapes), r = R() < .5 ? Math.floor(T / 2) : int(0, T / 4);
    const end = () => ({ type: pick(M.ends), size: int(30, 130), count: int(1, 4), seed: int(1, 99) });
    const start = end();
    let segments = Array.from({ length: int(2, 4) }, (_, i) => ({ color: colors[(i + 1) % 5], w: int(10, 60) }));
    if (sym) segments = [...segments, ...segments.map(s => ({ ...s })).reverse()];
    const patterns = [];
    if (M.patterns.length && R() < .85) {
      const q = { type: pick(M.patterns), color: pick([colors[0], colors[4]]), size: int(Math.max(3, T * .15), Math.max(4, T * .4)), gap: int(2, T * .25), rotation: pick([0, 0, 30, 45, 150]), opacity: int(60, 100), progression: int(-90, 0), from: 0, to: int(30, 70), layout: pick(['rows', 'rows', 'random']), seed: int(1, 999) };
      patterns.push(q);
      if (sym) patterns.push({ ...q, from: 100 - q.to, to: 100, progression: -q.progression, rotation: (180 - q.rotation) % 360 });
      else if (R() < .35) patterns.push({ ...q, type: pick(M.patterns), from: q.to, to: 100, progression: -q.progression, opacity: 50 });
    }
    return {
      id: DS.uid(), name: 'Capa 1', type, fill: colors[2], paint: pick(M.paints), angle: 0,
      stops: (sym ? [0, 4, 0] : [0, 2, 4]).map((c, i) => ({ color: colors[c], at: i * 50 })), segments,
      joint: { type: pick(M.joints), size: int(30, 140), count: int(1, 3) },
      params: { tl: r, tr: r, br: r, bl: r, count: int(4, 16), depth: int(30, 90), tip: int(30, 120), mode: pick(['mirror', 'parallel']) },
      ends: R() < M.endChance ? { linked: !!sym, start, end: sym ? { ...start } : end() } : {},
      patterns,
      border: { type: R() < .3 ? pick(['solid', 'double', 'dashed']) : 'none', color: colors[0], width: int(2, 4) }
    };
  };

  // Every colour actually visible in a layer
  DS.slots = o => [
    ...(o.paint === 'solid' ? [[o, 'fill']] : (o.paint === 'segments' ? o.segments : o.stops).map(s => [s, 'color'])),
    ...o.patterns.flatMap(q => q.alt ? [[q, 'color'], [q, 'color2']] : [[q, 'color']]),
    ...(o.border.type === 'none' ? [] : [[o.border, 'color']])
  ];
  // Swap colours keeping the light/dark order, so contrast survives
  DS.recolor = (objects, palette) => {
    const lum = c => { const n = parseInt(c.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .6 + (n & 255) * .1; };
    const all = objects.flatMap(DS.slots);
    const used = [...new Set(all.map(([o, k]) => o[k]))].sort((a, b) => lum(a) - lum(b));
    const next = [...new Set(palette)].sort((a, b) => lum(a) - lum(b));
    all.forEach(([o, k]) => {
      const i = used.length === 1 ? Math.floor(next.length / 2) : Math.round(used.indexOf(o[k]) * (next.length - 1) / (used.length - 1));
      o[k] = next[i];
    });
  };

  // Same dimensions and structure; new colours, motifs and transitions
  DS.vary = (objects, seed) => {
    const R = DS.rng(seed), pick = list => list[Math.floor(R() * list.length)];
    const next = structuredClone(objects);
    DS.recolor(next, DS.palette(pick(keys(DS.schemes)), R));
    next.forEach(o => {
      if (o.paint === 'segments') o.joint.type = pick(keys(DS.joints));
      o.patterns.forEach(q => { q.type = pick(keys(DS.patternNames)); q.seed = Math.floor(R() * 999); });
    });
    return next;
  };

  DS.combine = (p, other, how) => {
    DS.normalize(other);
    const theirs = structuredClone(other.objects);
    if (how === 'colors') return DS.recolor(p.objects, theirs.flatMap(DS.slots).map(([o, k]) => o[k]));
    if (how === 'patterns') {
      const list = theirs.flatMap(o => o.patterns).slice(0, 4);
      if (!list.length) return 'Ese divisor no tiene patrones.';
      DS.obj(p).patterns = list;
      return;
    }
    if (p.objects.length + theirs.length > 8) return 'El resultado pasaría de 8 capas.';
    theirs.forEach(o => o.id = DS.uid());
    if (how === 'split') {
      [[p.objects, 0], [theirs, 50]].forEach(([list, from]) => list.forEach(o => Object.assign(o, { w: o.w / 2, x: from + o.x / 2, mirrorH: false, mirrorC: false })));
    } else theirs.forEach(o => o.opacity = Math.round(o.opacity / 2));
    p.objects.push(...theirs);
  };
})();
