your-account = Su cuenta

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

## Their details

your-details = Sus datos
name = Nombre
language-note = El idioma en que le escribimos, y en el que pueden saludarle los servicios con los que comparta su perfil.
phone-number = Número de teléfono
phone-number-note = Con el código del país, por ejemplo +1 555 010 0000.
mailing-address = Dirección postal
residential-address = Dirección residencial
same-as-mailing = Igual que mi dirección postal
street-address = Calle y número
locality = Ciudad o pueblo
region = Estado o región
postal-code = Código postal
country = País
save-details = Guardar datos
check-this = Revise esto.
saved = Guardado.

## Passkeys

passkeys = Llaves de acceso
passkey-name = Nombre de la llave de acceso
save-name = Guardar nombre
rename = Cambiar nombre
remove = Quitar
passkey-unused = Agregada el { DATETIME($added, dateStyle: "medium") }, todavía sin usar
passkey-used = Agregada el { DATETIME($added, dateStyle: "medium") }, usada por última vez el { DATETIME($used, dateStyle: "medium") }
passkey-synced = Sincronizada
passkey-this-device = Solo en este dispositivo
passkeys-none = Todavía no tiene llaves de acceso. Mientras no tenga una, iniciará sesión con un código que enviaremos a su correo.
passkeys-unsupported = Este navegador no puede crear llaves de acceso.

## Connected services

connected-services = Servicios conectados
services-none = Todavía no ha iniciado sesión en ningún servicio.
services-declined = { $count ->
    [one] Usted no quiso compartir un dato que pidió este servicio.
    [many] Usted no quiso compartir { $count } de datos que pidió este servicio.
   *[other] Usted no quiso compartir { $count } datos que pidió este servicio.
}
remove-access = Quitar acceso
services-note = Si cambia de opinión y quiere compartir un dato, quite el acceso del servicio y vuelva a iniciar sesión en él, o compártalo cuando el servicio se lo pida de nuevo.

## What policy decided

decisions = Lo que decidió el reglamento
decisions-none = Ningún servicio ha pedido nada todavía. El reglamento decide qué puede recibir cada uno.
decisions-note = Cada decisión queda registrada y se guarda para auditorías.
read-the-policy = Leer el reglamento
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Reglamento, versión { $revision }

## Appearance

appearance = Apariencia
theme = Tema
theme-system = Igual que este dispositivo
theme-light = Claro
theme-dark = Oscuro
