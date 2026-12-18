# Datos de PharmaMap

| Archivo | Entidad | Campos principales |
| --- | --- | --- |
| data/arsenal.json | Inventario y presentaciones | version, year, jurisdiction, source; presentations con id, drugId, strengthMg, tabletsPerBox |
| data/catalogo.json | Familias y principios activos | families con id, name, color; drugs con id, name, familyId; referencias y procedencia del agrupamiento |
| data/clinica.json | Perfiles y entidades clínicas | profiles, mechanisms, indications, adverseEffects, observations, drugInteractions, symptoms, symptomAssociations, substances, substanceInteractions, references |

El catálogo enlaza con el inventario por `drugId`. Las concentraciones son valores positivos en mg y la cantidad por caja es un entero positivo. La tupla de principio activo, concentración y cantidad por caja identifica una presentación única. Para incorporar un principio activo, se añade su registro al catálogo y sus presentaciones al inventario. La asociación por familia y la pantalla se construyen a partir de esos datos.

## Incorporación de evidencia clínica

La versión 2 contiene fichas con afirmaciones trazables. La versión 3 añade el conjunto inicial de interacciones y asociaciones de síntomas. El conjunto de sustancias se reserva para la próxima fase.

- Relacionar cada afirmación con el principio activo o sustancia mediante su identificador estable. Conservar los mecanismos, indicaciones, manifestaciones e interacciones como entidades independientes.
- Registrar en cada afirmación su jurisdicción, procedencia, fecha de revisión, identificadores de referencias y estado de validación. Para indicaciones, registrar si es una autorización regulatoria o un uso off-label documentado.
- Usar los estados Pendiente de documentación, Documentado, Pendiente de revisión profesional, Validado por profesional y Requiere actualización. Añadir identidad profesional responsable y fecha al aprobar una revisión.
- Registrar por separado efectos durante el tratamiento, intoxicación, abstinencia y discontinuación. En interacciones, conservar los participantes, mecanismo, consecuencias, relevancia según la fuente, consideraciones de monitorización y tipo de evidencia directa o extrapolada.
- Reservar toda conclusión de ausencia de interacción para evaluaciones explícitas con fuentes, alcance y fecha. Los pares sin registro deben aparecer como información insuficiente o no evaluada. La revisión por pares deja abierta la posibilidad de efectos acumulativos.

## Protocolo de revisión

1. Identificar el documento regulatorio de la jurisdicción pertinente y conservar su URL, fecha de consulta y versión. Para evidencia científica, registrar DOI o identificador equivalente, población y límites de aplicabilidad.
2. Verificar condiciones de acceso y reutilización antes de incorporar material. Para autorizaciones chilenas, priorizar el ISP. Registrar como extranjeras las autorizaciones extraídas de AEMPS, EMA o FDA.
3. Extraer y enlazar cada afirmación a la sección que la respalda. Dejar los campos sin evidencia como pendientes. Documentar discrepancias y mantener las clasificaciones de interacción vinculadas a la evidencia que las sustenta.
4. Someter los cambios a revisión profesional antes de etiquetarlos como validados. Mantener los cambios de datos versionados y programar la próxima revisión según la criticidad y vigencia de la fuente.
5. Volver a ejecutar las pruebas de integridad y revisar la ficha afectada en la interfaz. Marcar como Requiere actualización las afirmaciones con alertas regulatorias, referencias retiradas o revisiones vencidas.

