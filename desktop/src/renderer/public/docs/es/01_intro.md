# 1. AssociaGo: introducción, acceso e interfaz

**AssociaGo** es el programa de gestión de escritorio para asociaciones (APS, ASD, ODV, ETS). Los datos se guardan en una base de datos local SQLite o en una base de datos MariaDB de tu organización (consulta el capítulo 10).

Este manual describe las funciones tal como están en la aplicación. Cuando una función es solo parcial, se indica.

## 1.1 Primer inicio y acceso

### Primer inicio: configurar la asociación
Si en el equipo todavía no hay ninguna asociación, AssociaGo abre el formulario **Configurar nueva asociación**, dividido en dos secciones:

1. **Datos de la asociación**: *Nombre de la asociación*, *Tipo* (APS, ASD, ODV, ETS, Otro) y *Código fiscal (C.F.)*. Debajo del campo aparece el formato esperado para el idioma elegido: para el italiano son 11 cifras.
2. **Acceso de administrador**: tu *Nombre y apellidos*, el *Nombre de usuario* con el que iniciarás sesión (de 3 a 64 caracteres: letras minúsculas, números, punto, guion o guion bajo), el *Correo del administrador* y la *Contraseña del administrador*, de al menos 10 caracteres. El icono del ojo muestra u oculta la contraseña.

Marca **Mantenerme conectado** si quieres entrar automáticamente la próxima vez y pulsa **Inicializar base de datos**. Si falta un campo o no es válido, aparece un resumen de los errores y no se crea nada. Al terminar entras directamente en la aplicación como administrador.

### Acceso
En los inicios siguientes ves **Seleccionar asociación** con las asociaciones ya usadas en este equipo. Puedes seleccionarlas con el ratón o con el teclado (Tab y después Intro).

- Elige la asociación, escribe tu **Nombre de usuario** y la contraseña y pulsa **Iniciar sesión**. El nombre de usuario del último acceso en este ordenador ya aparece escrito.
- Cada persona tiene su propia cuenta, con un rol que decide qué puede modificar (consulta 10.7).
- Si un administrador te ha dado una contraseña provisional, en el primer acceso eliges la tuya (**Elige tu contraseña**) antes de entrar.
- **Mantenerme conectado** recuerda el acceso en este ordenador durante 30 días: la próxima vez entras sin contraseña. **Cerrar sesión** o un cambio de contraseña lo anulan.
- Tras 30 minutos sin actividad la sesión caduca y vuelves a la pantalla de acceso.
- Tras cinco intentos fallidos seguidos, el siguiente intento tiene que esperar 30 segundos; la espera se duplica con cada nuevo error, hasta 15 minutos.
- **Añadir otra asociación** vuelve a abrir el formulario de configuración.
- El icono de la papelera quita la asociación de la lista de este equipo, tras una confirmación. Los datos de la base de datos no se borran.
- Arriba a la derecha está el botón de idioma, con un globo terráqueo y el código del idioma en uso (por ejemplo ES). Abre un menú con los ocho idiomas, cada uno escrito en su propio idioma: Italiano, English, Deutsch, Español, Français, Nederlands, Polski, Português. El idioma en uso lleva una marca de verificación. También puedes usarlo con el teclado: las flechas recorren la lista, Intro elige, Esc cierra el menú y, al escribir una letra, saltas al idioma que empieza por ella.

Al iniciarse, AssociaGo comprueba las asociaciones de la lista y quita las que ya no existen en la base de datos en uso, por ejemplo después de cambiar a otra base de datos.

### Desde una versión anterior: tu cuenta personal
Las asociaciones creadas con versiones anteriores usaban una sola contraseña para todos. En el primer acceso tras la actualización la pantalla lo indica: escribe esa contraseña como siempre y se abre **Crea tu cuenta personal**. Indica *Nombre y apellidos*, *Nombre de usuario* y una contraseña de al menos 10 caracteres, dos veces, y pulsa **Crear la cuenta e iniciar sesión**. Esta primera cuenta es de administrador; desde ese momento la contraseña antigua ya no abre nada. Los datos de la asociación se quedan donde están. A las demás personas las añades en **Ajustes › Usuarios** (consulta 10.7).

