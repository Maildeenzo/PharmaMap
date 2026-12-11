import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildModel, normalize } from '../src/model.mjs';
import { graphInteractionPairs, interactionPairs, symptomResults } from '../src/exploration.mjs';

const [catalog, arsenal, clinical] = await Promise.all(['catalogo', 'arsenal', 'clinica'].map(async name =>
  JSON.parse(await readFile(new URL('../data/' + name + '.json', import.meta.url), 'utf8'))
));
const model = buildModel(catalog, arsenal, clinical);

test('la matriz cubre los 378 pares sin duplicados y mantiene los faltantes como no evaluados', () => {
  const pairs = interactionPairs(model.drugs.keys(), model.drugInteractions);
  assert.equal(pairs.length, 378);
  assert.equal(new Set(pairs.map(pair => pair.key)).size, pairs.length);
  assert.equal(pairs.filter(pair => pair.level === 'not-evaluated').length, 358);
  assert.equal(graphInteractionPairs(pairs).length, 20);
  assert.ok(pairs.filter(pair => !pair.record).every(pair => pair.level === 'not-evaluated'));
});

test('invertir el orden o repetir un medicamento conserva la contraindicación documentada', () => {
  for (const selection of [['haloperidol', 'escitalopram', 'haloperidol'], ['escitalopram', 'haloperidol']]) {
    const pairs = interactionPairs(selection, model.drugInteractions);
    assert.equal(pairs.length, 1);
    assert.equal(pairs[0].level, 'contraindicated');
    assert.equal(pairs[0].record.jurisdiction, 'ES');
  }
  assert.deepEqual(interactionPairs(['escitalopram'], model.drugInteractions), []);
});

test('el grafo omite tanto los pares desconocidos como los resultados negativos o insuficientes explícitos', () => {
  const rows = ['not-evaluated', 'no-identified', 'insufficient', 'major'].map(level => ({ level }));
  assert.deepEqual(graphInteractionPairs(rows), [{ level: 'major' }]);
});

test('se distingue una advertencia chilena de clase de un par nombrado por su fuente', () => {
  const [classPair] = interactionPairs(['quetiapina', 'sertralina'], model.drugInteractions);
  assert.equal(classPair.record.evidence, 'class');
  assert.equal(classPair.record.jurisdiction, 'CL');
  const [directPair] = interactionPairs(['acido-valproico', 'lamotrigina'], model.drugInteractions);
  assert.equal(directPair.record.evidence, 'direct');
  assert.equal(directPair.record.mechanismType, 'PK');
});

test('se rechazan parejas duplicadas, fuentes huérfanas y un resultado negativo sin alcance', () => {
  const [first, ...rest] = clinical.drugInteractions;
  assert.throws(() => buildModel(catalog, arsenal, { ...clinical, drugInteractions: [...rest, first,
    { ...first, drugIds: [...first.drugIds].reverse() }]
  }), /duplicado/);
  for (const invalid of [
    { referenceIds: ['ausente'] },
    { drugIds: ['lamotrigina', 'lamotrigina'] },
    { level: 'no-identified' },
    { level: 'not-evaluated' },
    { reviewedOn: '2026-02-31' }
  ]) {
    assert.throws(() => buildModel(catalog, arsenal, {
      ...clinical, drugInteractions: [{ ...first, ...invalid }, ...rest]
    }), /Interacción inválida/);
  }
});

test('la búsqueda usa alias y tildes e identifica contextos de aparición por separado', () => {
  const [attention] = symptomResults(model, ' ATENCION ', '', normalize);
  assert.equal(attention.id, 'concentracion');
  assert.equal(attention.associations[0].drugId, 'topiramato');
  const [sleep] = symptomResults(model, 'somnolencia', 'intoxication', normalize);
  assert.deepEqual(sleep.associations.map(item => item.drugId), ['zolpidem']);
  const [anxiety] = symptomResults(model, 'ansiedad', 'withdrawal', normalize);
  assert.deepEqual(anxiety.associations.map(item => item.drugId), ['zolpidem']);
  const [insomnia] = symptomResults(model, 'insomnio', 'discontinuation', normalize);
  assert.deepEqual(insomnia.associations.map(item => item.drugId), ['venlafaxina', 'zolpidem']);
  const [empty] = symptomResults(model, 'desinhibición', 'intoxication', normalize);
  assert.deepEqual(empty.associations, []);
  assert.deepEqual(symptomResults(model, 'sin coincidencia', '', normalize), []);
});

test('las diecinueve manifestaciones tienen referencias y un contexto explícito', () => {
  const results = symptomResults(model, '', '', normalize);
  assert.equal(results.length, 19);
  assert.ok(results.every(item => item.associations.length));
  assert.equal(results.reduce((n, item) => n + item.associations.length, 0), 37);
  const [first, ...rest] = clinical.symptomAssociations;
  assert.throws(() => buildModel(catalog, arsenal, { ...clinical,
    symptomAssociations: [{ ...first, context: 'desconocido' }, ...rest]
  }), /Asociación de síntomas inválida/);
});


