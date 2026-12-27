# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = Mitglied seit { $month }
scan-this = Code scannen oder öffnen:

## Whom to make them for

lede = Erstellen Sie sie für Mitglieder, auf Karten oder auf Papier. Der Code auf der Rückseite führt zu ihrer Seite.
whose = Für wen?
look-for = Teil des Namens
find = Suchen
wanting = Ohne Namensschild oder mit einem, das veraltet ist
found = { $count ->
    [one] { $count } Person gefunden
   *[other] { $count } Personen gefunden
}
found-so-far = { $count ->
    [one] Bisher { $count } Person gefunden
   *[other] Bisher { $count } Personen gefunden
}
found-none-yet = Bisher niemand gefunden, aber es sind noch nicht alle durchgesehen.
wanting-none = Gerade braucht niemand ein neues Namensschild.
found-none = Niemand mit diesem Namen gefunden.
members-unknown = Hier steht niemand, weil wir nicht feststellen konnten, wer Mitglied ist. Versuchen Sie es später noch einmal.
not-here = Fehlt jemand? Ein Namensschild ist für ordentliche Mitglieder, die einen Benutzernamen haben.
comma = { ", " }
unnamed = { $count ->
    [one] { $count } Person, deren Name nicht gezeigt wird
   *[other] { $count } Personen, deren Namen nicht gezeigt werden
}
name-checked = Name geprüft
name-unchecked = Name nicht geprüft
name-locked = Gesperrt
tag-made = Namensschild vom { DATETIME($made, dateStyle: "medium") }
tag-outdated = Namensschild veraltet
color-blue = Blaues Namensschild
color-green = Grünes Namensschild
color-yellow = Gelbes Namensschild
color-orange = Orangefarbenes Namensschild
color-red = Rotes Namensschild
color-purple = Violettes Namensschild
unchecked-note = Ein Namensschild kann auch einen Namen tragen, den niemand geprüft hat. Achten Sie darauf, dass man die Person so kennt.
show-more = Mehr anzeigen
picked = { $count } ausgewählt
clear-picks = Auswahl aufheben
at-most = Sie können Namensschilder für { $most } Personen auf einmal erstellen.
pick-somebody = Wählen Sie zuerst jemanden aus.

## Where there is nothing to show

unknown-title = Namensschilder lassen sich gerade nicht erstellen.
unknown-note = Wir konnten nicht feststellen, ob Sie das hier dürfen. Versuchen Sie es später noch einmal.
unknown-members = Wir konnten nicht feststellen, wer Mitglied ist. Versuchen Sie es später noch einmal.
unknown-color = Wir konnten nicht feststellen, welche Farbe Namensschilder hier haben. Versuchen Sie es später noch einmal.
not-yours = Das macht hier jemand anderes.
unproven = Sie können hier Namensschilder erstellen, sobald Ihre eigene E-Mail-Adresse bestätigt ist.
none-such = Diese Namensschilder gibt es nicht.

## What they are printed on

cards-or-paper = Karten oder Papier
on-what = Worauf werden sie gedruckt?
on-tray = Karten, im Einschub eines Druckers
on-tray-note = Ein PDF mit jeder Karte an ihrem Platz im Einschub.
on-pictures = Karten, auf andere Weise
on-pictures-note = Ein Bild jeder Seite, für eine Vorlage oder ein eigenes Programm.
on-fold = Papier, zum Falten
on-fold-note = Beide Seiten nebeneinander, zum Ausschneiden.
on-sheets = Papier, beidseitig bedruckt
on-sheets-note = Vorderseiten auf einer Seite, Rückseiten auf der nächsten.
tray = Einschub
tray-without-m = { $tray }, ohne „Disc Tray M“
tray-second = { $tray }, zweite Anordnung
tray-own = Ein eigener Einschub
tray-unmeasured = Messen Sie diesen Einschub zuerst aus.
set-up-tray = Einschub einrichten
size = Größe
size-card = Karte, 86 × 54 mm
size-neck = Zum Umhängen, 86 × 120 mm
say-since = Angeben, seit wann jemand Mitglied ist
make-tags = Erstellen
making = Wird erstellt …
no-tag-made = Es wurde kein Namensschild erstellt.
not-possible = Diese Personen können jetzt kein Namensschild haben:
changed-since = Diese Personen haben jetzt einen anderen Namen oder Benutzernamen:
leave-out = Weglassen

## Tags that were made

made-before = Schon erstellt
made-on = Erstellt am { DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = Erstellt von { $name }, { DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = Wird gezeichnet …
not-drawn = Die Datei konnte nicht erstellt werden.
step-open = Laden Sie das PDF herunter und öffnen Sie es in einem PDF-Programm. Drucken Sie es nicht aus einem Browser, der die Größe ändern könnte.
setting-paper = Papierformat
setting-feed = Papierquelle
setting-kind = Papiertyp
setting-under = { $kind }, unter „{ $menu }“
setting-scale = Skalierung
setting-pages = Seiten
one-by-one = Eine nach der anderen
setting-borderless = Randlos
off = Aus
canon-hint = Werden diese Papiere nicht angeboten? Das kann am WLAN des Druckers liegen. Schließen Sie ihn mit einem Kabel an.
step-output-tray = Schieben Sie das Ausgabefach des Druckers ein.
step-door-closed = Lassen Sie die Klappe für den Einschub geschlossen.
step-open-slot = Öffnen Sie den Schlitz für den Einschub.
step-wait = Warten Sie, bis der Druckkopf stillsteht.
step-wait-long = Warten Sie, bis der Druckkopf ganz stillsteht. Das kann eine halbe Minute dauern. Ein Einschub, der vorher hineinkommt, kann ihn beschädigen.
step-insert = Schieben Sie den Einschub so weit hinein, wie es ohne Kraft geht.
step-insert-straight = Schieben Sie den Einschub gerade hinein, sodass die Pfeile auf beiden Seiten auf einer Linie liegen.
step-when-asked = Schieben Sie den Einschub hinein, wenn der Drucker danach fragt.
step-when-screen-asks = Wenn der Drucker auf seinem Bildschirm nach dem Einschub fragt, schieben Sie ihn so weit hinein, wie es ohne Kraft geht. Wählen Sie dann dort „OK“.
step-yellow-light = Wenn das gelbe Licht blinkt, drücken Sie die große Taste unter dem Netzschalter.

## Printing from a page

open-print-page = Druckseite öffnen
print-now = Drucken
print-by-menu = Um diese Seite zu drucken, wählen Sie „Drucken“ im Menü Ihres Browsers.
print-tray = Das PDF ist genauer: Ein Browser kann die Größe ändern oder ein anderes Papier wählen. Wenn Sie diese Seite drucken, wählen Sie 100 %, keine Ränder und Papier von { $width } × { $height }.
print-signed-out = Melden Sie sich hier zuerst an und öffnen Sie diese Seite dann noch einmal.
print-without = Ohne JavaScript gibt es eine Seite zum Drucken.
