# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = Membro da { $month }
scan-this = Scansioni il codice o vada a

## Whom to make them for

lede = Li faccia per i membri, su tessere o su carta. Il codice sul retro porta alla loro pagina.
whose = Per chi?
look-for = Parte del nome
find = Cerca persone
wanting = Senza cartellino, o con uno non più aggiornato
found = { $count ->
    [one] { $count } persona trovata
   *[other] { $count } persone trovate
}
found-so-far = { $count ->
    [one] Finora { $count } persona trovata
   *[other] Finora { $count } persone trovate
}
found-none-yet = Finora nessuno, ma non sono ancora stati guardati tutti.
wanting-none = Al momento nessuno ha bisogno di un cartellino nuovo.
found-none = Nessuno trovato con questo nome.
members-unknown = Non è mostrato nessuno, perché non siamo riusciti a sapere chi è membro. Riprovi tra un po’.
not-here = Manca qualcuno? Un cartellino è per i membri in regola che hanno un nome utente.
comma = { ", " }
unnamed = { $count ->
    [one] { $count } persona il cui nome non è mostrato
   *[other] { $count } persone i cui nomi non sono mostrati
}
name-checked = Nome controllato
name-unchecked = Nome non controllato
name-locked = Bloccato
tag-made = Cartellino fatto il { DATETIME($made, dateStyle: "medium") }
tag-outdated = Cartellino non aggiornato
color-blue = Cartellino blu
color-green = Cartellino verde
color-yellow = Cartellino giallo
color-orange = Cartellino arancione
color-red = Cartellino rosso
color-purple = Cartellino viola
unchecked-note = Un cartellino può avere un nome che nessuno ha controllato. Si assicuri che la persona sia conosciuta così.
show-more = Mostra altri
picked = Persone scelte: { $count }
clear-picks = Togli tutte
at-most = Può fare cartellini per { $most } persone alla volta.
pick-somebody = Scelga prima qualcuno.

## Where there is nothing to show

unknown-title = Adesso non è possibile fare cartellini.
unknown-note = Non siamo riusciti a sapere se lei può farli qui. Riprovi tra un po’.
unknown-members = Non siamo riusciti a sapere chi è membro. Riprovi tra un po’.
unknown-color = Non siamo riusciti a sapere di che colore sono i cartellini qui. Riprovi tra un po’.
not-yours = Questo spetta a qualcun altro qui.
unproven = Potrà fare cartellini qui quando il suo indirizzo email sarà verificato.
none-such = Questi cartellini non esistono.

## What they are printed on

cards-or-paper = Tessere o carta
on-what = Su che cosa si stampano?
on-tray = Tessere, nel vassoio di una stampante
on-tray-note = Un PDF con ogni tessera al suo posto nel vassoio.
on-pictures = Tessere, in un altro modo
on-pictures-note = Un’immagine di ogni lato, per un modello o un programma proprio.
on-fold = Carta, da piegare
on-fold-note = I due lati uno accanto all’altro, da ritagliare.
on-sheets = Carta, stampata sui due lati
on-sheets-note = I fronti su una pagina e i loro retri sulla successiva.
tray = Vassoio
tray-without-m = { $tray }, senza “Disc Tray M”
tray-second = { $tray }, seconda disposizione
tray-own = Un vassoio nostro
tray-unmeasured = Misuri prima questo vassoio.
set-up-tray = Imposta questo vassoio
size = Dimensioni
size-card = Tessera, 86 × 54 mm
size-neck = Da portare al collo, 86 × 120 mm
say-since = Indica da quando è membro
make-tags = Fai i cartellini
making = In corso…
no-tag-made = Non è stato fatto nessun cartellino.
not-possible = Queste persone non possono avere un cartellino adesso:
changed-since = Queste persone usano ora un altro nome, o hanno un altro nome utente:
leave-out = Escludile

## Tags that were made

made-before = Già fatti
made-on = Fatti il { DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = Fatti da { $name }, { DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = Disegno in corso…
not-drawn = Non è stato possibile creare il file.
step-open = Scarichi il PDF e lo apra in un programma per PDF. Non lo stampi da un browser, che può cambiarne le dimensioni.
setting-paper = Formato carta
setting-feed = Origine carta
setting-kind = Tipo di carta
setting-under = { $kind }, in “{ $menu }”
setting-scale = Scala
setting-pages = Pagine
one-by-one = Una alla volta
setting-borderless = Senza bordi
off = Disattivato
canon-hint = Questi formati non compaiono? Il motivo può essere il Wi-Fi della stampante. La colleghi con un cavo.
step-output-tray = Spinga dentro il vassoio di uscita della stampante.
step-door-closed = Lasci chiuso lo sportello del vassoio.
step-open-slot = Apra la fessura per il vassoio.
step-wait = Aspetti che la testina di stampa sia ferma.
step-wait-long = Aspetti che la testina di stampa sia del tutto ferma. Può volerci mezzo minuto, e un vassoio che entra mentre si muove può romperla.
step-insert = Inserisca il vassoio fin dove arriva senza forzare.
step-insert-straight = Inserisca il vassoio dritto, con le frecce dei due lati allineate.
step-when-asked = Quando la stampante chiede il vassoio, lo inserisca.
step-when-screen-asks = Quando lo schermo della stampante chiede il vassoio, lo inserisca fin dove arriva senza forzare. Poi scelga “OK” sullo schermo.
step-yellow-light = Quando la luce gialla lampeggia, prema il pulsante grande sotto quello di accensione.

## Printing from a page

open-print-page = Apri pagina da stampare
print-now = Stampa
print-by-menu = Per stampare questa pagina, scelga “Stampa” nel menu del browser.
print-tray = Il PDF è più preciso: un browser può cambiare le dimensioni o scegliere un’altra carta. Se stampa questa pagina, scelga 100%, nessun margine e carta da { $width } per { $height }.
print-signed-out = Prima acceda qui, poi apra di nuovo questa pagina.
print-without = Senza JavaScript c’è una pagina da stampare.
