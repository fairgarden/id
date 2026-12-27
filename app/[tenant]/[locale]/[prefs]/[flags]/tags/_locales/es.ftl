# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = Miembro desde { $month }
scan-this = Escanee el código o vaya a

## Whom to make them for

lede = Hágalas para los miembros, en tarjetas o en papel. El código del reverso lleva a su página.
whose = ¿Para quién?
look-for = Parte del nombre
find = Buscar personas
wanting = Sin credencial, o con una que ya no está al día
found = { $count ->
    [one] { $count } persona encontrada
   *[other] { $count } personas encontradas
}
found-so-far = { $count ->
    [one] { $count } persona encontrada hasta ahora
   *[other] { $count } personas encontradas hasta ahora
}
found-none-yet = Nadie encontrado hasta ahora, pero quedan más por mirar.
wanting-none = Ahora nadie necesita una credencial nueva.
found-none = No se encontró a nadie con ese nombre.
members-unknown = No se muestra a nadie, porque no pudimos saber quién es miembro. Inténtelo de nuevo en un rato.
not-here = ¿Falta alguien? Las credenciales son para miembros que están al día y tienen un nombre de usuario.
comma = { ", " }
unnamed = { $count ->
    [one] { $count } persona cuyo nombre no se muestra
   *[other] { $count } personas cuyos nombres no se muestran
}
name-checked = Nombre comprobado
name-unchecked = Nombre sin comprobar
name-locked = Bloqueado
tag-made = Credencial hecha el { DATETIME($made, dateStyle: "medium") }
tag-outdated = Credencial desactualizada
color-blue = Credencial azul
color-green = Credencial verde
color-yellow = Credencial amarilla
color-orange = Credencial naranja
color-red = Credencial roja
color-purple = Credencial morada
unchecked-note = Se puede hacer una credencial con un nombre que nadie ha comprobado. Asegúrese de que la gente conoce a la persona por ese nombre.
show-more = Mostrar más
picked = Personas elegidas: { $count }
clear-picks = Quitar todas
at-most = Puede hacer credenciales para { $most } personas a la vez.
pick-somebody = Elija primero a alguien.

## Where there is nothing to show

unknown-title = Ahora no se pueden hacer credenciales.
unknown-note = No pudimos saber si usted puede hacerlas aquí. Inténtelo de nuevo en un rato.
unknown-members = No pudimos saber quién es miembro. Inténtelo de nuevo en un rato.
unknown-color = No pudimos saber de qué color son las credenciales aquí. Inténtelo de nuevo en un rato.
not-yours = Esto le corresponde a otra persona aquí.
unproven = Podrá hacer credenciales aquí cuando haya verificado su propia dirección de correo electrónico.
none-such = No existen esas credenciales.

## What they are printed on

cards-or-paper = Tarjetas o papel
on-what = ¿En qué se imprimen?
on-tray = Tarjetas, en la bandeja de una impresora
on-tray-note = Un PDF con cada tarjeta en su lugar de la bandeja.
on-pictures = Tarjetas, de otra manera
on-pictures-note = Una imagen de cada cara, para una plantilla o un programa propio.
on-fold = Papel, para doblar
on-fold-note = Las dos caras juntas, para recortar.
on-sheets = Papel, impreso por las dos caras
on-sheets-note = Los anversos en una página y sus reversos en la siguiente.
tray = Bandeja
tray-without-m = { $tray }, sin «Disc Tray M»
tray-second = { $tray }, segunda disposición
tray-own = Una bandeja propia
tray-unmeasured = Mida primero esta bandeja.
set-up-tray = Preparar esta bandeja
size = Tamaño
size-card = Tarjeta, 86 por 54 mm
size-neck = Para colgar del cuello, 86 por 120 mm
say-since = Indicar desde cuándo es miembro
make-tags = Hacer credenciales
making = Haciendo…
no-tag-made = No se hizo ninguna credencial.
not-possible = Estas personas no pueden tener una credencial ahora:
changed-since = Estas personas usan ahora otro nombre, o tienen otro nombre de usuario:
leave-out = Dejarlas fuera

## Tags that were made

made-before = Hechas antes
made-on = Hechas el { DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = Hechas por { $name }, { DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = Dibujando…
not-drawn = No se pudo hacer el archivo.
step-open = Descargue el PDF y ábralo en un programa para PDF. No lo imprima desde un navegador, que puede cambiar el tamaño.
setting-paper = Tamaño de papel
setting-feed = Origen del papel
setting-kind = Tipo de papel
setting-under = { $kind }, en «{ $menu }»
setting-scale = Escala
setting-pages = Páginas
one-by-one = De una en una
setting-borderless = Sin bordes
off = Desactivado
canon-hint = ¿No aparecen estos papeles? El motivo puede ser el wifi de la impresora. Conéctela con un cable.
step-output-tray = Meta la bandeja de salida de la impresora.
step-door-closed = Deje cerrada la puerta de la bandeja.
step-open-slot = Abra la ranura para la bandeja.
step-wait = Espere hasta que el cabezal de impresión esté quieto.
step-wait-long = Espere hasta que el cabezal de impresión esté del todo quieto. Puede tardar medio minuto, y una bandeja que entra mientras se mueve puede romperlo.
step-insert = Meta la bandeja hasta donde llegue sin forzarla.
step-insert-straight = Meta la bandeja recta, con las flechas de ambos lados alineadas.
step-when-asked = Cuando la impresora pida la bandeja, métala.
step-when-screen-asks = Cuando la pantalla de la impresora pida la bandeja, métala hasta donde llegue sin forzarla. Después elija «OK» allí.
step-yellow-light = Cuando parpadee la luz amarilla, pulse el botón grande que está bajo el de encendido.

## Printing from a page

open-print-page = Abrir página para imprimir
print-now = Imprimir
print-by-menu = Para imprimir esta página, elija «Imprimir» en el menú de su navegador.
print-tray = El PDF es más exacto: un navegador puede cambiar el tamaño o elegir otro papel. Si imprime esta página, elija 100 %, sin márgenes y papel de { $width } por { $height }.
print-signed-out = Primero inicie sesión aquí, y después abra esta página de nuevo.
print-without = Sin JavaScript, hay una página para imprimir.
