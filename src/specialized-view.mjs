import { comparisonCell, comparisonRows } from './comparison.mjs';
import { selectSubstanceRelations, substanceContexts, substanceEvidence, substanceRisks } from './substances.mjs';
import { jurisdictionName, pending } from './clinical.mjs';
import { symptomContexts } from './exploration.mjs';
import { appendSource } from './interaction-view.mjs';

export function setupSubstances(model, { $, make, button }) {
  const selector = $('#substance-select');
  const evidence = $('#substance-evidence');
  const graph = $('#substance-network');
  const results = $('#substance-relations');
  const toggleActions = new Map();
  let focusedDrug = '';

  for (const substance of model.substances.values()) {
    const option = make('option', substance.name);
    option.value = substance.id;
    selector.append(option);
  }
  for (const [id, label] of Object.entries(substanceEvidence)) {
    const option = make('option', label);
    option.value = id;
    evidence.append(option);
  }

  function renderRelations(relations) {
    results.replaceChildren();
    for (const [id, control] of toggleActions) control.setAttribute('aria-pressed', String(id === focusedDrug));
    const shown = focusedDrug ? relations.filter(item => item.drugId === focusedDrug) : relations;
    for (const item of shown) {
      const drug = model.drugs.get(item.drugId);
      const article = make('article', '', 'relation-card');
      const title = make('h3');
      const link = make('a', drug.name);
      link.href = '#inventario/' + encodeURIComponent(drug.id);
      title.append(link);
      const badge = make('p', substanceEvidence[item.evidence], 'evidence-badge');
      badge.dataset.evidence = item.evidence;
      const riskList = make('ul', '', 'risk-tags');
      for (const risk of item.risks) riskList.append(make('li', substanceRisks[risk]));
      article.append(title, badge, make('p', item.exposure + ' · ' + substanceContexts[item.context], 'exposure-label'),
        make('p', item.summary), make('p', item.basis, 'muted'),
        make('p', jurisdictionName(item.jurisdiction) + ' · Revisión documental ' + item.reviewedOn, 'muted'), riskList);
      appendSource(article, item, model, make);
      results.append(article);
    }
  }

  function renderSubstances() {
    const id = selector.value;
    const item = model.substances.get(id);
    const matched = selectSubstanceRelations(model, id, { evidence: evidence.value });
    const all = selectSubstanceRelations(model, id);
    graph.replaceChildren();
    results.replaceChildren();
    toggleActions.clear();
    if (!item) {
      $('#substance-count').textContent = 'Pendiente de documentación';
      return;
    }
    $('#substance-context-note').textContent = item.note || '';
    $('#substance-count').textContent = matched.length + ' relaciones mostradas · ' +
      all.filter(entry => entry.evidence === 'direct').length + ' directas · ' +
      all.filter(entry => entry.evidence === 'extrapolation').length + ' extrapolaciones';
    if (!matched.length) {
      graph.append(make('p', all.length ? 'Sin coincidencias para este filtro.' :
        'Pendiente de documentación para esta sustancia. El riesgo permanece indeterminado.', 'muted'));
      return;
    }

    const relationGraph = make('div', '', 'substance-network');
    relationGraph.setAttribute('role', 'group');
    relationGraph.setAttribute('aria-label', 'Grafo de relaciones con ' + item.name);
    const hub = make('strong', item.name, 'substance-hub');
    const spokes = make('div', '', 'substance-spokes');
    const groups = Map.groupBy(matched, relation => relation.drugId);
    for (const [id, records] of groups) {
      const drug = model.drugs.get(id);
      const entry = make('div', '', 'substance-spoke');
      const distinctEvidence = [...new Set(records.map(record => record.evidence))];
      const caption = distinctEvidence.map(type => type === 'direct' ? 'Directa' : 'Extrapolación').join(' y ');
      const control = button(drug.name + ' · ' + caption, () => {
        focusedDrug = focusedDrug === id ? '' : id;
        renderRelations(matched);
      }, 'substance-node');
      control.dataset.evidence = distinctEvidence.length === 1 ? distinctEvidence[0] : 'mixed';
      control.setAttribute('aria-controls', 'substance-relations');
      toggleActions.set(id, control);
      entry.append(control);
      spokes.append(entry);
    }
    relationGraph.append(hub, spokes);
    graph.append(relationGraph);
    renderRelations(matched);
  }

  for (const control of [selector, evidence]) control.addEventListener('change', () => {
    focusedDrug = '';
    renderSubstances();
  });
  renderSubstances();
}

export function setupComparison(model, { $, make }, findDrugs) {
  const controls = [...$('#comparison-selectors').querySelectorAll('select')];
  const tableHost = $('#comparison-table');
  const drugs = findDrugs(model);
  for (const control of controls) {
    for (const drug of drugs) {
      const option = make('option', drug.name);
      option.value = drug.id;
      control.append(option);
    }
    control.addEventListener('change', renderComparison);
  }

  function renderComparison() {
    const ids = [...new Set(controls.map(control => control.value).filter(Boolean))];
    for (const control of controls) for (const option of control.options) {
      option.disabled = Boolean(option.value && ids.includes(option.value) && control.value !== option.value);
    }
    tableHost.replaceChildren();
    $('#comparison-count').textContent = ids.length + ' de 4 medicamentos seleccionados';
    if (ids.length < 2) {
      tableHost.append(make('p', 'Selecciona entre dos y cuatro medicamentos para comparar sus fichas.', 'muted'));
      return;
    }

    const scroll = make('div', '', 'table-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', 'Tabla comparativa desplazable');
    const table = make('table', '', 'comparison-table');
    table.append(make('caption', 'Comparación documental por principio activo.'));
    const head = make('thead');
    const header = make('tr');
    header.append(make('th', 'Aspecto'));
    for (const id of ids) {
      const th = make('th');
      th.scope = 'col';
      const link = make('a', model.drugs.get(id).name);
      link.href = '#inventario/' + encodeURIComponent(id);
      th.append(link);
      header.append(th);
    }
    head.append(header);
    const body = make('tbody');
    for (const row of comparisonRows) {
      const tr = make('tr');
      const label = make('th', row.label);
      label.scope = 'row';
      tr.append(label);
      for (const id of ids) {
        const cell = make('td');
        const data = comparisonCell(model, row, id);
        if (data.family) cell.append(make('p', data.family), make('p', 'Agrupación del atlas', 'muted'));
        else if (!data.items.length) cell.append(make('span', pending, 'muted'));
        else {
          if (row.key === 'indications' && !data.items.some(item => item.jurisdiction === 'CL')) {
            cell.append(make('p', 'Chile · ' + pending, 'muted'));
          }
          for (const item of data.items) {
            const entry = make('div', '', 'comparison-entry');
            const context = item.context ? ' · ' + symptomContexts[item.context] : '';
            entry.append(make('p', item.summary),
              make('p', jurisdictionName(item.jurisdiction) + context + ' · ' + item.reviewedOn, 'muted'));
            for (const refId of item.referenceIds) {
              const ref = model.references.get(refId);
              if (ref.product) entry.append(make('p', ref.product, 'muted'));
            }
            appendSource(entry, item, model, make);
            cell.append(entry);
          }
        }
        tr.append(cell);
      }
      body.append(tr);
    }
    table.append(head, body);
    scroll.append(table);
    tableHost.append(scroll);
  }
  renderComparison();
}

