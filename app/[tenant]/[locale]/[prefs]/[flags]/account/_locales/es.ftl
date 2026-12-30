## Their details

shown-preferred = Las demás personas verán «{ $name }», y no su nombre legal.
shown-legal = Las demás personas verán su nombre legal.
shown-when = Un servicio ve los cambios poco después de guardarlos o la próxima vez que usted inicia sesión en él.
language-note = El idioma en que le escribimos, y en el que pueden saludarle los servicios con los que comparta su perfil.
mailing-address = Dirección postal
residential-address = Dirección residencial
same-as-mailing = Igual que mi dirección postal
save-details = Guardar datos
check-this = Revise esto.
saved = Guardado.
locked-meanwhile = Alguien que comprueba datos aquí bloqueó lo que usted cambió, así que no se guardó nada. Elija «{ $action }» junto a ese dato: ahí está lo que escribió. Después guarde lo demás.
changed-meanwhile = Su cuenta cambió después de abrirse esta página, así que no se guardó nada. Se muestra como está ahora, con lo que usted escribió. Mírelo y vuelva a guardar.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = Todavía no hay nada que verificar
standing-waiting = En espera de comprobación
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = Bloqueado. Su cambio está en espera.
standing-tag = Bloqueado. Está en su credencial.
standing-legal = Bloqueado. Usa su nombre legal.
standing-unsaved = Dejará de estar verificado al guardar.
# Buttons.
ask-check = Pedir verificación
ask-change = Pedir un cambio
see-change = Ver su cambio
cancel-request = Cancelar solicitud
see-why = Ver el motivo
send-request = Enviar solicitud
# Before they ask: who will see what.
ask-note = { $which ->
    [none] Quien comprueba datos aquí verá este, tal como está guardado.
    [legal] Quien comprueba datos aquí verá este, tal como está guardado, y su nombre legal, «{ $name }», porque usted no tiene un nombre preferido.
   *[preferred] Quien comprueba datos aquí verá este, tal como está guardado, y el nombre que usted usa, «{ $name }».
} No ve nada más de usted. { $how ->
    [letter] Puede enviarle una carta.
   *[show] Puede pedirle que le muestre algo.
}
ask-note-preferred = Quien comprueba datos aquí verá este nombre y dirá si la gente le conoce por él.
change-note = Este dato está bloqueado para que siga como se comprobó. Los servicios reciben lo que hay ahora hasta que alguien que comprueba datos aquí acepte su cambio. Aun así, puede dejar de compartirlo.
change-note-tag = El nombre de su credencial está bloqueado para que la credencial siga siendo correcta. Los servicios lo siguen recibiendo hasta que alguien que comprueba datos aquí acepte su cambio. Aun así, puede dejar de compartirlo.
change-seen = { $which ->
    [none] Quien comprueba datos aquí verá lo que hay ahora y lo que usted pide.
    [legal] Quien comprueba datos aquí verá lo que hay ahora, lo que usted pide y su nombre legal, «{ $name }», porque usted no tiene un nombre preferido.
   *[preferred] Quien comprueba datos aquí verá lo que hay ahora, lo que usted pide y el nombre que usted usa, «{ $name }».
}
change-empty = Déjelo vacío para pedir que se quite.
request-sent = Solicitud enviada.
request-canceled = Solicitud cancelada.
ask-stale = Esto cambió después de abrirse la página. Se muestra como está ahora, con lo que usted escribió. Mírelo y vuelva a enviarlo.
ask-unlocked = Ahora está desbloqueado, así que puede cambiarlo por su cuenta. Cierre esto: lo que escribió está en la página, para que lo guarde.

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = Los servicios pueden usarlo en la dirección de su página y en una credencial con nombre. Sale del nombre que usted usa, y cambia con él.
username-unproven = Podrá tener un nombre de usuario cuando haya verificado su dirección de correo electrónico, al principio de esta página.
username-legal = Esto mostraría su nombre legal a cualquiera que tenga la dirección de su página o vea su credencial.
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = Alguien ya usa este nombre, así que elija qué distingue el suyo.
username-too-many = Ya ha tenido muchos nombres de usuario. Vuelva a un nombre que usó antes o pídale uno a quien comprueba datos aquí.
username-not-made = Con este nombre no se puede formar un nombre de usuario. Use otro nombre o pídale uno a quien comprueba datos aquí.
username-unavailable = No pudimos averiguar su nombre de usuario. Vuelva a abrir esta página dentro de un rato.
username-too-many-tries = Ha probado muchos nombres que alguien ya usa. Puede volver a intentarlo a partir de las { DATETIME($at, timeStyle: "short") }.
username-asked = Quien comprueba datos aquí le buscará un nombre de usuario.
tag-made = Se hizo una credencial con nombre para usted el { DATETIME($made, dateStyle: "long") }.
# In place of a username.
username-none = Todavía ninguno
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = Ya es de alguien
username-not-used = Sin usar
username-once-saved = Al guardar, si nadie lo tiene
username-once-verified = Tras verificar, si nadie lo tiene
username-waiting = En espera de respuesta
# Buttons.
use-it = Usar
use-another-name = Usar otro nombre
get-username = Obtener un nombre de usuario
use-legal-name = Usar mi nombre legal
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = Alguien ya usa ese nombre, así que todavía no tiene nombre de usuario. Vea «Nombre de usuario» en esta página.
username-legal-now = Con ese nombre, su nombre de usuario mostraría su nombre legal, así que todavía no tiene ninguno. Vea «Nombre de usuario» en esta página.
username-none-now = Con ese nombre no tiene nombre de usuario. Vea «Nombre de usuario» en esta página.
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = Su nombre de usuario es «{ $username }».
username-changed = Esto cambió después de abrirse la página.
# In the window that those buttons open.
username-would-be = Su nombre de usuario sería «{ $username }».
username-taken-by = Alguien ya usa «{ $username }», así que elija qué distingue el suyo.
shows-legal = Esto muestra su nombre legal.
shows-legal-note = Cualquiera que tenga la dirección de su página o vea su credencial puede leerlo. Los servicios con los que comparte su perfil lo reciben, y eso no se puede deshacer.
# A question, and the ways there are.
ways = ¿Qué distingue el suyo?
way-initial = La inicial de un segundo nombre
way-initial-note = Entre su nombre y su apellido.
way-last = Más letras de su apellido
way-last-note = Tantas como quiera.
way-other = Otro nombre por el que le conocen
way-other-note = Un apodo está bien si la gente lo usa.
way-ask = Pedírselo a quien comprueba datos aquí
way-ask-note = Verá el nombre que usted usa y buscará un nombre de usuario parecido. Se le avisará por correo electrónico.
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = Le conocerán como «{ $name }», y su nombre de usuario será «{ $username }».
username-locked = Su nombre preferido está bloqueado, así que pídaselo a quien comprueba datos aquí.
middle-initial = Inicial del segundo nombre
last-name = Apellido, o parte de él
save-preferred-name = Guardar nombre
changes-preferred = Esto cambia su nombre preferido, que ven otras personas.
# What is wrong with what they typed there.
initial-missing = Escriba una letra.
last-name-missing = Escriba una parte de su apellido.
other-name-missing = Escriba un nombre por el que le conocen.
username-none-of = Con esto no se puede formar un nombre de usuario. Escriba cada palabra en un solo alfabeto.
# Variables: as above.
username-same = Esto sigue dando «{ $username }». Añada una o dos letras.
username-taken-too = Alguien ya usa también «{ $username }». Pruebe con otra cosa.

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = Sus cargos
positions-note = Los servicios que saben que usted es miembro también los conocen.
position-from = Desde el { DATETIME($from, dateStyle: "long") }.
position-from-until = Desde el { DATETIME($from, dateStyle: "long") }, hasta el { DATETIME($until, dateStyle: "long") }.
position-until = Hasta el { DATETIME($until, dateStyle: "long") }.
position-begins = A partir del { DATETIME($from, dateStyle: "long") }.
position-begins-until = A partir del { DATETIME($from, dateStyle: "long") }, hasta el { DATETIME($until, dateStyle: "long") }.
position-meeting = Se decidió en: { $meeting }, { DATETIME($on, dateStyle: "long") }.
position-minutes = Leer el acta
position-by-meetings = Cambia en una reunión.
position-by-hand = Cambia cuando lo cambia quien anota los cargos de su organización.

