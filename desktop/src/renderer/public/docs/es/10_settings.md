# 10. Ajustes y base de datos

Los **Ajustes** se abren desde la barra lateral o desde el menú del perfil, arriba a la derecha. Las pestañas son: **Perfil de la asociación**, **Finanzas**, **General**, **Registro**, **Firmas**, **Base de datos**, **Suite**, **Asistentes de IA**, **Registro de actividad**, **Usuarios** y **Mi cuenta**. Las pestañas que tu rol no puede usar no aparecen (consulta 10.7).

## 10.1 Perfil de la asociación

Para cambiar los datos pulsa **Editar perfil** y, cuando termines, **Guardar cambios**.
- **Identidad**: Nombre de la asociación, Tipo, Código fiscal, Número de IVA, Fecha de fundación.
- **Contactos**: Correo, Teléfono, Dirección, Ciudad, Provincia, Código postal.
- **Organigrama**: Presidente, Vicepresidente, Secretario, Tesorero. Estos nombres aparecen en los documentos oficiales: cuentas anuales y firmantes de los certificados.
- **Documentos**: Ruta/enlace estatuto y Ruta/enlace reglamento.
- **Logotipo de la asociación**: pulsa **Subir nuevo** y elige un PNG o JPG. Se recomienda 500×500 px.
- **Configuración**: Formato de número de socio (`YYYY` para el año, `####` para el número correlativo) y Cuota base de membresía.

> El formato de carné y la cuota base se guardan, pero el formulario de socio todavía no los aplica automáticamente (consulta el capítulo 2).

## 10.2 Finanzas

Aquí gestionas los **Métodos de pago** con **Añadir método**:
- **Nombre del método**;
- **Tipo**: Efectivo, Transferencia bancaria, Pago en línea, Otro;
- **Activo**, es decir, si el método está disponible en los movimientos;
- **Aplicar comisión**, con **Comisión fija (€)** y/o **Comisión porcentual (%)**.

Cada método se puede editar o eliminar.

## 10.3 General

- **Idioma**: Italiano, English, Deutsch, Español, Français, Nederlands, Polski y Português, cada uno escrito en su propio idioma.
- **Tema**: Claro u Oscuro. La elección se aplica tras **Guardar preferencias**. El botón sol/luna de la barra superior cambia el tema al instante.
- **Zoom de interfaz**: 25 %, 50 %, 75 %, 100 %, 125 %, 150 % o 200 %. Se aplica de inmediato y se recuerda. En pantallas muy pequeñas, o con un zoom grande, aparecen barras de desplazamiento cuando la ventana no basta, así que no se corta nada.
- **Densidad**: *Compacta* (predeterminada) muestra más filas en las tablas; *Cómoda* deja más espacio entre las filas. Se aplica de inmediato y se recuerda.
- **Gestión de datos**: **Hacer copia de seguridad ahora** (consulta 10.6).
- **Info de la app**: versión, licencia, advertencias, **Informar de un error** (abre un correo ya redactado con la versión) y el recuadro **Apoya AssociaGo** con **Apoyar con una donación**.
- El botón **Apoya AssociaGo** (el corazón al pie de la barra lateral) abre en cualquier momento la invitación a una donación voluntaria, con los importes sugeridos; ciérrala con **Esc** para seguir trabajando.

## 10.4 Registro, Firmas y Registro de actividad

- **Registro**: sedes, documentos y vencimientos de la asociación (consulta el capítulo 18).
- **Firmas**: las firmas institucionales (consulta el capítulo 16).
- **Registro de actividad**: la lista de creaciones, modificaciones y eliminaciones de datos, con filtros por área, acción y fechas (consulta el capítulo 18).

## 10.5 Base de datos

AssociaGo puede trabajar con dos tipos de base de datos:

| | **SQLite local** (predeterminada) | **MariaDB remota** |
|---|---|---|
| Dónde están los datos | En un archivo del equipo | En un servidor MariaDB de tu organización |
| Uso típico | Un solo puesto | Varios puestos con los mismos datos |
| Configuración | Ninguna | Host, puerto, base de datos, usuario, contraseña |

