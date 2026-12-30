continue = Continuar
checking = Verificando…
sign-in-failed = No se pudo iniciar sesión.
status-warning = Advertencia

## While it loads, and once it is over

signing-in = Iniciando sesión…
signed-in = Sesión iniciada
cancelled = Inicio de sesión cancelado
returning = Volviendo a { $client }…
link-failed = Ese enlace no funcionó.
other-browser = Continúe en el otro navegador
other-browser-lede = Usted empezó a iniciar sesión en otro navegador. Abra allí el enlace que le enviamos por correo, o escriba allí el código del correo.

## Which language to go on in

prefer-language = Prefiero comunicarme en español

## Who is signing in

login-title = Inicie sesión en { $client }
login-lede = Escriba su correo electrónico para usar su cuenta de { $issuer }. ¿Es su primera vez aquí? Le crearemos una cuenta.
login-note = { $client } le pedirá permiso antes de ver cualquier dato suyo.
use-passkey = Iniciar sesión con una llave de acceso
email-address = Correo electrónico
    .placeholder = name@example.com
email-missing = Escriba su correo electrónico.

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = Use su llave de acceso
passkey-wanted-lede = La cuenta de { $email } tiene una llave de acceso. Puede estar en este dispositivo o en su teléfono.
email-code = Prefiero recibir un código por correo
sending = Enviando…

## The code from the email

code-title = Revise su correo electrónico
code-lede = Enviamos un código a { $email }. Escríbalo aquí, o abra el enlace del correo en este navegador.
code = Código
code-note = Son seis dígitos. Funciona durante 15 minutos.
code-malformed = Escriba los seis dígitos que aparecen en el correo.
code-resent = Enviado. El código del correo nuevo reemplaza al anterior.
send-again = Enviar de nuevo
send-again-in = Enviar de nuevo en { $seconds } s
use-different-email = Usar otro correo electrónico
code-missing-note = ¿No lo recibió? Revise la carpeta de correo no deseado (spam) o pida que se lo enviemos de nuevo.
mock-mailbox-title = Desarrollo local.
mock-mailbox-note = Desde aquí no se envían correos.
mock-mailbox-link = Leerlo en el buzón de prueba

## Somebody is signed in to it, who may not be who is asking

whose-title = ¿Quién inicia sesión?
whose-lede-typed = Escribió { $typed }, pero este inicio de sesión es para { $email }.
whose-lede = Este inicio de sesión es para { $email }.
whose-note = Si esa dirección no es la suya o tiene un error, empiece de nuevo.
go-on-as = Continuar como { $email }
start-again = Empezar de nuevo

## A new account's name and gender

profile-title = Le damos la bienvenida
profile-lede = Agregue algunos datos para configurar su cuenta.
profile-note = Puede cambiar estos datos en su cuenta. Solo se comparten cuando usted lo autoriza.

## A passkey, offered to a new account, and after signing in by email

passkey-title = Inicie sesión más rápido la próxima vez
passkey-lede = Agregue una llave de acceso para iniciar sesión con su huella digital, su rostro o el bloqueo de pantalla, sin tener que esperar un correo.
not-now = Ahora no
passkey-own-device = Agréguela solo en un dispositivo suyo, no en uno compartido o prestado.
passkey-removed-title = Agregue una nueva llave de acceso
passkey-removed-lede = Ahora que su correo electrónico está confirmado, quitamos las llaves de acceso que se habían agregado antes. Agregue una nueva para iniciar sesión sin esperar un correo.

## What the service may see

