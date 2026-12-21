# 18. Conformidad y auditoría

Las herramientas de conformidad disponibles hoy están en la pestaña **Ajustes › Registro**: sedes, documentos institucionales y vencimientos de la asociación, y el registro de solicitudes sobre datos personales.

**Registro de actividad.** AssociaGo registra automáticamente cada **creación**, **modificación** y **eliminación** de los datos principales: socios y afiliaciones, movimientos y facturas, actividades, eventos y participantes, asambleas y mociones, inventario y préstamos, voluntarios, turnos y reembolsos, cupones, presupuestos, cuentas anuales, certificados, comunicaciones, perfil de la asociación, firmas y configuración de la base de datos.

Para consultarlo abre **Ajustes › Registro de actividad**. La tabla, desde la entrada más reciente, muestra:
- **Fecha y hora** de la operación;
- **Área** (por ejemplo Socios, Finanzas, Eventos);
- **Acción**: Creación, Modificación o Eliminación;
- **Registro**: el tipo de dato y su número identificativo;
- **Detalle**: en las modificaciones, los nombres de los campos cambiados.

Puedes filtrar por **Área**, **Acción** e intervalo de fechas (**Desde**, **Hasta**); **Borrar filtros** vuelve a la lista completa. Las entradas se dividen en páginas de 25.

Lo que **no** se registra:
- los valores de los campos, ni antes ni después de la modificación: solo sus nombres;
- contraseñas, códigos de acceso, credenciales de la base de datos, imágenes de logotipos y firmas;
- quién ha realizado la operación: el acceso es por asociación, no por usuario individual.

> Cada asociación solo ve su propio registro. El registro no se puede modificar desde la app y se borra junto con la asociación.

**Documentos exportados.** Cada PDF y Excel que genera la app (carnés, recibos, informes financieros, listas, informes, actas, certificados, cuentas anuales, libro de socios) recibe un número con el formato **AÑO-NNNNNN**. En el pie de página de cada PDF aparecen los datos de la asociación, el número de página, el aviso de revisar el documento y, a la derecha, el número y la fecha y hora de generación; en los Excel los mismos datos están en la hoja **Aviso**. El nombre del archivo indica tipo, detalle, fecha y hora, por ejemplo *recibo_42_20261212_213005.pdf*.

Debajo del registro de actividad, **Documentos exportados** lista los documentos del más reciente al más antiguo con **Número**, **Tipo**, **Nombre del archivo** y **Generado el**. En **Verificar un archivo** elige un PDF, Excel o CSV: la app calcula su huella digital (SHA-256) y la compara con las registradas. Si el archivo es idéntico a un documento exportado por la asociación, ves su número, tipo y fecha; si se ha modificado aunque sea un poco, no se reconoce. El archivo se queda en el ordenador y no se envía a nadie.

## 18.1 Sedes

Rellena la fila superior y pulsa **Añadir**:
- tipo: **Sede legal**, **Sede operativa** o **Sede proyecto**;
- **Nombre**, **Dirección**, **Ciudad** y provincia (**Prov.**).

La tabla muestra **Tipo**, **Nombre**, **Dirección** y **Contactos**. La papelera elimina la sede.

> La columna **Contactos** queda vacía: el formulario no tiene campos para el teléfono y el correo de la sede.

## 18.2 Documentos

Para archivar estatutos, reglamentos y otros documentos:
1. elige el tipo: **Estatuto**, **Reglamento** o **Adjunto**;
2. escribe un **Título**;
3. selecciona el archivo y pulsa **Subir**.

El archivo se copia en la carpeta de datos de AssociaGo. La tabla muestra **Tipo**, **Título** y, en la columna **Archivo**, la ruta en la que se ha guardado. La papelera elimina tanto la fila como el archivo copiado.

> Desde la app no se puede abrir ni descargar el documento: para consultarlo, abre el archivo desde la ruta indicada.

## 18.3 Vencimientos

Para anotar obligaciones como renovaciones de seguros, declaraciones o asambleas obligatorias:
- **Título** y fecha de vencimiento;
- categoría: **Fiscal**, **Legal**, **Gobernanza**, **Seguros** u **Otro**;
- un campo numérico, predefinido en 30: los días de preaviso.

