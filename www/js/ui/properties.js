DS.properties = {
  render(p, changed) {
    DS.endsUI(p, changed);
    DS.paintUI(p, changed);
    DS.borderUI(p, changed);
    DS.patternUI(p, changed);
    DS.layersUI(p, changed);
    const o = DS.obj(p), q = o.params, again = () => DS.properties.render(p, changed);
    const box = document.querySelector('#params');
    document.querySelector('#shapes').replaceChildren(...Object.entries(DS.shapes).map(([id, [name]]) => {
      const b = document.createElement('button');
      const d = DS.path({ type: id, params: { ...DS.defaults, tl: 6, tr: 6, br: 6, bl: 6, count: 4 } }, 64, 20);
      b.innerHTML = `<svg viewBox="0 0 64 20" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>${name}`;
      b.setAttribute('aria-pressed', o.type === id);
      b.onclick = () => { o.type = id; again(); changed(); };
      return b;
    }));
    box.replaceChildren();
    for (const k of DS.shapes[o.type][1]) {
      const label = document.createElement('label');
      box.append(label);
      if (k === 'mode') {
        label.innerHTML = 'Bordes<select><option value="mirror">En espejo</option><option value="parallel">Paralelos</option></select>';
        const s = label.querySelector('select');
        s.value = q.mode;
        s.onchange = () => { q.mode = s.value; changed(); };
        continue;
      }
      const corner = ['all', 'tl', 'tr', 'br', 'bl'].includes(k);
      let [text, min, max] = DS.params[k];
      if (corner) max = Math.floor(Math.min(p.length, p.thickness) / 2);
      if (p.orientation === 'vertical') text = DS.params[{ tr: 'bl', bl: 'tr' }[k] || k][0];
      label.innerHTML = `${text}<input type="range" min="${min}" max="${max}"><input type="number" aria-label="${text}">`;
      const [range, num] = label.querySelectorAll('input');
      const key = k === 'all' ? 'tl' : k;
      range.value = num.value = Math.min(q[key], max);
      const set = raw => {
        if (raw === '' || !Number.isFinite(+raw)) { num.value = range.value; return; }
        const n = Math.min(max, Math.max(min, Math.round(+raw)));
        (k === 'all' ? ['tl', 'tr', 'br', 'bl'] : [k]).forEach(c => q[c] = n);
        range.value = num.value = n;
        changed();
      };
      range.oninput = () => set(range.value);
      num.onchange = () => { set(num.value); if (k === 'all') again(); };
      if (k === 'all') range.onchange = again;
    }
  }
};
