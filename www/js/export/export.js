(() => {
  const $ = s => document.querySelector(s);
  const opts = { format: 'png', scale: 2, transparent: true, bg: '#ffffff', margin: 0 };
  try { Object.assign(opts, JSON.parse(localStorage.getItem('export'))); } catch {}
  const note = box => box.appendChild(Object.assign(document.createElement('p'), { className: 'note', role: 'status' }));
  const fileName = (name, ext) => (name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-') || 'divisor') + '.' + ext;
  const size = p => {
    const v = p.orientation === 'vertical';
    return [(v ? p.thickness : p.length) + 2 * opts.margin, (v ? p.length : p.thickness) + 2 * opts.margin];
  };

  // Standalone vector drawing with margin and optional background
  const svgText = (p, scale = 1) => {
    const [W, H] = size(p);
    const bg = opts.transparent ? '' : `<rect width="${W}" height="${H}" fill="${opts.bg}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * scale}" height="${H * scale}" viewBox="0 0 ${W} ${H}">${bg}<g transform="translate(${opts.margin} ${opts.margin})">${DS.svg(p)}</g></svg>`;
  };
  const raster = (p, scale) => new Promise((ok, no) => {
    const [W, H] = size(p), width = Math.round(W * scale), height = Math.round(H * scale);
    if (width > 8192 || height > 8192 || width * height > 16e6) return no(new Error(`${width} × ${height} px es demasiado grande: reduce la resolución o las medidas.`));
    const img = new Image();
    img.onload = () => {
      const canvas = Object.assign(document.createElement('canvas'), { width, height });
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      ok(canvas);
    };
    img.onerror = () => no(new Error('No se pudo dibujar el diseño.'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText(p, scale));
  });
  const png = async p => {
    const canvas = await raster(p, opts.scale);
    return new Promise((ok, no) => canvas.toBlob(blob => blob ? ok(blob) : no(new Error('No hay memoria suficiente para el PNG.')), 'image/png'));
  };

  // One-page PDF holding a lossless image with transparency
  const deflate = async bytes => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const pdf = async p => {
    const canvas = await raster(p, opts.scale);
    const { width, height } = canvas, [W, H] = size(p);
    const rgba = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    const rgb = new Uint8Array(width * height * 3), alpha = new Uint8Array(width * height);
    for (let i = 0, j = 0, k = 0; i < alpha.length; i++, j += 4, k += 3) {
      rgb[k] = rgba[j]; rgb[k + 1] = rgba[j + 1]; rgb[k + 2] = rgba[j + 2]; alpha[i] = rgba[j + 3];
    }
    const parts = [], offsets = [], encoder = new TextEncoder();
    let length = 0;
    const push = x => { const bytes = typeof x === 'string' ? encoder.encode(x) : x; parts.push(bytes); length += bytes.length; };
    const object = (n, dict, stream) => {
      offsets[n] = length;
      push(`${n} 0 obj\n`);
      if (stream) { push(`<< ${dict} /Length ${stream.length} >>\nstream\n`); push(stream); push('\nendstream'); }
      else push(`<< ${dict} >>`);
      push('\nendobj\n');
    };
    const pw = W * .75, ph = H * .75;
    const image = `/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /BitsPerComponent 8 /Filter /FlateDecode`;
    push('%PDF-1.4\n');
    object(1, '/Type /Catalog /Pages 2 0 R');
    object(2, '/Type /Pages /Kids [3 0 R] /Count 1');
    object(3, `/Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /I 5 0 R >> >> /Contents 4 0 R`);
    object(4, '', encoder.encode(`q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`));
    object(5, `${image} /ColorSpace /DeviceRGB /SMask 6 0 R`, await deflate(rgb));
    object(6, `${image} /ColorSpace /DeviceGray`, await deflate(alpha));
    const xref = length;
    push(`xref\n0 7\n0000000000 65535 f \n${offsets.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  };
  const build = async (p, format) => ({
    name: fileName(p.name, format),
    blob: format === 'svg' ? new Blob([svgText(p)], { type: 'image/svg+xml' }) : format === 'pdf' ? await pdf(p) : await png(p)
  });

  // In the APK the files go through the Android share sheet; a browser downloads them
  const base64 = blob => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(blob); });
  const deliver = async files => {
    const cap = window.Capacitor;
    if (!cap?.nativePromise) {
      for (const f of files) {
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f.blob), download: f.name });
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      }
      return;
    }
    const uris = [];
    for (const f of files) uris.push((await cap.nativePromise('Filesystem', 'writeFile', { path: f.name, data: await base64(f.blob), directory: 'CACHE' })).uri);
    try { await cap.nativePromise('Share', 'share', { files: uris }); }
    catch (e) { if (!/cancel/i.test(e.message)) throw e; }
  };
  const run = async (button, status, job) => {
    button.disabled = true;
    status.textContent = 'Preparando…';
    try { status.textContent = await job() || 'Listo.'; }
    catch (e) { status.textContent = e.message || 'No se pudo exportar.'; }
    button.disabled = false;
  };

  DS.exportMany = (projects, button, status) => run(button, status, async () => {
    const files = [];
    let skipped = 0;
    for (const [i, p] of projects.slice(0, 24).entries()) {
      try {
        const f = await build(structuredClone(p), 'png');
        f.name = `${i + 1}-${f.name}`;
        files.push(f);
      } catch { skipped++; } // one oversized design must not stop the rest
    }
    if (files.length) await deliver(files);
    return `${files.length} PNG preparados` + (skipped ? `, ${skipped} omitidos por demasiado grandes` : '') + (projects.length > 24 ? ' (máximo 24 por tanda)' : '') + '.';
  });

  // Export panel
  const box = $('#export');
  let status = null;
  const info = () => {
    try { localStorage.setItem('export', JSON.stringify(opts)); } catch {}
    const p = DS.ctx?.p;
    if (!p) return;
    const [W, H] = size(p), k = opts.format === 'svg' ? 1 : opts.scale;
    status.textContent = `${Math.round(W * k)} × ${Math.round(H * k)} px` + (opts.format === 'svg' ? ' (vectorial)' : opts.format === 'pdf' ? ' (imagen dentro del PDF)' : '');
  };
  DS.select(box, 'Formato', { png: 'PNG', svg: 'SVG (vectorial)', pdf: 'PDF' }, opts.format, v => { opts.format = v; info(); });
  DS.select(box, 'Resolución (PNG y PDF)', { 1: '1×', 2: '2×', 4: '4×', 8: '8×' }, opts.scale, v => { opts.scale = +v; info(); });
  const clear = DS.el(box, 'Fondo transparente<input type="checkbox">').querySelector('input');
  clear.checked = opts.transparent;
  clear.onchange = () => { opts.transparent = clear.checked; info(); };
  DS.color(box, 'Color de fondo', opts, 'bg', () => { opts.transparent = clear.checked = false; info(); });
  DS.slider(box, 'Margen (px)', opts, 'margin', 0, 200, info);
  status = note(box);
  const go = DS.btn(box, 'Exportar', () => run(go, status, async () => { await deliver([await build(DS.ctx.p, opts.format)]); }));
  const panel = box.closest('details');
  panel.addEventListener('toggle', info);
  $('#go-export').onclick = () => {
    panel.open = true;
    scrollTo({ top: panel.getBoundingClientRect().top + scrollY - $('#preview').offsetHeight - 8, behavior: 'smooth' });
  };

  // Backups. Only names may hold free text, so a tampered file cannot inject markup into the drawing
  const harmless = (v, key) => v === null || typeof v === 'number' || typeof v === 'boolean' ? true
    : typeof v === 'string' ? ['name', 'collection'].includes(key) || /^[#\w -]*$/.test(v)
    : Object.entries(v).every(([k, x]) => harmless(x, k));
  const valid = p => typeof p?.id === 'string' && typeof p.name === 'string' && Array.isArray(p.objects) && p.objects.length > 0 &&
    Number.isFinite(p.length) && Number.isFinite(p.thickness) && ['horizontal', 'vertical'].includes(p.orientation) && harmless(p);

  const backup = $('#backup');
  const result = note(backup);
  const save = DS.btn(backup, 'Guardar copia de seguridad', () => run(save, result, async () => {
    const projects = await DS.db.all();
    const text = JSON.stringify({ app: 'divider-studio', version: 1, projects });
    await deliver([{ name: `divider-studio-copia-${new Date().toISOString().slice(0, 10)}.json`, blob: new Blob([text], { type: 'application/json' }) }]);
    return `Copia preparada con ${projects.length} diseños.`;
  }));
  const file = DS.el(backup, 'Restaurar una copia<input type="file" class="wide">').querySelector('input');
  file.onchange = () => run(save, result, async () => {
    const chosen = file.files[0];
    let data;
    try { data = JSON.parse(await chosen.text()); } catch { throw new Error('El archivo está dañado o no es una copia.'); }
    finally { file.value = ''; }
    if (data?.app !== 'divider-studio' || !Array.isArray(data.projects)) throw new Error('Ese archivo no es una copia de Divider Studio.');
    const current = new Map((await DS.db.all()).map(p => [p.id, p]));
    let restored = 0, rejected = 0;
    for (const p of data.projects) {
      if (!valid(p)) { rejected++; continue; }
      if (current.get(p.id)?.updated >= p.updated) continue; // never replace a newer design
      await DS.db.put(p);
      restored++;
    }
    return `${restored} diseños restaurados` + (rejected ? `, ${rejected} descartados por estar dañados` : '') + '.';
  });
})();
