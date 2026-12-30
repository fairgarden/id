site-description = Inicie sesión en { $name } y elija qué puede ver cada servicio.

## Said on more than one page

status-error = Error
status-information = Información
load-failed = No se pudo cargar.
no-scripts-title = Esta página necesita JavaScript
no-scripts-note = JavaScript está desactivado en este navegador. Actívelo en la configuración del navegador y vuelva a cargar esta página.
save-failed = No se pudo guardar.
saving = Guardando…
sending = Enviando…
loading = Cargando…
optional = (opcional)
cancel = Cancelar
go-to-account = Ir a su cuenta
something-went-wrong = Algo salió mal
error-unreachable = No pudimos conectar con el servidor. Revise su conexión a internet e inténtelo de nuevo.
error-unanswered = No llegó ninguna respuesta, así que no se sabe si esto se recibió. Revise su conexión e inténtelo de nuevo.
error-unknown = Algo salió mal. Inténtelo de nuevo.
try-again = Intentar de nuevo

## The bar over every page, and the sidebar beside an account's

skip-to-content = Saltar al contenido principal
menu = Menú
close = Cerrar
account = Cuenta
site-home = Inicio de { $name }

theme = Tema
theme-system = Auto
theme-light = Claro
theme-dark = Oscuro

notifications = Notificaciones
status-success = Listo

your-account = Su cuenta
home = Inicio
your-services = Sus servicios
your-details = Sus datos
passkeys = Llaves de acceso
privacy = Privacidad
what-you-share = Lo que comparte
decisions = Lo que decidió el reglamento
policy = Política de privacidad

## The first page: the services someone has signed in to

your-services-lede = Todos los servicios en los que ha iniciado sesión con esta cuenta.
services-none = Todavía no ha iniciado sesión en ningún servicio.
services-none-note = Cuando un servicio abra esta página para que inicie sesión, aparecerá aquí.

## Until they prove their email address

status-warning = Advertencia
verify-title = Confirme su correo electrónico.
verify-note = Abra el enlace que enviamos a { $email }. Hasta que lo haga, no daremos su dirección a los servicios, y es posible que algunos le pidan confirmarla primero.
verify-again = Enviar el enlace de nuevo
verify-sent = Enviado a { $email }.
verify-failed = No se pudo enviar.
verify-change = Usar otra dirección
email-address = Correo electrónico
send-link = Enviarme un enlace

## While they have no passkey

passkey-missing-title = Agregue una llave de acceso.
passkey-missing-note = Inicie sesión con su huella digital, su rostro o el bloqueo de pantalla, sin esperar un correo cada vez.

## When the API refuses, in a language it does not speak

error-too-many = Demasiados intentos. Espere un rato e inténtelo de nuevo.
error-expired = Eso ya venció o ya se usó. Empiece de nuevo.
error-invalid = Hay algo que no está bien. Revíselo e inténtelo de nuevo.
error-refused = Eso no funcionó. Inténtelo de nuevo o pruebe de otra manera.
error-conflict = Algo cambió desde que se abrió esta página. Vuelva a cargarla e inténtelo de nuevo.
error-signed-out = Se cerró su sesión. Vuelva a iniciar sesión en otra pestaña, regrese aquí e inténtelo de nuevo.
sign-in-elsewhere = Abrir otra pestaña para iniciar sesión

## Someone’s two names, asked as they set up and kept in their account

legal-name = Nombre legal
legal-name-note = Su nombre como aparece en los documentos oficiales. Un servicio que maneja dinero puede necesitarlo. Cuando agregue un nombre preferido, el legal queda en privado, a menos que usted decida compartirlo.
legal-name-missing = Escriba su nombre legal.
preferred-name = Nombre preferido
preferred-name-note = El nombre por el que le conocen, que se muestra en lugar de su nombre legal. Un apodo está bien si la gente lo usa. Escriba al menos un nombre entero: le sugerimos su nombre y la inicial de su primer apellido, como «María G.»
name-too-long = Use 200 caracteres como máximo.
preferred-name-initials = Escriba al menos un nombre entero, como «María G.»
preferred-name-dotted = ¿La gente le llama por estas letras? Si es así, escríbalas sin puntos, como «TJ». Si no, escriba al menos un nombre entero, como «María G.»
preferred-name-letters = Escriba un nombre con letras, sin emojis, símbolos, @, _ ni /.
preferred-name-legal = Ese es su nombre legal. Escriba otro nombre o deje esto en blanco.
preferred-name-ask = ¿La gente le llama «{ $name }»?
preferred-name-ask-note = Si es así, elija «{ $action }» otra vez. Si no, escriba el nombre que usa la gente, con al menos un nombre entero.

## Their phone number, in their account and where they choose to show it

phone-number = Número de teléfono
phone-number-note = Con el código del país, por ejemplo +1 555 010 0000.

## How to address someone, asked as they set up and kept in their account

language = Idioma
gender = Género
gender-male = Masculino
gender-female = Femenino
gender-other = Otro
gender-unshared = Prefiero no decirlo
gender-missing = Elija una opción.
gender-why = Por qué preguntamos su género
gender-why-note = En muchos idiomas, las palabras cambian según el género de la persona. Con este dato podemos dirigirnos a usted de forma correcta, y también pueden hacerlo los servicios con los que comparta su perfil.
pronouns = Sus pronombres en inglés
pronouns-note = Para escribir sobre usted en inglés, como en “They already did the chores”. Elija una opción o escriba la suya.
pronouns-invalid = Escriba cuatro formas separadas con “ / ”, como they / them / their / themself.
pronouns-show = Mostrar sugerencias
pronouns-clear = Borrar
pronouns-none = No está en nuestra lista, pero puede usar sus propios pronombres.

