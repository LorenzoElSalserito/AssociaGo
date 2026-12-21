# 3. Gestión de actividades

La página **Actividades** reúne cursos, talleres y seminarios. El botón **Cupones** de arriba abre los cupones (consulta el capítulo 9).

## 3.1 Lista de actividades

Para cada actividad la tabla muestra:
- nombre y categoría;
- periodo (fecha de inicio y de fin);
- número máximo de participantes, o "Unlimited" si no hay límite;
- estado.

**Buscar actividades...** filtra por nombre. Las acciones de cada fila son **Ver detalles**, **Editar** y **Eliminar**.

## 3.2 Crear una actividad

Pulsa **Añadir actividad**.

### Datos principales
- **Nombre de la actividad** y **Categoría** son obligatorios. Las categorías son Curso, Taller, Seminario y Otro.
- **Descripción** y **Ubicación**.
- **Fecha de inicio** (obligatoria), **Fecha de fin**, **Hora de inicio** y **Hora de fin**.
- **Detalles de horario**: nota libre, por ejemplo "Lun/Mié 18-20".

### Inscripción y costes
- **Costo** y **Tipo de suscripción**: Pago único, Mensual o Anual.
- **Máx. participantes**: déjalo vacío si no hay límite.
- **Requiere inscripción** y **Generar factura**.
- **Ruta/URL de documento** y **Ruta/URL de imagen**, para adjuntar material.

Pulsa **Guardar actividad** para confirmar.

## 3.3 Ficha de detalle

Arriba hay cuatro indicadores: **Participantes**, **Ingresos**, **Costos** y **Beneficio neto**. Debajo hay seis pestañas.

### Participantes
**Añadir participante** abre la lista de socios (**Seleccionar socio**) y un campo opcional **Código de cupón** (consulta 9.3). La cuota debida es el costo de la actividad, menos el posible descuento. La tabla muestra el estado y el pago de cada participante (Pagado, Pendiente) con el importe debido y, si se ha usado, el cupón con el descuento; también permite quitarlo.

En los **Ingresos** las cuotas aún no pagadas cuentan por el importe debido, ya descontado.

### Horarios
**Añadir horario** registra las clases recurrentes: día de la semana, hora de inicio y de fin, lugar (opcional).

### Instructores
**Añadir instructor** registra:
- nombre y apellido (obligatorios), correo, teléfono;
- **Especialización** y **Certificaciones** (p. ej. CONI, FIGC);
- **Tipo de compensación** (Por hora, Tarifa fija o Porcentaje) e importe.

### Costes
**Añadir coste** registra los gastos de la actividad:
- descripción, importe y fecha (obligatorios);
- categoría: Materiales, Equipamiento, Personal, Alquiler / sede, Marketing, Otro;
- proveedor, **Costo recurrente** y notas.

Los costes se tienen en cuenta en el Beneficio neto.

### Certificados
Elige una plantilla y pulsa **Emisión masiva** para emitir un certificado a cada participante activo inscrito como socio. Las plantillas se crean en la sección Certificados (capítulo 11).

### Importación CSV
Importa los participantes desde un archivo CSV:
1. descarga el formato de ejemplo;
2. pulsa **Generar vista previa**, que muestra las filas válidas, omitidas y los errores;
3. pulsa **Confirmar importación**.

## 3.4 Informe

El botón **Informe** descarga un PDF de resumen de la actividad: datos principales y número de participantes.

**Registro en formato Excel** descarga un archivo .xlsx con dos hojas: **Participantes** (inscripción y pagos) y **Asistencia** (una fila por persona y sesión), además de la hoja **Aviso**.