## What others did to their details

done-lede = Lo que hicieron con sus datos las personas que los comprueban aquí. Solo usted puede ver esta lista.
done-none = Todavía nadie ha hecho nada con sus datos.
done-none-note = Para verificar uno, pídalo junto a ese dato.
done-refused = No se aceptó el cambio que usted pidió.
# Of a username they asked for and were not given.
done-no-username = No se le dio un nombre de usuario.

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
passkey-already = Este dispositivo ya tiene una llave de acceso para su cuenta.
passkeys-preview = Esta es una vista previa del sitio. Una llave de acceso que añada aquí solo funciona aquí.
passkeys-elsewhere = Añadidas en otro sitio
passkeys-elsewhere-note = Estas llaves solo funcionan en el sitio donde se añadieron, no aquí. Quite las que no reconozca.
remove-passkey-title = ¿Quitar «{ $name }»?
remove-passkey-note = Ya no podrá iniciar sesión con ella. Es posible que siga apareciendo en su dispositivo; elimínela también allí.
remove-passkey = Quitar la llave
removing = Quitando…
keep-passkey = Conservar la llave

## Signing out everywhere, under the passkeys

sign-out-everywhere = Cerrar sesión en todas partes
sign-out-everywhere-note = Se cerrará la sesión de esta cuenta en todos los dispositivos. A cada servicio se le pide que también cierre su sesión. Lo que comparte con cada servicio no cambia.
sign-out-everywhere-title = ¿Cerrar sesión en todas partes?
sign-out-everywhere-after = Después tendrá que volver a iniciar sesión en cada dispositivo y en cada servicio.
sign-out-everywhere-stay = Mantener abierta la sesión de esta cuenta en este dispositivo
signing-out = Cerrando sesión…
signed-out-elsewhere = Se cerró su sesión en todos los demás lugares. A cada servicio se le pide que también la cierre.

