(() => {
  const defaults = { visible: true, locked: false, opacity: 100, x: 0, y: 0, w: 100, h: 100, rotation: 0, flipX: false, flipY: false, mirrorH: false, mirrorV: false, mirrorC: false, grouped: false };
  DS.obj = p => p.objects[Math.min(DS.layer || 0, p.objects.length - 1)];

  // Earlier steps normalize one object; run them for every layer
  const base = DS.normalize;
  DS.normalize = p => {
    p.objects.forEach((o, i) => { base({ objects: [o] }); DS.withDefaults(o, defaults); o.name ??= `Capa ${i + 1}`; });
    return p;
  };

  // Layers linked with "grouped" move together
  const move = (p, dx, dy) => {
    const list = p.objects;
    let first = list.indexOf(DS.obj(p)), last = first;
    while (first > 0 && list[first].grouped) first--;
    while (list[last + 1]?.grouped) last++;
    const clamp = n => +Math.max(-100, Math.min(100, n)).toFixed(1);
    list.slice(first, last + 1).filter(o => !o.locked).forEach(o => { o.x = clamp(o.x + dx); o.y = clamp(o.y + dy); });
  };

  DS.decorate = (svg, p) => {
    if (!svg || p.objects.length < 2) return;
    const o = DS.obj(p), w = p.length * o.w / 100, h = p.thickness * o.h / 100;
    svg.querySelector('[data-root]').insertAdjacentHTML('beforeend', `<rect transform="translate(${p.length * o.x / 100} ${p.thickness * o.y / 100}) rotate(${o.rotation} ${w / 2} ${h / 2})" width="${w}" height="${h}" fill="none" stroke="#8a72e8" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" pointer-events="none"/>`);
  };

  DS.layersUI = (p, changed) => {
    const box = document.querySelector('#layers'), list = p.objects;
    const refresh = () => { DS.normalize(p); DS.properties.render(p, changed); changed(); };
    DS.ctx = { p, changed, refresh };
    DS.layer = Math.max(0, Math.min(DS.layer || 0, list.length - 1));
    const i = DS.layer, o = list[i];
    const row = className => box.appendChild(Object.assign(document.createElement('div'), { className }));
    box.replaceChildren();
    for (let k = list.length - 1; k >= 0; k--) {
      const item = list[k], line = row('layer');
      const eye = Object.assign(document.createElement('input'), { type: 'checkbox', checked: item.visible });
      eye.setAttribute('aria-label', 'Visible: ' + item.name);
      eye.onchange = () => { item.visible = eye.checked; refresh(); };
      line.append(eye);
      const pick = DS.btn(line, '', () => { DS.layer = k; refresh(); });
      pick.textContent = item.name + (item.locked ? ' (bloqueada)' : '') + (item.grouped ? ' (unida)' : '');
      pick.setAttribute('aria-pressed', k === i);
      const swap = j => { [list[k], list[j]] = [list[j], list[k]]; DS.layer = j; refresh(); };
      const up = DS.btn(line, '↑', () => swap(k + 1)), down = DS.btn(line, '↓', () => swap(k - 1));
      up.setAttribute('aria-label', 'Traer adelante');
      down.setAttribute('aria-label', 'Enviar atrás');
      up.disabled = k === list.length - 1;
      down.disabled = k === 0;
    }
    const add = layer => { list.splice(i + 1, 0, layer); DS.layer = i + 1; refresh(); };
    const bar = row('row');
    if (list.length < 8) {
      DS.btn(bar, 'Añadir capa', () => add({ ...DS.newProject().objects[0], fill: '#f2a65a', name: `Capa ${list.length + 1}`, h: 40, y: 30 }));
      DS.btn(bar, 'Duplicar', () => add({ ...structuredClone(o), id: DS.uid(), name: o.name + ' (copia)', grouped: false }));
    }
    if (list.length > 1 && !o.locked) DS.btn(bar, 'Eliminar', () => { list.splice(i, 1); DS.layer = Math.max(0, i - 1); refresh(); });

    const check = (text, key) => {
      const c = DS.el(box, `${text}<input type="checkbox">`).querySelector('input');
      c.checked = o[key];
      c.onchange = () => { o[key] = c.checked; refresh(); };
    };
    check('Bloquear capa', 'locked');
    ['#shapes', '#params', '#ends', '#paint', '#patterns', '#border'].forEach(s => document.querySelector(s).inert = o.locked);
    document.querySelector('#editing').textContent = list.length > 1 ? `Editando: ${o.name}` : '';
    if (o.locked) return;

    const name = DS.el(box, 'Nombre de la capa<input class="wide" maxlength="30">').querySelector('input');
    name.value = o.name;
    name.onchange = () => { o.name = name.value.trim() || 'Capa'; refresh(); };
    const pos = { get x() { return o.x; }, set x(v) { move(p, v - o.x, 0); }, get y() { return o.y; }, set y(v) { move(p, 0, v - o.y); } };
    [['Opacidad de la capa (%)', o, 'opacity', 0, 100], ['Posición a lo largo (%)', pos, 'x', -100, 100], ['Posición a lo ancho (%)', pos, 'y', -100, 100],
      ['Largo de la capa (%)', o, 'w', 1, 100], ['Grosor de la capa (%)', o, 'h', 1, 100], ['Rotación (grados)', o, 'rotation', -180, 180]
    ].forEach(([text, target, key, min, max]) => DS.slider(box, text, target, key, min, max, changed));
    check('Simetría entre extremos', 'mirrorH');
    check('Simetría entre bordes', 'mirrorV');
    check('Simetría central', 'mirrorC');
    check('Invertir a lo largo', 'flipX');
    check('Invertir a lo ancho', 'flipY');
    if (i) check('Mover junto con la capa de abajo', 'grouped');
  };

  // Touch: tap a layer to select it, drag to move it
  const stage = document.querySelector('#stage');
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    const hit = e.target.closest('[data-layer]');
    if (!hit || !DS.ctx) return;
    const inverse = stage.querySelector('[data-root]').getScreenCTM().inverse();
    const at = ev => new DOMPoint(ev.clientX, ev.clientY).matrixTransform(inverse);
    DS.layer = +hit.dataset.layer;
    drag = DS.obj(DS.ctx.p).locked ? null : { at, last: at(e), moved: false };
    stage.setPointerCapture(e.pointerId);
    DS.ctx.refresh();
  });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    const now = drag.at(e), { p, changed } = DS.ctx;
    const dx = (now.x - drag.last.x) / p.length * 100, dy = (now.y - drag.last.y) / p.thickness * 100;
    // Ignore finger jitter and sub-0.1% steps so that a tap does not move the layer
    const m = stage.querySelector('[data-root]').getScreenCTM();
    if (!drag.moved && Math.hypot(now.x - drag.last.x, now.y - drag.last.y) * Math.hypot(m.a, m.b) < 4) return;
    drag.moved = true;
    drag.last = now;
    move(p, dx, dy);
    changed();
  });
  ['pointerup', 'pointercancel'].forEach(type => stage.addEventListener(type, () => {
    if (drag?.moved) DS.ctx.refresh();
    drag = null;
  }));
})();
