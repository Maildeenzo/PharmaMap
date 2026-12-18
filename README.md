# PharmaMap

Fase 5 del atlas farmacológico educativo para equipos de salud mental y adicciones. Incluye 30 principios activos, 41 presentaciones únicas y nueve agrupaciones editoriales para explorar el inventario COSAM 2026 de Chile.

## Ejecutar

La distribución incluye PharmaMap.html, una versión autónoma que se abre directamente en el navegador. Para regenerarla junto al directorio del proyecto, ejecuta node build.mjs.

Desde este directorio, con Node.js 22 o posterior:

```sh
node server.mjs
```

Abre http://127.0.0.1:4173. Se puede pasar otro puerto a `server.mjs`. El servidor escucha en la interfaz local. La aplicación usa módulos y carga archivos JSON por HTTP.

```sh
node --test
node build.mjs
```

La aplicación y la compilación estática funcionan sin instalar paquetes. Las pruebas en navegador tienen dependencias de desarrollo. La implementación usa módulos JavaScript, DOM, CSS y Canvas. El Canvas dibuja las aristas mientras que los nodos son controles HTML. El inventario en lista también se puede recorrer con teclado. Las etiquetas de interfaz están en español. La extracción de cadenas a un catálogo de locales queda para una iteración de internacionalización.

## Alcance de la entrega

- Mapa con zoom, desplazamiento por arrastre o teclado, expansión y contracción de familias, filtro, búsqueda y restauración.
- Vista de inventario y fichas con concentraciones y cantidades por caja. El duplicado de escitalopram de 20 mg está consolidado en un único registro.
- Tema claro y oscuro. El tema es el único ajuste que se guarda en el navegador. La aplicación no envía las búsquedas ni las selecciones.
- Las 28 fichas incluyen códigos ATC verificados y muestran jurisdicción, producto, referencia y fecha de revisión documental. La cobertura de indicaciones incluye 26 fichas con referencias chilenas del ISP y una ficha con referencia española de la AEMPS. Lorazepam cuenta con clasificación local y conserva la indicación específica pendiente. Los campos sin afirmaciones se muestran en Campos pendientes.
- El explorador comparte la selección y el detalle de pares entre la matriz y el grafo. La matriz distingue los pares no evaluados y el grafo muestra sólo las interacciones documentadas. El buscador inverso incluye 19 manifestaciones y permite filtrar por contexto. La validación clínica profesional queda pendiente.

- La capa de sustancias cubre diez grupos y distingue evidencia directa de extrapolaciones. Cada vínculo especifica la exposición, el contexto, sus límites y las referencias.
- El comparador muestra diez aspectos para entre dos y cuatro medicamentos. Reutiliza afirmaciones trazables y muestra los campos pendientes sin construir un ranking.

## Despliegue estático

Ejecuta node build.mjs y publica el contenido de dist/. El paquete PharmaMap-sitio.zip contiene los archivos estáticos para un alojamiento web con HTTPS. Las rutas relativas funcionan bajo un subdirectorio y las vistas usan fragmentos URL.

Para GitHub Pages, sube este repositorio, habilita **GitHub Actions** como origen en **Settings → Pages** y ejecuta el flujo manual **Publicar PharmaMap en GitHub Pages**. El flujo ejecuta las pruebas de Node, genera dist/ y lo entrega a Pages. La URL final figura en el entorno github-pages de la ejecución. Para Cloudflare Pages o Vercel, configura node build.mjs como comando y dist como directorio de salida.

## Pruebas en navegador

Con Node, npm y Chrome instalados, ejecuta npm install y npm run test:browser. Este control usa Playwright y axe-core. Si Chrome está instalado en una ruta no estándar, define PHARMAMAP_CHROME con la ruta del ejecutable. La suite carga la salida estática bajo un subdirectorio simulado y abre también la edición autónoma mediante una navegación interceptada en Chrome.

Consulta [la revisión de accesibilidad](ACCESIBILIDAD.md) para el alcance y los resultados.

## Mantenimiento

Lee [el esquema de datos y el protocolo clínico](DATOS.md) antes de ampliar el catálogo.






