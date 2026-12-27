## Their details

legal-name-verified = Su nombre legal está verificado. Si lo cambia, habrá que verificarlo de nuevo.
shown-preferred = Las demás personas verán «{ $name }», y no su nombre legal.
shown-legal = Las demás personas verán su nombre legal.
shown-when = Un servicio ve los cambios la próxima vez que usted inicia sesión en él.
language-note = El idioma en que le escribimos, y en el que pueden saludarle los servicios con los que comparta su perfil.
mailing-address = Dirección postal
residential-address = Dirección residencial
same-as-mailing = Igual que mi dirección postal
address-verified = Esta dirección está verificada. Si la cambia, habrá que verificarla de nuevo.
street-address = Calle y número
locality = Ciudad o pueblo
region = Estado o región
postal-code = Código postal
country = País
save-details = Guardar datos
check-this = Revise esto.
saved = Guardado.

## Passkeys

passkey-name = Nombre de la llave de acceso
save-name = Guardar nombre
rename = Cambiar nombre
remove = Quitar
passkey-unused = Agregada el { DATETIME($added, dateStyle: "medium") }, todavía sin usar
passkey-used = Agregada el { DATETIME($added, dateStyle: "medium") }, usada por última vez el { DATETIME($used, dateStyle: "medium") }
passkey-synced = Sincronizada
passkey-this-device = Solo en este dispositivo
passkeys-none = Todavía no tiene llaves de acceso.
passkeys-none-note = Mientras no tenga una, iniciará sesión con un código que enviaremos a su correo.
passkeys-unsupported = Este navegador no puede crear llaves de acceso.
passkeys-preview = Esta es una vista previa del sitio. Una llave de acceso que añada aquí solo funciona aquí.
passkeys-elsewhere = Añadidas en otro sitio
passkeys-elsewhere-note = Estas llaves solo funcionan en el sitio donde se añadieron, no aquí. Quite las que no reconozca.
remove-passkey-title = ¿Quitar «{ $name }»?
remove-passkey-note = Ya no podrá iniciar sesión con ella. Es posible que siga apareciendo en su dispositivo; elimínela también allí.
remove-passkey = Quitar la llave
removing = Quitando…
keep-passkey = Conservar la llave

## Connected services

services-declined = { $count ->
    [one] Usted no quiso compartir un dato que pidió este servicio.
    [many] Usted no quiso compartir { $count } de datos que pidió este servicio.
   *[other] Usted no quiso compartir { $count } datos que pidió este servicio.
}
remove-access = Quitar acceso
remove-access-title = ¿Quitar el acceso de { $client }?
remove-access-note = El servicio no recibirá nada más de su cuenta. La próxima vez que inicie sesión en él, tendrá que volver a pedírselo.
keep-access = Mantener el acceso
services-note = Si cambia de opinión y quiere compartir un dato, quite el acceso del servicio y vuelva a iniciar sesión en él, o compártalo cuando el servicio se lo pida de nuevo. Lo que un servicio muestra a otras personas se elige desde ese servicio.

## What policy decided

decisions-none = Ningún servicio ha pedido nada todavía.
decisions-none-note = El reglamento decide qué puede recibir cada uno.
decisions-note = Cada decisión queda registrada y se guarda para auditorías.
read-the-policy = Leer el reglamento
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Reglamento, versión { $revision }
