import { indexSubstances } from './substances.mjs';
import { indexExploration } from './exploration.mjs';
import { indexClinical } from './clinical.mjs';

export const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es').trim();

export function buildModel(catalog, arsenal, clinical) {
  function index(records, entity) {
    const map = new Map(records.map(row => [row.id, row]));
    if (map.size !== records.length || map.has(undefined) || map.has('')) throw new Error('Identificador inválido en ' + entity);
    return map;
  }
  const families = index(catalog.families, 'familias');
  const drugs = index(catalog.drugs, 'principios activos');
  index(arsenal.presentations, 'presentaciones');
  const groups = new Map([...drugs.keys()].map(id => [id, []]));
  const distinct = new Set();
  for (const form of arsenal.presentations) {
    const key = JSON.stringify([form.drugId, form.strengthMg, form.tabletsPerBox]);
    if (!groups.has(form.drugId) || !Number.isFinite(form.strengthMg) || form.strengthMg <= 0 ||
      !Number.isInteger(form.tabletsPerBox) || form.tabletsPerBox <= 0 || distinct.has(key)) {
      throw new Error('Presentación inválida o duplicada: ' + form.id);
    }
    distinct.add(key);
    groups.get(form.drugId).push(form);
  }
  const { profiles, references } = indexClinical(clinical, drugs);
  for (const drug of drugs.values()) {
    if (!families.has(drug.familyId) || groups.get(drug.id).length === 0) throw new Error('Catálogo incompleto: ' + drug.id);
  }
  return { families, drugs, groups, profiles, references, arsenal, catalog, ...indexExploration(clinical, drugs, references), ...indexSubstances(clinical, drugs, references) };
}

export function findDrugs(model, query = '', familyId = '') {
  const needle = normalize(query);
  return [...model.drugs.values()].filter(drug =>
    (!familyId || drug.familyId === familyId) && normalize(drug.name).includes(needle)
  ).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export const formatStrength = value => new Intl.NumberFormat('es-CL').format(value) + ' mg';




