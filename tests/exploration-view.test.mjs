import { setupSubstances, setupComparison } from '../src/specialized-view.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { buildModel, findDrugs, normalize } from '../src/model.mjs';
import { setupInteractions } from '../src/interaction-view.mjs';
import { setupSymptoms } from '../src/symptom-view.mjs';

const data = await Promise.all(['catalogo', 'arsenal', 'clinica'].map(async file =>
  JSON.parse(await readFile(new URL('../data/' + file + '.json', import.meta.url), 'utf8'))
));
const model = buildModel(...data);

class TestElement extends EventTarget {
  constructor(tagName, text = '') {
    super();
    this.tagName = tagName;
    this.text = text;
    this.children = [];
    this.dataset = {};
    this.attributes = new Map();
    this.value = '';
  }
  get textContent() { return this.text + this.children.map(child => child.textContent).join(' '); }
  set textContent(value) { this.text = value; this.children = []; }
  append(...nodes) {
    this.children.push(...nodes);
    if (this.tagName === 'select' && this.children.length === nodes.length) this.value = nodes[0]?.value || '';
  }
  get options() { return this.children; }
  querySelectorAll(tag) { return [...this.descendants()].filter(child => child.tagName === tag); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name === 'data-pair') this.dataset.pair = String(value);
  }
  focus() { this.focused = true; }
  click() { this.dispatchEvent(new Event('click')); }
  * descendants() {
    for (const child of this.children) {
      yield child;
      yield* child.descendants();
    }
  }
}

function fakeView() {
  const root = new Map();
  const $ = selector => {
    if (!root.has(selector)) root.set(selector, new TestElement('div'));
    return root.get(selector);
  };
  const make = (tag, text) => new TestElement(tag, text);
  const button = (text, action) => {
    const control = make('button', text);
    control.addEventListener('click', action);
    return control;
  };
  const document = {
    createElementNS: (_namespace, tag) => Object.assign(make(tag), { style: {} }),
    querySelectorAll: () => [...root.values()].flatMap(node => [...node.descendants()].filter(child => child.dataset.pair))
  };
  return { $, make, button, document };
}

test('controles de la matriz y del grafo abren el mismo detalle documentado', t => {
  const view = fakeView();

  const original = globalThis.document;
  globalThis.document = view.document;
  t.after(() => { globalThis.document = original; });
  const { $ } = view;
  setupInteractions(model, view, findDrugs);
  const pick = name => {
    const label = $('#interaction-picker').children.find(row => row.children[1].textContent === name);
    const checkbox = label.children[0];
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));
  };
  ['Escitalopram', 'Haloperidol', 'Diazepam'].forEach(pick);
  const cells = [...$('#interaction-matrix').descendants()].filter(node => node.dataset.pair);
  assert.equal(cells.length, 3);
  cells.find(cell => cell.textContent === 'No evaluado').click();
  assert.match($('#interaction-detail').textContent, /permanece indeterminado/);
  cells.find(cell => cell.textContent === 'Contraindicación documentada').click();
  assert.match($('#interaction-detail').textContent, /prolongación del intervalo QT/);
  $('#interaction-graph-tab').click();
  const edges = [...$('#interaction-graph').descendants()].filter(node => node.tagName === 'g');
  assert.equal(edges.length, 1);
  assert.equal(edges[0].attributes.get('data-active'), 'true');
  edges[0].click();
  assert.match($('#interaction-detail').textContent, /Escitalopram \+ Haloperidol/);
  $('#interaction-clear').click();
  assert.match($('#interaction-count').textContent, /0 pares/);
});

test('el buscador invierte la asociación y genera enlaces al inventario por contexto', () => {
  const view = fakeView();
  const { $ } = view;
  setupSymptoms(model, view, normalize);
  const input = $('#symptom-search');
  const filter = $('#symptom-context');
  input.value = 'INSOMNIO';
  filter.value = 'discontinuation';
  input.dispatchEvent(new Event('input'));
  const viewLinks = [...$('#symptom-results').descendants()].map(node => node.href).filter(url => url?.startsWith('#'));
  assert.deepEqual(viewLinks, ['#inventario/venlafaxina', '#inventario/zolpidem']);
  assert.match($('#symptom-count').textContent, /2 asociaciones/);
  filter.value = 'intoxication';
  filter.dispatchEvent(new Event('change'));
  assert.match($('#symptom-results').textContent, /Pendiente de documentación/);
});




test('la capa selecciona nodos y separa extrapolaciones de evidencia directa', () => {
  const view = fakeView();
  const { $ } = view;
  $('#substance-select').tagName = 'select';
  setupSubstances(model, view);
  const alcohol = $('#substance-relations').children.length;
  assert.equal(alcohol, 6);
  const node = [...$('#substance-network').descendants()].find(child => child.tagName === 'button');
  node.click();
  assert.equal(node.attributes.get('aria-pressed'), 'true');
  assert.equal($('#substance-relations').children.length, 1);
  $('#substance-select').value = 'pasta-base';
  $('#substance-select').dispatchEvent(new Event('change'));
  assert.match($('#substance-relations').textContent, /Extrapolación farmacológica/);
  $('#substance-evidence').value = 'direct';
  $('#substance-evidence').dispatchEvent(new Event('change'));
  assert.match($('#substance-network').textContent, /Sin coincidencias/);
});

test('el comparador admite cuatro medicamentos, evita duplicados y exige al menos dos', () => {
  const view = fakeView();
  const { $ } = view;
  const controls = Array.from({ length: 4 }, () => new TestElement('select'));
  for (const control of controls) control.append(new TestElement('option', 'Seleccionar medicamento'));
  $('#comparison-selectors').append(...controls);
  setupComparison(model, view, findDrugs);
  assert.match($('#comparison-table').textContent, /entre dos y cuatro/);
  const assign = (n,id) => {
    controls[n].value = id;
    controls[n].dispatchEvent(new Event('change'));
  };
  assign(0, 'carbonato-de-litio');
  assert.equal(controls[1].options.find(option => option.value === 'carbonato-de-litio').disabled, true);
  assign(1, 'zolpidem');
  assert.match($('#comparison-table').textContent, /litemia/);
  assert.match($('#comparison-table').textContent, /Pendiente de documentación/);
  assign(2, 'olanzapina');
  assign(3, 'lamotrigina');
  assert.equal($('#comparison-count').textContent, '4 de 4 medicamentos seleccionados');
  assert.equal([...$('#comparison-table').descendants()].filter(node => node.scope === 'col').length, 4);
});

