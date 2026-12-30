## Their details

shown-preferred = Les autres verront « { $name } », et non votre nom légal.
shown-legal = Les autres verront votre nom légal.
shown-when = Un service voit un changement peu après son enregistrement, ou à votre prochaine connexion à ce service.
language-note = La langue dans laquelle nous vous écrivons. Les services avec lesquels vous partagez votre profil peuvent aussi l’utiliser pour vous accueillir.
mailing-address = Adresse postale
residential-address = Adresse du domicile
same-as-mailing = Identique à mon adresse postale
save-details = Enregistrer les informations
check-this = Vérifiez ceci.
saved = C’est enregistré.
locked-meanwhile = Quelqu’un qui contrôle les informations ici a verrouillé ce que vous avez changé : rien n’a été enregistré. Choisissez « { $action } » à côté : ce que vous avez saisi s’y trouve. Enregistrez ensuite le reste.
changed-meanwhile = Votre compte a changé après l’ouverture de cette page : rien n’a été enregistré. Vous le voyez tel qu’il est maintenant, avec ce que vous avez saisi. Regardez, puis enregistrez à nouveau.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = Rien à vérifier pour l’instant
standing-waiting = En attente de contrôle
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = Verrouillé. Votre changement est en attente.
standing-tag = Verrouillé. Il figure sur votre badge.
standing-legal = Verrouillé. Vous utilisez votre nom légal.
standing-unsaved = Ne sera plus vérifié après l’enregistrement.
# Buttons.
ask-check = Faire vérifier
ask-change = Demander un changement
see-change = Voir le changement
cancel-request = Annuler la demande
see-why = Voir la raison
send-request = Envoyer la demande
# Before they ask: who will see what.
ask-note = { $which ->
    [none] La personne qui contrôle les informations ici verra celle-ci, telle qu’elle est enregistrée.
    [legal] La personne qui contrôle les informations ici verra celle-ci, telle qu’elle est enregistrée, et votre nom légal, « { $name } », car vous n’avez pas de nom préféré.
   *[preferred] La personne qui contrôle les informations ici verra celle-ci, telle qu’elle est enregistrée, et le nom que vous utilisez, « { $name } ».
} Elle ne voit rien d’autre de vous. { $how ->
    [letter] Elle peut vous envoyer une lettre.
   *[show] Elle peut vous demander de lui montrer quelque chose.
}
ask-note-preferred = La personne qui contrôle les informations ici verra ce nom et dira si l’on vous connaît sous ce nom.
change-note = Cette information est verrouillée pour rester telle qu’elle a été contrôlée. Les services reçoivent ce qui s’y trouve maintenant, jusqu’à ce que quelqu’un accepte votre changement ici. Vous pouvez toujours cesser de la partager.
change-note-tag = Le nom qui figure sur votre badge est verrouillé, pour que le badge reste juste. Les services continuent de le recevoir jusqu’à ce que quelqu’un accepte votre changement ici. Vous pouvez toujours cesser de le partager.
change-seen = { $which ->
    [none] La personne qui contrôle les informations ici verra ce qui s’y trouve maintenant et ce que vous demandez.
    [legal] La personne qui contrôle les informations ici verra ce qui s’y trouve maintenant, ce que vous demandez et votre nom légal, « { $name } », car vous n’avez pas de nom préféré.
   *[preferred] La personne qui contrôle les informations ici verra ce qui s’y trouve maintenant, ce que vous demandez et le nom que vous utilisez, « { $name } ».
}
change-empty = Laissez vide pour demander que ce soit retiré.
request-sent = Demande envoyée.
request-canceled = Demande annulée.
ask-stale = Cela a changé après l’ouverture de la page. Vous le voyez tel qu’il est maintenant, avec ce que vous avez saisi. Regardez, puis envoyez à nouveau.
ask-unlocked = C’est maintenant déverrouillé : vous pouvez le changer vous-même. Fermez ceci : ce que vous avez saisi est sur la page, à enregistrer.

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = Les services peuvent l’utiliser dans l’adresse de votre page et sur un badge. Il est formé à partir du nom que vous utilisez, et change avec lui.
username-unproven = Vous pourrez avoir un nom d’utilisateur une fois votre adresse e-mail vérifiée, en haut de cette page.
username-legal = Cela montrerait votre nom légal à toute personne qui a l’adresse de votre page ou voit votre badge.
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = Quelqu’un utilise déjà ce nom : choisissez ce qui distingue le vôtre.
username-too-many = Vous avez déjà eu beaucoup de noms d’utilisateur. Reprenez un nom que vous utilisiez avant, ou demandez-en un à la personne qui contrôle les informations ici.
username-not-made = Ce nom ne permet pas de former un nom d’utilisateur. Utilisez un autre nom, ou demandez-en un à la personne qui contrôle les informations ici.
username-unavailable = Nous n’avons pas pu retrouver votre nom d’utilisateur. Rouvrez cette page dans un moment.
username-too-many-tries = Vous avez essayé beaucoup de noms que quelqu’un utilise déjà. Vous pourrez réessayer à { DATETIME($at, timeStyle: "short") }.
username-asked = La personne qui contrôle les informations ici vous trouvera un nom d’utilisateur.
tag-made = Un badge a été fait pour vous le { DATETIME($made, dateStyle: "long") }.
# In place of a username.
username-none = Aucun pour le moment
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = Déjà pris
username-not-used = Non utilisé
username-once-saved = Une fois enregistré, s’il est libre
username-once-verified = Une fois l’adresse vérifiée, s’il est libre
username-waiting = En attente d’une réponse
# Buttons.
use-it = L’utiliser
use-another-name = Utiliser un autre nom
get-username = Obtenir un nom d’utilisateur
use-legal-name = Utiliser mon nom légal
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = Quelqu’un utilise déjà ce nom : vous n’avez pas encore de nom d’utilisateur. Voyez « Nom d’utilisateur » sur cette page.
username-legal-now = Avec ce nom, votre nom d’utilisateur montrerait votre nom légal : vous n’en avez pas encore. Voyez « Nom d’utilisateur » sur cette page.
username-none-now = Avec ce nom, vous n’avez pas de nom d’utilisateur. Voyez « Nom d’utilisateur » sur cette page.
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = Votre nom d’utilisateur est « { $username } ».
username-changed = Cela a changé après l’ouverture de la page.
# In the window that those buttons open.
username-would-be = Votre nom d’utilisateur serait « { $username } ».
username-taken-by = Quelqu’un utilise déjà « { $username } » : choisissez ce qui distingue le vôtre.
shows-legal = Cela montre votre nom légal.
shows-legal-note = Toute personne qui a l’adresse de votre page ou voit votre badge peut le lire. Les services avec lesquels vous partagez votre profil le reçoivent, et on ne peut pas revenir en arrière.
# A question, and the ways there are.
ways = Qu’est-ce qui distingue le vôtre ?
way-initial = L’initiale d’un deuxième prénom
way-initial-note = Entre votre prénom et votre nom de famille.
way-last = Plus de lettres de votre nom de famille
way-last-note = Autant que vous voulez.
way-other = Un autre nom par lequel on vous appelle
way-other-note = Un surnom convient si les gens l’utilisent.
way-ask = Demander à la personne qui contrôle les informations ici
way-ask-note = Elle voit le nom que vous utilisez et trouve un nom d’utilisateur proche. Vous recevrez un e-mail.
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = On vous connaîtra sous le nom « { $name } », et votre nom d’utilisateur sera « { $username } ».
username-locked = Votre nom préféré est verrouillé : demandez à la personne qui contrôle les informations ici.
middle-initial = Initiale du deuxième prénom
last-name = Nom de famille, ou une partie
save-preferred-name = Enregistrer le nom
changes-preferred = Cela change votre nom préféré, que les autres voient.
# What is wrong with what they typed there.
initial-missing = Saisissez une lettre.
last-name-missing = Saisissez une partie de votre nom de famille.
other-name-missing = Saisissez un nom par lequel on vous appelle.
username-none-of = Cela ne permet pas de former un nom d’utilisateur. Écrivez chaque mot dans un seul alphabet.
# Variables: as above.
username-same = Cela donne toujours « { $username } ». Ajoutez une lettre ou deux.
username-taken-too = Quelqu’un utilise aussi déjà « { $username } ». Essayez autre chose.

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = Vos fonctions
positions-note = Les services qui vous connaissent comme membre les connaissent aussi.
position-from = Depuis le { DATETIME($from, dateStyle: "long") }.
position-from-until = Depuis le { DATETIME($from, dateStyle: "long") }, jusqu’au { DATETIME($until, dateStyle: "long") }.
position-until = Jusqu’au { DATETIME($until, dateStyle: "long") }.
position-begins = À partir du { DATETIME($from, dateStyle: "long") }.
position-begins-until = À partir du { DATETIME($from, dateStyle: "long") }, jusqu’au { DATETIME($until, dateStyle: "long") }.
position-meeting = Décidé lors de : { $meeting }, { DATETIME($on, dateStyle: "long") }.
position-minutes = Lire le compte rendu
position-by-meetings = Elle change lors d’une réunion.
position-by-hand = Elle change quand la personne qui note les fonctions de votre organisation la modifie.

