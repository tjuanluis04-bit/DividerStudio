(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);
  let current = null, timer = null;
  const status = t => $('#status').textContent = t;
  const button = (text, onclick) => Object.assign(document.createElement('button'), { textContent: text, onclick });

  async function flush() {
    if (!timer) return;
    clearTimeout(timer); timer = null;
    DS.history.push(current);
    current.updated = Date.now();
    try { await DS.db.put(current); status('Guardado'); }
    catch { status('No se pudo guardar. Revisa el espacio libre.'); }
  }
  function save() { status('Guardando…'); clearTimeout(timer); timer = setTimeout(flush, 400); }

  const props = () => DS.properties.render(current, () => { paint(); save(); });

  let frame = 0, section = 'inicio';
  function paint() {
    DS.normalize(current);
    $$('[data-k]').forEach(i => i.value = current[i.dataset.k]);
    // At most one redraw per frame while a slider or a finger is moving
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      $('#stage').innerHTML = DS.svg(current);
      DS.decorate($('#stage svg'), current);
    });
  }
  function show(id) {
    section = id;
    $$('section').forEach(s => s.hidden = s.id !== id);
    $$('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.go === id ? 'page' : 'false'));
  }
  function open(p) {
    current = p;
    $('#name').value = p.name;
    $('#orientation').value = p.orientation;
    status(''); DS.layer = 0; DS.normalize(p); paint(); props(); DS.history.reset(current); show('editor');
  }
  async function create() { await flush(); open(DS.newProject()); save(); }

  async function go(id) {
    await flush();
    if (id === 'editor') {
      // The library may have changed or deleted the open project
      const saved = current && (await DS.db.all()).find(x => x.id === current.id);
      if (!saved) return create();
      return JSON.stringify(saved) === JSON.stringify(current) ? show(id) : open(saved);
    }
    show(id);
    if (id === 'inicio') DS.library.home();
    if (id === 'biblioteca') DS.library.show();
  }

  $$('nav button').forEach(b => b.onclick = () => go(b.dataset.go));
  $('#new').onclick = create;
  $('#random').onclick = async () => {
    await flush();
    const p = DS.newProject();
    p.name = 'Divisor aleatorio';
    p.objects = [DS.generate(Math.floor(Math.random() * 1e6) + 1, 'full', p)];
    open(p); save();
  };
  const travel = async d => {
    await flush();
    if (!DS.history.step(current, d)) return;
    DS.normalize(current);
    $('#orientation').value = current.orientation;
    paint(); props(); save();
  };
  $('#undo').onclick = () => travel(-1);
  $('#redo').onclick = () => travel(1);
  $('#name').oninput = e => { current.name = e.target.value.trim() || 'Divisor sin nombre'; save(); };
  $('#orientation').onchange = e => { current.orientation = e.target.value; paint(); props(); save(); };
  $$('[data-k]').forEach(i => i.addEventListener(i.type === 'range' ? 'input' : 'change', () => {
    const v = DS.clamp(i.dataset.k, i.value, current);
    if (v !== null) { current[i.dataset.k] = v; save(); }
    paint(); props();
  }));
  const theme = t => { document.documentElement.dataset.theme = t; $('#theme').value = t; };
  let saved; try { saved = localStorage.getItem('theme'); } catch {}
  theme(saved || 'dark');
  $('#theme').onchange = e => { theme(e.target.value); try { localStorage.setItem('theme', e.target.value); } catch {} };
  document.addEventListener('visibilitychange', () => document.hidden && flush());
  // Android back button: return to Inicio first, then leave the app
  const cap = window.Capacitor;
  const back = () => section === 'inicio' ? cap.nativePromise('App', 'exitApp', {}) : go('inicio');
  if (cap?.addListener) cap.addListener('App', 'backButton', back);
  else cap?.Plugins?.App?.addListener?.('backButton', back);
  DS.library.init(open);
  go('inicio');
})();