### Recuperación de contraseña
Pulsa **¿Olvidaste tu contraseña?** en la pantalla de la contraseña. El procedimiento también se abre solo tras dos intentos fallidos.

1. **¿Estas asociaciones son tuyas?** Elige la asociación y confirma con **Sí**.
2. Escribe el **código fiscal de la asociación** y pulsa **Continuar**.
3. Elige el administrador cuyo acceso recuperas y escribe dos veces la nueva contraseña (al menos 10 caracteres).
4. **Restablecer contraseña** guarda la nueva contraseña e inicia sesión al momento. Los accesos recordados de esa cuenta se anulan.

La recuperación vale solo para administradores: con otro rol, pide a un administrador una contraseña provisional. En una asociación que todavía usa la contraseña única, el paso 3 pide solo la nueva contraseña; tras iniciar sesión creas tu cuenta personal.

> La recuperación se basa en el código fiscal registrado. Quien tenga acceso al ordenador y conozca el código fiscal puede restablecer la contraseña de un administrador: protege la cuenta del sistema operativo.

## 1.2 Interfaz

### Navegación
La barra lateral agrupa las secciones en *Resumen*, *Personas*, *Actividades*, *Administración*, *Gobernanza* y *Ayuda*. El botón de abajo la contrae, dejando solo los iconos, y la vuelve a expandir. También abajo encuentras la versión de la aplicación. Con la ventana estrecha o un zoom grande, la barra muestra solo los iconos (el nombre aparece al pasar el puntero); en las ventanas más estrechas la barra se queda en iconos y el botón de abajo la abre entera sobre la página; se cierra con Esc o pulsando fuera. Con el teclado te mueves entre las opciones con las flechas, Inicio y Fin. La barra superior indica dónde estás (asociación y sección) encima del título de la página. En la parte superior de la barra lateral aparece la asociación con la que trabajas; si en este ordenador usas más de una, **Cambiar de asociación** te lleva de vuelta a la pantalla de acceso para elegir otra (en cada una entras con tu cuenta). En cada página los botones de acción están en una sola fila, con la acción principal primero; cuando falta espacio, las demás pasan al menú **Más acciones** (el botón de los tres puntos). En las listas, mientras buscas, junto al campo aparece cuántas filas quedan (por ejemplo, «3 de 12»); si la búsqueda no encuentra nada, **Borrar filtros** recupera la lista completa. Si usas el teclado, puedes pulsar Tab al abrir para activar **Ir al contenido**.

### LibrePM
Si en el mismo ordenador también está instalado LibrePM, bajo el nombre de la asociación aparece **Abrir LibrePM**, que lo inicia o lo pone en primer plano. Si LibrePM no está instalado, el botón no aparece. Los enlaces `associago://` abiertos desde LibrePM u otros programas llevan a la ficha indicada, después del acceso.

### Búsqueda de funciones (paleta de comandos)
Pulsa **Buscar función** en la barra superior o <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> en macOS). Escribe el nombre de una sección, o "Nuevo Socio" para abrir directamente el formulario de alta. Usa las flechas para moverte, Intro para abrir y Esc para cerrar.

### Listas
Las listas de socios, el libro de socios y las listas de voluntarios, asistencia, actividades, eventos, asambleas, inventario y cupones, así como los movimientos de finanzas, los certificados emitidos, los mensajes y los participantes de un evento, funcionan igual:
- haz clic en el encabezado de una columna para ordenar; un segundo clic invierte el orden. Los socios se ordenan por apellido, el libro de socios por número, los eventos, las asambleas, la asistencia, los movimientos, los certificados y los mensajes del más reciente al más antiguo;
- con más de 25 filas, elige al final de la lista cuántas filas ver por página (25, 50 o 100) y pasa de una página a otra con las flechas;
- el nombre abre la ficha, también con el teclado mediante <kbd>Tab</kbd> e <kbd>Intro</kbd>. El orden y la página se mantienen al volver a la lista.

### Tema claro y oscuro
El botón sol/luna de la barra superior cambia el tema y lo recuerda. También puedes elegirlo en **Ajustes › General**: allí la elección se confirma con **Guardar preferencias**.

