# 2. Gestión de socios

La sección **Socios** contiene el registro de las personas inscritas en la asociación y sus inscripciones.

## 2.1 Lista de socios

La tabla muestra nombre, correo, rol, vencimiento y estado de cada socio.
- **Buscar socios...** filtra por nombre, apellido o correo.
- Las acciones de cada fila son **Editar**, **Renovar membresía** y **Finalizar afiliación**; para los antiguos socios **Readmitir**. Los socios dados de baja están ocultos: el interruptor **Mostrar … socios dados de baja** los muestra.
- Arriba encontrarás **Libro de socios**, **Aviso de privacidad** y, si la actualización dejó datos por ordenar, un aviso con el botón **Empezar** (ver 2.6).
- En las asociaciones de tipo **ASD** aparece también el estado del certificado médico deportivo. En la parte superior de la lista, un aviso señala los certificados vencidos y los que vencen en los próximos 30 días.

## 2.2 Nuevo socio y edición

Pulsa **Añadir socio**, o usa *Registrar nuevo socio* desde el Tablero o "Nuevo Socio" desde la búsqueda de funciones (<kbd>Ctrl</kbd>+<kbd>K</kbd>).

### Datos personales
- **Nombre**, **Apellido**, **Fecha de nacimiento** y **Sexo** son obligatorios.
- **Código catastral** es el código del municipio de nacimiento (p. ej. H501 para Roma).
- **Código fiscal** es obligatorio. El botón **Calcular** lo obtiene a partir del nombre, apellido, fecha de nacimiento, sexo y código catastral.
- Contactos: **Correo**, **Teléfono**, **Dirección**, **Ciudad**, **Código postal**.

> **Un único registro.** Cada persona aparece una sola vez, aunque sea socia de varias asociaciones o voluntaria. Si el código fiscal que introduces ya está registrado, AssociaGo lo indica y usa la misma persona en lugar de crear un duplicado; si ya es socia de esta asociación, se rechaza el guardado.

### Inscripción
- **Número de carné**: campo libre, pero único en la asociación: si otro socio ya tiene ese número, la app lo indica y no guarda. Si se deja vacío, el socio queda sin carné.
- **Fecha de registro (recepción del pago)**: obligatoria, no puede ser futura. Vale también como fecha del pago.
- **Tipo / cargos**: puedes marcar más de uno (Socio ordinario, Socio fundador, Socio honorario, Presidente, Vicepresidente, Secretario, Tesorero, Consejero).

### Cuota de socio
Solo para un socio nuevo, **Registrar pago de la cuota de socio** crea también el ingreso en Finanzas:
- importe propuesto 20,00 €, modificable;
- método a elegir entre Efectivo, Transferencia bancaria, TPV / tarjeta y PayPal.

Al editar, la casilla no está disponible: los pagos posteriores se registran en Finanzas. El formato de carné y la cuota base de los Ajustes todavía no se aplican automáticamente en este formulario.

### Certificado médico deportivo (solo ASD)
La sección **Certificado médico deportivo** recoge:
- tipo (Agonístico o No agonístico);
- fecha de expedición y de vencimiento;
- médico certificador, centro y notas.

### Consentimientos

Cuando modificas una persona ya registrada, el recuadro **Consentimientos** muestra lo que ha aceptado: el consentimiento, la **Base jurídica**, el día en que lo dio, **Válido hasta** y el estado (**Válido**, **Caducado** o **Retirado**). Para añadir uno, elige el **Consentimiento** (Correos informativos, Tratamiento de datos para la afiliación, Fotos y vídeos, Cesión de datos a terceros), la base jurídica y, si hace falta, el último día de validez, y pulsa **Registrar consentimiento**. **Retirar**, tras una confirmación, cierra el consentimiento desde ese momento: queda en el historial con la fecha de retirada. Para una persona nueva el recuadro aparece tras el primer guardado. Los mensajes informativos (capítulo 15) llegan solo a quien tiene un consentimiento válido a recibir correos informativos.

## 2.3 Renovación y baja

- **Renovar membresía** pide confirmación y mueve el vencimiento a **un año desde hoy**. La renovación no registra pagos: la cuota se registra en Finanzas.
- **Finalizar afiliación** abre un formulario con el motivo (**Dimisión**, **Exclusión**, **Fallecimiento**), la **fecha de baja** (no anterior al alta) y notas para el libro de socios. El socio no se borra: permanece en el registro y en el libro de socios con la fecha de baja.
- **Readmitir** reabre la afiliación de un antiguo socio; el libro de socios anota la readmisión.

## 2.4 Importación y exportación (ODS, Excel, CSV, JSON)

Pulsa **Importar o exportar socios** para abrir el panel.

### Carga masiva con una hoja de cálculo
1. Pulsa **Descargar la plantilla (.ods)**: está en formato OpenDocument, abierto y libre, y se abre con LibreOffice y con cualquier hoja de cálculo. Si usas Excel, pulsa **Plantilla Excel (.xlsx)**: el contenido es el mismo. El archivo tiene tres hojas:
   - **members**: la hoja que se rellena, una fila por socio. La primera fila tiene los nombres de columna (no la cambies), la segunda etiquetas legibles. Estado y sexo tienen una lista desplegable.
   - **examples**: tres ejemplos listos para copiar, **nunca se importan**:
     - *Mario Rossi*, socio completo con código fiscal, activo;
     - *Giulia Bianchi*, sin código fiscal y con dos cargos (`MEMBER,SECRETARY`, separados por coma);
     - *Luca Verdi*, socio **dado de baja**: estado `RESIGNED`, con fecha y motivo.
   - **instrucciones**: qué escribir en cada columna.
