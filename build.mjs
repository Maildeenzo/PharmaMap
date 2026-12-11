import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
const root = new URL('./', import.meta.url);
await mkdir(new URL('dist/', root), { recursive: true });
for (const item of ['index.html', 'data', 'src']) {
  await cp(new URL(item, root), new URL('dist/' + item, root), { recursive: true });
}
console.log('Sitio estático generado en dist/');



const read = path => readFile(new URL(path, root), 'utf8');
const [html, css, clinical, exploration, substances, comparison, model, interactions, symptoms, specialized, app, ...datasets] = await Promise.all([
  read('index.html'), read('src/style.css'), read('src/clinical.mjs'), read('src/exploration.mjs'), read('src/substances.mjs'), read('src/comparison.mjs'), read('src/model.mjs'),
  read('src/interaction-view.mjs'), read('src/symptom-view.mjs'), read('src/specialized-view.mjs'), read('src/app.mjs'),
  ...['catalogo', 'arsenal', 'clinica'].map(name => read('data/' + name + '.json'))
]);
const dataScripts = ['catalogo', 'arsenal', 'clinica'].map((name, index) =>
  '<script type="application/json" id="data-' + name + '">' +
    JSON.stringify(JSON.parse(datasets[index])).replaceAll('<', '\\u003c') + '</script>'
);
const script = [clinical, exploration, substances, comparison, model, interactions, symptoms, specialized, app].map(source => source.replace(/^import .*?;\r?\n/gm, "")).join("\n");
const standalone = html
  .replace('<link rel="stylesheet" href="./src/style.css">', () => '<style>' + css + '</style>')
  .replace('<script type="module" src="./src/app.mjs"></script>',
    () => dataScripts.join('\n') + '\n<script type="module">' + script + '</script>');
await writeFile(new URL('../PharmaMap.html', root), standalone, 'utf8');
console.log('Vista sin servidor generada en el archivo PharmaMap.html junto al repositorio.');



