# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = Ce que l’on a demandé de contrôler, du plus ancien au plus récent. Vous voyez le contenu d’une information une fois que vous l’ouvrez.
queue-none = Rien n’est en attente.
queue-none-note = Les nouvelles demandes apparaissent ici.
# Variables:
#   $at (Date) - When they asked.
asked-at = Demandé le { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = changement d’une information verrouillée
# In place of the name of somebody who has given none.
nameless = Quelqu’un sans nom
unknown-title = Impossible à contrôler pour le moment.
unknown-note = Nous n’avons pas pu savoir si vous pouvez contrôler des informations ici. Réessayez dans un moment.
not-yours = Cela revient à quelqu’un d’autre ici.
gone = Il n’y a rien à contrôler ici. La demande a peut-être été annulée.
show-more = Afficher plus (encore { $count })

## One detail

request-title = Contrôler une information
answer = Qu’avez-vous constaté ?
answer-right = C’est exact
# Of a change that somebody asks for.
answer-accept = Le changement est exact
answer-wrong = C’est faux, et je sais ce qui est exact
answer-none = Je n’ai pas pu la contrôler
# Of a preferred name, which only the person themselves chooses.
answer-known = On connaît cette personne sous ce nom
answer-other = Il lui faut un autre nom
how = Comment l’avez-vous contrôlée ?
how-letter = Une lettre lui est parvenue, et elle a redit un mot qui s’y trouvait
how-official-mail = Un courrier officiel lui est parvenu à cette adresse
how-document = Un permis de conduire ou une autre pièce d’identité
how-document-address = Un permis de conduire ou une autre pièce d’identité avec cette adresse
how-voided-check = Un chèque annulé
how-payment = Le nom sur un paiement qu’elle a envoyé
how-in-use = On appelle ainsi cette personne ici
how-in-person = Elle me l’a dit en personne
how-other = D’une autre manière
how-other-said = De quelle manière ?
how-other-note = En quelques mots. La personne le lira dans son compte. N’indiquez ni le contenu d’un document ni son numéro.
how-other-missing = Écrivez comment vous l’avez contrôlée.
correction-same = C’est ce qui y est déjà. Si c’est exact, choisissez « { $answer } ».
correction-asked = C’est ce que la personne demande. Si c’est exact, choisissez « { $answer } ».
correction-kept = C’est ce qui y est déjà. Pour le laisser ainsi, choisissez « { $answer } » et écrivez la raison.
reason = Raison
reason-note = La personne la lira dans son compte.
reason-missing = Écrivez la raison.
lock = Verrouiller
lock-note = La personne ne peut plus modifier cette information elle-même. Elle demande un changement, et quelqu’un l’accepte.
save-answer = Enregistrer la réponse
seen-by = La personne verra votre nom, « { $name } », à côté de ce que vous avez fait.
told = C’est enregistré. La personne est prévenue par e-mail.
changed = Cela a changé après que vous l’avez ouvert : rien n’a été enregistré. Vous le voyez tel qu’il est maintenant. Regardez, puis répondez à nouveau. Ce que vous avez saisi est toujours là.
answered-title = Il y a déjà une réponse.
answered-note = Ce que vous avez indiqué ici n’a pas été enregistré.
came-accepted = Le changement a été accepté.
came-refused = Le changement n’a pas été accepté.
came-nothing = Cela n’a pas pu être contrôlé.
were-told = La personne a été prévenue par e-mail. Dans son compte, elle peut lire ceci et qui l’a fait.
# Buttons.
lock-now = Verrouiller
unlock-now = Déverrouiller
make-tag = Faire son badge
too-many-picked = { $count } personnes sont déjà choisies. Imprimez d’abord leurs badges, puis faites celui-ci.

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = Son nom donne « { $username } », qui est déjà pris.
username-none-made = Son nom ne permet pas de former un nom d’utilisateur.
answer-username = Y en a-t-il un que cette personne peut avoir ?
answer-given = Elle peut avoir celui-ci
given-username = Nom d’utilisateur
given-note = Restez proche de son nom. Des lettres et des traits d’union seulement, sans chiffre.
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = Ce sera « { $username } ».
given-missing = Écrivez-le avec des lettres et des traits d’union, dans un seul alphabet et sans chiffre.
given-taken = « { $username } » est déjà pris. Essayez-en un autre.
given-unavailable = Personne ne peut recevoir de nom d’utilisateur pour l’instant. Réessayez dans un moment.

## Putting something right with nobody having asked

person-lede = Pour les personnes qui n’utilisent pas d’ordinateur. Saisissez leur adresse e-mail complète.
open-record = Ouvrir le dossier
person-none = Il n’y a pas de compte avec cette adresse, ou rien que vous puissiez y corriger.
put-right = Corriger

locked-lede = Ces informations ne changent que sur demande. Déverrouillez-en une, et la personne peut à nouveau la modifier elle-même.
locked-none = Rien n’est verrouillé.
locked-none-note = Ce que vous pouvez déverrouiller apparaît ici une fois verrouillé.
unlock-title = Déverrouiller cette information ?
unlock-note = La personne peut à nouveau la modifier elle-même, et en est prévenue par e-mail.
unlocked-already = C’était déjà déverrouillé.
locked-again = C’est toujours verrouillé : l’information a été déverrouillée puis verrouillée à nouveau après l’ouverture de cette page. Pour la déverrouiller quand même, choisissez à nouveau « { $action } ».