2. Rellena la hoja **members**, guarda y elige el archivo en **Archivo ODS, Excel, CSV o JSON**.
3. Pulsa **Generar vista previa**, revisa el resumen y luego **Confirmar importación**.

Reglas:
- son obligatorios nombre, apellidos y fecha de alta; para los estados de baja (`RESIGNED`, `EXCLUDED`, `DECEASED`) también la **fecha de baja**;
- fechas en formato `AAAA-MM-DD` o `DD/MM/AAAA`, o como fechas de la hoja de cálculo;
- una persona se reconoce **solo por el código fiscal**. Si una fila tiene el mismo correo que una persona registrada pero ningún código fiscal en común, se importa como persona nueva y pasa a **Completar los datos** como posible duplicado para que lo revises;
- si una fila no es válida, la importación se bloquea y no se escribe nada;
- los socios ya inscritos se omiten, sin sobrescribir datos;
- límite de 5000 filas y 5 MB por archivo.

### CSV y JSON
**Ejemplo CSV** / **Ejemplo JSON** descargan los mismos ejemplos en esos formatos; **Exportar** descarga todos los socios actuales en ODS, Excel, CSV o JSON. En la exportación CSV, las celdas que empiezan por `=`, `+`, `-` o `@` están protegidas, para que las hojas de cálculo no las ejecuten como fórmulas.

## 2.5 Libro de socios

El **Libro de socios** (menú Personas, o botón en la página Socios) es el registro obligatorio por ley de altas y bajas. AssociaGo lo escribe solo en cada alta, cambio de datos, baja y readmisión, y no permite borrar sus líneas.
- Cada afiliación tiene un **número correlativo**, los datos de la persona, el carné, la fecha de alta y la de baja con su motivo.
- **Año** muestra quién era socio ese año (dado de alta antes de fin de año y sin baja anterior).
- **Exportar PDF** genera el registro imprimible, **Exportar CSV** el archivo para hoja de cálculo.
- **Exportar a Excel** genera un archivo .xlsx con fechas y números listos para ordenar y filtrar; la última hoja, **Aviso**, indica la asociación, la fecha de creación y la invitación a revisar el documento.
- Las líneas *traídas del archivo anterior* proceden de la versión de AssociaGo que usabas antes de actualizar.

## 2.6 Completar los datos tras la actualización

Las versiones anteriores guardaban socios, voluntarios y usuarios en archivos separados. La actualización los reúne en un único registro **sin perder nada**: vincula personas por sí sola solo cuando coincide el código fiscal. Lo que no puede colocar con seguridad va a **Completar los datos** (menú Personas), un caso cada vez, con lo que había en el archivo anterior a la izquierda y el formulario ya rellenado a la derecha.

Ejemplos:
- **Socio por completar**: *Anna Neri* estaba en la lista de socios anterior sin afiliación válida. Revisa los datos, elige estado y fecha de alta y pulsa **Registrar la afiliación**; si no era socia, **Mantener solo en el registro, sin afiliación**.
- **Posible duplicado**: *Marco Gialli* aparece dos veces con el mismo correo y sin código fiscal. Si son personas distintas pulsa **Son personas distintas**.
- **Certificado médico por revisar**: el certificado podría estar en la persona equivocada. Confirma o pulsa **Vincular a …**.
- **Voluntario sin asociación** y **Participante en asamblea**: confirma o corrige el vínculo.

Desde la versión 0.2.3 la actualización comprueba también los vínculos entre los datos y los números de carné:
- **Carné repetido**: dos inscripciones tenían el mismo número. El número se queda en la primera; asigna uno nuevo a la otra o déjala sin número por ahora.
- **Vínculo quitado**: un dato apuntaba a algo que ya no existe (por ejemplo, un movimiento vinculado a una inscripción eliminada). Se quitó el vínculo y se muestra el valor anterior; pulsa **Lo he revisado**.
- **Dato apartado**: un dato se quedó sin el elemento al que pertenecía (por ejemplo, el voto de una moción eliminada). No se ha borrado: lo encuentras completo en **Datos conservados**.
- **Sin asociación**: una asamblea o un bien del inventario guardado sin asociación. Asígnalo a la abierta.

**Más tarde** aplaza un caso. Los casos resueltos quedan listados abajo con su resultado.

**Unir dos fichas es el último recurso.** Está en **Otras opciones**: úsalo solo si dos fichas son realmente la misma persona y no puedes corregir los datos de otro modo. Elige la ficha que se conserva y confirma; los vínculos de la otra pasan a ella y una copia de la ficha eliminada queda en el historial. La unión se rechaza si las fichas tienen códigos fiscales distintos o ambas son socias de la misma asociación.

## 2.7 Aviso de privacidad

Cada persona del registro debe recibir el aviso de privacidad (arts. 13-14 RGPD) y firmarlo para los consentimientos. **AssociaGo no lo hace por ti: es responsabilidad tuya y de tu entidad.**
- La primera vez que abres la página Socios de cada asociación aparece un aviso: marca la casilla de conformidad para continuar.
- Cada vez que guardas una **base de datos remota** en Ajustes el aviso vuelve a aparecer, porque los datos estarán en el servidor de un tercero: indícalo en el aviso y nombra al proveedor encargado del tratamiento (art. 28 RGPD).
- **Descargar la plantilla (.odt)** te da un aviso para adaptar (se abre con LibreOffice o Word): sustituye los textos entre [corchetes] y haz que lo revise quien lleva la privacidad. El botón **Aviso de privacidad** de la página Socios lo vuelve a abrir cuando quieras. La plantilla está en italiano.

> El carné de socio imprimible aún no está disponible desde la interfaz.
