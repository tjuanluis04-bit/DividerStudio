(() => {
  const $ = s => document.querySelector(s);
  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  const view = { tab: 'all', q: '', sort: 'recent', category: '', grid: false };
  let openProject, shown = [];

  const thumb = (p, label, onclick) => {
    const b = el('button', { className: 'thumb', onclick });
    b.innerHTML = DS.svg(p);
    b.setAttribute('aria-label', `${label} ${p.name}`);
    return b;
  };
  const useTemplate = async t => {
    const p = structuredClone(t);
    delete p.builtin; delete p.category;
    Object.assign(p, { id: DS.uid(), created: Date.now(), updated: Date.now(), template: false, favorite: false, collection: '' });
    await DS.db.put(p);
    openProject(p);
  };
  const templateCard = t => {
    const card = el('article');
    card.append(thumb(t, 'Usar la plantilla', () => useTemplate(t)), el('span', { textContent: `${t.name} · ${t.category}` }));
    return card;
  };

  const card = (p, refresh) => {
    const put = async () => { p.updated = Date.now(); await DS.db.put(p); refresh(); };
    const c = el('article'), head = el('div', { className: 'head' }), more = el('details'), row = el('div', { className: 'row' });
    const star = el('button', { textContent: p.favorite ? '★' : '☆', onclick: async () => { p.favorite = !p.favorite; await DS.db.put(p); refresh(); } });
    star.setAttribute('aria-label', 'Favorito');
    star.setAttribute('aria-pressed', !!p.favorite);
    head.append(el('span', { textContent: p.name }), star);
    more.append(el('summary', { textContent: 'Opciones' }));
    const field = (text, value, save) => {
      const label = el('label', { textContent: text }), input = el('input', { className: 'wide', value, maxLength: 40 });
      input.onchange = () => { save(input.value.trim()); put(); };
      label.append(input);
      more.append(label);
      return input;
    };
    field('Nombre', p.name, v => p.name = v || p.name);
    field('Colección', p.collection || '', v => p.collection = v).setAttribute('list', 'collections');
    const button = (text, onclick) => row.appendChild(el('button', { textContent: text, onclick }));
    button('Duplicar', async () => { await DS.db.put({ ...structuredClone(p), id: DS.uid(), name: p.name + ' (copia)', updated: Date.now() }); refresh(); });
    button('Copiar estilo', () => { DS.style = structuredClone(p.objects); refresh(); });
    if (DS.style) button('Pegar estilo', () => { p.objects = structuredClone(DS.style); put(); });
    button(p.template ? 'Quitar de plantillas' : 'Hacer plantilla', () => { p.template = !p.template; put(); });
    const del = button('Eliminar', async () => {
      if (del.textContent === 'Eliminar') { del.textContent = '¿Confirmar?'; return; }
      await DS.db.remove(p.id);
      refresh();
    });
    del.className = 'danger';
    more.append(row);
    c.append(thumb(p, 'Abrir', () => openProject(p)), head, more);
    return c;
  };

  // One damaged design must not hide the rest
  const safeCard = (p, refresh) => {
    try { return card(p, refresh); } catch {
      const c = el('article', { textContent: `${p.name || 'Diseño'}: está dañado. ` });
      const del = c.appendChild(el('button', { textContent: 'Eliminar', className: 'danger', onclick: async () => {
        if (del.textContent === 'Eliminar') { del.textContent = '¿Confirmar?'; return; }
        await DS.db.remove(p.id);
        refresh();
      } }));
      return c;
    }
  };
  const read = async target => {
    try { return await DS.db.all(); } catch { $(target).textContent = 'No se pudieron leer los diseños. Cierra la app y ábrela de nuevo.'; return null; }
  };

  const fill = (target, items, make, empty) => {
    $(target).replaceChildren(...items.map(make));
    if (!items.length) $(target).textContent = empty;
  };

  const home = async () => {
    const projects = await read('#recent');
    if (!projects) return;
    fill('#recent', projects.slice(0, 3), p => safeCard(p, home), 'Aún no hay divisores. Toca Crear para empezar.');
    fill('#favorites', projects.filter(p => p.favorite).slice(0, 3), p => safeCard(p, home), 'Marca un diseño con ☆ para verlo aquí.');
    fill('#featured', DS.templates().slice(0, 4), templateCard, '');
  };

  const show = async () => {
    const projects = await read('#all'), box = $('#all');
    if (!projects) return;
    const names = [...new Set(projects.map(p => p.collection).filter(Boolean))].sort();
    $('#collections').replaceChildren(...names.map(n => el('option', { value: n })));
    box.className = view.grid ? 'cards' : '';
    const templates = view.tab === 'templates';
    let items = templates ? [...projects.filter(p => p.template), ...DS.templates()] : projects;
    if (view.tab === 'favorites') items = items.filter(p => p.favorite);
    if (view.tab === 'collections') items = items.filter(p => p.collection);
    const q = view.q.toLowerCase();
    items = items.filter(p => `${p.name} ${p.collection || ''} ${p.category || ''}`.toLowerCase().includes(q));
    if (templates && view.category) items = items.filter(p => p.category === view.category);
    if (view.sort === 'name') items = [...items].sort((a, b) => a.name.localeCompare(b.name));
    shown = items;
    const make = p => p.builtin ? templateCard(p) : safeCard(p, show);
    box.replaceChildren();
    if (view.tab === 'collections') names.forEach(n => {
      const group = items.filter(p => p.collection === n);
      if (group.length) box.append(el('h2', { textContent: n }), ...group.map(make));
    });
    else box.append(...items.map(make));
    if (!box.children.length) box.textContent = view.tab === 'collections' ? 'Escribe una colección en las Opciones de un diseño.' : 'No hay diseños que mostrar.';
  };

  DS.library = {
    home, show,
    init(open) {
      openProject = open;
      const bar = $('#libbar'), set = key => value => { view[key] = value; show(); };
      DS.select(bar, 'Mostrar', { all: 'Mis diseños', favorites: 'Favoritos', templates: 'Plantillas', collections: 'Colecciones' }, view.tab, set('tab'));
      const search = DS.el(bar, 'Buscar<input type="search" class="wide">').querySelector('input');
      search.oninput = () => set('q')(search.value);
      DS.select(bar, 'Ordenar', { recent: 'Recientes', name: 'Por nombre' }, view.sort, set('sort'));
      DS.select(bar, 'Categoría de plantilla', Object.fromEntries([['', 'Todas'], ...DS.categories.map(c => [c, c])]), view.category, set('category'));
      DS.btn(bar, 'Cambiar vista: lista o cuadrícula', () => set('grid')(!view.grid));
      const many = DS.btn(bar, 'Exportar los mostrados (PNG)', () => DS.exportMany(shown, many, status));
      const status = bar.appendChild(Object.assign(document.createElement('p'), { className: 'note', role: 'status' }));
    }
  };
})();