El recuadro superior indica la base de datos en uso: **Activo: SQLite local** o **Activo: MariaDB**.

### Conectar una base de datos MariaDB
1. Pide al administrador una **base de datos vacía y dedicada** y un usuario con permisos de lectura, escritura y creación de tablas.
2. Haz una copia de seguridad (consulta 10.6).
3. Activa **Usar base de datos remota** y rellena **Host**, **Puerto** (normalmente 3306), **Nombre base de datos**, **Usuario** y **Contraseña**.
4. Si el servidor lo requiere, activa **Usar conexión SSL**. AssociaGo verifica el certificado del servidor.
5. Pulsa **Probar conexión**. AssociaGo abre la conexión e intenta escribir y volver a leer un dato temporal. Si todo va bien aparece "Conexión verificada: lectura y escritura correctas."
6. Pulsa **Guardar configuración de base de datos**. Al guardar se repite la verificación: si las credenciales son incorrectas, la configuración no se guarda.
7. **Cierra y vuelve a abrir AssociaGo.** La nueva conexión solo se activa al volver a abrirlo.

La primera vez que se abre sobre una base de datos vacía, AssociaGo crea las tablas y muestra el formulario de primer inicio (capítulo 1) para crear la asociación en el servidor.

### Lo que debes saber
- **Los datos no se transfieren.** SQLite local y MariaDB siguen siendo dos archivos separados. Para llevar los socios de uno a otro usa la exportación e importación CSV/JSON (capítulo 2).
- Para volver a SQLite desactiva **Usar base de datos remota**, guarda y vuelve a abrir la app. Los datos locales siguen ahí.
- La contraseña de la base de datos nunca se vuelve a mostrar. Si dejas el campo vacío y no cambias host, usuario ni base de datos, sigue siendo válida la guardada.
- Los errores de conexión no muestran direcciones internas ni credenciales.

## 10.6 Copia de seguridad

**Hacer copia de seguridad ahora** (Ajustes › General) guarda una copia de la base de datos en la carpeta `backups` de los datos de AssociaGo (`~/.associago/backups` por defecto). Al terminar aparece la ruta del archivo.

- **SQLite**: una copia coherente de la base de datos (`.db`), creada incluso mientras la app está en uso.
- **MariaDB**: una instantánea en formato JSON (`.json`) de todas las tablas.

La copia incluye solo la base de datos: los logotipos y los archivos externos no se incluyen.


### Copia de seguridad automática

En **Ajustes › General**, debajo de **Hacer copia de seguridad ahora**, el recuadro **Copia de seguridad automática** copia la base de datos por sí solo:
- **Frecuencia**: **Cada día**, **Cada semana** o **Desactivada**;
- **Copias que conservar**: de 1 a 60; por encima de este número se eliminan las copias automáticas más antiguas.

Pulsa **Guardar**. Debajo aparecen la fecha de la última copia, la de la siguiente y cuántas copias se conservan. Las copias automáticas se guardan en `backups` con nombres que empiezan por `associago_auto_…`; las copias manuales y las hechas antes de una actualización nunca se eliminan.

La primera copia llega unos diez minutos después del inicio y luego con la frecuencia elegida, mientras la app está abierta. Con una base de datos local la copia automática está activa cada día, con 7 copias, hasta que la cambies; con un servidor MariaDB está desactivada, porque las copias corresponden al servidor. Si una copia falla aparece un aviso: comprueba el espacio libre y los permisos de la carpeta de datos.

### Copia remota