La clasificación general consultada para orientar la navegación se encuentra en el [Índice ATC/DDD del Centro Colaborador de la OMS](https://atcddd.fhi.no/atc_ddd_index/?code=N). Las presentaciones locales provienen del documento entregado con el encargo.



## Procedencia y cobertura de la versión 2

- Las indicaciones chilenas se resumen por producto y registro ISP. Cuando la ficha consultada indica suspensión voluntaria de distribución, se muestra ese estado en la referencia. El registro de una especialidad farmacéutica no identifica el producto que integró el arsenal.
- Para trihexifenidilo, el registro chileno consultado figura como no vigente y carece de texto de indicación. La referencia española de la AEMPS se presenta bajo su propia jurisdicción y la indicación chilena queda pendiente. La ficha de lorazepam del ISP describe su clase ansiolítica y no enumera trastornos específicos.
- Los códigos ATC remiten al grupo y a la fila del índice oficial ATC/DDD del Centro Colaborador de la OMS. La clasificación ATC es independiente de la autorización regulatoria. Se consignan códigos sin incorporar dosis diarias definidas.
- El conjunto incluye referencias HTTPS y paráfrasis breves, con fecha de consulta y localizador de sección. Los registros públicos del ISP y las fichas CIMA se consultaron por documentos individuales, sin replicar folletos completos. La reutilización masiva de documentos necesitaría comprobar sus condiciones específicas.
- Una ficha y cada afirmación tienen estado y fecha. Documentado indica que el contenido cuenta con la referencia citada. Las fichas se encuentran pendientes de revisión profesional. Falta de documentación en un campo significa cobertura incompleta.

Referencias de acceso y uso: [consulta pública del ISP](https://registrosanitario.ispch.gob.cl/), [folletos profesionales del ISP](https://www.ispch.cl/anamed/medicamentos/informacion-al-profesional/), [índice ATC/DDD 2026](https://atcddd.fhi.no/atc_ddd_index/) y [condiciones de atribución del Centro Colaborador](https://atcddd.fhi.no/copyright_disclaimer/416.html).


## Interacciones y síntomas en la versión 3

Se registran 20 pares con documentación, sobre 435 pares posibles, y 37 asociaciones para 19 manifestaciones. Las fuentes preferentes son resoluciones, notas y folletos del ISP. CIMA y DailyMed se identifican según su jurisdicción. Cada registro lleva fecha de revisión documental, fuente y sección.

- Cada entrada de interacciones guarda dos identificadores de medicamentos y su relevancia, base de clasificación, efecto clínico, mecanismo y monitorización cuando constan, tipo de evidencia y referencias. El índice es simétrico y rechaza duplicados.
- Una contraindicación requiere redacción explícita de la fuente. Los niveles mayor, moderado y menor son clasificaciones editoriales. Se documenta el motivo para distinguir, por ejemplo, un desenlace grave de un cambio de exposición que requiere revisión clínica. La relevancia no constituye una estimación de probabilidad. Si el documento ofrece una advertencia de clase o un efecto esperado por extrapolación, el registro lo indica.
- El estado «No evaluado» se genera exclusivamente cuando falta un registro. Una evaluación explícita «Sin interacción identificada» exige fuente, evidencia directa y alcance, por ejemplo un parámetro farmacocinético medido. Ambos estados son distintos. El conjunto inicial no contiene evaluaciones negativas. La matriz permite revisar cada par y el grafo reserva las aristas para interacciones positivas documentadas.
- El buscador indexa nombres y alias con tildes normalizadas. Cada asociación se circunscribe a uno de cuatro contextos: durante el tratamiento, discontinuación, intoxicación o abstinencia. Los resultados reflejan los documentos consultados y no estiman causalidad ni riesgo individual. Las consultas y las selecciones se procesan en el navegador.

## Sustancias y comparación en la versión 4

Se documentan 19 relaciones en diez grupos de sustancias. En cada relación se conserva la exposición precisa, el contexto, el fundamento, la jurisdicción, las referencias y la fecha de revisión.

- Evidencia directa significa que el documento describe la combinación o la advertencia para la exposición indicada. Puede proceder de un ensayo, una ficha de producto o una advertencia de clase. Cada ficha describe el tipo de evidencia y sus límites.
- Extrapolación significa que la evidencia se refiere a otra exposición o a una clase más amplia que el caso mostrado. Se explica el fundamento y qué parte sigue sin documentarse. La aplicación muestra únicamente relaciones curadas en el conjunto de datos.
- En cannabis, los datos del cannabidiol farmacéutico se presentan bajo esa exposición. En nicotina y tabaco se distingue el parche transdérmico del humo de combustión. Las fichas de MDMA especifican su contexto experimental. El uso concomitante, los cambios de exposición, la intoxicación y la abstinencia tienen etiquetas independientes.
- El comparador reúne diez campos existentes o ampliados de cada ficha, y puede incorporar asociaciones de síntomas en el contexto pertinente. Durante el tratamiento, los resultados de sedación o cognición se basan en ese contexto. La fila de retirada presenta la discontinuación y la abstinencia cuando están documentadas. Las indicaciones extranjeras conservan la jurisdicción y el producto. Una celda vacía de evidencia se muestra como pendiente.
