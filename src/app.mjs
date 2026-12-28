import { setupSubstances, setupComparison } from './specialized-view.mjs';
import { buildModel, findDrugs, formatStrength, normalize } from './model.mjs';
import { setupInteractions } from './interaction-view.mjs';
import { setupSymptoms } from './symptom-view.mjs';
import { clinicalFields, jurisdictionName, pending } from './clinical.mjs';

const $ = selector => document.querySelector(selector);
const make = (tag, text = '', className = '') => {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
};
const button = (text, action, cls) => {
  const item = make('button', text, cls);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
};

const load = async file => {
  const embedded = document.getElementById('data-' + file);
  if (embedded) return JSON.parse(embedded.textContent);
  const response = await fetch(new URL('../data/' + file + '.json', import.meta.url));
  if (!response.ok) throw new Error(file);
  return response.json();
};

async function start() {
  const model = buildModel(...await Promise.all(['catalogo', 'arsenal', 'clinica'].map(load)));
  const dom = { $, make, button };
  setupInteractions(model, dom, findDrugs);
  setupSymptoms(model, dom, normalize);
  setupSubstances(model, dom);
  setupComparison(model, dom, findDrugs);
  const map = $('#map');
  const world = $('#world');
  const search = $('#search');
  const state = { filter: '', expanded: '', selected: '', zoom: 1, x: 0, y: 0 };
  const familyList = [...model.families.values()];
  const size = { width: 720, height: 550 };
  let drag;
  let fit = 1;

  function transform() {
    fit = Math.min(map.clientWidth / size.width, map.clientHeight / size.height);
    world.style.transform = 'translate(' + state.x + 'px,' + state.y + 'px) scale(' + fit * state.zoom + ')';
    map.style.setProperty('--zoom', state.zoom);
  }

  function resetCamera() {
    Object.assign(state, { x: 0, y: 0, zoom: 1 });
    transform();
  }

  function zoom(factor, originX = 0, originY = 0) {
    const next = Math.max(0.75, 0.55 / fit, Math.min(3.25, state.zoom * factor));
    const ratio = next / state.zoom;
    state.x = originX + (state.x - originX) * ratio;
    state.y = originY + (state.y - originY) * ratio;
    state.zoom = next;
    transform();
  }

  function selectDrug(id, focusSelector) {
    const drug = model.drugs.get(id);
    state.selected = id;
    state.expanded = drug.familyId;
    if (state.filter && state.filter !== drug.familyId) state.filter = '';
    search.value = '';
    resetCamera();
    render();
    if (focusSelector) $(focusSelector).focus();
    $('#announcement').textContent = 'Ficha de ' + drug.name + ' abierta';
  }

  function expandFamily(id, nodeId) {
    state.expanded = state.expanded === id ? '' : id;
    state.selected = '';
    resetCamera();
    render();
    if (nodeId) document.getElementById(nodeId)?.focus();
  }

  function renderFilters() {
    const container = $('#filters');
    container.replaceChildren();
    for (const family of [{ id: '', name: 'Todas las familias', color: 'neutral' }, ...familyList]) {
      const count = findDrugs(model, '', family.id).length;
      const control = button('', () => {
        Object.assign(state, { filter: family.id, expanded: family.id, selected: '' });
        resetCamera();
        render();
        document.getElementById('filter-' + family.id)?.focus();
      }, 'filter');
      control.id = 'filter-' + family.id;
      control.dataset.color = family.color;
      control.setAttribute('aria-pressed', state.filter === family.id);
      control.append(make('span', '', 'dot'), make('span', family.name), make('small', String(count)));
      container.append(control);
    }
  }

  function renderMatches() {
    const results = $('#matches');
    results.replaceChildren();
    results.hidden = !search.value.trim();
    if (results.hidden) return;
    const items = findDrugs(model, search.value);
    if (items.length === 0) results.append(make('p', 'Sin coincidencias'));
    for (const item of items) results.append(button(item.name, () => selectDrug(item.id, '#detail-title')));
  }

  function renderGraph() {
    const canvas = $('#world canvas');
    const nodes = $('#nodes');
    nodes.replaceChildren();
    const compact = map.clientWidth < 490;
    size.width = compact ? 480 : 720;
    world.style.width = size.width + 'px';
    world.style.left = 'calc(50% - ' + size.width / 2 + 'px)';
    world.classList.toggle('compact', compact);
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size.width * scale;
    canvas.height = size.height * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    const point = (x, y) => ({ x, y });
    function edge(a, b, color, active) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = getComputedStyle(map).getPropertyValue('--' + color);
      ctx.globalAlpha = active ? 0.64 : 0.30;
      ctx.lineWidth = active ? 1.7 : 1;
      ctx.stroke();
    }
    function node(location, label, color, action, cls, id, expanded) {
      const item = action ? button(label, action, 'node ' + cls) : make('span', label, 'node ' + cls);
      item.style.left = location.x + 'px';
      item.style.top = location.y + 'px';
      item.dataset.color = color;
      if (id) item.id = id;
      if (expanded !== undefined) item.setAttribute('aria-expanded', expanded);
      nodes.append(item);
      return item;
    }
    const visibleFamily = state.filter || (compact ? state.expanded : '');
    const shown = familyList.filter(family => !visibleFamily || family.id === visibleFamily);
    const root = compact ? point(240, 55) : state.expanded ? point(144, 61) : point(360, 275);
    node(root, 'COSAM ' + model.arsenal.year, 'neutral', null, 'root');
    shown.forEach((family, index) => {
      const active = state.expanded === family.id;
      const angle = (-90 + index * 360 / shown.length) * Math.PI / 180;
      const location = compact
        ? active ? point(240, 125) : point(index % 2 ? 354 : 126, 157 + Math.floor(index / 2) * 82)
        : state.expanded ? point(144, 125 + index * 48)
          : point(360 + 242 * Math.cos(angle), 275 + 183 * Math.sin(angle));
      const id = 'family-' + family.id;
      edge(root, location, family.color, active);
      const item = node(location, family.name, family.color, () => expandFamily(family.id, id), 'family', id, active);
      item.setAttribute('aria-label', family.name + ', ' + findDrugs(model, '', family.id).length + ' principios activos');
      if (active) {
        const drugs = findDrugs(model, '', family.id);
        drugs.forEach((drug, i) => {
          const row = i % 5;
          const p = compact
            ? point(i % 2 ? 354 : 126, 205 + Math.floor(i / 2) * 69)
            : point(i < 5 ? 420 : 605, 275 + (row - (Math.min(5, drugs.length) - 1) / 2) * 81);
          const selected = state.selected === drug.id;
          edge(location, p, family.color, selected);
          const item = node(p, drug.name, family.color, () => selectDrug(drug.id, '#drug-' + drug.id), 'drug', 'drug-' + drug.id);
          item.setAttribute('aria-pressed', selected);
        });
      }
    });
    transform();
  }

  function renderInventory() {
    const list = $('#inventory');
    list.replaceChildren();
    for (const drug of findDrugs(model, '', state.filter)) {
      const family = model.families.get(drug.familyId);
      const item = button('', () => selectDrug(drug.id, '#detail-title'), 'inventory-row');
      item.dataset.color = family.color;
      item.setAttribute('aria-pressed', state.selected === drug.id);
      item.append(make('span', '', 'dot'), make('strong', drug.name), make('span', family.name),
        make('small', model.groups.get(drug.id).length + ' pres.'));
      list.append(item);
    }
  }

  function renderDetail() {
    const panel = $('#detail');
    panel.replaceChildren(make('p', 'FICHA FARMACOLÓGICA', 'eyebrow'));
    const drug = model.drugs.get(state.selected);
    const family = model.families.get(drug ? drug.familyId : state.expanded);
    if (!drug) {
      panel.append(make('h2', family?.name || 'Explora el atlas'),
        make('p', family ? 'Principios activos en el inventario' : 'Selecciona una familia en el mapa o busca un principio activo.'));
      if (family) {
        const list = make('div', '', 'family-list');
        for (const item of findDrugs(model, '', family.id)) list.append(button(item.name, () => selectDrug(item.id, '#detail-title')));
        panel.append(list);
      }
      return;
    }
    const heading = make('h2', drug.name);
    heading.id = 'detail-title';
    heading.tabIndex = -1;
    const tag = make('p', family.name, 'family-tag');
    tag.dataset.color = family.color;
    panel.append(heading, tag, make('p', 'Agrupación editorial para la navegación.', 'muted'),
      make('h3', 'Presentaciones COSAM ' + model.arsenal.year),
      make('p', 'Concentración por comprimido y cantidad por caja.', 'muted'));
    const list = make('ul', '', 'forms');
    for (const form of model.groups.get(drug.id)) {
      const row = make('li');
      row.append(make('strong', formatStrength(form.strengthMg)), make('span', form.tabletsPerBox + ' comp. por caja'));
      list.append(row);
    }
    if (['sertralina', 'fluoxetina', 'escitalopram'].includes(drug.id)) {
      const expectationsLink = make('a', '¿Qué puedo esperar del tratamiento?');
      expectationsLink.href = '#expectativas/' + drug.id;
      const patientLink = make('a', 'Ver ficha para pacientes');
      patientLink.href = '#pacientes/' + drug.id;
      panel.append(expectationsLink, patientLink);
    }
    renderClinical(panel, list, model.profiles.get(drug.id));
  }

  function renderClinical(panel, presentations, profile) {
    panel.append(presentations, make('h3', 'Información clínica'));
    panel.append(make('p', profile?.status ?? pending, 'status'));
    if (profile) {
      const date = make('time', new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeZone: 'UTC' })
        .format(new Date(profile.reviewedOn)));
      date.dateTime = profile.reviewedOn;
      const meta = make('p', 'Revisión documental · ', 'muted');
      meta.append(date);
      panel.append(meta, make('p', 'Las indicaciones corresponden al producto citado. El inventario COSAM no identifica el registro sanitario de sus presentaciones.', 'clinical-note'));
    }

    const verified = make('dl', '', 'clinical-fields');
    const incomplete = make('dl');
    for (const [key, label] of clinicalFields) {
      const entries = profile?.fields.get(key);
      if (!entries?.length) {
        incomplete.append(make('dt', label), make('dd', pending));
        continue;
      }
      verified.append(make('dt', label));
      if (key === 'authorized' && !entries.some(entry => entry.jurisdiction === 'CL')) {
        verified.append(make('dd', 'Chile · ' + pending, 'muted'));
      }
      for (const entry of entries) {
        const value = make('dd');
        value.append(make('p', entry.summary), make('p', jurisdictionName(entry.jurisdiction) + ' · ' + entry.status, 'muted'));
        for (const id of entry.referenceIds) {
          const ref = model.references.get(id);
          const citation = make('div', '', 'citation');
          if (ref.product) citation.append(make('p', ref.product, 'muted'));
          if (ref.registrationStatus && ref.registrationStatus !== 'Vigente') {
            citation.append(make('p', ref.registrationStatus, 'muted'));
          }
          const link = make('a', ref.title);
          link.href = ref.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.referrerPolicy = 'no-referrer';
          link.setAttribute('aria-label', ref.title + ' (abre en otra pestaña)');
          citation.append(link, make('p', ref.publisher, 'muted'), make('p', entry.sourceSection, 'muted'));
          value.append(citation);
        }
        verified.append(value);
      }
    }
    if (verified.children.length) panel.append(verified);
    if (incomplete.children.length) {
      const disclosure = make('details');
      disclosure.append(make('summary', 'Campos pendientes'), incomplete);
      panel.append(disclosure);
    }
  }

  function render() {
    const [route, detailId] = location.hash.split('/');
    const inventoryMode = route === '#inventario';
    const interactionMode = route === '#interacciones';
    const symptomMode = route === '#sintomas';
    const substanceMode = route === '#sustancias';
    const comparisonMode = route === '#comparador';
    const expectationsMode = route === '#expectativas';
    const patientsMode = route === '#pacientes';
    const explorationMode = interactionMode || symptomMode || substanceMode || comparisonMode || expectationsMode || patientsMode;
    $('#patients-workspace').hidden = !patientsMode;
    if (patientsMode) {
      const tabs = [...document.querySelectorAll('[data-patient-link]')];
      const selected = tabs.find(tab => tab.dataset.patientLink === detailId) ?? tabs[0];
      for (const tab of tabs) {
        if (tab === selected) tab.setAttribute('aria-current', 'true');
        else tab.removeAttribute('aria-current');
      }
      for (const panel of document.querySelectorAll('[data-patient-drug]')) {
        panel.hidden = panel.dataset.patientDrug !== selected.dataset.patientLink;
      }
    }
    $('#expectations-workspace').hidden = !expectationsMode;
    if (expectationsMode) {
      const tabs = [...document.querySelectorAll('[data-expectations-link]')];
      const selected = tabs.find(tab => tab.dataset.expectationsLink === detailId) ?? tabs[0];
      for (const tab of tabs) {
        if (tab === selected) tab.setAttribute('aria-current', 'true');
        else tab.removeAttribute('aria-current');
      }
      for (const panel of document.querySelectorAll('[data-expectations-drug]')) {
        panel.hidden = panel.dataset.expectationsDrug !== selected.dataset.expectationsLink;
      }
    }
    $('#substance-workspace').hidden = !substanceMode;
    $('#comparison-workspace').hidden = !comparisonMode;
    $('#catalog-workspace').hidden = explorationMode;
    $('#interaction-workspace').hidden = !interactionMode;
    $('#symptom-workspace').hidden = !symptomMode;
    const titles = {
      '#inventario': 'Inventario farmacológico',
      '#interacciones': 'Explorador de interacciones',
      '#sintomas': 'Buscador inverso de síntomas',
      '#sustancias': 'Sustancias psicoactivas',
      '#comparador': 'Comparador de medicamentos',
      '#expectativas': '¿Qué puedo esperar del tratamiento?',
      '#pacientes': 'PharmaMap Pacientes'
    };
    const subtitles = {
      '#inventario': 'Consulta las presentaciones por principio activo y familia.',
      '#interacciones': 'Selecciona medicamentos para consultar las relaciones documentadas entre pares.',
      '#sintomas': 'Consulta los medicamentos asociados a una manifestación en las fuentes revisadas.',
      '#sustancias': 'Explora las relaciones documentadas entre exposiciones y medicamentos del inventario.',
      '#comparador': 'Contrasta de dos a cuatro medicamentos por campo y fuente.',
      '#expectativas': 'Beneficios frente a placebo, tiempos de revisión y duración del tratamiento.',
      '#pacientes': 'Busca tu medicamento y revisa cómo tomarlo, qué esperar y cuándo pedir ayuda.'
    };
    $('#title').textContent = titles[route] || 'Mapa farmacológico';
    $('#subtitle').textContent = subtitles[route] || 'Explora el inventario por familia y consulta la ficha de cada principio activo.';
    for (const link of document.querySelectorAll('nav a')) {
      if (link.hash === (titles[route] ? route : '#mapa')) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (explorationMode) return;
    map.hidden = inventoryMode;
    $('#inventory').hidden = !inventoryMode;
    $('#map-tools').hidden = inventoryMode;
    $('#map-pan').hidden = inventoryMode;
    $('#map-help').hidden = inventoryMode;
    $('#view-title').textContent = inventoryMode ? 'Principios activos' : 'Red de familias';
    const shown = findDrugs(model, '', state.filter);
    const presentations = shown.reduce((sum, drug) => sum + model.groups.get(drug.id).length, 0);
    $('#stats').textContent = shown.length + ' principios activos · ' + presentations + ' presentaciones';
    renderFilters();
    renderMatches();
    renderDetail();
    if (inventoryMode) renderInventory();
    else renderGraph();
  }

  search.addEventListener('input', renderMatches);
  search.addEventListener('keydown', event => {
    if (event.key === 'Enter') $('#matches button')?.click();
    if (event.key === 'Escape') { search.value = ''; renderMatches(); }
  });
  $('#in').addEventListener('click', () => zoom(1.24));
  $('#out').addEventListener('click', () => zoom(1 / 1.24));
  $('#reset').addEventListener('click', () => {
    Object.assign(state, { filter: '', expanded: '', selected: '' });
    search.value = '';
    resetCamera();
    render();
  });
  map.addEventListener('wheel', event => {
    if (document.activeElement !== map && !event.ctrlKey) return;
    if (event.ctrlKey) return;
    event.preventDefault();
    const box = map.getBoundingClientRect();
    zoom(event.deltaY < 0 ? 1.12 : 1 / 1.12, event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2);
  }, { passive: false });
  const moves = { left: [-30, 0], right: [30, 0], up: [0, -30], down: [0, 30] };
  function moveMap(direction) {
    const [x, y] = moves[direction];
    state.x += x;
    state.y += y;
    transform();
  }
  for (const control of document.querySelectorAll('#map-pan button')) {
    control.addEventListener('click', () => moveMap(control.dataset.pan));
  }
  map.addEventListener('keydown', event => {
    if (event.target !== map) return;
    const direction = event.key.startsWith('Arrow') && event.key.slice(5).toLowerCase();
    if (!moves[direction]) return;
    event.preventDefault();
    moveMap(direction);
  });
  map.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('button')) return;
    map.focus({ preventScroll: true });
    drag = { id: event.pointerId, x: event.clientX - state.x, y: event.clientY - state.y };
    map.setPointerCapture(event.pointerId);
  });
  map.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    state.x = event.clientX - drag.x;
    state.y = event.clientY - drag.y;
    transform();
  });
  map.addEventListener('lostpointercapture', () => { drag = undefined; });
  map.addEventListener('focusin', event => {
    if (!event.target.matches('.node')) return;
    const box = map.getBoundingClientRect();
    const item = event.target.getBoundingClientRect();
    const offset = (start, end, min, max) => start < min + 7 ? min - start + 7 : end > max - 7 ? max - end - 7 : 0;
    state.x += offset(item.left, item.right, box.left, box.right);
    state.y += offset(item.top, item.bottom, box.top, box.bottom);
    map.scrollTo(0, 0);
    transform();
  });
  const root = document.documentElement;
  function applyTheme(theme) {
    root.dataset.theme = theme;
    $('#theme').textContent = theme === 'light' ? 'Tema oscuro' : 'Tema claro';
  }
  let saved;
  try { saved = localStorage.getItem('pharmamap-theme'); } catch {}
  applyTheme(saved === 'light' ? 'light' : 'dark');
  $('#theme').addEventListener('click', () => {
    applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
    try { localStorage.setItem('pharmamap-theme', root.dataset.theme); } catch {}
    if (!map.hidden && !$('#catalog-workspace').hidden) renderGraph();
  });
  new ResizeObserver(() => {
    if (map.hidden || $('#catalog-workspace').hidden) return;
    if ((map.clientWidth < 490) !== (size.width === 480)) renderGraph();
    else transform();
  }).observe(map);
  $('.skip').addEventListener('click', event => {
    event.preventDefault();
    $('#main').focus();
  });
  function navigate(event) {
    const match = location.hash.match(/^#inventario\/([a-z0-9-]+)$/);
    if (match && model.drugs.has(match[1])) selectDrug(match[1], '#detail-title');
    else {
      render();
      if (event) $('#title').focus();
    }
  }
  window.addEventListener('hashchange', navigate);
  navigate();
}

start().catch(error => {
  console.error(error);
  $('#error').textContent = 'No se pudo cargar el inventario. Abre PharmaMap desde el servidor local y vuelve a intentarlo.';
  $('#error').hidden = false;
});