## What a service may ask for

scope-openid = Identificador de su cuenta
    .description = Así el servicio sabe que es usted cuando vuelve.
scope-email = Correo electrónico
    .description = Su dirección de correo electrónico, después de que la confirme.
scope-email-shown = Correo electrónico visible para otras personas
    .description = Lo verán otras personas que usan { $client }.
scope-profile = Perfil
    .description = Su nombre y cómo dirigirse a usted: su idioma, su género y sus pronombres.
    .with-username = Su nombre, su nombre de usuario y cómo dirigirse a usted: su idioma, su género y sus pronombres.
scope-legal-name = Nombre legal
    .description = Su nombre como aparece en sus documentos oficiales.
scope-phone = Número de teléfono
    .description = Su número de teléfono.
scope-phone-shown = Número de teléfono visible para otras personas
    .description = Lo verán otras personas que usan { $client }.
scope-address = Dirección postal
    .description = Donde recibe su correspondencia.
scope-residential-address = Dirección residencial
    .description = Donde vive.
scope-membership = Membresía y cargos
    .description = Su membresía, que lleva { $source }, y los cargos que usted ocupa.
scope-supplied = Lo que { $source } guarda sobre usted.
scope-offline-access = Mantener la conexión
    .description = El servicio conserva el acceso aunque usted no lo esté usando. Puede quitarle el acceso cuando quiera.

## Details that somebody checked, and the pages for checking them

verified = Verificado
not-verified = Sin verificar
# Of a username that somebody asked for, as somebody else has the one of their name.
username-given = Se dio un nombre de usuario.
# A button beside their email address, which opens what is left to do.
verify-address = Verificar dirección
# What a detail reads, beside what it would: “Now”, “Change to”.
reads-now = Ahora
reads-then = Cambiar a
reads-nothing = Nada todavía
# In place of what a detail would read, where they ask for it to be gone.
taken-away = Nada: se quita.
# A group in the sidebar, for people who check other people's details, and its
# two pages: what waits for them, and putting something right with nobody
# having asked. Name no office or committee: an organization has its own.
checking-details = Comprobar datos
checks = Datos por comprobar
checks-person = Corregir un dato
checks-locked = Datos bloqueados
name-tags = Credenciales con nombre
organization = Organización
positions = Cargos
checks-waiting = { $count ->
    [one] { $count } en espera
   *[other] { $count } en espera
}
# A page of somebody's own account: what those people did to their details.
checks-done = Comprobaciones de sus datos
checks-unproven = Podrá comprobar aquí los datos de otras personas cuando haya verificado su propia dirección de correo electrónico.

# Variables:
#   $since (Date) - When it was locked.
locked-since = Bloqueado desde el { DATETIME($since, dateStyle: "medium") }
done-by = { $name }, { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
done-by-gone = Alguien que ya no tiene cuenta aquí, { DATETIME($at, dateStyle: "medium", timeStyle: "short") }

## The parts of an address

street-address = Calle y número
locality = Ciudad o pueblo
region = Estado o región
postal-code = Código postal
country = País

## Passkeys, from the account page and from signing in

add-passkey = Agregar una llave de acceso
adding = Agregando…
add-failed = No se pudo agregar.

## Signing in to the account itself

sign-in = Iniciar sesión
not-signed-in = No ha iniciado sesión
not-signed-in-cancelled = Usted canceló el inicio de sesión.
not-signed-in-expired = El inicio de sesión tardó demasiado.
not-signed-in-not-kept = Su navegador no conservó el inicio de sesión. Permita las cookies de este sitio, o ábralo en otro navegador.
not-signed-in-failed = El inicio de sesión no funcionó.
not-signed-in-since = Se cerró su sesión después de abrir esta página.

## A sign-in that is over: on its own page, and on the one that a tab left open is sent to

sign-in-ended = Este inicio de sesión ya no es válido
sign-in-ended-lede = Venció o ya se completó. Vuelva al lugar donde estaba iniciando sesión y empiece de nuevo.

## An error the provider could not hand back to the service

error-lede = El servicio que estaba usando pidió algo que no pudimos hacer.
error-no-detail = No tenemos más detalles.

## Signing out

sign-out = Cerrar sesión
sign-out-title = ¿Cerrar sesión?
sign-out-lede = Se cerrará su sesión en este dispositivo.
sign-out-asked-lede = { $client } pidió cerrar su sesión. Se cerrará en este dispositivo.
stay-signed-in = Mantener la sesión abierta
signed-out-title = Su sesión está cerrada
signed-out-lede = Cerró su sesión en este dispositivo.
signed-out-everywhere-lede = Cerró su sesión en todos los dispositivos. A cada servicio se le pide que también la cierre.
signed-out-of-lede = En este dispositivo, cerró su sesión en { $client } y en esta cuenta.
sign-in-again = Volver a iniciar sesión
sign-out-everywhere = Cerrar sesión en todas partes
lost-device = Si perdió un dispositivo o se lo robaron, quite también aquí la llave de acceso de ese dispositivo. Todavía sirve para iniciar sesión.
