export const comparisonRows = [
  { key: 'family', label: 'Familia farmacológica' },
  { key: 'mechanism', label: 'Mecanismo de acción', fields: ['mechanism'] },
  { key: 'indications', label: 'Indicaciones autorizadas', fields: ['authorized'] },
  { key: 'sedation', label: 'Sedación y somnolencia', fields: ['sedation'], symptoms: ['somnolencia'] },
  { key: 'metabolic', label: 'Efectos metabólicos y peso', symptoms: ['metabolicas', 'aumento-peso'] },
  { key: 'sexual', label: 'Efectos sexuales', symptoms: ['disfuncion-sexual'] },
  { key: 'cognitive', label: 'Efectos cognitivos y atención', symptoms: ['deterioro-cognitivo', 'concentracion'] },
  { key: 'dependence', label: 'Potencial de dependencia', fields: ['dependence'] },
  { key: 'discontinuation', label: 'Síntomas de discontinuación', fields: ['discontinuation'], contexts: ['discontinuation', 'withdrawal'] },
  { key: 'monitoring', label: 'Monitorización', fields: ['monitoring'] }
];

export function comparisonCell(model, row, drugId) {
  const drug = model.drugs.get(drugId);
  if (!drug) return { items: [] };
  if (row.key === 'family') return { family: model.families.get(drug.familyId)?.name, items: [] };

  const clinical = model.profiles.get(drugId)?.fields;
  const assertions = (row.fields || []).flatMap(key => clinical?.get(key) ?? []);
  const contexts = row.contexts ?? ['treatment'];
  const targets = row.symptoms ?? (row.contexts ? [...model.symptoms.keys()] : []);
  const observations = targets.flatMap(id => model.symptomAssociations.get(id) ?? [])
    .filter(item => item.drugId === drugId && contexts.includes(item.context));
  if (row.key === 'discontinuation') {
    const summarized = new Set(observations.filter(item => item.symptomId === 'discontinuacion').map(item => item.context));
    return { items: [...assertions, ...observations.filter(item => item.symptomId === 'discontinuacion' || !summarized.has(item.context))] };
  }
  return { items: [...assertions, ...observations] };
}


