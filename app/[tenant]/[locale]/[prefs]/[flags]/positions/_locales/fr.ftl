# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = Qui occupe chaque fonction. Les autres services de votre organisation se fient à cette liste.
by-hand = Vous tenez cette liste à la main.
by-hand-until = Dès qu’une élection aura lieu dans Meetings, les fonctions électives ne changeront plus que là.
by-meetings = Les fonctions électives changent lors d’une réunion. Vous tenez le reste de cette liste à la main.
meetings-link = Aller à Meetings
may-until = Vous pouvez encore modifier les fonctions jusqu’au { DATETIME($on, dateStyle: "long") }, quand { $person } commence.
only-give = Les documents de votre organisation confient désormais cette liste à quelqu’un d’autre. Il faut encore quelqu’un pour : { $positions }. Vous teniez la liste jusqu’ici, vous pouvez donc confier cela à un autre membre. C’est tout ce que vous pouvez modifier ici, et seulement jusqu’à ce que cette personne commence.
usual = Les documents de votre organisation ne disent pas quelles fonctions existent. Voici donc les plus courantes.
officers = Bureau
board = Conseil d’administration
executive = Comité exécutif
others = Autres fonctions
row-give = Attribuer cette fonction
row-change = Modifier
row-see = Voir

## About one position

vacant = Personne n’occupe cette fonction.
held = { $person }
held-from = { $person }, depuis le { DATETIME($from, dateStyle: "medium") }
held-until = { $person }, jusqu’au { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }, depuis le { DATETIME($from, dateStyle: "medium") }, jusqu’au { DATETIME($until, dateStyle: "medium") }
held-begins = { $person }, à partir du { DATETIME($from, dateStyle: "medium") }
held-begins-until = { $person }, à partir du { DATETIME($from, dateStyle: "medium") }, jusqu’au { DATETIME($until, dateStyle: "medium") }
from = Depuis le { DATETIME($from, dateStyle: "long") }
from-until = Depuis le { DATETIME($from, dateStyle: "long") }, jusqu’au { DATETIME($until, dateStyle: "long") }
until = Jusqu’au { DATETIME($until, dateStyle: "long") }
begins = À partir du { DATETIME($from, dateStyle: "long") }
begins-until = À partir du { DATETIME($from, dateStyle: "long") }, jusqu’au { DATETIME($until, dateStyle: "long") }
from-unknown = On ne sait pas depuis quand.
somebody = Quelqu’un dont le nom n’est pas connu ici
waiting-count = { $count ->
    [one] { $count } personne doit encore créer son compte
   *[other] { $count } personnes doivent encore créer leur compte
}
elected = Par élection
gone = Ne figure plus dans vos documents
term = { $years ->
    [one] { $years } an à la fois
   *[other] { $years } ans à la fois
}
seats = { $seats ->
    [one] { $seats } siège
   *[other] { $seats } sièges
}

## One that is not listed

another = Une autre fonction
another-note = Pour une fonction qui n’est pas dans la liste. Une organisation peut avoir toutes celles qu’elle veut, par exemple pour la cabane à outils.
another-name = Son nom
another-open = Continuer

## Nothing to see

not-yours-title = Quelqu’un d’autre note les fonctions
not-yours-note = Vos propres fonctions sont avec vos informations. Les documents de votre organisation décident qui peut noter les fonctions.
prove-first = Vous devez confirmer votre adresse e-mail avant de pouvoir voir ou changer qui occupe quelle fonction. C’est seulement ensuite que nous saurons si vous en avez le droit.
none-such = Cette fonction n’existe pas.
unknown-title = Nous n’avons pas pu savoir ce que vous pouvez modifier
unknown-note = Un service nécessaire pour cela n’a pas répondu. Réessayez dans un moment.
