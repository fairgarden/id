# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = Lo que la gente pidió comprobar, primero lo más antiguo. Verá lo que dice un dato cuando lo abra.
queue-none = No hay nada en espera.
queue-none-note = Las solicitudes nuevas aparecen aquí.
# Variables:
#   $at (Date) - When they asked.
asked-at = Pedido el { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = cambio de un dato bloqueado
# In place of the name of somebody who has given none.
nameless = Alguien sin nombre
unknown-title = Esto no se puede comprobar en este momento.
unknown-note = No pudimos saber si usted puede comprobar datos aquí. Inténtelo de nuevo en un rato.
not-yours = Esto le corresponde a otra persona aquí.
gone = Aquí no hay nada que comprobar. Es posible que se haya cancelado la solicitud.
show-more = Mostrar más (quedan { $count })

## One detail

request-title = Comprobar un dato
answer = ¿Qué encontró?
answer-right = Está bien
# Of a change that somebody asks for.
answer-accept = El cambio está bien
answer-wrong = Está mal, y sé lo que es correcto
answer-none = No pude comprobarlo
# Of a preferred name, which only the person themselves chooses.
answer-known = La gente le conoce por este nombre
answer-other = Necesita otro nombre
how = ¿Cómo lo comprobó?
how-letter = Le llegó una carta y dijo una palabra que había en ella
how-official-mail = Le llegó algo oficial a esa dirección
how-document = Una licencia de conducir u otra identificación
how-document-address = Una licencia de conducir u otra identificación con esta dirección
how-voided-check = Un cheque anulado
how-payment = El nombre en un pago que envió
how-in-use = La gente de aquí le llama así
how-in-person = Me lo dijo en persona
how-other = De otra manera
how-other-said = ¿De qué manera?
how-other-note = En pocas palabras. La persona lo leerá en su cuenta. No incluya lo que dice un documento ni su número.
how-other-missing = Escriba cómo lo comprobó.
correction-same = Esto es lo que ya está. Si está bien, elija «{ $answer }».
correction-asked = Esto es lo que la persona pide. Si está bien, elija «{ $answer }».
correction-kept = Esto es lo que ya está. Para dejarlo así, elija «{ $answer }» y escriba el motivo.
reason = Motivo
reason-note = La persona lo leerá en su cuenta.
reason-missing = Escriba el motivo.
lock = Bloquearlo
lock-note = La persona ya no puede cambiarlo por su cuenta. Pide un cambio, y alguien lo acepta.
save-answer = Guardar respuesta
seen-by = La persona verá su nombre, «{ $name }», junto a lo que usted hizo.
told = Guardado. Se avisa a la persona por correo electrónico de que se hizo.
changed = Esto cambió después de que usted lo abriera, así que no se guardó nada. Se muestra como está ahora. Mírelo y vuelva a responder. Lo que escribió sigue aquí.
answered-title = Esto ya se respondió.
answered-note = Lo que usted escribió aquí no se guardó.
came-accepted = Se aceptó el cambio.
came-refused = No se aceptó el cambio.
came-nothing = No se pudo comprobar.
were-told = Se avisó a la persona por correo electrónico. En su cuenta puede leer esto y quién lo hizo.
# Buttons.
lock-now = Bloquear
unlock-now = Desbloquear
make-tag = Hacer su credencial
too-many-picked = Ya hay { $count } personas elegidas. Imprima primero esas credenciales y haga después esta.

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = De su nombre sale «{ $username }», que ya es de alguien.
username-none-made = Con su nombre no se puede formar un nombre de usuario.
answer-username = ¿Hay alguno que pueda tener?
answer-given = Puede tener este
given-username = Nombre de usuario
given-note = Que se parezca a su nombre. Solo letras y guiones, sin números.
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = Quedará «{ $username }».
given-missing = Escríbalo con letras y guiones, en un solo alfabeto y sin números.
given-taken = «{ $username }» ya es de alguien. Pruebe con otro.
given-unavailable = En este momento no se le puede dar un nombre de usuario a nadie. Inténtelo de nuevo en un rato.

## Putting something right with nobody having asked

person-lede = Para personas que no usan computadora. Escriba su dirección de correo electrónico completa.
open-record = Abrir registro
person-none = No hay ninguna cuenta con esa dirección, o no hay nada en ella que usted pueda corregir.
put-right = Corregir

locked-lede = Estos datos solo se pueden cambiar pidiéndolo. Desbloquee uno, y la persona podrá volver a cambiarlo por su cuenta.
locked-none = No hay nada bloqueado.
locked-none-note = Lo que usted puede desbloquear aparece aquí cuando se bloquea.
unlock-title = ¿Desbloquear este dato?
unlock-note = La persona podrá volver a cambiarlo por su cuenta, y se le avisa por correo electrónico.
unlocked-already = Ya estaba desbloqueado.
locked-again = Sigue bloqueado: se desbloqueó y se volvió a bloquear después de que se abriera esta página. Para desbloquearlo de todos modos, elija otra vez «{ $action }».