Pulsa **Añadir**. La tabla muestra **Título**, **Fecha de vencimiento**, **Categoría** y **Estado**. Cuando la obligación esté cumplida pulsa **Marcar como completada**: el vencimiento pasa a completado y el botón desaparece. La papelera lo elimina.

> Los vencimientos son un recordatorio que se consulta a mano. Los días de preaviso se guardan, pero la app no envía avisos ni notificaciones, no señala los vencimientos pasados y no vuelve a crear los recurrentes.

> Las eliminaciones en esta pestaña (sedes, documentos, vencimientos) siempre piden confirmación, con el nombre de la fila que eliminas, y no se pueden deshacer.

## 18.4 Solicitudes sobre datos personales

Cuando una persona pide ver, corregir, suprimir, limitar o recibir sus datos, o se opone a su uso, registra la solicitud al final de la pestaña **Ajustes › Registro**, en el recuadro **Solicitudes sobre datos personales**:
- **Persona**: quién hizo la solicitud;
- **Tipo**: **Acceso**, **Rectificación**, **Supresión**, **Limitación**, **Portabilidad** u **Oposición**;
- **Recibida el**: la fecha de llegada (no futura);
- **Detalles**: qué pide, opcional.

Pulsa **Añadir**. El plazo vence un mes después de la recepción. La tabla muestra **Recibida el**, **Persona**, **Tipo**, **Plazo** (o la fecha de cierre) y **Estado**: **Abierta**, **Prorrogada**, **Vencida** si el plazo ha pasado, **Atendida** o **Rechazada**. El número junto al título cuenta las solicitudes aún abiertas.

- **Prorrogar** (una sola vez): indica el motivo; el plazo pasa a tres meses desde la recepción. Hay que comunicar el motivo a la persona dentro del primer mes.
- **Cerrar**: elige **Atendida** o **Rechazada** y escribe qué se hizo; si se rechaza, el motivo y la norma que lo justifica (por ejemplo, datos que la ley obliga a conservar, como el libro de socios).
- **Anonimizar ahora** (solo administrador y presidencia, solo solicitudes de supresión): si la persona ya no tiene inscripciones activas en ninguna asociación, sus datos se anonimizan enseguida, sin esperar los 15 años (ver 18.5). Elige a la persona, si la solicitud no está ya vinculada a una ficha, revisa el resultado propuesto y pulsa **Anonimizar y cerrar la solicitud**: la solicitud pasa a **Atendida** y el libro de socios conserva el nombre, como exige la ley.

> Las solicitudes no se eliminan: el registro demuestra cómo y cuándo respondió la asociación. Cada alta y cambio aparece en el registro de actividad, área **Privacidad**. La app lleva el registro; la respuesta (copia de los datos, correcciones, supresiones) se prepara aparte.

## 18.5 Conservación de los datos personales

Quien ya no tiene relación con ninguna asociación se conserva en el archivo **15 años** desde el final de su última relación; después sus datos deben anonimizarse. El final de la relación es el más reciente entre la baja, el vencimiento o la última renovación del carné y la última inscripción en una actividad o evento, en cualquier asociación que gestione la app. Quien aún tiene una inscripción activa o suspendida nunca aparece.

El panel **Conservación de los datos personales**, al final de **Ajustes › Registro**, enumera a las personas que han llegado a ese plazo con la fecha de **Fin de la última relación**, y cuenta los invitados de eventos terminados hasta esa misma fecha. Nada ocurre por sí solo:
1. deja seleccionadas las personas que vas a anonimizar (quita la marca a quien deba conservarse más tiempo);
2. pulsa **Anonimizar** y, para confirmar, escribe el número indicado.

Qué ocurre:
- nombre y apellidos pasan a ser un código como *ANON-000042*; se borran el código fiscal, los contactos, la dirección y la fecha y el lugar de nacimiento;
- se eliminan los certificados médicos y sus archivos; se vacían las notas de voluntariado, inscripciones y participaciones;
- los invitados de los eventos conservan solo un código y su inscripción, sin nombre ni email;
- la ficha de la persona ya no se puede modificar.

Qué se mantiene: el **libro de socios**, obligatorio por ley, con los nombres; los asientos contables y los recibos; el registro de actividad, donde la operación aparece como **Anonimización**.

> La anonimización no se puede deshacer. Las copias de seguridad ya creadas contienen los datos antiguos hasta que la rotación las sustituye.