## What others did to their details

done-lede = Ce que les personnes qui contrôlent les informations ici ont fait aux vôtres. Personne d’autre que vous ne peut voir cette liste.
done-none = Personne n’a encore rien fait à vos informations.
done-none-note = Pour en faire vérifier une, demandez-le à côté d’elle.
done-refused = Le changement que vous avez demandé n’a pas été accepté.
# Of a username they asked for and were not given.
done-no-username = Aucun nom d’utilisateur n’a été donné.

## Passkeys

passkey-name = Nom de la clé d’accès
save-name = Enregistrer le nom
rename = Renommer
remove = Retirer
passkey-unused = Ajoutée le { DATETIME($added, dateStyle: "medium") }, pas encore utilisée
passkey-used = Ajoutée le { DATETIME($added, dateStyle: "medium") }, utilisée pour la dernière fois le { DATETIME($used, dateStyle: "medium") }
passkey-synced = Synchronisée
passkey-this-device = Sur cet appareil seulement
passkeys-none = Vous n’avez pas encore de clé d’accès.
passkeys-none-note = Sans clé, vous vous connectez avec un code envoyé à votre adresse e-mail.
passkeys-unsupported = Ce navigateur ne peut pas créer de clé d’accès.
passkey-already = Cet appareil a déjà une clé d’accès pour votre compte.
passkeys-preview = Ceci est un aperçu du site. Une clé d’accès ajoutée ici ne fonctionne qu’ici.
passkeys-elsewhere = Ajoutées ailleurs
passkeys-elsewhere-note = Ces clés ne fonctionnent que sur le site où elles ont été ajoutées, pas ici. Retirez celles que vous ne reconnaissez pas.
remove-passkey-title = Retirer « { $name } » ?
remove-passkey-note = Vous ne pourrez plus vous connecter avec cette clé. Elle peut encore apparaître sur votre appareil ; supprimez-la aussi à cet endroit.
remove-passkey = Retirer la clé
removing = Retrait en cours…
keep-passkey = Garder la clé

