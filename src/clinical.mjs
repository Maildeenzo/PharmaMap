export const pending = 'Pendiente de documentación';
export const documented = 'Documentado';

export const clinicalFields = [
  ['names', 'Sinónimos y denominación internacional', 'observations'],
  ['atc', 'Código ATC', 'observations'],
  ['subfamily', 'Subfamilia', 'observations'],
  ['mechanism', 'Mecanismo de acción', 'mechanisms'],
  ['sedation', 'Sedación y somnolencia', 'observations'],
  ['authorized', 'Indicaciones autorizadas', 'indications'],
  ['off-label', 'Usos off-label', 'indications'],
  ['frequent', 'Efectos adversos frecuentes', 'adverseEffects'],
  ['serious', 'Efectos adversos graves', 'adverseEffects'],
  ['contraindications', 'Contraindicaciones', 'observations'],
  ['precautions', 'Precauciones', 'observations'],
  ['monitoring', 'Monitorización', 'observations'],
  ['dependence', 'Potencial de dependencia', 'observations'],
  ['discontinuation', 'Discontinuación', 'observations'],
  ['substance-use', 'Consideraciones sobre consumo de sustancias', 'observations']
];

const statuses = new Set([documented, 'Pendiente de revisión profesional', 'Validado por profesional', 'Requiere actualización']);
const jurisdictions = new Map([['CL', 'Chile'], ['ES', 'España'], ['US', 'Estados Unidos'], ['INT', 'Internacional']]);
export const jurisdictionName = code => jurisdictions.get(code) || code;

function dateIsValid(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value;
}

export function indexClinical(data, drugs) {
  const references = new Map();
  for (const ref of data.references) {
    const url = URL.parse(ref.url);
    if (!ref.id || references.has(ref.id) || url?.protocol !== 'https:' || !ref.publisher ||
      !ref.title || !jurisdictions.has(ref.jurisdiction) || !dateIsValid(ref.accessedOn)) {
      throw new Error('Referencia clínica inválida: ' + ref.id);
    }
    references.set(ref.id, ref);
  }
  const profiles = new Map();
  for (const profile of data.profiles) {
    if (!drugs.has(profile.drugId) || profiles.has(profile.drugId) ||
      !statuses.has(profile.status) || !dateIsValid(profile.reviewedOn) ||
      (profile.status === 'Validado por profesional' && !profile.reviewedBy?.trim())) {
      throw new Error('Ficha clínica inválida: ' + profile.drugId);
    }
    profiles.set(profile.drugId, { ...profile, fields: new Map() });
  }

  const definitionByField = new Map(clinicalFields.map(([key, , collection]) => [key, collection]));
  const seen = new Set();
  for (const collection of new Set(definitionByField.values())) {
    for (const entry of data[collection] ?? []) {
      const profile = profiles.get(entry.drugId);
      if (!entry.id || seen.has(entry.id) || !profile || definitionByField.get(entry.field) !== collection ||
        !entry.summary?.trim() || !entry.sourceSection?.trim() || !statuses.has(entry.status) ||
        !dateIsValid(entry.reviewedOn) || !jurisdictions.has(entry.jurisdiction) ||
        (entry.status === 'Validado por profesional' && !entry.reviewedBy?.trim()) ||
        !Array.isArray(entry.referenceIds) || !entry.referenceIds.length ||
        entry.referenceIds.some(id => !references.has(id)) ||
        (entry.field === 'authorized' && !entry.referenceIds.some(id => {
          const ref = references.get(id);
          return ref.jurisdiction === entry.jurisdiction && ref.product && ref.kind === 'regulatory-label';
        }))) {
        throw new Error('Afirmación clínica inválida: ' + entry.id);
      }
      seen.add(entry.id);
      const group = profile.fields.get(entry.field) || [];
      group.push(entry);
      profile.fields.set(entry.field, group);
    }
  }
  for (const profile of profiles.values()) {
    if (!profile.fields.size) throw new Error('Ficha sin afirmaciones: ' + profile.drugId);
  }
  return { profiles, references };
}


