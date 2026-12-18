import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildModel, findDrugs, formatStrength } from '../src/model.mjs';

const [catalog, arsenal, clinical] = await Promise.all(['catalogo', 'arsenal', 'clinica'].map(async name =>
  JSON.parse(await readFile(new URL('../data/' + name + '.json', import.meta.url), 'utf8'))
));
const model = buildModel(catalog, arsenal, clinical);

test('cada principio activo tiene las presentaciones del inventario 2026', () => {
  const expected = {
    risperidona: '1/30 3/30', aripiprazol: '10/30 15/30', fluoxetina: '20/20',
    sertralina: '50/10 100/30', quetiapina: '25/30 100/30 200/24', eszopiclona: '3/30',
    paroxetina: '20/10', olanzapina: '5/30 10/30', lamotrigina: '100/10 50/30', venlafaxina: '75/10 150/30',
    escitalopram: '10/10 20/30', 'acido-valproico': '250/10 500/10', carbamazepina: '200/10',
    mirtazapina: '30/30', clonazepam: '0.5/30 2/30', trazodona: '100/28', zolpidem: '10/30',
    topiramato: '100/30', haloperidol: '1/40', lorazepam: '2/30', 'carbonato-de-litio': '300/50',
    citalopram: '20/30', disulfiram: '500/10', trihexifenidilo: '2/10', bupropion: '150/10',
    zopiclona: '7.5/30', clomipramina: '25/20', diazepam: '10/20', alprazolam: '0.5/30', metilfenidato: '10/30'
  };
  assert.equal(model.drugs.size, 30);
  assert.equal(arsenal.presentations.length, 41);
  assert.equal(arsenal.year, 2026);
  for (const [id, forms] of Object.entries(expected)) {
    assert.equal(model.groups.get(id).map(f => f.strengthMg + '/' + f.tabletsPerBox).join(' '), forms, id);
  }
});

test('rechaza duplicados aunque tengan un identificador diferente', () => {
  const [first] = arsenal.presentations;
  assert.throws(() => buildModel(catalog, { ...arsenal, presentations:
    [...arsenal.presentations, { ...first, id: 'duplicado' }]
  }, clinical), /duplicada/);
});

test('rechaza referencias huérfanas y concentraciones inválidas', () => {
  for (const change of [{ drugId: 'ausente' }, { strengthMg: -1 }, { tabletsPerBox: 0.5 }]) {
    const [first, ...rest] = arsenal.presentations;
    assert.throws(() => buildModel(catalog, { ...arsenal, presentations: [{ ...first, ...change }, ...rest] }, clinical));
  }
});

test('busca con independencia de mayúsculas y tildes, y filtra por familia', () => {
  assert.deepEqual(findDrugs(model, ' ACIDO ').map(d => d.id), ['acido-valproico']);
  assert.deepEqual(findDrugs(model, 'Quetiapina', 'benzodiazepinas'), []);
  assert.equal(findDrugs(model, '', 'antipsicoticos').length, 5);
  assert.equal(formatStrength(0.5), '0,5 mg');
});

test('el inventario no implica evidencia clínica ni evaluación de interacciones', () => {
  assert.equal(model.profiles.get('carbonato-de-litio').fields.has('off-label'), false);
  assert.equal(model.drugInteractions.has('diazepam|escitalopram'), false);
  assert.equal(model.substanceInteractions.get('cafeina').some(item => item.drugId === 'lamotrigina'), false);
});



test('las 30 fichas tienen ATC verificado y conservan la jurisdicción regulatoria', () => {
  assert.equal(model.profiles.size, 30);
  for (const profile of model.profiles.values()) {
    assert.equal(profile.status, 'Pendiente de revisión profesional');
    assert.match(profile.fields.get('atc')[0].summary, /^[A-Z][0-9]{2}[A-Z]{2}[0-9]{2}$/);
  }
  const chilean = clinical.indications.filter(entry => entry.jurisdiction === 'CL');
  assert.equal(chilean.length, 28);
  for (const entry of chilean) {
    assert.equal(model.references.get(entry.referenceIds[0]).publisher, 'Instituto de Salud Pública de Chile');
  }
  assert.equal(model.profiles.get('trihexifenidilo').fields.get('authorized')[0].jurisdiction, 'ES');
  assert.equal(model.profiles.get('lorazepam').fields.has('authorized'), false);
  for (const id of ['metilfenidato', 'alprazolam']) {
    const fields = model.profiles.get(id).fields;
    assert.equal(fields.get('authorized')[0].jurisdiction, 'CL');
    for (const field of ['mechanism', 'frequent', 'serious', 'contraindications', 'monitoring', 'dependence', 'substance-use']) {
      assert.ok(fields.has(field), id + ': ' + field);
    }
    assert.equal(fields.has('off-label'), false);
  }
});

test('rechaza afirmaciones huérfanas, fechas inválidas, autorizaciones en otra jurisdicción y validación sin revisor', () => {
  const [first, ...rest] = clinical.indications;
  for (const bad of [
    { referenceIds: ['ausente'] },
    { reviewedOn: '2026-02-30' },
    { jurisdiction: 'ES' },
    { field: 'monitoring' },
    { status: 'Validado por profesional' }
  ]) {
    assert.throws(() => buildModel(catalog, arsenal, {
      ...clinical, indications: [{ ...first, ...bad }, ...rest]
    }), /Afirmación clínica inválida/);
  }
});