## Signing out everywhere, under the passkeys

sign-out-everywhere = Se déconnecter partout
sign-out-everywhere-note = La session de ce compte sera fermée sur tous vos appareils. Il est demandé à chaque service de fermer aussi la vôtre. Ce que vous partagez avec chaque service ne change pas.
sign-out-everywhere-title = Se déconnecter partout ?
sign-out-everywhere-after = Il faudra ensuite vous reconnecter sur chaque appareil et dans chaque service.
sign-out-everywhere-stay = Garder la session de ce compte ouverte sur cet appareil
signing-out = Déconnexion en cours…
signed-out-elsewhere = Votre session est fermée partout ailleurs. Il est demandé à chaque service de la fermer aussi.

## Connected services

services-declined = { $count ->
    [one] Vous avez refusé de partager une information demandée par ce service.
    [many] Vous avez refusé de partager { $count } d’informations demandées par ce service.
   *[other] Vous avez refusé de partager { $count } informations demandées par ce service.
}
remove-access = Retirer l’accès
remove-access-title = Retirer l’accès de { $client } ?
remove-access-note = Ce service ne recevra plus rien de votre compte. À votre prochaine connexion, il devra vous le redemander.
remove-access-note-name = Ce service ne recevra plus rien de votre compte. À votre prochaine connexion, il devra vous le redemander. Votre nom reste sur ce que vous y avez fait.
keep-access = Garder l’accès
services-note = Pour partager une information que vous avez refusée, retirez l’accès du service, puis connectez-vous à nouveau. Vous pouvez aussi attendre que le service vous la redemande. Ce qu’un service montre aux autres se choisit depuis ce service.
written-to = Ce qui vous a été envoyé
written-note = Un service peut vous faire envoyer quelque chose. Il ne connaît pas votre adresse : seul le service qui fait la livraison la reçoit.
written-email = Par e-mail, la dernière fois le { DATETIME($at, dateStyle: "long") }
written-mail = À votre adresse postale, la dernière fois le { DATETIME($at, dateStyle: "long") }
written-in-person = À l’adresse de votre domicile, la dernière fois le { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = Aucun service n’a encore fait de demande.
decisions-none-note = Le règlement décide de ce que chacun peut recevoir.
decisions-note = Chaque décision sur ce qui est autorisé est enregistrée et conservée pour les contrôles.
read-the-policy = Lire le règlement
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Règlement, version { $revision }
