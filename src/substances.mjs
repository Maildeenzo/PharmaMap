import { hasTrace } from './exploration.mjs';

export const substanceEvidence = {
  direct: 'Evidencia directa para el alcance citado',
  extrapolation: 'Extrapolación farmacológica'
};

export const substanceContexts = {
  concomitant: 'Uso concomitante',
  'exposure-change': 'Cambio de exposición',
  intoxication: 'Intoxicación',
  withdrawal: 'Abstinencia'
};

export const substanceRisks = {
  cardiovascular: 'Cardiovascular',
  'cns-depression': 'Depresión del SNC',
  'respiratory-depression': 'Depresión respiratoria',
  serotonergic: 'Serotoninérgico',
  dependence: 'Dependencia',
  neuropsychiatric: 'Neuropsiquiátrico',
  seizures: 'Convulsiones',
  exposure: 'Cambio de exposición farmacológica',
  hepatic: 'Hepático'
};

export function indexSubstances(data, drugs, refs) {
  const substances = new Map();
  const substanceInteractions = new Map();
  const ids = new Set();
  for (const item of data.substances ?? []) {
    if (!item.id || !item.name?.trim() || substances.has(item.id)) throw new Error('Sustancia inválida: ' + item.id);
    substances.set(item.id, item);
    substanceInteractions.set(item.id, []);
  }
  for (const entry of data.substanceInteractions ?? []) {
    if (!entry.id || ids.has(entry.id) || !substances.has(entry.substanceId) || !drugs.has(entry.drugId) ||
      !Object.hasOwn(substanceEvidence, entry.evidence) || !Object.hasOwn(substanceContexts, entry.context) ||
      !entry.exposure?.trim() || !entry.summary?.trim() || !entry.basis?.trim() ||
      !Array.isArray(entry.risks) || !entry.risks.length || entry.risks.some(risk => !Object.hasOwn(substanceRisks, risk)) ||
      !hasTrace(entry, refs)) {
      throw new Error('Relación con sustancia inválida: ' + entry.id);
    }
    ids.add(entry.id);
    substanceInteractions.get(entry.substanceId).push(entry);
  }
  return { substances, substanceInteractions };
}

export function selectSubstanceRelations(model, substanceId, options = {}) {
  const relations = model.substanceInteractions.get(substanceId) ?? [];
  return relations.filter(item => (!options.evidence || options.evidence === item.evidence) &&
    (!options.drugId || options.drugId === item.drugId));
}

