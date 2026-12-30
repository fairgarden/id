# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = Vous

## The page of one position

trail = Où se trouve cette page
trail-more = Autres niveaux
holders = Qui l’occupe
elected-elsewhere = C’est une fonction élective : elle change lors d’une réunion, et pas ici.
gone = Les documents de votre organisation n’ont plus cette fonction.
gone-end = Si quelqu’un l’occupe encore, vous pouvez y mettre fin ici.
not-yours = Quelqu’un d’autre note qui occupe cette fonction.
at-meeting = { $meeting }, { DATETIME($on, dateStyle: "long") }.
minutes = Lire le compte rendu
decided-since = Quelqu’un a aussi été élu à cette fonction : { $meeting }, { DATETIME($on, dateStyle: "long") }.
end = Mettre fin…
waits = Cette personne aura la fonction dès qu’elle créera un compte avec cette adresse.
stop-waiting = Reprendre…

## Giving it to somebody

give = Attribuer cette fonction
give-more = L’attribuer à quelqu’un d’autre
seats-taken = { $seats ->
    [one] Il n’y a qu’un siège : la personne que vous choisissez remplace donc celle qui l’occupe.
   *[other] Les { $seats } sièges sont occupés : la personne que vous choisissez remplace donc l’une de celles qui les occupent.
}
member = Membre
member-note = Une partie du nom sous lequel on connaît la personne, ou son nom d’utilisateur.
find = Rechercher des membres
find-again = Rechercher quelqu’un d’autre
found = { $count ->
    [one] { $count } personne trouvée
   *[other] { $count } personnes trouvées
}
found-more = Il y en a d’autres. Écrivez une plus grande partie du nom pour les trouver.
found-none = Personne de ce nom n’a été trouvé. Seul un membre en règle peut recevoir une fonction.
choose = Choisir
give-to = { $position } : { $person }
place = Qui l’occupe actuellement
in-place = À la place de { $person }, dont le mandat est terminé
in-place-to-come = À la place de { $person }, dont le mandat n’a pas commencé
as-well = En plus de { $person }
as-well-all = En plus de toutes les personnes qui l’occupent
first-day = Premier jour
first-day-note = Laissez vide pour aujourd’hui.
first-day-note-place = Si quelqu’un est remplacé, cette personne garde la fonction jusque-là.
term-ends = Fin du mandat
term-ends-note = Laissez vide si aucun jour n’est fixé. La fonction continue après ce jour, jusqu’à ce qu’on y mette fin ici.
term-said = { $years ->
    [one] Vos documents disent un an.
   *[other] Vos documents disent { $years } ans.
}
give-now = Attribuer la fonction

## The question before something ends

end-trail = Fin
end-title = { $person } n’occupe plus cette fonction : { $position } ?
end-lede = Elle prend fin aujourd’hui. Il reste noté que cette personne l’a occupée, et jusqu’à quand.
end-own = C’est votre propre fonction. Après cela, vous ne pourrez peut-être plus noter qui occupe quoi.
end-how = Comment a-t-elle pris fin ?
end-term-over = Le mandat est terminé
end-resigned = Par une démission
end-removed = Par une révocation
keep = Revenir sans y mettre fin
stop-title = { $position } : reprendre la fonction à { $email } ?
stop-lede = La personne qui créera un compte avec cette adresse n’aura pas la fonction.
stop-now = Reprendre
stop-keep = Revenir sans la reprendre
withdraw-title = { $position } : reprendre la fonction à { $person } ?
withdraw-lede = Cette personne devait l’occuper à partir du { DATETIME($from, dateStyle: "long") } et ne l’occupera pas. Il reste noté qu’elle lui a été attribuée.

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = Historique
history-none = Rien n’est encore noté.
was-elected = Élection de { $person }
was-filled = Fonction confiée à { $person } lors d’une réunion
was-given = Fonction attribuée à { $person }
was-founding = { $person } l’occupait au début de cet historique
was-over = Fin du mandat de { $person }
was-resigned = Démission de { $person }
was-removed = Révocation de { $person }
was-never = { $person } n’a jamais commencé
taken-back = Cela n’a jamais eu lieu : le compte rendu a été corrigé.
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = Depuis avant le début de cet historique
written-by = Noté par { $name }, { DATETIME($at, dateStyle: "medium") }
written = Noté le { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = La fonction est attribuée.
told-given-later = C’est noté. Cette personne a la fonction à partir de son premier jour.
told-handed = La fonction est transmise, et les deux mandats sont notés.
told-handed-later = C’est noté. La fonction est transmise ce premier jour, et rien ne change d’ici là.
told-ended = Elle a pris fin, et c’est noté.
told-withdrawn = La fonction est reprise. Cette personne ne commencera pas.
told-stopped = Elle est reprise. Créer un compte avec cette adresse ne la donne plus à personne.
nothing-changed = Rien n’a été modifié.
why-changed = Quelqu’un d’autre l’a modifiée pendant que la page était ouverte. Voici où elle en est.
why-elected = C’est une fonction élective : elle change lors d’une réunion.
why-holds = Cette personne occupe déjà la fonction. Pour un nouveau mandat, attribuez-la à la place de l’actuel.
why-seats = Tous les sièges sont occupés ce jour-là.
why-not-member = Seul un membre en règle peut recevoir une fonction, ce que cette personne n’est pas en ce moment.
why-not-themselves = Vous ne pouvez pas vous attribuer cette fonction : la personne qui l’a tient cette liste à partir de ce moment. Choisissez un autre membre.
why-over = Elle avait déjà pris fin.
why-last = Après cela, plus personne ne pourrait noter qui occupe quelle fonction. Attribuez d’abord à quelqu’un d’autre une fonction qui le permet.
why-until = La fin du mandat est avant le premier jour.
why-before = Le premier jour est avant celui de la personne qui occupe la fonction jusque-là.
why-too-long = Le nom de la fonction est trop long. Il peut avoir { $most } lettres au plus.
why-another = Une autre fonction porte déjà ce nom.
why-several = Plusieurs fonctions portent ce nom. Choisissez la bonne dans la liste des fonctions.
all-positions = Toutes les fonctions
why-missing = Quelque chose est resté vide ou n’est pas une date. Réessayez.
why-refused = Quelqu’un d’autre s’occupe de noter cela.
why-documents = Les documents de votre organisation ne sont pas encore arrivés du service qui les conserve. Réessayez dans un moment.
why-signed-out = Votre session était fermée. Connectez-vous, puis réessayez.
