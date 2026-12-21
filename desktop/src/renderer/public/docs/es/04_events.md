# 4. Gestión de eventos

La página **Eventos** reúne fiestas, reuniones, recaudaciones de fondos y conferencias. El botón **Cupones** de arriba abre los cupones (consulta el capítulo 9).

## 4.1 Lista de eventos

Para cada evento la tabla muestra:
- título;
- fecha;
- lugar;
- estado.

**Buscar eventos...** filtra la lista. En cada fila están las acciones **Ver detalles**, **Editar** y **Eliminar**.

## 4.2 Crear un evento

Pulsa **Añadir evento** y rellena:
- **Nombre del evento** y **Tipo**, ambos obligatorios. Los tipos son Reunión / asamblea, Fiesta, Recaudación de fondos, Congreso, Conferencia, Otro.
- **Estado**: Planificado, Confirmado, En curso, Completado o Cancelada. Los eventos cancelados no aparecen entre los próximos eventos del Tablero.
- **Fecha de inicio** (obligatoria), **Hora de inicio**, **Fecha de fin**, **Hora de fin**.
- **Ubicación**, **Dirección** y **Descripción**.
- **Costo socios** y **Costo no socios**.
- **Máx. participantes**. Si lo dejas vacío, las plazas son ilimitadas.
- Las opciones **Evento público**, **Requiere inscripción** y **Generar factura**.

## 4.3 Ficha de detalle

### Indicadores
- **Registrado**: número de inscritos, excluidos los cancelados y la lista de espera.
- **Presente**: número de participantes que han registrado la entrada.
- **Tasa de asistencia**: presentes divididos entre inscritos.
- **Ingresos**: suma de los pagos registrados; para quien está marcado como Pagado sin importe registrado cuenta la cuota debida, ya descontada.

### Participantes
**Añadir participante** ofrece dos **tipos de participante**:
- **Socio**: se elige de la lista de socios.
- **Invitado (externo)**: se indican nombre y correo.

La cuota debida es el **Costo socios** para los socios y el **Costo no socios** para los invitados. El campo opcional **Código de cupón** aplica un descuento (consulta 9.3); la tabla muestra la cuota debida y, si se ha usado, el cupón con el descuento.

Para cada participante la tabla muestra estado, asistencia y pago, con la acción para quitarlo. El campo **Buscar participante por nombre o email** filtra las filas: útil en la entrada con listas largas.

En cada fila:
- **Registrar entrada**: marca al participante como presente y registra la hora de llegada, que se muestra debajo del botón. El botón pasa a **Presente**; púlsalo de nuevo para deshacer la entrada. Quien tiene la inscripción cancelada no puede registrar la entrada.
- **Estado del pago**: en el menú de la fila elige Pendiente, Pagado, Exento o Reembolsado. El cambio se guarda al instante.

Tras cada acción los indicadores de arriba se actualizan.

### Certificados
Elige una plantilla y pulsa **Emisión masiva**: cada participante inscrito como socio recibe un certificado. Los invitados externos no reciben certificados nominativos.

### Importación CSV
Aquí importas los participantes desde un archivo CSV. El flujo (vista previa y luego confirmación) es el mismo que en las actividades: consulta el capítulo 3.
