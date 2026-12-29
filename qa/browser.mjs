import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PHARMAMAP_PLAYWRIGHT || 'playwright-core');
const axePath = require.resolve(process.env.PHARMAMAP_AXE || 'axe-core/axe.min.js');
const browser = await chromium.launch({
  ...(process.env.PHARMAMAP_CHROME ? { executablePath: process.env.PHARMAMAP_CHROME } : { channel: 'chrome' }),
  timeout: 15000
});
const origin = 'https://pharmamap.test';
const base = '/pharmamap/';
const pages = ['mapa', 'inventario', 'interacciones', 'sintomas', 'sustancias', 'comparador', 'expectativas', 'pacientes'];
const mime = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.json': 'application/json' };
const errors = [];
const violations = [];
let scans = 0;
const bound = async (page, label) => {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, label);
};
const press = (page, id) => page.locator(id).press('Enter');

async function browserPage(width, height, theme, standalone = false) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  await context.addInitScript(value => localStorage.setItem('pharmamap-theme', value), theme);
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || !url.pathname.startsWith(base)) return route.abort();
    const relative = url.pathname.slice(base.length);
    const path = !relative || relative.endsWith('/') ? relative + 'index.html' : relative;
    if (!/^(index\.html|pacientes\/[a-z]+\/index\.html|data\/[-\w]+\.json|src\/[-\w]+(?:\.[a-f0-9]{12})?\.(mjs|css))$/.test(path)) return route.fulfill({ status: 404, body: '' });
    const resource = standalone && path === 'index.html' ? '../../PharmaMap.html' : '../dist/' + path;
    await route.fulfill({ body: await readFile(new URL(resource, import.meta.url)),
      contentType: mime[extname(path)] + '; charset=utf-8' });
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin + base);
  await page.locator('#filter-').waitFor();
  return page;
}

async function openView(page, view) {
  await page.locator('nav a[href="#' + view + '"]').click();
  await page.locator('nav a[aria-current="page"][href="#' + view + '"]').waitFor();
}

async function populate(page, view) {
  if (view === 'expectativas') {
    await page.locator('[data-expectations-drug=sertralina] summary').click();
    await page.getByRole('table', { name: /PANDA/ }).waitFor();
  }
  if (view === 'inventario') await page.getByRole('button', { name: /escitalopram/i }).click();
  if (view === 'interacciones') {
    for (const drug of ['Escitalopram', 'Haloperidol', 'Diazepam']) await page.getByRole('checkbox', { name: drug, exact: true }).check();
    await page.getByRole('button', { name: /escitalopram y haloperidol/i }).click();
  }
  if (view === 'comparador') {
    const selectors = page.locator('#comparison-selectors select');
    for (const [i, id] of ['olanzapina', 'carbonato-de-litio', 'lamotrigina', 'zolpidem'].entries()) await selectors.nth(i).selectOption(id);
  }
}

