# Pestañas de pacientes y guardado prioritario

**Estado:** propuesta para revisión. Alcance inicial de 15 módulos activos. La interfaz conserva los textos en portugués.

## Pestañas del panel de pacientes

- **Rotina** es la pestaña inicial. Muestra los cuestionarios sin prioridad del equipo activo.
- **Prioritários** muestra únicamente los cuestionarios prioritarios del mismo equipo, tanto completos como incompletos. Cada pestaña indica su cantidad de cuestionarios y tiene un mensaje propio cuando está vacía.
- La clasificación se aplica por cuestionario. Si un paciente tiene un estudio de rutina y otro prioritario, puede aparecer en ambas pestañas. Al abrir el historial desde una pestaña, se muestran los estudios de esa pestaña. Los datos del paciente conservan su agrupación existente.
- La búsqueda por nombre o documento y el filtro por tipo se aplican dentro de la pestaña. Cambiar de pestaña reinicia la paginación. Cambiar de equipo cierra la ficha abierta y vuelve a cargar los datos del equipo seleccionado.
- El panel **Rascunhos pendentes** queda separado de ambas listas. Un borrador privado se convierte en un cuestionario visible para el equipo cuando el usuario lo guarda explícitamente.

## Guardado con prioridad

| Acción | Resultado esperado |
| --- | --- |
| Guardar con la casilla desmarcada | Se aplica la validación completa habitual. |
| Guardar con la casilla marcada y datos básicos válidos | Se crea o actualiza el cuestionario, aunque falten respuestas clínicas. Si quedan campos pendientes, aparece como **Prioritário** y **Incompleto**. |
| Guardar con prioridad y todos los campos aplicables válidos | Se guarda completo y sigue en la pestaña **Prioritários**. |
| Completar y guardar un prioritario después | Desaparece **Incompleto**. Las respuestas anteriores se conservan y la prioridad continúa hasta que alguien autorizado la retire. |
| Desmarcar la prioridad de un cuestionario incompleto | Se exige completar los campos habituales antes de poder guardarlo en **Rotina**. Si falla la validación, el registro guardado conserva su estado y el formulario muestra lo que falta. |
| Falta un dato básico o un valor ingresado es inválido | Se señala el campo y se conserva lo escrito para corregirlo. |

**Datos básicos propuestos:** nombre, RG o CPF, fecha de nacimiento, sexo y fecha del examen. Se utilizarán los nombres de campo de cada módulo. La clínica se exigirá donde forme parte de la identificación obligatoria del módulo. La firma, el pedido médico y los anexos seguirán siendo opcionales para el guardado prioritario. Antes de implementar se verificará el mínimo exacto de cada módulo y las restricciones actuales de su base.

### Persistencia y permisos

- Registrar por separado la prioridad y la condición de completo o incompleto. Cada registro existente conservará su prioridad actual y se tratará como completo. Una respuesta clínica pendiente debe almacenarse de forma que se distinga de «Não», cero o una opción desmarcada, incluso cuando el formulario tiene valores iniciales.
- Aplicar las dos reglas de guardado en el servidor. El navegador debe permitir enviar los campos básicos en modo prioritario y seguir validando el tipo, rango y formato de las respuestas que sí se completaron. Las preguntas condicionales se consideran pendientes solo cuando aplican.
- El detalle y el JPG deben señalar **Incompleto** y mostrar los campos pendientes como **Não informado**. Los cálculos clínicos que dependan de respuestas faltantes deben esperar a que esas respuestas se registren.
- Conservar el acceso por equipo y los permisos de creación y edición. El equipo puede continuar un cuestionario prioritario guardado mediante los permisos vigentes. El borrador privado sigue ligado a su usuario y equipo.
- Limpiar el borrador privado únicamente si el guardado definitivo tuvo éxito. Un fallo de red, un cambio de equipo o un conflicto entre pestañas debe dejar el progreso recuperable.

## Apariencia de los borradores

Usar fondo neutro, borde fino, texto discreto y un contador pequeño, con variantes para modo claro y oscuro. Mantener **Continuar** como acción principal y **Descartar** como acción secundaria. Reservar el rojo para la prioridad y mantener avisos claros cuando haya un conflicto o falle la sincronización.

## Verificación antes de publicar

1. En los 15 módulos, probar guardado normal, rechazo por dato básico faltante, guardado prioritario parcial, reapertura, guardado completo posterior y retiro de prioridad. Verificar que un «Não» o un cero ingresados se distingan de una respuesta pendiente.
2. Probar un mismo paciente con registros en ambas pestañas y en equipos distintos, tanto en escritorio como en móvil. Verificar contadores, búsqueda, filtros, navegación, historial y descarga de JPG.
3. Probar permisos de solo lectura, edición concurrente, borradores después de un error, pérdida de conexión y cambio de equipo durante la carga. Verificar que las firmas y los adjuntos guardados se conserven al editar.
4. Ejecutar la compilación y las pruebas en SQLite y MariaDB con datos ficticios. Validar las migraciones en una copia aislada antes de pedir autorización para desplegar.
