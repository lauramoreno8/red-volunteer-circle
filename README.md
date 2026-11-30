# Red Volunteer Circle

genera un front para este proyecto donde estas son las historias de usuario
Módulo 1: Registro y Perfil de Voluntarios

HU-01: Registro completo y configuración de perfil de voluntario

Como voluntario, quiero registrarme en el sistema proporcionando mis datos personales, seleccionar mis habilidades/áreas de interés y definir mi disponibilidad horaria en un solo flujo, para que la organización me conozca y el sistema pueda considerarme en convocatorias afines sin necesidad de múltiples pasos.

Criterios de aceptación:

● El correo debe ser único y validarse mediante código de verificación.

● El documento de identidad no puede estar duplicado.

● Selección de hasta 5 habilidades y 3 áreas de interés desde un catálogo predefinido.

● Permite configurar disponibilidad recurrente (ej. sábados 9–13 h) o puntual.

● Se registra fecha y hora de alta, y la disponibilidad se actualiza automáticamente al confirmar asignaciones.

● Los cambios en habilidades/disponibilidad aplican de inmediato a futuras corridas del algoritmo de asignación.

HU-02: Visualización y edición de perfil público

Como voluntario, quiero ver y editar mi perfil público (mostrando mis habilidades, horas acumuladas, rango y promedio de calificaciones), para que los coordinadores y otros voluntarios conozcan mi trayectoria y pueda decidir qué información comparto.

Criterios de aceptación:

● Muestra horas acumuladas, rango actual (calculado según HU-11) y promedio de calificación (según HU-13).

● El voluntario puede ocultar opcionalmente correo y teléfono.

● Permite editar datos no críticos (teléfono, dirección, disponibilidad puntual).

HU-03: Administración del catálogo de habilidades

Como administrador, quiero gestionar (crear, editar, desactivar) el catálogo de habilidades y sus categorías, para mantener actualizada la oferta técnica que demandan las jornadas.

Criterios de aceptación:

● CRUD completo de habilidades y categorías.

● Las habilidades desactivadas no aparecen en nuevos registros pero conservan el historial de jornadas pasadas.

Módulo 2: Gestión de Jornadas y Requerimientos

HU-04: Creación de jornada con datos básicos y roles requeridos

Como coordinador, quiero crear una jornada definiendo los datos básicos (título, fecha, hora, dirección, aforo) y los roles necesarios con sus habilidades obligatorias, para estructurar la actividad y saber qué perfiles de voluntarios debo convocar.

Criterios de aceptación:

● Fecha/hora futuras y dirección validada (geocodificación opcional).

● Permite agregar múltiples roles, cada uno asociado a al menos una habilidad del catálogo; el total de voluntarios requeridos se calcula automáticamente.

● La jornada se crea en estado "Borrador" hasta que el coordinador decida publicarla.

HU-05: Gestión de instrumentos y materiales (Indumentaria) para jornadas

Como coordinador, quiero gestionar un catálogo de instrumentos y materiales (dar de alta, editar o desactivar ítems como carpas, kits de primeros auxilios, parlantes, herramientas) y, posteriormente, vincularlos a una jornada específica indicando la cantidad necesaria y quién lo provee (organización o voluntario), para planificar la logística de cada actividad y que los voluntarios sepan exactamente qué deben llevar o qué encontrarán en el lugar.

Criterios de aceptación:

● Catálogo: CRUD completo de instrumentos (nombre, categoría, descripción, estado operativo). Puede ser gestionado por coordinadores o administradores.

● Vinculación a jornada: Al editar una jornada (creada en HU-04), el coordinador puede agregar ítems del catálogo. Por cada ítem vinculado se debe registrar: cantidad necesaria y responsable (Organización / Voluntario).

● Visibilidad: Se genera automáticamente una "lista de instrumentos requeridos" que es visible para los voluntarios al confirmar su participación (HU-09).

● Compromiso: Los voluntarios, al confirmar, pueden marcar específicamente qué ítems de esa lista se comprometen a traer (HU-09).

