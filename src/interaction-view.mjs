import { graphInteractionPairs, interactionLevels, interactionPairs } from './exploration.mjs';
import { jurisdictionName, pending } from './clinical.mjs';

export function appendSource(container, record, model, make) {
  const citations = make('ul', '', 'evidence-links');
  for (const id of record.referenceIds) {
    const ref = model.references.get(id);
    const item = make('li');
    const link = make('a', ref.title);
    link.href = ref.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.referrerPolicy = 'no-referrer';
    link.setAttribute('aria-label', ref.title + ' (abre en otra pestaña)');
    item.append(link, make('span', jurisdictionName(ref.jurisdiction) + ' · ' + ref.publisher + ' · ' + record.sourceSection, 'muted'));
    citations.append(item);
  }
  container.append(citations);
}

const svgElement = (tag, attrs, content) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [attr, value] of Object.entries(attrs)) element.setAttribute(attr, value);
  if (content) element.textContent = content;
  return element;
};

export function setupInteractions(model, dom, findDrugs) {
  const { $, make, button } = dom;
  const picker = $('#interaction-picker');
  const search = $('#interaction-search');
  const selected = new Set();
  const matrix = $('#interaction-matrix');
  const graph = $('#interaction-graph');
  const detail = $('#interaction-detail');
  const graphTab = $('#interaction-graph-tab');
  const matrixTab = $('#interaction-matrix-tab');
  const label = id => model.drugs.get(id).name;
  let mode = 'matrix';
  let currentKey = '';

  function updateDetail(pair, focus = false) {
    currentKey = pair?.key ?? '';
    detail.replaceChildren();
    for (const control of document.querySelectorAll('#interaction-workspace [data-pair]')) {
      const active = String(control.dataset.pair === currentKey);
      control.setAttribute(control.dataset.graphEdge ? 'data-active' : 'aria-pressed', active);
    }
    if (!pair) {
      detail.append(make('p', selected.size < 2 ? 'Selecciona al menos dos principios activos.' : 'Selecciona un par para consultar su documentación.', 'muted'));
      return;
    }
    const heading = make('h3', label(pair.a) + ' + ' + label(pair.b));
    heading.tabIndex = -1;
    const badge = make('p', interactionLevels[pair.level], 'interaction-badge');
    badge.dataset.level = pair.level;
    detail.append(heading, badge);
    const record = pair.record;
    if (!record) {
      detail.append(make('p', 'No hay una evaluación registrada para este par. El riesgo de la combinación permanece indeterminado.'));
    } else {
      const date = make('time', record.reviewedOn);
      date.dateTime = record.reviewedOn;
      const meta = make('p', jurisdictionName(record.jurisdiction) + ' · Revisión documental ', 'muted');
      meta.append(date);
      detail.append(meta, make('p', record.basis, 'muted'));
      const descriptions = make('dl', '', 'interaction-terms');
      const typeNames = { PK: 'Farmacocinético', PD: 'Farmacodinámico', 'PK/PD': 'Farmacocinético y farmacodinámico', undetermined: 'Indeterminado' };
      const rows = [
        ['Evidencia', record.evidence === 'class' ? 'Advertencia regulatoria de clase' : 'La fuente nombra este par'],
        ['Mecanismo', record.mechanism ? (typeNames[record.mechanismType] || '') + ' · ' + record.mechanism : pending],
        ['Consecuencias clínicas', record.effect],
        ['Consideraciones de monitorización', record.monitoring || pending]
      ];
      if (record.scope) rows.push(['Alcance de la evaluación', record.scope]);
      for (const [term, text] of rows) descriptions.append(make('dt', term), make('dd', text));
      detail.append(descriptions);
      appendSource(detail, record, model, make);
    }
    if (focus) heading.focus();
  }

  function renderMatrix(ids, pairs) {
    matrix.replaceChildren();
    if (ids.length < 2) return;
    const scroll = make('div', '', 'table-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', 'Matriz desplazable');
    const table = make('table', '', 'interaction-table');
    table.append(make('caption', 'Matriz por pares · Cada combinación aparece una vez.'));
    const head = make('thead');
    const headings = make('tr');
    headings.append(make('th', 'Principio activo'));
    for (const id of ids) {
      const th = make('th', label(id));
      th.scope = 'col';
      headings.append(th);
    }
    head.append(headings);
    const body = make('tbody');
    let index = 0;
    for (const [row, id] of ids.entries()) {
      const tr = make('tr');
      const th = make('th', label(id));
      th.scope = 'row';
      tr.append(th);
      for (const [column, other] of ids.entries()) {
        const cell = make('td');
        if (column > row) {
          const pair = pairs[index++];
          const control = button(interactionLevels[pair.level], () => updateDetail(pair, true), 'interaction-cell');
          control.dataset.level = pair.level;
          control.dataset.pair = pair.key;
          control.setAttribute('aria-label', label(id) + ' y ' + label(other) + ': ' + interactionLevels[pair.level]);
          cell.append(control);
        } else {
          cell.append(make('span', '—', 'muted'));
        }
        tr.append(cell);
      }
      body.append(tr);
    }
    table.append(head, body);
    scroll.append(table);
    matrix.append(scroll);
  }

  function renderGraph(ids, pairs) {
    graph.replaceChildren();
    if (ids.length < 2) return;
    const edges = graphInteractionPairs(pairs);
    graph.append(make('p', 'Cada arista representa una interacción documentada. Los pares sin arista se consultan en la matriz.', 'muted'));
    if (!edges.length) graph.append(make('p', 'La selección carece de interacciones registradas.'));
    const size = Math.max(650, ids.length * 36);
    const center = size / 2;
    const points = new Map(ids.map((id, i) => {
      const angle = 2 * Math.PI * i / ids.length - Math.PI / 2;
      return [id, [center + (center - 100) * Math.cos(angle), center + (center - 85) * Math.sin(angle)]];
    }));
    const scroll = make('div', '', 'graph-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', 'Grafo desplazable de interacciones');
    const svg = svgElement('svg', { viewBox: '0 0 ' + size + ' ' + size, 'aria-hidden': 'true' });
    svg.style.minWidth = Math.max(365, ids.length * 31) + 'px';
    for (const pair of edges) {
      const [x1, y1] = points.get(pair.a);
      const [x2, y2] = points.get(pair.b);
      const name = label(pair.a) + ' y ' + label(pair.b) + ': ' + interactionLevels[pair.level];
      const group = svgElement('g', { 'data-pair': pair.key,
        class: 'pair-edge', 'data-level': pair.level });
      group.dataset.graphEdge = 'true';
      group.append(svgElement('title', {}, name),
        svgElement('line', { x1, y1, x2, y2, class: 'pair-edge-hit' }),
        svgElement('line', { x1, y1, x2, y2, class: 'pair-edge-line' }));
      group.addEventListener('click', () => updateDetail(pair, true));
      svg.append(group);
    }
    for (const [id, [x, y]] of points) {
      svg.append(svgElement('circle', { cx: x, cy: y, r: 10, class: 'pair-node' }),
        svgElement('text', { x, y: y - 18, 'text-anchor': 'middle', class: 'pair-node-label' }, label(id)));
    }
    scroll.append(svg);
    graph.append(scroll);
    if (edges.length) {
      const list = make('div', '', 'explore-chips');
      list.setAttribute('aria-label', 'Relaciones documentadas');
      for (const pair of edges) {
        const control = button(label(pair.a) + ' + ' + label(pair.b) + ' · ' + interactionLevels[pair.level],
          () => updateDetail(pair, true), 'pair-link');
        control.dataset.pair = pair.key;
        control.dataset.level = pair.level;
        list.append(control);
      }
      graph.append(list);
    }
  }

  function renderResults() {
    const ids = [...selected].sort((a, b) => label(a).localeCompare(label(b), 'es'));
    const pairs = interactionPairs(ids, model.drugInteractions);
    const count = pairs.filter(pair => pair.level === 'not-evaluated').length;
    $('#interaction-count').textContent = ids.length + ' seleccionados · ' + pairs.length + ' pares · ' + count + ' no evaluados';
    const chips = $('#interaction-selected');
    chips.replaceChildren();
    for (const id of ids) {
      const remove = button(label(id) + ' ×', () => {
        selected.delete(id);
        renderPicker();
        renderResults();
        search.focus();
      }, 'selected-pill');
      remove.setAttribute('aria-label', 'Quitar ' + label(id));
      chips.append(remove);
    }
    const isGraph = mode === 'graph';
    matrix.hidden = isGraph;
    graph.hidden = !isGraph;
    matrixTab.setAttribute('aria-pressed', String(!isGraph));
    graphTab.setAttribute('aria-pressed', String(isGraph));
    if (isGraph) renderGraph(ids, pairs);
    else renderMatrix(ids, pairs);
    updateDetail(pairs.find(pair => pair.key === currentKey));
  }

  function renderPicker() {
    picker.replaceChildren();
    const drugs = findDrugs(model, search.value);
    if (!drugs.length) picker.append(make('p', 'Sin coincidencias.', 'muted'));
    for (const drug of drugs) {
      const row = make('label', '', 'medication-option');
      const input = make('input');
      input.type = 'checkbox';
      input.checked = selected.has(drug.id);
      input.addEventListener('change', () => {
        if (input.checked) selected.add(drug.id);
        else selected.delete(drug.id);
        renderResults();
      });
      row.append(input, make('span', drug.name));
      picker.append(row);
    }
  }

  search.addEventListener('input', renderPicker);
  $('#interaction-clear').addEventListener('click', () => {
    selected.clear();
    search.value = '';
    renderPicker();
    renderResults();
  });
  matrixTab.addEventListener('click', () => { mode = 'matrix'; renderResults(); });
  graphTab.addEventListener('click', () => { mode = 'graph'; renderResults(); });
  renderPicker();
  renderResults();
}



