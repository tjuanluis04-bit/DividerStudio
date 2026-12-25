(() => {
  const box = document.querySelector('#generate');
  const state = { mode: 'full', sym: false, scheme: 'analog', how: 'split' };
  const newSeed = () => Math.floor(Math.random() * 1e6) + 1;
  const apply = objects => { DS.ctx.p.objects = objects; DS.layer = 0; DS.ctx.refresh(); };
  const div = className => box.appendChild(Object.assign(document.createElement('div'), { className }));

  DS.select(box, 'Estilo', Object.fromEntries(Object.entries(DS.modes).map(([k, m]) => [k, m.name])), state.mode, v => state.mode = v);
  const sym = DS.el(box, 'Simétrico<input type="checkbox">').querySelector('input');
  const seed = DS.el(box, 'Semilla<input type="number" class="wide" min="1">').querySelector('input');
  seed.value = newSeed();
  const run = () => apply([DS.generate(+seed.value || 1, state.mode, DS.ctx.p, sym.checked)]);
  DS.btn(box, 'Generar diseño nuevo', () => { seed.value = newSeed(); run(); });
  DS.btn(box, 'Recuperar el de esta semilla', run);

  DS.select(box, 'Paleta', DS.schemes, state.scheme, v => state.scheme = v);
  DS.btn(box, 'Cambiar colores', () => { DS.recolor(DS.ctx.p.objects, DS.palette(state.scheme, DS.rng(newSeed()))); DS.ctx.refresh(); });

  let variants = [], source = null, save = null;
  DS.btn(box, 'Ver 6 variantes', () => {
    const p = DS.ctx.p;
    source = p.id;
    variants = Array.from({ length: 6 }, () => ({ ...structuredClone(p), objects: DS.vary(p.objects, newSeed()) }));
    show();
  });
  const grid = div('variants');
  save = DS.btn(box, '', async () => {
    save.disabled = true;
    for (const [i, v] of variants.entries()) await DS.db.put({ ...v, id: DS.uid(), name: `${v.name} · variante ${i + 1}`, updated: Date.now() });
    save.textContent = 'Guardadas en la biblioteca';
  });
  const show = () => {
    save.hidden = !variants.length;
    save.disabled = false;
    save.textContent = 'Guardar las 6 en la biblioteca';
    grid.replaceChildren();
    variants.forEach((v, i) => {
      const b = DS.btn(grid, '', () => { if (DS.ctx.p.id === source) apply(structuredClone(v.objects)); });
      b.innerHTML = DS.svg(v);
      b.setAttribute('aria-label', `Usar la variante ${i + 1}`);
    });
  };
  show();

  const others = DS.el(box, 'Combinar con<select></select>').querySelector('select');
  DS.select(box, 'Cómo combinar', { split: 'Mitad y mitad', over: 'Superponer', colors: 'Usar sus colores', patterns: 'Usar sus patrones' }, state.how, v => state.how = v);
  let note = null;
  DS.btn(box, 'Combinar', async () => {
    const other = (await DS.db.all()).find(x => x.id === others.value);
    if (!other) { note.textContent = 'Necesitas otro divisor guardado.'; return; }
    note.textContent = DS.combine(DS.ctx.p, other, state.how) || '';
    DS.ctx.refresh();
  });
  note = div('note');

  box.closest('details').addEventListener('toggle', async () => {
    variants = []; show();
    const list = (await DS.db.all()).filter(x => x.id !== DS.ctx?.p.id);
    others.replaceChildren(...list.map(x => new Option(x.name, x.id)));
  });
})();