También en **Ajustes › General**, el panel **Copia remota** envía una copia de las copias de seguridad y de los documentos exportados fuera del equipo. En **Dónde copiar** elige:
- **Servidor WebDAV (Nextcloud, ownCloud, NAS, pCloud, Koofr…)**: tu propio servidor o un servicio que hable WebDAV. Elige el tuyo en **Servicio** y completa la **Dirección WebDAV**; luego **Nombre de usuario** y **Contraseña de aplicación** (mejor una contraseña creada para la aplicación en los ajustes del servidor). La dirección debe empezar por `https://`; `http://` solo se admite en este equipo o en la red local. Si el servidor usa un certificado propio, **Probar la conexión** muestra su huella: compárala con la del servidor y marca **Confío en este certificado**.
- **Carpeta sincronizada de una nube (Google Drive, OneDrive, Dropbox, iCloud Drive…)**: elige la carpeta que sincroniza la aplicación de tu nube, entre las encontradas en el equipo o con **Examinar…**. AssociaGo solo escribe archivos en el disco: la aplicación de la nube los sube, sin contraseñas ni accesos para AssociaGo.

En **Carpeta de destino** (normalmente `Suite`) AssociaGo usa solo `Suite/AssociaGo`: las copias de seguridad van a `backups` y los documentos a una carpeta por asociación y año. Elige **Copiar las copias de seguridad** y **Copiar los documentos exportados**, pulsa **Probar la conexión** y después **Guardar y activar**.

La copia empieza después de la copia de seguridad o la exportación y no la ralentiza. Junto a cada archivo hay un archivo `.sha256` con su huella; un archivo con el mismo nombre nunca se sobrescribe. En el servidor quedan tantas copias automáticas como en el equipo; no se borra nada más. Si una copia falla, el panel lo indica y la copia de seguridad se reintenta en la siguiente comprobación. **Pausar las copias** las detiene; **Olvidar el servidor** borra los ajustes y la contraseña sin tocar los archivos ya copiados. La contraseña se guarda cifrada y nunca se muestra.

### Exportar la base de datos

**Exportar base de datos** (misma pestaña) descarga una copia coherente de la base de datos donde prefieras: un archivo `.db` para SQLite, una instantánea `.json` para MariaDB. Es la forma segura de llevar los datos a otro ordenador: no copies a mano el archivo en uso.

### Restaurar desde una copia

**Restaurar desde una copia…** (solo base de datos local SQLite) sustituye los datos actuales por los de un archivo `.db` de AssociaGo, paso a paso:

1. Elige el archivo. AssociaGo lo comprueba antes de tocar nada: debe ser una base de datos AssociaGo íntegra y no más reciente que la versión instalada. Un archivo dañado, ajeno o de una versión más nueva se rechaza indicando el motivo.
2. Una ventana muestra lo que contiene el archivo (entidades, personas, versión de los datos). Cancela o confirma.
3. Al confirmar, AssociaGo guarda una copia de los datos actuales en `backups` (archivo `pre-restore_…`), detiene el servicio interno, sustituye la base de datos y lo vuelve a iniciar. La restauración queda anotada en el registro de actividad.
4. Si el servicio no arranca con los datos restaurados, AssociaGo vuelve a poner los datos anteriores por sí solo y te lo indica.

Al terminar pulsa **Recargar AssociaGo** y vuelve a entrar. La instantánea JSON de MariaDB sirve como archivo y no se restaura desde la interfaz.

### Actualizaciones y copia automática

Cuando una nueva versión de AssociaGo tiene que actualizar la base de datos, antes guarda por sí sola una copia de los datos en `backups` (archivos `pre-migration_…`; se conservan las cinco últimas). Si la copia falla, la actualización no empieza y los datos quedan como estaban.

Si la actualización falla, el cambio se deshace y los datos no cambian. AssociaGo abre una ventana con cuatro opciones:

- **Restaurar la copia de antes de la actualización**: devuelve los datos al estado de antes de la actualización, para volver a la versión anterior de AssociaGo. La base de datos actual queda en `backups` (archivo `failed-upgrade_…`).
- **Abrir la carpeta de registros**: muestra los archivos de registro.
- **Exportar el diagnóstico**: guarda un archivo de texto para enviar al soporte, con versiones, error y líneas de aviso del registro; se quitan correos, códigos fiscales, IBAN, números y valores entre comillas.
- **Salir**.

