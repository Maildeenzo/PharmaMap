import { articles, publicationDate } from './editorial.mjs';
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

// Public editorial pages share the atlas palette and permanent, indexable routes.
const editorialPages = [
  {
    "slug": "acerca",
    "label": "Quiénes somos",
    "title": "Acerca de PharmaMap",
    "description": "Conoce el propósito educativo, la autoría y el alcance de PharmaMap, atlas farmacológico de salud mental y adicciones.",
    "body": "<p class=\"editorial-lead\">PharmaMap nace para acercar información farmacológica comprensible y trazable a profesionales de salud mental, personas adultas en tratamiento y sus cuidadores.</p>\n<h2>Responsable del proyecto</h2><p>Enzo Brugueras, psicólogo clínico y magíster en Antropología y Desarrollo de la Universidad de Chile, impulsa esta iniciativa a partir de su experiencia en salud mental y adicciones. Conoce su práctica profesional en <a href=\"https://enzobrugueras.cl/\">enzobrugueras.cl</a>.</p>\n<h2>Qué ofrece PharmaMap</h2><p>El atlas reúne un inventario de referencia de medicamentos utilizados en el contexto de salud mental y adicciones en Chile, un mapa interactivo, herramientas de exploración de interacciones y fichas educativas para pacientes. Busca facilitar conversaciones informadas con el equipo tratante.</p>\n<h2>Alcance e independencia editorial</h2><p>PharmaMap es una iniciativa educativa personal, no un sitio oficial de COSAM ni de una institución pública. No es una farmacia, no comercializa medicamentos y no entrega prescripciones ni recomendaciones individualizadas. La información del inventario corresponde a una referencia de 2026, no a disponibilidad actual.</p><p>La revisión documental no equivale a validación clínica profesional. Esta última se encuentra pendiente y los contenidos deben contrastarse con el equipo tratante.</p><p>Consulta nuestra <a href=\"../metodologia/\">metodología editorial</a> o <a href=\"../contacto/\">envía una observación</a>.</p>"
  },
  {
    "slug": "contacto",
    "label": "Contacto",
    "title": "Contacto",
    "description": "Contacta a PharmaMap para consultas sobre el proyecto, sugerencias y correcciones editoriales.",
    "body": "<p class=\"editorial-lead\">¿Tienes una sugerencia, encontraste un dato que necesita corrección o quieres colaborar con PharmaMap?</p><h2>Consultas editoriales</h2><p>Escribe a <a href=\"mailto:enzobrugueras@gmail.com?subject=Consulta%20PharmaMap\">enzobrugueras@gmail.com</a>. Indica el nombre de la ficha o comparte su enlace y describe la observación. Si tienes una fuente documental pertinente, inclúyela.</p><p><a class=\"editorial-action\" href=\"mailto:enzobrugueras@gmail.com?subject=Consulta%20PharmaMap\">Escribir un correo</a></p><h2>Consultas profesionales</h2><p>Para conocer los servicios de psicología clínica de Enzo Brugueras, visita <a href=\"https://enzobrugueras.cl/\">su sitio profesional</a>.</p><h2>Privacidad y límites de este canal</h2><p>Este contacto no es un servicio de urgencias, de prescripción ni de atención clínica. No envíes datos de pacientes, recetas, diagnósticos, documentos clínicos ni información sensible. Las dudas sobre tratamientos deben abordarse con el equipo tratante.</p><p>Consulta la <a href=\"../privacidad/\">política de privacidad</a> para conocer el tratamiento de las comunicaciones.</p>"
  },
  {
    "slug": "privacidad",
    "label": "Privacidad",
    "title": "Política de privacidad",
    "description": "Información transparente sobre el funcionamiento local de PharmaMap, datos de contacto, alojamiento y publicidad.",
    "body": "<p class=\"editorial-lead\">Esta política describe el tratamiento de información asociado al uso de PharmaMap. Responsable: Enzo Brugueras, psicólogo clínico.</p><h2>Uso del atlas</h2><p>El sitio es de acceso abierto y no requiere crear una cuenta. Las búsquedas, filtros, comparaciones y selecciones de medicamentos se procesan en el navegador. El atlas no dispone de un formulario para registrar historias clínicas ni solicita datos personales para realizar estas consultas.</p><h2>Almacenamiento local y alojamiento</h2><p>La preferencia de tema claro u oscuro se guarda en el almacenamiento local del navegador. Puedes eliminarla desde los ajustes del navegador. El proveedor de alojamiento, Cloudflare Pages, puede tratar datos técnicos de las solicitudes, como la dirección IP y otros datos de conexión, para entregar y proteger el servicio. Consulta su <a href=\"https://www.cloudflare.com/privacypolicy/\">política de privacidad</a>.</p><h2>Contacto y enlaces externos</h2><p>Si envías un correo, la información que decidas proporcionar se utilizará para responder tu consulta o revisar una sugerencia editorial. No envíes datos clínicos o de terceros. El sitio contiene enlaces a fuentes externas; sus respectivos operadores aplican sus propias políticas.</p><h2>Publicidad y cookies</h2><p>El código actual del atlas no incorpora anuncios de Google AdSense. Si se habilita publicidad en el futuro, esta política se actualizará antes de activarla, indicando los proveedores, finalidades, tecnologías de identificación y opciones de consentimiento que correspondan. No se utilizarán las búsquedas de medicamentos ni información de salud para segmentar publicidad personalizada.</p><p>Para conocer cómo Google trata la información cuando se usan sus servicios publicitarios, visita <a href=\"https://policies.google.com/technologies/partner-sites?hl=es\">cómo utiliza Google la información de sitios y aplicaciones asociados</a> y <a href=\"https://adssettings.google.com/\">sus controles de anuncios</a>.</p><h2>Consultas sobre privacidad</h2><p>Para solicitar información, correcciones o eliminación de datos de contacto, utiliza el <a href=\"../contacto/\">canal de contacto</a>. Esta política se revisará cuando cambien las funcionalidades o proveedores del sitio.</p><p class=\"editorial-date\">Última actualización: <time datetime=\"2026-12-31\">31 de diciembre de 2026</time>.</p>"
  },
  {
    "slug": "metodologia",
    "label": "Metodología",
    "title": "Metodología editorial y científica",
    "description": "Cómo PharmaMap selecciona sus fuentes, documenta la evidencia, distingue incertidumbres y mantiene la revisión clínica.",
    "body": "<p class=\"editorial-lead\">PharmaMap busca que la información sea comprensible, verificable y transparente respecto de sus límites. El proyecto diferencia la documentación bibliográfica de la revisión clínica profesional.</p><h2>Selección de fuentes</h2><p>Para autorizaciones chilenas se priorizan los registros y folletos del <a href=\"https://registrosanitario.ispch.gob.cl/\">Instituto de Salud Pública de Chile (ISP)</a>. La clasificación de principios activos se orienta mediante el <a href=\"https://atcddd.fhi.no/atc_ddd_index/\">índice ATC/DDD</a>. También se consultan documentos de organismos reguladores de otras jurisdicciones (como <a href=\"https://cima.aemps.es/cima/publico/home.html\">AEMPS</a> o <a href=\"https://dailymed.nlm.nih.gov/dailymed/\">DailyMed</a>) y estudios científicos específicos. Las referencias extranjeras no se presentan como autorizaciones chilenas.</p><h2>Proceso de documentación</h2><ol><li>Identificar el documento y conservar su referencia, jurisdicción y fecha de consulta.</li><li>Relacionar cada afirmación con la sección de la fuente que la respalda, indicando su alcance y límites.</li><li>Distinguir evidencia directa y extrapolaciones, advertencias de clase y clasificaciones editoriales.</li><li>Verificar la integridad de los datos y revisar la presentación en la interfaz.</li><li>Someter las afirmaciones a revisión profesional antes de etiquetarlas como validadas; registrar responsable y fecha de revisión.</li></ol><h2>Interpretación de los resultados</h2><p>No evaluado significa que falta un registro documentado; no equivale a ausencia de interacción. Las asociaciones de síntomas no demuestran causalidad ni permiten estimar riesgos individuales. La relevancia de una interacción se interpreta según la fuente y no como probabilidad de ocurrencia.</p><h2>Estado de revisión y correcciones</h2><p>Los contenidos actuales están documentados en distinto grado y la validación clínica profesional permanece pendiente. La revisión por profesionales competentes en farmacología clínica es una etapa necesaria antes de atribuirles ese estado. Las correcciones se registrarán y las fuentes podrán actualizarse cuando cambie la evidencia.</p><p>Consulta las fichas y sus referencias, o <a href=\"../contacto/\">notifica una corrección</a>. La documentación técnica del esquema de datos y protocolo está disponible en <a href=\"https://github.com/Maildeenzo/PharmaMap/blob/main/DATOS.md\">el repositorio del proyecto</a>.</p>"
  }
];
const escapeHtml = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const library = {
  slug: 'biblioteca', label: 'Biblioteca', title: 'Biblioteca PharmaMap',
  description: 'Artículos educativos sobre psicofármacos, salud mental, evidencia científica y conversaciones con el equipo tratante.',
  body: '<p class="library-intro">Explora artículos educativos para comprender tu tratamiento, leer la evidencia científica y conversar con tu equipo de salud. Contenido dirigido a personas adultas y cuidadores; revisión clínica especializada pendiente.</p><section class="library-grid" aria-label="Artículos de la biblioteca">' +
    articles.map(a => '<article class="library-card"><span class="library-category">' + escapeHtml(a.category) + '</span><h2><a href="./' + a.slug + '/">' + escapeHtml(a.title) + '</a></h2><p>' + escapeHtml(a.description) + '</p><a class="library-read" href="./' + a.slug + '/" aria-label="Leer: ' + escapeHtml(a.title) + '">Leer artículo →</a></article>').join('') + '</section>'
};
const menuPages = [library, ...editorialPages];
const editorialNav = (prefix, current = '') => '<nav class="editorial-nav" aria-label="Información del sitio">' +
  menuPages.map(({slug, label}) => '<a href="' + prefix + slug + '/"' + (slug === current ? ' aria-current="page"' : '') + '>' + label + '</a>').join('') + '</nav>';