### Menú del perfil
El círculo con las iniciales, arriba a la derecha, muestra tu nombre, tu rol y la asociación. Contiene:
- **Mi cuenta**: tu nombre, nombre de usuario, rol y el cambio de tu contraseña (consulta 10.7);
- **Ajustes**;
- **Info de la app**: versión, licencia AGPLv3, advertencias y el botón **Apoyar con una donación**;
- **Cerrar sesión**, que cierra la sesión. Si habías elegido *Mantenerme conectado*, ese acceso automático se elimina.

### Conexión con el motor de datos
AssociaGo usa un motor local que se inicia junto con la aplicación.
- Si al iniciar el motor no responde, aparece una pantalla con **Reintentar**.
- Si la conexión se interrumpe mientras trabajas, aparece el aviso "Servidor no disponible" con **Reintentar**. Las lecturas se repiten, los guardados no: antes de repetir un guardado comprueba si ya se había completado.

## 1.3 Tablero

El **Tablero** es la primera página después del acceso.

### Indicadores principales
Tres tarjetas, cada una con un enlace a su sección:
1. **Socios activos**: número de socios con estado *activo* y número de socios nuevos en el mes actual. El estado es el registrado en la inscripción: la fecha de vencimiento no se vuelve a comprobar automáticamente.
2. **Saldo de tesorería**: ingresos menos gastos registrados en Finanzas, con el total de ingresos (verde) y de gastos (rojo) del mes actual.
3. **Próximos eventos**: eventos futuros no cancelados, con el nombre y la fecha del próximo.

### Actividad reciente
Muestra las últimas 5 operaciones: socios nuevos, pagos, eventos. **Ver todo** muestra hasta 20. La flecha junto a cada fila abre la sección correspondiente.

### Acciones rápidas
- **Registrar nuevo socio** abre el formulario de alta.
- **Crear evento** abre el formulario de nuevo evento.
- **Registrar pago** lleva a Finanzas.

Si los datos no se cargan, aparece un mensaje con **Reintentar**.

### Manual
Este manual se abre desde la entrada **Manual de usuario** de la barra lateral y sigue el idioma de la interfaz.

## 1.4 Instalación y actualizaciones

Descarga AssociaGo solo desde la página oficial de versiones del proyecto. Por ahora los paquetes para Windows y macOS no tienen firma digital: el sistema operativo no reconoce al editor y muestra un aviso la primera vez que los abres. Es lo esperado; así se continúa.

### Windows
1. Ejecuta el instalador (`.exe`).
2. Si aparece **Windows protegió su PC**, pulsa **Más información**.
3. Pulsa **Ejecutar de todas formas**.

### macOS
1. Descarga el archivo `.dmg` (`arm64`, para Mac con chip de Apple, M1 o posterior; los Mac con Intel no son compatibles), ábrelo y arrastra AssociaGo a la carpeta **Aplicaciones**.
2. Abre AssociaGo. Si macOS avisa de que no puede verificar al desarrollador, pulsa **OK** (o **Aceptar**).
3. Abre **Ajustes del Sistema › Privacidad y seguridad**, desplázate hasta el mensaje sobre AssociaGo, pulsa **Abrir igualmente** y confirma con la contraseña del Mac.

Si macOS dice en cambio que AssociaGo «está dañado y no se puede abrir», abre **Terminal**, ejecuta `xattr -cr /Applications/AssociaGo.app` y vuelve a abrir la app.

Solo hace falta una vez: después AssociaGo se abre con normalidad. Tras una actualización el aviso puede aparecer una vez más.

### Linux
- **AppImage**: haz el archivo ejecutable (*Propiedades › Permisos* en el menú del archivo, o `chmod +x associago_v*.AppImage`) y ábrelo.
- **Debian, Ubuntu y derivadas**: `sudo apt install ./associago_v*.deb`
- **Fedora, openSUSE y derivadas**: `sudo dnf install ./associago-desktop-*.x86_64.rpm` (en openSUSE `sudo zypper install --allow-unsigned-rpm ./associago-desktop-*.x86_64.rpm`).

### Actualizar
Instala la nueva versión sobre la existente: los datos y la configuración se conservan. Antes de cambiar la estructura de la base de datos, AssociaGo guarda una copia por sí solo.