## 10.7 Usuarios y roles

Cada persona que trabaja para la asociación tiene su propia cuenta: inicia sesión con nombre de usuario y contraseña, y el **Registro de actividad** muestra quién hizo cada cambio (columna **Quién**), incluidos accesos, cierres de sesión e intentos fallidos.

### Mi cuenta
**Mi cuenta** (en el menú del perfil o entre las pestañas de **Ajustes**) muestra tu nombre, nombre de usuario y rol. Para cambiar la contraseña, escribe la actual y dos veces la nueva, de al menos 10 caracteres. Los accesos recordados con *Mantenerme conectado* tendrán que repetirse.

### Gestionar los usuarios
La pestaña **Usuarios** está reservada a los administradores.
- **Nuevo usuario**: nombre y apellidos, nombre de usuario, rol y una contraseña provisional de al menos 10 caracteres. Comunícasela a la persona: en su primer acceso elegirá una propia.
- El botón del lápiz cambia nombre y rol; el nombre de usuario no cambia. El nuevo rol vale al momento, también para quien ya está trabajando.
- El botón de la llave asigna una nueva contraseña provisional y cierra las sesiones abiertas de la persona.
- **Desactivar** cierra al momento las sesiones de la persona y le impide entrar; **Reactivar** le devuelve el acceso. Las cuentas no se borran, así el registro conserva los nombres.
- No puedes cambiar tu propio rol ni desactivar tu propia cuenta: tiene que hacerlo otro administrador. Siempre queda al menos un administrador activo.

### Roles
| Rol | Qué puede hacer |
|---|---|
| Administrador | Todo, incluidos usuarios, copias de seguridad y base de datos. |
| Presidencia | Todos los datos y ajustes de la asociación y el registro de cambios; ni usuarios ni base de datos. |
| Secretaría | Socios, certificados médicos, privacidad, actividades, eventos, asambleas y comunicaciones. |
| Tesorería | Ingresos y gastos, presupuestos, cuentas anuales, métodos de pago y reembolsos a voluntarios. |
| Operador | Actividades, eventos, asistencia, inventario y voluntarios; consulta el resto. |
| Revisor | Consulta todo, incluidos privacidad y registro de cambios; no modifica nada. |
| Solo lectura | Consulta los datos de la asociación; no modifica nada. |

Todos los roles consultan los datos de la asociación, con algunas excepciones: los certificados médicos solo los ven administrador, presidencia y secretaría; las solicitudes de privacidad y la conservación de datos también el revisor; el registro de actividad administrador, presidencia y revisor. Usuarios y base de datos quedan para los administradores. Con los roles revisor y solo lectura, una franja arriba recuerda que los datos se pueden consultar pero no modificar. AssociaGo comprueba el rol en cada operación, así que una acción que el rol no permite se rechaza aunque se inicie de otra forma.

## 10.8 Suite: conexión con LibrePM

La pestaña **Suite** (solo administradores) conecta la asociación con LibrePM, abierto en el mismo ordenador o, con la red local activada, en otro ordenador de la misma red. Las dos aplicaciones solo intercambian referencias (código, nombre y estado de proyectos, eventos, actividades); los códigos fiscales, los contactos y los datos de salud nunca salen de AssociaGo. Cada una sigue funcionando sola.

Pulsa **Vincular e importar** y sigue los pasos:
1. **Vincula las dos aplicaciones**: muestra un código para escribir en LibrePM, o escribe aquí el código que muestra LibrePM. El código sirve una sola vez, durante cinco minutos; tras cinco códigos incorrectos hay que esperar cinco minutos.
2. **Trae los datos de LibrePM**: AssociaGo lee lo que LibrePM ya tiene y te pregunta qué tipos revisar.
3. Cada dato elegido se convierte en un paso de **Completar los datos**: **Vincular** a una persona del registro (se sugiere la que tiene el mismo nombre) o **Conservar como referencia**. Nada se une por sí solo.