● Reporte: El dashboard de impacto (HU-15) incluye un módulo de "instrumentos más utilizados" para planificar compras y mantenimiento.

HU-06: Gestión del ciclo de vida de la jornada (publicar, cancelar o reprogramar)

Como coordinador, quiero publicar la jornada para abrir inscripciones, o bien cancelarla/reprogramarla si surgen imprevistos, para mantener siempre actualizada la información de los participantes.

Criterios de aceptación:

● Al publicar: se notifica a voluntarios con habilidades y disponibilidad coincidentes; la jornada aparece en el catálogo público; se puede definir fecha de cierre de inscripciones.

● Al cancelar/reprogramar: se notifica el cambio a todos los confirmados y en lista de espera; se liberan automáticamente las agendas de los voluntarios asociados.

Módulo 3: Asignación y Matching

HU-07: Asignación automática y generación de lista de espera

Como sistema, debo ejecutar el algoritmo de asignación de voluntarios a los roles (filtrando por habilidad y disponibilidad, priorizando por rango y horas acumuladas) y generar automáticamente la lista de espera ordenada para posibles reemplazos, para garantizar una selección justa y eficiente sin intervención manual excesiva.

Criterios de aceptación:

● Se ejecuta al cierre de inscripciones o por solicitud del coordinador.

● Asigna primero a "Líder", luego "Experto", luego "Novato" (dentro de cada rango, por más horas acumuladas).

● Si un voluntario aplica a varios roles, se le asigna el de mejor coincidencia con sus habilidades principales.

● Los no asignados pasan a la lista de espera, calculada según puntaje (rango + horas acumuladas).

● La lista se reordena automáticamente ante cambios de rango u horas.

HU-08: Asignación manual y reasignación por el coordinador

Como coordinador, quiero poder reasignar manualmente voluntarios entre roles o reemplazar a uno confirmado por otro de la lista de espera (mediante interfaz visual de arrastrar/soltar), para tener flexibilidad ante cambios de última hora.

Criterios de aceptación:

● Validación automática de que el voluntario cumple las habilidades del nuevo rol.

● Registro histórico de todos los cambios de asignación.

HU-09: Confirmación de participación y compromiso de instrumentos

Como voluntario asignado, quiero recibir una notificación y confirmar (o rechazar) mi participación dentro de un plazo, y además visualizar la lista de instrumentos requeridos (HU-05) para marcar cuáles me comprometo a llevar, para que el coordinador tenga certeza de los asistentes y de la logística de materiales cubierta.

Criterios de aceptación:

● Plazo de 48 h para responder; si no responde, se asume rechazo y se libera el cupo automáticamente.

● Al confirmar, se muestra la lista de instrumentos vinculada a la jornada (desde HU-05); el voluntario puede marcar qué ítems traerá.

● Al rechazar/no responder, se notifica al coordinador y se activa la búsqueda automática del siguiente en la lista de espera (HU-07).

Módulo 4: Ejecución y Control de Asistencia

HU-10: Check-in con validación por geolocalización

Como voluntario, quiero marcar mi llegada mediante un botón de "Check-in" que valide vía GPS que estoy a menos de 200 metros de la dirección de la jornada, para registrar mi asistencia de forma confiable y evitar fraudes.

Criterios de aceptación:

● Disponible solo entre 30 minutos antes y 60 minutos después de la hora de inicio.

● Si el GPS está desactivado o la ubicación no coincide, se impide el check-in y se registra la incidencia.

● Queda registrado con fecha, hora y coordenadas exactas.

HU-11: Cálculo de horas ponderadas y ascenso de rango automático

Como sistema, debo calcular las horas efectivas del voluntario (desde check-in hasta check-out), aplicar coeficientes según el tipo de jornada (nocturna, feriado, zona de riesgo) y, al superar umbrales específicos, ascenderlo automáticamente de rango (Novato → Experto → Líder), para reconocer su compromiso y mejorar su prioridad en futuras asignaciones.

