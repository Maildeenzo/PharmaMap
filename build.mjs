import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
const root = new URL('./', import.meta.url);
await mkdir(new URL('dist/', root), { recursive: true });
for (const item of ['index.html', 'data', 'src', 'assets']) {
  await cp(new URL(item, root), new URL('dist/' + item, root), { recursive: true });
}
console.log('Sitio estático generado en dist/');



const read = path => readFile(new URL(path, root), 'utf8');
const [html, css, clinical, exploration, substances, comparison, model, interactions, symptoms, specialized, app, ...datasets] = await Promise.all([
  read('index.html'), read('src/style.css'), read('src/clinical.mjs'), read('src/exploration.mjs'), read('src/substances.mjs'), read('src/comparison.mjs'), read('src/model.mjs'),
  read('src/interaction-view.mjs'), read('src/symptom-view.mjs'), read('src/specialized-view.mjs'), read('src/app.mjs'),
  ...['catalogo', 'arsenal', 'clinica'].map(name => read('data/' + name + '.json'))
]);

const stylesheet = 'src/style.' + createHash('sha256').update(css).digest('hex').slice(0, 12) + '.css';
await writeFile(new URL('dist/' + stylesheet, root), css, 'utf8');

const shareScript = html.match(/<script id="share-script">[\s\S]*?<\/script>/)[0];
const brandStyle = html.match(/<style id="brand-style">[\s\S]*?<\/style>/)[0];
const brandLogo = '<img class="brand-logo" src="../../assets/social/enzo-logo.webp" width="2000" height="2000" alt="Logo de Enzo Brugueras, psicólogo clínico">';
const brandIcon = '<img class="brand-icon" src="../../assets/social/enzo-icon.png" width="128" height="128" alt="">';
const patients = html.match(/<section id="patients-workspace"[\s\S]*?<\/section>(?=\s*<footer>)/)[0];
const patientNotice = patients.match(/<p class="clinical-note">.*?<\/p>/)[0];
const patientCards = [...patients.matchAll(/<article data-patient-drug="([a-z]+)" hidden>\s*<h2>([^<]+)<\/h2>([\s\S]*?<\/details>)\s*<\/article>/g)];
const publicSite = new URL('https://pharmamap.enzobrugueras.cl/');
const patientUrl = id => new URL('pacientes/' + id + '/', publicSite).href;
const patientNav = patientCards.map(([ , id, title]) =>
  '<a href="../' + id + '/">' + title.split(' ')[0] + '</a>'
).join('');
for (const [, id, title, body] of patientCards) {
  const folder = new URL('dist/pacientes/' + id + '/', root);
  await mkdir(folder, { recursive: true });
  const canonical = patientUrl(id);
  const socialTitle = title + ' · PharmaMap Pacientes';
  const imageUrl = new URL('assets/social/brand-' + id + '.png', publicSite).href;
  const imageAlt = 'PharmaMap Pacientes. ' + title + '. Ps. Enzo Brugueras.';
  const description = title + ' en personas adultas. Cómo tomarlo, qué esperar, interacciones y cuándo pedir ayuda.';
  await writeFile(new URL('index.html', folder), [
    '<!doctype html><html lang="es"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="dark light">',
    '<title>' + socialTitle + '</title>',
    '<meta name="description" content="' + description + '">',
    '<link rel="canonical" href="' + canonical + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:title" content="' + socialTitle + '">',
    '<meta property="og:description" content="' + description + '">',
    '<meta property="og:url" content="' + canonical + '">',
    '<meta property="og:site_name" content="PharmaMap Pacientes">',
    '<meta property="og:locale" content="es_CL">',
    '<meta property="og:image" content="' + imageUrl + '">',
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="' + imageAlt + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + socialTitle + '">',
    '<meta name="twitter:description" content="' + description + '">',
    '<meta name="twitter:image" content="' + imageUrl + '">',
    '<meta name="twitter:image:alt" content="' + imageAlt + '">',
    '<link rel="icon" type="image/png" href="../../assets/social/enzo-icon.png">',
    '<link rel="stylesheet" href="../../' + stylesheet + '">' + brandStyle + '</head><body>',
    '<a class="skip" href="#main">Ir al contenido</a>',
    '<header class="top"><a class="brand" href="../../">' + brandIcon + ' PharmaMap</a>',
    '<nav aria-label="Fichas para pacientes">' + patientNav.replace('href="../' + id + '/"', 'aria-current="page" href="../' + id + '/"') + '</nav></header>',
    '<main id="main" tabindex="-1"><div class="intro brand-intro"><div class="brand-intro-copy"><p class="eyebrow">PharmaMap Pacientes</p><h1>' + title + '</h1></div>' + brandLogo + '</div>',
    '<section class="surface explore-content expectations" aria-label="Ficha para pacientes">' + patientNotice,
    body.replace('href="#expectativas/', 'href="../../#expectativas/').replaceAll('<h3>', '<h2>').replaceAll('</h3>', '</h2>'),
    '</section><footer><span>PharmaMap</span><span class="brand-footer">' + brandLogo.replace('alt="Logo de Enzo Brugueras, psicólogo clínico"','alt=""') + '<span>Ps. Enzo Brugueras</span></span></footer></main>' + shareScript + '</body></html>'
  ].join('\n'), 'utf8');
}

const deployedIndex = html.replace(/(<article data-patient-drug="([a-z]+)" hidden>\s*<h2>[^<]+<\/h2>)/g,
  (heading, _, id) => heading + '<p><a href="./pacientes/' + id + '/">Abrir ficha individual</a></p>'
);
await writeFile(new URL('dist/index.html', root), deployedIndex.replace('href="./src/style.css"', 'href="./' + stylesheet + '"'), 'utf8');

const sitemapUrls = [publicSite.href, ...patientCards.map(([, id]) => patientUrl(id))];
await writeFile(new URL('dist/sitemap.xml', root), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapUrls.map(url => '  <url><loc>' + url + '</loc></url>'),
  '</urlset>',
  ''
].join('\n'), 'utf8');
await writeFile(new URL('dist/robots.txt', root), [
  'User-agent: *',
  'Allow: /',
  'Sitemap: ' + new URL('sitemap.xml', publicSite).href,
  ''
].join('\n'), 'utf8');

const dataScripts = ['catalogo', 'arsenal', 'clinica'].map((name, index) =>
  '<script type="application/json" id="data-' + name + '">' +
    JSON.stringify(JSON.parse(datasets[index])).replaceAll('<', '\\u003c') + '</script>'
);
const script = [clinical, exploration, substances, comparison, model, interactions, symptoms, specialized, app].map(source => source.replace(/^import .*?;\r?\n/gm, "")).join("\n");
const embeddedIcon = 'data:image/png;base64,' + (await readFile(new URL('assets/social/enzo-icon.png',root))).toString('base64');
const embeddedLogo = 'data:image/webp;base64,' + (await readFile(new URL('assets/social/enzo-logo.webp',root))).toString('base64');
const standalone = html.replaceAll('./assets/social/enzo-icon.png',embeddedIcon).replaceAll('./assets/social/enzo-logo.webp',embeddedLogo)
  .replace('<link rel="stylesheet" href="./src/style.css">', () => '<style>' + css + '</style>')
  .replace('<script type="module" src="./src/app.mjs"></script>',
    () => dataScripts.join('\n') + '\n<script type="module">' + script + '</script>');
await writeFile(new URL('../PharmaMap.html', root), standalone, 'utf8');
console.log('Vista sin servidor generada en el archivo PharmaMap.html junto al repositorio.');