consent-title = ¿Compartir con { $client }?
consent-lede = Elija qué puede ver { $client }. Puede cambiarlo más adelante en su cuenta.
consent-failed = No se pudo guardar.
allow = Permitir
consent-policy = El reglamento establece qué datos se pueden ofrecer a { $client }.
read-the-policy = Leer el reglamento
signed-in-as = Sesión iniciada como { $email }.
scope-name-stays = Aunque deje de compartirlo, su nombre seguirá apareciendo en lo que haya hecho allí.
scope-empty = Todavía no se ha agregado nada.
member = Miembro
member-since = Miembro desde el { DATETIME($day, dateStyle: "long") }
member-advisor = Asesoría, sin membresía
member-advisor-since = Asesoría desde el { DATETIME($day, dateStyle: "long") }, sin membresía
member-probationary = Membresía en período de prueba
member-lapsed = Membresía vencida
member-suspended = Membresía suspendida
member-organizer = A cargo de configurar la organización
member-joined = Fecha de ingreso: { DATETIME($day, dateStyle: "long") }
member-holds = Cargos y comités:
member-comma = ,{ " " }
member-holds-none = Sin cargos ni comités
member-as-officer = Cuenta como parte de la directiva hasta terminar la configuración
gender-is = Género:
language-is = Idioma:
pronouns-are = Pronombres en inglés:
not-shared = No se comparte:
not-shared-unsaid = Una parte no se comparte, y { $source } no dice por qué.
supplied-none = nada
supplied-more = Y { $count } más
supplied-all = Mostrar todo lo de { $source }
supplied-less = Mostrar menos de { $source }
supplied-cut = Hay más, pero no cabe en esta página.
supplied-unanswered = { $source } no respondió, así que esta página no puede mostrar lo que tiene sobre usted. Si lo permite, se compartirá de todos modos.
ask-again = Volver a preguntar a { $source }
still-unanswered = { $source } sigue sin responder. Inténtelo de nuevo en un rato.
scope-unverified = No se compartirá hasta que abra el enlace que enviamos a { $email }.
scope-required = Siempre se comparte
scope-verified = Verificado
scope-sensitive = Dato sensible
scope-source = Viene de { $source }
scope-unavailable = No disponible para { $client }
scope-unexplained = La política de la organización no lo permite.
legal-name-shown = Este es su nombre legal. En su lugar, puede compartir un nombre preferido.
legal-name-locked = Este es su nombre legal, y está bloqueado. Para usar otro, solicite un cambio desde su cuenta.
preferred-name-everywhere = Se guarda en su cuenta. Cada servicio con el que comparte su perfil lo verá poco después o la próxima vez que inicie sesión en él.
preferred-name-missing = Escriba el nombre que prefiere.
use-name = Usar este nombre
legal-name-kept = Su nombre legal no se comparte.
legal-name-choice = Su nombre legal solo se comparte si usted lo selecciona.
legal-name-needed = { $client } necesita su nombre legal y lo recibirá. Las demás personas ven su nombre preferido, cuando tenga uno.
legal-name-allowed = Usted ya autorizó a { $client } a recibir su nombre legal.

## Asked by itself: what the service may show the other people who use it

show-title = Qué pueden ver otras personas en { $client }
show-lede = Las demás personas que usan { $client } verán lo que usted seleccione. Puede cambiarlo más adelante desde { $client }.
save-choices = Guardar selección
phone-number-kept = Se guarda en su cuenta.
add-number = Agregar este número
phone-number-wrong = Escriba un número de teléfono con el código del país, por ejemplo +1 555 010 0000.

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = Escriba su correo electrónico para usar su cuenta de { $issuer }.
setup-key = Clave de configuración
setup-key-note = Aquí todavía nadie tiene cuenta. Quien crea la primera configura este sitio, con la clave que le dieron para hacerlo.
setup-key-again = Solo si usted abrió este sitio y no puede volver a entrar en su cuenta: escriba la clave y una dirección cuyo correo pueda leer.
setup-key-missing = Escriba la clave de configuración.
setup-key-wrong = Esa no es la clave de este sitio.
setup-none-title = Este sitio aún no está listo
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = Nadie puede tener una cuenta aquí hasta que quien puso este sitio en línea le asigne una clave de configuración ({ $variable }).
setup-opening = Este sitio todavía se está configurando. Se podrán crear cuentas nuevas cuando se invite a sus miembros.
setup-refused = No hay ninguna cuenta con esa dirección, y se podrán crear nuevas cuando este sitio esté configurado.
