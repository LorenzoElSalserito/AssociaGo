# 13. Cuentas anuales

La página **Cuentas anuales** elabora las cuentas anuales de un año a partir de los movimientos registrados en la contabilidad.

## 13.1 Lista de cuentas anuales

La tabla muestra **Año**, **Título**, **Estado** y **Resultado neto** (verde si es positivo, rojo si es negativo). Haz clic en una fila para abrir las cuentas. El icono de la **papelera** las elimina, tras confirmar con **Eliminar las cuentas**. Unas cuentas aprobadas son el documento que aprobó la asamblea: para eliminarlas también tienes que escribir su año en la ventana de confirmación.

## 13.2 Calcular las cuentas anuales

1. Pulsa **Calcular cuentas**.
2. En la ventana **Calcular las cuentas anuales** indica el **Año**.
3. Pulsa **Calcular**.

El sistema toma los movimientos del 1 de enero al 31 de diciembre, los agrupa por categoría (los que no tienen categoría van a "Otros ingresos" u "Otros gastos") y crea las cuentas anuales con el título "Cuentas anuales AÑO". El título y las partidas genéricas se escriben en el idioma de la interfaz en el momento del cálculo.

> Si para ese año ya existen cuentas anuales, se recalculan y se sobrescriben, aunque estuvieran aprobadas, y vuelven a un estado no aprobado.

## 13.3 Detalle

Arriba hay tres recuadros: **Ingresos totales**, **Gastos totales** y **Resultado neto**. Debajo, dos tablas, **Ingresos** y **Gastos**, con una fila por categoría y el total en negrita (TOTAL DE INGRESOS, TOTAL DE GASTOS).

> La comparación con el año anterior se calcula, pero no se muestra ni en la página ni en el PDF.

## 13.4 Firmantes

Al abrirlo, el sistema comprueba por sí solo que **Presidente**, **Secretario** y **Tesorero** tengan un nombre en **Ajustes › Firmas** o en el **Organigrama** (**Ajustes › Perfil de la asociación**). Si falta alguno aparece el aviso **Firmantes faltantes** seguido de los roles en forma de código inglés (president, secretary, treasurer).

## 13.5 Aprobación

**Aprobar** pasa las cuentas al estado aprobado. Sigue desactivado mientras falte aunque sea uno de los tres firmantes; tras la aprobación desaparece.

> La aprobación no hace inmutables las cuentas: todavía se pueden eliminar o recalcular.

## 13.6 PDF

**Descargar PDF** está disponible en cualquier estado, también antes de la aprobación, y guarda el archivo `bilancio_ANNO.pdf` en formato A4, en el idioma de la interfaz (etiquetas, fechas e importes). Contiene:
- nombre, dirección, ciudad y código fiscal de la asociación;
- título "CUENTAS ANUALES AÑO" y periodo;
- ingresos y gastos por categoría con los totales;
- "SUPERÁVIT" o "DÉFICIT", fondo inicial y final;
- sección "Firmas" para Presidente, Secretario y Tesorero: imagen de la firma de **Ajustes › Firmas** (capítulo 16), nombre y cargo; sin firma guardada, el nombre del Organigrama y una línea vacía;
- fecha y hora de generación y número de página.

> El PDF no contiene logotipo ni fecha de aprobación.

En cada descarga se calcula una suma de comprobación SHA-256 del PDF. Las primeras 16 cifras aparecen junto al estado después de salir de la página y volver a abrirla.

> **Nota**: las cuentas anuales son obligatorias para las entidades del Tercer Sector y debe aprobarlas la asamblea en los plazos legales (normalmente antes del 30 de abril del año siguiente).