El recuadro muestra con quién está vinculada la asociación, el último contacto y los avisos pendientes. Si LibrePM sigue cerrado mucho tiempo, un aviso no entregado aparece en **Completar los datos** con **Reintentar**. **Desvincular** cierra la conexión: los datos de cada aplicación se quedan donde están. Las vinculaciones y desvinculaciones aparecen en el **Registro de actividad**, área **Suite**.

### En la red local

Si LibrePM está en otro ordenador de la misma red, una persona administradora activa **Red local** al final de la pestaña **Suite**: elige la dirección de este ordenador, mantiene el puerto recomendado (47811) o elige otro, lee el aviso y pulsa **Activar la red local**. El interruptor vale para toda la instalación y sigue desactivado hasta que alguien lo activa. Entonces AssociaGo responde a los demás ordenadores solo para la suite, con una conexión cifrada, y solo a una aplicación vinculada con un código.

Para vincular, muestra el código como siempre: el recuadro muestra también la dirección y la **huella** del certificado de este ordenador, que se escriben y comparan en LibrePM. Si prefieres escribir aquí el código de LibrePM, introduce la dirección https que muestra LibrePM, pulsa **Leer la huella** y compárala grupo por grupo con la que muestra LibrePM: si un solo carácter es distinto, no vincules. Desde ese momento cada aplicación solo confía en el certificado comparado. Si el certificado de la otra aplicación cambia, el recuadro lo indica y no se intercambia nada hasta que desvincules y vuelvas a vincular.

El certificado dura cinco años y un mes antes de caducar el recuadro te avisa. **Nuevo certificado** lo sustituye y termina los vínculos hechos en la red local con el anterior, que luego vuelves a hacer. La activación, la desactivación y cada nuevo certificado aparecen en el **Registro de actividad**.

## 10.9 Asistentes de IA

Un asistente de IA instalado en este ordenador (Claude Code, Claude Desktop, Codex, Gemini CLI u otro que use MCP) puede leer los datos de la asociación y preparar borradores. La función está **desactivada** hasta que un administrador la activa, y AssociaGo nunca inicia un asistente por su cuenta.

> Lo que lee un asistente llega a la empresa que lo gestiona. Antes de activar la función comprueba que la asociación esté de acuerdo.

### Activar la función
Un administrador abre **Ajustes › Asistentes de IA** y activa **Permitir los asistentes de IA en esta asociación**. El interruptor **Permitir también nombres, contactos y textos libres** va aparte: sin él, un asistente ve fechas, lugares, estados, totales y el número de socios, pero no a las personas. Desactivar la función tiene efecto inmediato para todos y retira también el permiso sobre datos de personas.

Códigos fiscales, certificados médicos, solicitudes sobre datos personales, movimientos concretos, votos y asistencias nunca salen de AssociaGo, elijas lo que elijas.

### Conectar un asistente
Cada usuario crea sus propias conexiones:
1. Pulsa **Nueva conexión** y elige el asistente.
2. Elige qué **Puede leer** y qué **Puede crear**. Solo aparecen las opciones que permite tu rol.
3. Elige la **Duración** (7, 30, 90 o 365 días) y pulsa **Crear conexión**.
4. Pulsa **Copiar** y pega el texto donde se indica. Contiene la clave, que no se podrá volver a ver: si la pierdes, revoca la conexión y crea otra.

El asistente funciona mientras AssociaGo está abierto. Los eventos y las comunicaciones que crea son siempre **borradores**: revísalos tú y después confírmalos o envíalos. Un vencimiento creado por un asistente es un vencimiento abierto normal.

**Revocar** cierra una conexión de inmediato. Un cambio de contraseña también las cierra todas; si cambia tu rol, los permisos que ya no tienes dejan de valer. Cada lectura, creación o solicitud rechazada aparece en el **Registro de actividad**, área **Asistentes de IA**, con el nombre de la conexión.
