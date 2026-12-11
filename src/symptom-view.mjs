import { symptomContexts, symptomResults } from './exploration.mjs';
import { appendSource } from './interaction-view.mjs';
import { jurisdictionName } from './clinical.mjs';

export function setupSymptoms(model, dom, normalize) {
  const { $, make, button } = dom;
  const input = $('#symptom-search');
  const filter = $('#symptom-context');
  const shortcuts = $('#symptom-shortcuts');
  const results = $('#symptom-results');
  for (const [id, name] of Object.entries(symptomContexts)) {
    const option = make('option', name);
    option.value = id;
    filter.append(option);
  }
  for (const symptom of model.symptoms.values()) {
    const control = button(symptom.name, () => { input.value = symptom.name; renderSymptoms(); }, 'symptom-chip');
    control.dataset.symptom = symptom.name;
    shortcuts.append(control);
  }

  function renderSymptoms() {
    const groups = symptomResults(model, input.value, filter.value, normalize);
    const query = normalize(input.value);
    for (const item of shortcuts.children) item.setAttribute('aria-pressed', String(normalize(item.dataset.symptom) === query));
    results.replaceChildren();
    const total = groups.reduce((sum, group) => sum + group.associations.length, 0);
    $('#symptom-count').textContent = groups.length + ' manifestaciones · ' + total + ' asociaciones documentadas';
    if (!groups.length) {
      results.append(make('p', 'No hay coincidencias para esta búsqueda.', 'muted'));
      return;
    }

    for (const group of groups) {
      const section = make('section', '', 'symptom-group');
      section.append(make('h2', group.name));
      if (!group.associations.length) {
        section.append(make('p', 'Pendiente de documentación para el contexto seleccionado.', 'muted'));
      }
      for (const item of group.associations) {
        const drug = model.drugs.get(item.drugId);
        const card = make('article', '', 'symptom-association');
        const name = make('h3');
        const link = make('a', drug.name);
        link.href = '#inventario/' + encodeURIComponent(drug.id);
        name.append(link);
        card.append(name, make('p', symptomContexts[item.context] + ' · ' + jurisdictionName(item.jurisdiction), 'symptom-context'),
          make('p', item.summary), make('p', 'Revisión documental · ' + item.reviewedOn, 'muted'));
        appendSource(card, item, model, make);
        section.append(card);
      }
      results.append(section);
    }
  }
  input.addEventListener('input', renderSymptoms);
  filter.addEventListener('change', renderSymptoms);
  renderSymptoms();
}