Criterios de aceptación:

● El voluntario debe hacer check-out, o se cierra automáticamente a la hora de fin.

● Los coeficientes y umbrales de rango son configurables por el administrador.

● El total de horas ponderadas se suma al acumulado; el nuevo rango se refleja de inmediato en el perfil público (HU-02) y afecta el algoritmo de matching (HU-07).

HU-12: Detección de inasistencia y reemplazo urgente en tiempo real

Como sistema, quiero alertar al coordinador cuando un voluntario confirmado no haga check-in en los primeros 30 minutos, para que lo contacte y, solo si confirma su inasistencia, liberar su cupo y notificar al siguiente voluntario disponible con la habilidad requerida; si dice que está en camino, no marcar nada.

Criterios de aceptación:

● A los 15 min sin check-in, el sistema envía preaviso a la lista de espera con la habilidad requerida y los marca como posible reemplazo.

● A los 30 min sin check-in, el sistema alerta al coordinador para que contacte al voluntario; no libera el cupo automáticamente.

● Si el voluntario confirma inasistencia, el sistema lo marca como “No presentado”, libera su cupo y notifica urgentemente al siguiente voluntario disponible.

● Si el voluntario indica que está en camino, el sistema no lo marca como ausente ni libera su cupo; sólo registra la gestión.

● Si el reemplazo acepta, se asigna al cupo y se actualiza el panel; si rechaza o no responde, se pasa al siguiente candidato.

● Si no hay reemplazo disponible, se alerta al coordinador.

● Todo preaviso, contacto, confirmación, liberación y asignación queda auditado.

Módulo 5: Evaluación, Certificación e Impacto

HU-13: Evaluación post-jornada (encuesta de satisfacción + calificación de desempeño)

Como coordinador y sistema, quiero que, tras finalizar la jornada, el sistema envíe automáticamente una encuesta de satisfacción a los voluntarios (para que califiquen la organización, comunicación, etc.) y, al mismo tiempo, yo pueda calificar el desempeño de cada voluntario (1 al 5), para obtener una retroalimentación bidireccional que mejore futuras jornadas y mantenga trazabilidad del desempeño.

Criterios de aceptación:

● Encuesta (voluntario → jornada): enviada 24 h después del cierre; plazo de 7 días; resultados agregados en dashboard por jornada/coordinador.

● Calificación (coordinador → voluntario): obligatoria al finalizar el evento; el promedio se recalcula y muestra en el perfil público del voluntario (HU-02).

HU-14: Generación de constancias de horas y certificados

Como voluntario con al menos 10 horas acumuladas, quiero descargar una constancia digital en PDF que certifique mis horas totales, roles desempeñados y rango actual, para presentarla en mi universidad, trabajo o como respaldo de mi experiencia solidaria.

Criterios de aceptación:

● Validación estricta: solo genera si el acumulado ≥ 10 horas.

● El PDF incluye: nombre, documento, total de horas, rango, cantidad de jornadas participadas y sello/firma digital de la organización.

● Descargable desde el perfil en cualquier momento.

HU-15: Dashboard de impacto y reportes estratégicos de tendencias

Como administrador general, quiero visualizar un tablero central con indicadores clave (voluntarios activos, horas del mes, jornadas realizadas, instrumentos más usados) y además consultar la evolución mensual de participaciones y bajas agrupadas por zona geográfica y habilidades demandadas, para tomar decisiones estratégicas, ajustar el reclutamiento, planificar compras de indumentaria y reportar a donantes.

Criterios de aceptación:

● Actualización en tiempo real.

● Filtros por periodo (semana, mes, trimestre, año) y segmentación geográfica/habilidad.

● Gráficos de tendencia (líneas/barras) y tablas exportables a Excel/PDF.

● Módulo específico destacado de "instrumentos más utilizados" (alimentado por HU-05) para planificar compras, mantenimiento y control de inventario.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://red-volunteer-circle.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e5b3a703-b2a5-528b-be15-f7e5a09a267b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
