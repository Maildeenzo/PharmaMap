import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildModel } from '../src/model.mjs';
import { comparisonCell, comparisonRows } from '../src/comparison.mjs';
import { selectSubstanceRelations } from '../src/substances.mjs';

const data = await Promise.all(['catalogo', 'arsenal', 'clinica'].map(async file =>
  JSON.parse(await readFile(new URL('../data/' + file + '.json', import.meta.url), 'utf8'))
));
const [catalog, arsenal, clinical] = data;
const model = buildModel(...data);

test('diez grupos de sustancias conservan contexto, fuente y evidencia', () => {
  assert.equal(model.substances.size, 10);
  const all = [...model.substanceInteractions.values()].flat();
  assert.equal(all.length, 19);
  assert.equal(all.filter(item => item.evidence === 'direct').length, 16);
  assert.equal(all.filter(item => item.evidence === 'extrapolation').length, 3);
  assert.ok([...model.substances.keys()].every(id => selectSubstanceRelations(model, id).length));
  assert.ok(all.every(item => item.referenceIds.some(id => model.references.get(id).jurisdiction === item.jurisdiction)));
  assert.deepEqual(selectSubstanceRelations(model, 'cannabis', { drugId: 'lorazepam' }), []);
});

test('el filtro de extrapolaciones y las exposiciones precisas se mantienen separados', () => {
  const [pasta] = selectSubstanceRelations(model, 'pasta-base', { evidence: 'extrapolation' });
  assert.equal(pasta.drugId, 'bupropion');
  assert.equal(selectSubstanceRelations(model, 'pasta-base', { evidence: 'direct' }).length, 0);
  const [cbd] = selectSubstanceRelations(model, 'cannabis');
  assert.match(cbd.exposure, /Cannabidiol farmacéutico/);
  const tobacco = selectSubstanceRelations(model, 'nicotina');
  assert.ok(tobacco.some(item => item.drugId === 'olanzapina' && item.exposure.includes('combustible')));
  assert.ok(tobacco.some(item => item.drugId === 'bupropion' && item.exposure.includes('Parche')));
  assert.deepEqual(new Set(selectSubstanceRelations(model, 'alcohol').map(item => item.context)),
    new Set(['concomitant', 'withdrawal', 'intoxication']));
});

test('se rechazan registros sin trazabilidad, sin fundamento o con exposiciones huérfanas', () => {
  const [first, ...rest] = clinical.substanceInteractions;
  for (const invalid of [
    { evidence: 'desconocida' }, { exposure: '' }, { substanceId: 'ausente' }, { drugId: 'ausente' },
    { basis: '' }, { context: 'ausente' }, { referenceIds: ['ausente'] }, { risks: ['ausente'] }
  ]) {
    assert.throws(() => buildModel(catalog, arsenal, {
      ...clinical, substanceInteractions: [{ ...first, ...invalid }, ...rest]
    }), /Relación con sustancia inválida/);
  }
  assert.throws(() => buildModel(catalog, arsenal, {
    ...clinical, substanceInteractions: [...clinical.substanceInteractions, first]
  }), /Relación con sustancia inválida/);
});

test('el comparador conserva jurisdicción, producto y ausencia de datos', () => {
  const row = key => comparisonRows.find(item => item.key === key);
  assert.equal(comparisonRows.length, 10);
  assert.equal(comparisonCell(model, row('family'), 'sertralina').family, 'Antidepresivos');
  const foreign = comparisonCell(model, row('indications'), 'trihexifenidilo').items[0];
  assert.equal(foreign.jurisdiction, 'ES');
  assert.match(model.references.get(foreign.referenceIds[0]).product, /Artane/);
  assert.deepEqual(comparisonCell(model, row('sexual'), 'carbonato-de-litio').items, []);
  assert.match(comparisonCell(model, row('monitoring'), 'carbonato-de-litio').items[0].summary, /litemia/);
  assert.match(comparisonCell(model, row('mechanism'), 'aripiprazol').items[0].summary, /agonista parcial/);
});

test('las asociaciones de intoxicación quedan fuera del perfil de sedación en tratamiento', () => {
  const row = key => comparisonRows.find(item => item.key === key);
  const sedation = comparisonCell(model, row('sedation'), 'zolpidem').items;
  assert.ok(sedation.length);
  assert.ok(sedation.every(item => item.context === 'treatment'));
  const withdrawal = comparisonCell(model, row('discontinuation'), 'zolpidem').items;
  assert.ok(withdrawal.some(item => item.context === 'withdrawal'));
  assert.ok(withdrawal.some(item => item.context === 'discontinuation'));
});