async function scan(page, label) {
  await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(() => window.axe.run({ runOnly: { type: 'tag',
    values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'] } }));
  scans++;
  for (const finding of result.violations) violations.push({ label, rule: finding.id,
    nodes: finding.nodes.slice(0, 6).map(node => ({ target: node.target, detail: node.failureSummary })) });
}

try {
  for (const [width, height, theme] of [[1280, 900, 'dark'], [1280, 900, 'light'], [320, 800, 'dark']]) {
    const page = await browserPage(width, height, theme);
    for (const view of pages) {
      const label = [theme, width, view].join('/');
      await openView(page, view);
      await populate(page, view);
      await bound(page, label);
      await scan(page, label);
      if (view === 'expectativas') {
        for (const drug of ['fluoxetina', 'escitalopram']) {
          await page.locator('[data-expectations-link=' + drug + ']').click();
          const panel = page.locator('[data-expectations-drug=' + drug + ']');
          await panel.getByText('Pendiente de revisión profesional', { exact: false }).waitFor();
          await panel.locator('summary').click();
          await panel.getByRole('table').waitFor();
          await bound(page, label + '/' + drug);
          await scan(page, label + '/' + drug);
        }
      }
      if (view === 'pacientes') {
        for (const drug of ['sertralina', 'fluoxetina', 'escitalopram']) {
          await page.locator('[data-patient-link=' + drug + ']').click();
          const panel = page.locator('[data-patient-drug=' + drug + ']');
          await panel.getByRole('heading', { name: new RegExp('^' + drug + ' para la depresión$', 'i') }).waitFor();
          assert.equal(await page.locator('[data-patient-drug]:visible').count(), 1);
          await bound(page, label + '/' + drug);
          await scan(page, label + '/' + drug);
        }
      }
      if (view === 'interacciones') {
        await page.locator('#interaction-graph-tab').click();
        await page.locator('.pair-edge').waitFor({ state: 'attached' });
        await bound(page, label + '/grafo');
        await scan(page, label + '/grafo');
      }
    }
    await page.context().close();
  }

  const cardsPage = await browserPage(320, 800, 'dark');
  for (const drug of ['sertralina', 'fluoxetina', 'escitalopram']) {
    const response = await cardsPage.goto(origin + base + 'pacientes/' + drug + '/');
    assert.equal(response.status(), 200);
    await cardsPage.getByRole('heading', { level: 1, name: new RegExp(drug, 'i') }).waitFor();
    await cardsPage.getByText('Validación clínica profesional pendiente.', { exact: true }).waitFor();
    const study = cardsPage.locator('.patient-study');
    assert.equal(await study.count(), 1);
    for (const group of ['treatment', 'placebo']) {
      const fill = await study.locator('.patient-study-' + group + ' .patient-study-dots').evaluate(el => {
        const style = getComputedStyle(el, '::before');
        return { content: style.content, background: style.backgroundImage, clip: style.clipPath };
      });
      assert.notEqual(fill.content, 'none', drug + '/' + group);
      assert.match(fill.background, /radial-gradient/, drug + '/' + group);
      assert.match(fill.clip, /^polygon/, drug + '/' + group);
    }
    const difference = { sertralina: 17, fluoxetina: 21, escitalopram: 13 }[drug];
    await study.getByText(/una pastilla parecida/).waitFor();
    await study.getByText('Ver la diferencia', { exact: true }).press('Enter');
    await study.getByText(difference + ' personas más de cada 100', { exact: true }).waitFor();
    const extra = study.locator('.patient-study-extra');
    assert.equal(await extra.evaluate(el => getComputedStyle(el).opacity), '1');
    assert.equal(await extra.evaluate(el => getComputedStyle(el).animationName), 'none');
    await cardsPage.getByText('Fuentes y presentación de referencia', { exact: true }).click();
    await cardsPage.getByRole('link', { name: /Registro sanitario de Chile/ }).waitFor();
    await bound(cardsPage, 'ficha/' + drug);
    await scan(cardsPage, 'ficha/' + drug);
    await cardsPage.getByRole('link', { name: /estudios frente a placebo/ }).click();
    await cardsPage.locator('[data-expectations-drug=' + drug + ']').waitFor();
  }
  await cardsPage.context().close();

  const page = await browserPage(1280, 900, 'dark', true);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.className), 'skip');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'main');
  await openView(page, 'sintomas');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'title');
  await page.locator('.skip').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => location.hash), '#sintomas');

  await openView(page, 'mapa');
  const initial = await page.locator('#world').evaluate(el => el.style.transform);
  await press(page, '[data-pan="right"]');
  assert.notEqual(await page.locator('#world').evaluate(el => el.style.transform), initial);
  await page.locator('#map').press('ArrowLeft');
  assert.equal(await page.locator('#world').evaluate(el => el.style.transform), initial);
  await page.locator('#nodes button[aria-expanded]').first().press('Enter');
  await page.locator('#nodes button[aria-pressed]').first().press('Enter');
  assert.equal(await page.locator('#detail-title').count(), 1);

  await openView(page, 'interacciones');
  await populate(page, 'interacciones');
  await press(page, '#interaction-graph-tab');
  await page.locator('.pair-link').press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H3');

  await openView(page, 'sustancias');
  await page.locator('#substance-select').selectOption('pasta-base');
  assert.match(await page.locator('#substance-relations').innerText(), /Extrapolación farmacológica/);

  await page.addStyleTag({ content: 'html{font-size:200%} *{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}' });
  for (const view of pages) {
    await openView(page, view);
    if (view === 'comparador') await populate(page, view);
    await bound(page, 'texto al 200 % y espaciado ajustado/' + view);
  }
  await page.context().close();
  console.log(JSON.stringify({ chromium: browser.version(), scans, violations, errors }, null, 2));
  assert.deepEqual(errors, []);
  assert.deepEqual(violations, []);
} finally {
  await browser.close();
}


