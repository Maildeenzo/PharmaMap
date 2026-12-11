# Revisión de accesibilidad de PharmaMap

Fecha de revisión: 11 de diciembre de 2026. Se usó Chrome 158.0.8127.108, Playwright Core 1.60.0 y axe-core 4.12.0. Se revisaron mapa, inventario con ficha, interacciones con matriz y grafo, síntomas, sustancias y comparador con cuatro medicamentos.

## Resultados

| Comprobación | Resultado |
| --- | --- |
| Análisis axe-core con reglas WCAG 2.0, 2.1 y 2.2 aplicables de nivel A y AA | 21 ejecuciones sin infracciones detectadas. Tema oscuro y claro a 1280 px y tema oscuro a 320 px. |
| Navegación con teclado y foco | Enlace de salto al contenido, navegación sin perder la vista, expansión del mapa, apertura de fichas, desplazamiento del mapa y acceso al detalle de interacciones. |
| Redistribución y ampliación de texto | Sin desplazamiento horizontal del documento a 320 px ni con texto al 200 % y espaciado de texto ajustado. Las tablas y el grafo de interacciones usan zonas de desplazamiento independientes. |
| Compilación y pruebas | 23 pruebas de Node aprobadas. El navegador cargó la compilación estática bajo un subdirectorio simulado y ejercitó la versión autónoma. |

## Cambios

- Se agregó una alternativa de un solo clic para desplazar el mapa, además del arrastre y el teclado. Criterios 2.1.1 y 2.5.7.
- El enlace de salto conserva la vista activa y enfoca el contenido. Los cambios de vista llevan el foco al título. Los nodos con foco se desplazan hacia el área visible. Criterios 2.4.1, 2.4.3, 2.4.7 y 2.4.11.
- Se reforzó el contraste de los bordes de controles, se aumentaron las dimensiones mínimas de las acciones y se eliminó la columna fija de las tablas en pantallas estrechas. Criterios 1.4.10, 1.4.11 y 2.5.8.
- Se ajustaron los nombres accesibles de los controles y se expusieron las relaciones del grafo de interacciones mediante botones HTML con texto y severidad. Así, cada relación tiene una parada de tabulación y una acción accesible. Criterios 2.1.1, 2.5.3 y 4.1.2.

La cobertura corresponde a las reglas y flujos ejecutados. Quedan pendientes las pruebas manuales con lectores de pantalla y en otros motores antes de declarar conformidad integral. La documentación clínica y las clasificaciones editoriales siguen pendientes de validación profesional.

[WCAG 2.2 del W3C](https://www.w3.org/TR/WCAG22/)