## Connected services

services-declined = { $count ->
    [one] Usted no quiso compartir un dato que pidió este servicio.
    [many] Usted no quiso compartir { $count } de datos que pidió este servicio.
   *[other] Usted no quiso compartir { $count } datos que pidió este servicio.
}
remove-access = Quitar acceso
remove-access-title = ¿Quitar el acceso de { $client }?
remove-access-note = El servicio no recibirá nada más de su cuenta. La próxima vez que inicie sesión en él, tendrá que volver a pedírselo.
remove-access-note-name = El servicio no recibirá nada más de su cuenta. La próxima vez que inicie sesión en él, tendrá que volver a pedírselo. Su nombre seguirá apareciendo en lo que haya hecho allí.
keep-access = Mantener el acceso
services-note = Si cambia de opinión y quiere compartir un dato, quite el acceso del servicio y vuelva a iniciar sesión en él, o compártalo cuando el servicio se lo pida de nuevo. Lo que un servicio muestra a otras personas se elige desde ese servicio.
written-to = Lo que se le ha enviado
written-note = Un servicio puede pedir que se le envíe algo a usted. Ese servicio no conoce su dirección; solo la conoce el que hace la entrega.
written-email = Por correo electrónico, la última vez el { DATETIME($at, dateStyle: "long") }
written-mail = A su dirección postal, la última vez el { DATETIME($at, dateStyle: "long") }
written-in-person = A su dirección residencial, la última vez el { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = Ningún servicio ha pedido nada todavía.
decisions-none-note = El reglamento decide qué puede recibir cada uno.
decisions-note = Cada decisión sobre lo que está permitido queda registrada y se guarda para auditorías.
read-the-policy = Leer el reglamento
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Reglamento, versión { $revision }
