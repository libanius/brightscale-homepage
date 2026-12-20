// Local version of operations/admin/studio/studio.js. Only the demo photos and their masks are loaded.
(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const scenes = ['exterior', 'interior'];
  const colors = ['#F3F1EA', '#C8BDAD', '#E3CFAE', '#C57B57', '#805541', '#7E9A78', '#2F4A3A', '#6E98A8', '#22344A', '#383B41'];
  const copy = {
    pt: {
      scene: 'Ambiente', views: ['Fachada', 'Interior'], alt: ['Fachada de uma casa no sul da Flórida', 'Hall de entrada com escada curva'],
      part: 'Onde pintar', surfaces: [['Paredes', 'Colunas', 'Porta'], ['Paredes', 'Escada', 'Teto']],
      before: 'Antes', after: 'Depois', compare: 'Arraste para comparar as cores', paint: 'Escolha a cor',
      shades: ['Marfim', 'Linho', 'Areia', 'Terracota', 'Canela', 'Sálvia', 'Floresta', 'Azul-mar', 'Marinho', 'Grafite'],
      reset: 'Restaurar', original: 'Original', error: 'Não foi possível carregar a foto. Tente novamente.', retry: 'Tentar de novo',
      note: 'Simulação em foto ilustrativa. Confira a cor com uma amostra real.'
    },
    en: {
      scene: 'View', views: ['Exterior', 'Interior'], alt: ['Front of a house in South Florida', 'Foyer with a curved staircase'],
      part: 'Where to paint', surfaces: [['Walls', 'Columns', 'Door'], ['Walls', 'Stairs', 'Ceiling']],
      before: 'Before', after: 'After', compare: 'Drag to compare colors', paint: 'Pick a color',
      shades: ['Ivory', 'Linen', 'Sand', 'Terracotta', 'Cinnamon', 'Sage', 'Forest', 'Ocean', 'Navy', 'Graphite'],
      reset: 'Reset', original: 'Original', error: 'The photo could not be loaded.', retry: 'Try again',
      note: 'Simulated colors on a sample photo. Check with a real paint swatch.'
    },
    es: {
      scene: 'Ambiente', views: ['Fachada', 'Interior'], alt: ['Fachada de una casa en el sur de Florida', 'Entrada con escalera curva'],
      part: 'Dónde pintar', surfaces: [['Paredes', 'Columnas', 'Puerta'], ['Paredes', 'Escalera', 'Techo']],
      before: 'Antes', after: 'Después', compare: 'Desliza para comparar los colores', paint: 'Elige el color',
      shades: ['Marfil', 'Lino', 'Arena', 'Terracota', 'Canela', 'Salvia', 'Bosque', 'Azul mar', 'Azul marino', 'Grafito'],
      reset: 'Restaurar', original: 'Original', error: 'No se pudo cargar la foto.', retry: 'Reintentar',
      note: 'Simulación en una imagen de ejemplo. Confirma el color con una muestra real.'
    }
  };

  const cache = new Map();
  async function load(name) {
    const image = new Image();
    image.src = new URL(name, base).href;
    await image.decode();
    return image;
  }
  async function prepare(scene) {
    const [photo, map] = await Promise.all([load(scene + '.jpg'), load(scene + '-map.png')]);
    const buffer = document.createElement('canvas');
    const w = buffer.width = Math.min(photo.naturalWidth, 1200);
    const h = buffer.height = Math.round(photo.naturalHeight * w / photo.naturalWidth);
    const ctx = buffer.getContext('2d', {willReadFrequently:true});
    ctx.drawImage(photo, 0, 0, w, h);
    const original = ctx.getImageData(0, 0, w, h);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(map, 0, 0, w, h);
    const mask = ctx.getImageData(0, 0, w, h).data;
    const pixels = original.data;
    const regions = new Uint8Array(w * h), light = new Float32Array(w * h);
    const counts = [0, 0, 0, 0], sums = [0, 0, 0, 0];
    // Mask red levels 60, 120 and 180 identify the three paintable surfaces.
    for (let p = 0, i = 0; p < regions.length; ++p, i += 4) {
      const id = Math.round(mask[i] / 60);
      if (id < 1 || id > 3 || mask[i + 3] < 128) continue;
      regions[p] = id;
      light[p] = 0.2126 * pixels[i] + 0.7152 * pixels[i+1] + 0.0722 * pixels[i+2];
      counts[id]++;
      sums[id] += light[p];
    }
    for (let p = 0; p < regions.length; ++p) {
      const id = regions[p];
      if (id) light[p] = Math.min(1.6, light[p] * counts[id] / (sums[id] || 1));
    }
    return { photo, w, h, original, regions, light };
  }
  function repaint({ w, h, original, regions, light }, selection, canvas) {
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const rgb = selection.map(index => index < 0 ? null :
      [1, 3, 5].map(at => parseInt(colors[index].slice(at, at + 2), 16)));
    const pixels = new Uint8ClampedArray(original.data);
    for (let p = 0, i = 0; p < regions.length; ++p, i += 4) {
      const target = rgb[regions[p] - 1];
      if (!target) continue;
      pixels[i] = target[0] * light[p];
      pixels[i+1] = target[1] * light[p];
      pixels[i+2] = target[2] * light[p];
    }
    canvas.getContext('2d').putImageData(new ImageData(pixels, w, h), 0, 0);
  }

  window.initColorStudio = (element, lang = 'pt') => {
    const t = copy[lang] || copy.pt;
    const root = document.createElement('div');
    root.className = 'cs-demo';
    root.lang = lang;
    element.replaceChildren(root);
    const buttons = labels => labels.map(label => '<button type="button">' + label + '</button>').join('');
    root.innerHTML = `
      <div class="cs-layout">
        <div class="cs-frame" aria-busy="true">
          <canvas aria-hidden="true"></canvas>
          <img class="cs-photo" alt="">
          <span class="cs-before">${t.before}</span><span class="cs-after">${t.after}</span>
          <span class="cs-split" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 8-4 4 4 4m8-8 4 4-4 4"/></svg>
          </span>
          <input type="range" min="0" max="100" value="40" aria-label="${t.compare}" title="${t.compare}">
          <div class="cs-error" role="alert" hidden>${t.error}<button type="button">${t.retry}</button></div>
        </div>
        <div class="cs-controls">
          <div class="cs-views" role="group" aria-label="${t.scene}">${buttons(t.views)}</div>
          <div>
            <div class="cs-caption">${t.part}</div>
            <div class="cs-surfaces" role="group" aria-label="${t.part}">${buttons(t.surfaces[0])}</div>
          </div>
          <div>
            <div class="cs-caption">${t.paint}<output></output></div>
            <div class="cs-palette" role="group" aria-label="${t.paint}">${buttons(t.shades)}</div>
          </div>
          <div class="cs-bottom">
            <small>${t.note}</small>
            <button type="button" class="cs-reset">${t.reset}</button>
          </div>
        </div>
      </div>`;
    const find = selector => root.querySelector(selector);
    const frame = find('.cs-frame'), canvas = find('canvas'), compare = find('input'), error = find('.cs-error');
    const controls = selector => [...root.querySelectorAll(selector + ' button')];
    const views = controls('.cs-views'), surfaces = controls('.cs-surfaces'), palette = controls('.cs-palette');
    const choices = [[7, 0, 8], [5, 0, -1]];
    let view = 0, part = 0, imageData = null, version = 0;

    function showSplit() {
      const percent = Number(compare.value);
      frame.style.setProperty('--cs-pos', percent + '%');
      find('.cs-before').hidden = percent < 27;
      find('.cs-after').hidden = percent > 73;
      compare.setAttribute('aria-valuetext', percent + '% ' + t.before + ', ' + (100 - percent) + '% ' + t.after);
    }
    function mark(group, index) {
      group.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    }
    function selectPart(index) {
      part = index;
      const color = choices[view][part];
      find('output').textContent = t.shades[color] || t.original;
      surfaces.forEach((button, i) => { button.textContent = t.surfaces[view][i]; });
      mark(surfaces, part);
      mark(palette, color);
    }
    function paint() {
      if (imageData) repaint(imageData, choices[view], canvas);
    }
    async function selectView(index) {
      const request = ++version;
      view = index;
      imageData = null;
      error.hidden = true;
      frame.setAttribute('aria-busy', 'true');
      compare.disabled = true;
      compare.value = 40;
      showSplit();
      mark(views, view);
      selectPart(0);
      const key = scenes[index];
      if (!cache.has(key)) cache.set(key, prepare(key).catch(err => { cache.delete(key); throw err; }));
      try {
        const data = await cache.get(key);
        if (version !== request || root.parentNode !== element) return;
        imageData = data;
        find('img').src = data.photo.src;
        find('img').alt = t.alt[index];
        paint();
        compare.disabled = false;
      } catch {
        if (version === request) error.hidden = false;
      } finally {
        if (version === request) frame.setAttribute('aria-busy', 'false');
      }
    }
    views.forEach((button, index) => button.onclick = () => selectView(index));
    surfaces.forEach((button, index) => button.onclick = () => selectPart(index));
    palette.forEach((button, index) => {
      button.style.setProperty('--cs-color', colors[index]);
      button.title = t.shades[index];
      button.onclick = () => {
        choices[view][part] = index;
        selectPart(part);
        // Reveal the full repainted photo, including surfaces behind the divider.
        compare.value = 0;
        showSplit();
        paint();
      };
    });
    find('.cs-reset').onclick = () => {
      choices[view].fill(-1);
      selectPart(part);
      compare.value = 100;
      showSplit();
      paint();
    };
    compare.oninput = showSplit;
    find('.cs-error button').onclick = () => selectView(view);
    selectView(0);
  };
})();
