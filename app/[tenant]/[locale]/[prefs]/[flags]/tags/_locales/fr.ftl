# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = Membre depuis { $month }
scan-this = Scannez le code ou allez sur

## Whom to make them for

lede = Faites-les pour les membres, sur des cartes ou sur papier. Le code au dos mène à leur page.
whose = Pour qui ?
look-for = Partie du nom
find = Rechercher
wanting = Sans badge, ou avec un badge qui n’est plus à jour
found = { $count ->
    [one] { $count } personne trouvée
   *[other] { $count } personnes trouvées
}
found-so-far = { $count ->
    [one] { $count } personne trouvée jusqu’ici
   *[other] { $count } personnes trouvées jusqu’ici
}
found-none-yet = Personne jusqu’ici, mais tout n’a pas encore été parcouru.
wanting-none = Personne n’a besoin d’un nouveau badge pour le moment.
found-none = Personne de ce nom n’a été trouvé.
members-unknown = Personne n’est affiché, car nous n’avons pas pu savoir qui est membre. Réessayez dans un moment.
not-here = Il manque quelqu’un ? Un badge est pour les membres en règle qui ont un nom d’utilisateur.
comma = { ", " }
unnamed = { $count ->
    [one] { $count } personne dont le nom n’est pas affiché
   *[other] { $count } personnes dont les noms ne sont pas affichés
}
name-checked = Nom contrôlé
name-unchecked = Nom non contrôlé
name-locked = Verrouillé
tag-made = Badge fait le { DATETIME($made, dateStyle: "medium") }
tag-outdated = Badge plus à jour
color-blue = Badge bleu
color-green = Badge vert
color-yellow = Badge jaune
color-orange = Badge orange
color-red = Badge rouge
color-purple = Badge violet
unchecked-note = Un badge peut porter un nom que personne n’a contrôlé. Assurez-vous que l’on connaît la personne sous ce nom.
show-more = Afficher plus
picked = Sélection : { $count }
clear-picks = Tout retirer
at-most = Vous pouvez faire des badges pour { $most } personnes à la fois.
pick-somebody = Choisissez d’abord quelqu’un.

## Where there is nothing to show

unknown-title = Impossible de faire des badges pour le moment.
unknown-note = Nous n’avons pas pu savoir si vous pouvez en faire ici. Réessayez dans un moment.
unknown-members = Nous n’avons pas pu savoir qui est membre. Réessayez dans un moment.
unknown-color = Nous n’avons pas pu savoir de quelle couleur sont les badges ici. Réessayez dans un moment.
not-yours = Cela revient à quelqu’un d’autre ici.
unproven = Vous pourrez faire des badges ici une fois votre propre adresse e-mail vérifiée.
none-such = Ces badges n’existent pas.

## What they are printed on

cards-or-paper = Cartes ou papier
on-what = Sur quoi sont-ils imprimés ?
on-tray = Des cartes, dans le plateau d’une imprimante
on-tray-note = Un PDF avec chaque carte à sa place dans le plateau.
on-pictures = Des cartes, d’une autre façon
on-pictures-note = Une image de chaque côté, pour un modèle ou un logiciel à vous.
on-fold = Du papier, à plier
on-fold-note = Les deux côtés l’un à côté de l’autre, à découper.
on-sheets = Du papier, imprimé des deux côtés
on-sheets-note = Les rectos sur une page, leurs versos sur la suivante.
tray = Plateau
tray-without-m = { $tray }, sans « Disc Tray M »
tray-second = { $tray }, deuxième disposition
tray-own = Notre propre plateau
tray-unmeasured = Mesurez d’abord ce plateau.
set-up-tray = Régler ce plateau
size = Taille
size-card = Carte, 86 × 54 mm
size-neck = À porter autour du cou, 86 × 120 mm
say-since = Indiquer depuis quand la personne est membre
make-tags = Faire les badges
making = En cours…
no-tag-made = Aucun badge n’a été fait.
not-possible = Ces personnes ne peuvent pas avoir de badge pour le moment :
changed-since = Ces personnes utilisent maintenant un autre nom, ou ont un autre nom d’utilisateur :
leave-out = Les laisser de côté

## Tags that were made

made-before = Déjà faits
made-on = Faits le { DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = Faits par { $name }, { DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = Dessin en cours…
not-drawn = Le fichier n’a pas pu être fait.
step-open = Téléchargez le PDF et ouvrez-le dans un logiciel pour PDF. Ne l’imprimez pas depuis un navigateur, qui peut en changer la taille.
setting-paper = Format du papier
setting-feed = Alimentation
setting-kind = Type de papier
setting-under = { $kind }, dans « { $menu } »
setting-scale = Échelle
setting-pages = Pages
one-by-one = Une à la fois
setting-borderless = Sans marges
off = Désactivé
canon-hint = Ces papiers ne sont pas proposés ? Le Wi-Fi de l’imprimante peut en être la raison. Branchez-la avec un câble.
step-output-tray = Rentrez le bac de sortie de l’imprimante.
step-door-closed = Laissez fermée la trappe du plateau.
step-open-slot = Ouvrez la fente pour le plateau.
step-wait = Attendez que la tête d’impression soit immobile.
step-wait-long = Attendez que la tête d’impression soit tout à fait immobile. Cela peut prendre une demi-minute, et un plateau inséré pendant qu’elle bouge peut la casser.
step-insert = Insérez le plateau aussi loin qu’il va sans forcer.
step-insert-straight = Insérez le plateau bien droit, les flèches des deux côtés alignées.
step-when-asked = Quand l’imprimante demande le plateau, insérez-le.
step-when-screen-asks = Quand l’écran de l’imprimante demande le plateau, insérez-le aussi loin qu’il va sans forcer. Choisissez ensuite « OK » sur l’écran.
step-yellow-light = Quand le voyant jaune clignote, appuyez sur le gros bouton sous le bouton marche/arrêt.

## Printing from a page

open-print-page = Ouvrir la page à imprimer
print-now = Imprimer
print-by-menu = Pour imprimer cette page, choisissez « Imprimer » dans le menu de votre navigateur.
print-tray = Le PDF est plus exact : un navigateur peut changer la taille ou choisir un autre papier. Si vous imprimez cette page, choisissez 100 %, aucune marge et du papier de { $width } sur { $height }.
print-signed-out = Connectez-vous d’abord ici, puis ouvrez à nouveau cette page.
print-without = Sans JavaScript, il y a une page à imprimer.
