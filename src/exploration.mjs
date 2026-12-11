export const interactionLevels = {
  contraindicated: 'Contraindicación documentada',
  major: 'Relevancia mayor',
  moderate: 'Relevancia moderada',
  minor: 'Relevancia menor',
  'no-identified': 'Sin interacción identificada en la evaluación citada',
  insufficient: 'Información insuficiente',
  'not-evaluated': 'No evaluado'
};
export const symptomContexts = {
  treatment: 'Durante el tratamiento',
  discontinuation: 'Discontinuación',
  intoxication: 'Intoxicación',
  withdrawal: 'Abstinencia'
};
const supportedLevels = new Set(Object.keys(interactionLevels).filter(key => key !== 'not-evaluated'));
const validKinds = new Set(['direct', 'class']);
const pairKey = (a, b) => [a, b].sort().join('|');

export function hasTrace(record, refs) {
  return Array.isArray(record.referenceIds) && record.referenceIds.length > 0 &&
    record.referenceIds.every(id => refs.has(id)) &&
    record.referenceIds.some(id => refs.get(id).jurisdiction === record.jurisdiction) &&
    typeof record.sourceSection === 'string' && Boolean(record.sourceSection.trim()) &&
    typeof record.reviewedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.reviewedOn) &&
    Number.isFinite(Date.parse(record.reviewedOn)) && new Date(record.reviewedOn).toISOString().startsWith(record.reviewedOn);
}

export function indexExploration(data, drugs, refs) {
  const drugInteractions = new Map();
  const symptoms = new Map();
  const symptomAssociations = new Map();
  for (const record of data.drugInteractions ?? []) {
    const pair = record.drugIds;
    const positive = ['contraindicated', 'major', 'moderate', 'minor'].includes(record.level);
    if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1] || pair.some(id => !drugs.has(id)) ||
      !supportedLevels.has(record.level) || !validKinds.has(record.evidence) ||
      !record.effect?.trim() || !record.basis?.trim() || !hasTrace(record, refs) ||
      (positive && !['PK', 'PD', 'PK/PD', 'undetermined'].includes(record.mechanismType)) ||
      (record.level === 'no-identified' && (record.evidence !== 'direct' || !record.scope?.trim()))) {
      throw new Error('Interacción inválida: ' + pair);
    }
    const key = pairKey(...pair);
    if (drugInteractions.has(key)) throw new Error('Par de interacción duplicado: ' + key);
    drugInteractions.set(key, record);
  }
  for (const symptom of data.symptoms ?? []) {
    if (!symptom.id || !symptom.name?.trim() || symptoms.has(symptom.id) ||
      !Array.isArray(symptom.aliases) || symptom.aliases.some(alias => typeof alias !== 'string' || !alias.trim())) {
      throw new Error('Manifestación inválida: ' + symptom.id);
    }
    symptoms.set(symptom.id, symptom);
    symptomAssociations.set(symptom.id, []);
  }
  const associationIds = new Set();
  for (const item of data.symptomAssociations ?? []) {
    if (!item.id || associationIds.has(item.id) || !symptoms.has(item.symptomId) || !drugs.has(item.drugId) ||
      !Object.hasOwn(symptomContexts, item.context) || !item.summary?.trim() || !hasTrace(item, refs)) {
      throw new Error('Asociación de síntomas inválida: ' + item.id);
    }
    associationIds.add(item.id);
    symptomAssociations.get(item.symptomId).push(item);
  }
  return { drugInteractions, symptoms, symptomAssociations };
}

export function interactionPairs(ids, index) {
  const selected = [...new Set(ids)];
  return selected.flatMap((a, i) => selected.slice(i + 1).map(b => {
    const key = pairKey(a, b);
    const record = index.get(key);
    return { key, a, b, level: record?.level ?? 'not-evaluated', record };
  }));
}

export function graphInteractionPairs(pairs) {
  return pairs.filter(pair => ['contraindicated', 'major', 'moderate', 'minor'].includes(pair.level));
}

export function symptomResults(model, query, context, normalizeText) {
  const needle = normalizeText(query);
  return [...model.symptoms.values()]
    .filter(symptom => !needle || [symptom.name, ...symptom.aliases].some(label => normalizeText(label).includes(needle)))
    .map(symptom => ({ ...symptom, associations: model.symptomAssociations.get(symptom.id)
      .filter(item => !context || item.context === context)
      .sort((a, b) => model.drugs.get(a.drugId).name.localeCompare(model.drugs.get(b.drugId).name, 'es')) }));
}



