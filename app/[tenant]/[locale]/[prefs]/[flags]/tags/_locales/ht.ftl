# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = Manm depi { $month }
scan-this = Eskane kòd la, oswa ale sou

## Whom to make them for

lede = Fè yo pou manm yo, sou kat oswa sou papye. Kòd ki dèyè a mennen sou paj yo.
whose = Badj pou ki moun?
look-for = Yon pati nan non an
find = Chèche moun
wanting = San badj, oswa ak youn ki pa ajou
found = { $count ->
   *[other] { $count } moun jwenn
}
found-so-far = { $count ->
   *[other] { $count } moun jwenn jiska kounye a
}
found-none-yet = Pèsonn jiska kounye a, men gen lòt moun ki rete pou gade.
wanting-none = Kounye a, pèsonn pa bezwen yon nouvo badj.
found-none = Pèsonn ki rele konsa pa jwenn.
members-unknown = Pèsonn pa parèt, paske nou pa t ka konnen ki moun ki manm. Eseye ankò pita.
not-here = Gen yon moun ki manke? Badj la se pou manm ki an règ epi ki gen yon non itilizatè.
comma = { ", " }
unnamed = { $count ->
   *[other] { $count } moun ki pa gen non yo parèt
}
name-checked = Non an tcheke
name-unchecked = Non an pa tcheke
name-locked = Bloke
tag-made = Badj fèt { DATETIME($made, dateStyle: "medium") }
tag-outdated = Badj la pa ajou
color-blue = Badj ble
color-green = Badj vèt
color-yellow = Badj jòn
color-orange = Badj zoranj
color-red = Badj wouj
color-purple = Badj vyolèt
unchecked-note = Ou ka fè yon badj ak yon non pèsonn pa tcheke. Asire w moun konnen li sou non sa a.
show-more = Montre plis
picked = { $count } chwazi
clear-picks = Retire tout
at-most = Ou ka fè badj pou { $most } moun alafwa.
pick-somebody = Chwazi yon moun anvan.

## Where there is nothing to show

unknown-title = Pa ka fè badj kounye a.
unknown-note = Nou pa t ka konnen si ou gen dwa fè yo isit la. Eseye ankò pita.
unknown-members = Nou pa t ka konnen ki moun ki manm. Eseye ankò pita.
unknown-color = Nou pa t ka konnen ki koulè badj yo genyen isit la. Eseye ankò pita.
not-yours = Se yon lòt moun ki fè sa isit la.
unproven = W ap ka fè badj isit la depi pwòp adrès imèl ou verifye.
none-such = Pa gen badj konsa.

## What they are printed on

cards-or-paper = Kat oswa papye
on-what = Sou kisa n ap enprime yo?
on-tray = Kat, nan plato yon enprimant
on-tray-note = Yon PDF ak chak kat kote li ye nan plato a.
on-pictures = Kat, yon lòt jan
on-pictures-note = Yon imaj pou chak bò, pou yon modèl oswa yon pwogram pa w.
on-fold = Papye, pou pliye
on-fold-note = De bò yo youn bò kote lòt, pou dekoupe.
on-sheets = Papye, enprime sou de bò
on-sheets-note = Devan yo sou yon paj, dèyè yo sou paj ki vin apre a.
tray = Plato
tray-without-m = { $tray }, san “Disc Tray M”
tray-second = { $tray }, dezyèm dispozisyon
tray-own = Yon plato pa nou
tray-unmeasured = Mezire plato sa a anvan.
set-up-tray = Regle plato sa a
size = Gwosè
size-card = Kat, 86 pa 54 mm
size-neck = Pou mete nan kou, 86 pa 120 mm
say-since = Di depi kilè moun nan manm
make-tags = Fè badj yo
making = Ap fèt…
no-tag-made = Okenn badj pa fèt.
not-possible = Moun sa yo pa ka gen badj kounye a:
changed-since = Moun sa yo sèvi ak yon lòt non kounye a, oswa yo gen yon lòt non itilizatè:
leave-out = Kite yo deyò

## Tags that were made

made-before = Sa ki fèt deja
made-on = Fèt { DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = { $name } te fè yo, { DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = Ap desine…
not-drawn = Fichye a pa t ka fèt.
step-open = Telechaje PDF la, epi louvri li nan yon pwogram pou PDF. Pa enprime li nan yon navigatè, paske li ka chanje gwosè a.
setting-paper = Gwosè papye
setting-feed = Kote papye a soti
setting-kind = Kalite papye
setting-under = { $kind }, nan “{ $menu }”
setting-scale = Echèl
setting-pages = Paj
one-by-one = Youn pa youn
setting-borderless = San maj
off = Etenn
canon-hint = Papye sa yo pa parèt? Se ka Wi-Fi enprimant lan ki lakòz. Konekte li ak yon kab.
step-output-tray = Pouse bak soti enprimant lan antre.
step-door-closed = Kite pòt plato a fèmen.
step-open-slot = Louvri fant pou plato a.
step-wait = Tann tèt enpresyon an pa bouje ankò.
step-wait-long = Tann tèt enpresyon an pa bouje ditou. Sa ka pran yon demi minit, epi yon plato ki antre pandan l ap bouje ka kraze li.
step-insert = Antre plato a jis kote li rive san fòse.
step-insert-straight = Antre plato a dwat, ak flèch sou de bò yo aliyen.
step-when-asked = Lè enprimant lan mande plato a, antre li.
step-when-screen-asks = Lè ekran enprimant lan mande plato a, antre li jis kote li rive san fòse. Apre sa, chwazi “OK” sou ekran an.
step-yellow-light = Lè limyè jòn nan ap flache, peze gwo bouton ki anba bouton limen an.

## Printing from a page

open-print-page = Louvri paj pou enprime a
print-now = Enprime
print-by-menu = Pou enprime paj sa a, chwazi “Enprime” nan meni navigatè w la.
print-tray = PDF la pi egzak: yon navigatè ka chanje gwosè a, oswa chwazi yon lòt papye. Si w enprime paj sa a, chwazi 100%, san maj, ak papye { $width } pa { $height }.
print-signed-out = Konekte isit la anvan, epi louvri paj sa a ankò.
print-without = San JavaScript, gen yon paj pou enprime.