const leafPages = articles.map(a => ({ ...a, slug: 'biblioteca/' + a.slug, isArticle: true }));
const allEditorialPages = [...menuPages, ...leafPages];
for (const {slug, title, description, body, category, sources, isArticle} of allEditorialPages) {
  const folder = new URL('dist/' + slug + '/', root);
  await mkdir(folder, {recursive:true});
  const canonical = new URL(slug + '/', publicSite).href;
  const pageTitle = escapeHtml(title + ' · PharmaMap');
  const desc = escapeHtml(description);
  const prefix = '../'.repeat(slug.split('/').length);
  const logo = brandLogo.replace('../../assets/', prefix + 'assets/');
  const icon = brandIcon.replace('../../assets/', prefix + 'assets/');
  const meta = '<div class="article-meta"><span>Edición: PharmaMap · Enzo Brugueras, responsable del proyecto</span><time datetime="' + publicationDate + '">31 de diciembre de 2026</time></div><p class="notice">Redacción asistida por IA; revisión clínica especializada pendiente. Información educativa para adultos; no sustituye la atención profesional.</p>';
  const references = isArticle ? '<section class="article-sources" aria-label="Fuentes bibliográficas"><h2>Fuentes consultadas</h2><ol>' + sources.map(([label, url]) => '<li><a href="' + escapeHtml(url) + '">' + escapeHtml(label) + '</a></li>').join('') + '</ol><p class="editorial-date">Consultadas el 31 de diciembre de 2026. Las referencias internacionales no se presentan como autorizaciones chilenas.</p><p><a href="../../metodologia/">Metodología editorial</a> · <a href="../../contacto/">Notificar una corrección</a></p></section>' : '';
  const share = isArticle ? '<div class="patient-share"><button type="button" data-share-url="' + canonical + '">Compartir artículo</button><span class="patient-share-status" role="status" aria-live="polite"></span><div class="patient-share-fallback" hidden><label>Enlace para copiar<input type="url" readonly value="' + canonical + '"></label></div></div>' : '';
  await writeFile(new URL('index.html', folder), [
    '<!doctype html><html lang="es"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="dark light">',
    '<title>' + pageTitle + '</title>',
    '<meta name="description" content="' + desc + '">',
    '<link rel="canonical" href="' + canonical + '">',
    '<meta property="og:type" content="' + (isArticle ? 'article' : 'website') + '">',
    '<meta property="og:title" content="' + pageTitle + '">',
    '<meta property="og:description" content="' + desc + '">',
    '<meta property="og:url" content="' + canonical + '">',
    '<meta property="og:site_name" content="PharmaMap">',
    '<meta property="og:locale" content="es_CL">',
    '<meta property="og:image" content="' + new URL('assets/social/brand-atlas.png', publicSite).href + '">',
    '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + pageTitle + '"><meta name="twitter:description" content="' + desc + '">',
    '<meta name="twitter:image" content="' + new URL('assets/social/brand-atlas.png', publicSite).href + '">',
    isArticle ? '<meta property="article:published_time" content="' + publicationDate + '">' : '',
    '<link rel="icon" type="image/png" href="' + prefix + 'assets/social/enzo-icon.png">',
    '<link rel="stylesheet" href="' + prefix + stylesheet + '">' + brandStyle + '</head><body>',
    '<a class="skip" href="#main">Ir al contenido</a>',
    '<header class="top"><a class="brand" href="' + prefix + '">' + icon + ' PharmaMap</a><nav aria-label="Navegación principal"><a href="' + prefix + '">Atlas</a><a href="' + prefix + '#pacientes">Pacientes</a><a href="' + prefix + 'biblioteca/"' + (slug.startsWith('biblioteca') ? ' aria-current="page"' : '') + '>Biblioteca</a></nav></header>',
    '<main class="editorial-main" id="main" tabindex="-1">',
    isArticle ? '<a class="article-breadcrumb" href="../">← Volver a la biblioteca</a>' : '',
    '<div class="intro brand-intro"><div class="brand-intro-copy"><p class="eyebrow">' + (isArticle ? escapeHtml(category) : 'PharmaMap') + '</p><h1>' + escapeHtml(title) + '</h1>' + (isArticle ? meta : '') + '</div>' + logo + '</div>',
    slug === 'biblioteca' ? body : '<article class="editorial-prose' + (isArticle ? ' article-prose' : '') + '">' + share + body + references + '</article>',
    '<footer><span>PharmaMap · Atlas farmacológico educativo</span><span>Ps. Enzo Brugueras</span>' + editorialNav(prefix, isArticle ? 'biblioteca' : slug) + '</footer></main>' + (isArticle ? shareScript : '') + '</body></html>'
  ].join('\n'), 'utf8');
}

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
    '</section><footer><span>PharmaMap</span><span class="brand-footer">' + brandLogo.replace('alt="Logo de Enzo Brugueras, psicólogo clínico"','alt=""') + '<span>Ps. Enzo Brugueras</span></span>' + editorialNav('../../') + '</footer></main>' + shareScript + '</body></html>'
  ].join('\n'), 'utf8');
}

const deployedIndex = html.replace(/(<article data-patient-drug="([a-z]+)" hidden>\s*<h2>[^<]+<\/h2>)/g,
  (heading, _, id) => heading + '<p><a href="./pacientes/' + id + '/">Abrir ficha individual</a></p>'
);
await writeFile(new URL('dist/index.html', root), menuPages.reduce((page, {slug}) => page.replaceAll('href="' + new URL(slug + '/', publicSite).href + '"', 'href="./' + slug + '/"'), deployedIndex).replace('href="./src/style.css"', 'href="./' + stylesheet + '"'), 'utf8');

const sitemapUrls = [publicSite.href, ...patientCards.map(([, id]) => patientUrl(id)), ...allEditorialPages.map(({slug}) => new URL(slug + '/', publicSite).href)];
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




