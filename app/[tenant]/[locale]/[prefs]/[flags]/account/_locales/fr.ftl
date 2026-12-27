## Their details

shown-preferred = Les autres verront « { $name } », et non votre nom légal.
shown-legal = Les autres verront votre nom légal.
shown-when = Un service voit un changement à votre prochaine connexion à ce service.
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

## What others did to their details

done-lede = Ce que les personnes qui contrôlent les informations ici ont fait aux vôtres. Personne d’autre que vous ne peut voir cette liste.
done-none = Personne n’a encore rien fait à vos informations.
done-none-note = Pour en faire vérifier une, demandez-le à côté d’elle.
done-refused = Le changement que vous avez demandé n’a pas été accepté.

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
passkeys-preview = Ceci est un aperçu du site. Une clé d’accès ajoutée ici ne fonctionne qu’ici.
passkeys-elsewhere = Ajoutées ailleurs
passkeys-elsewhere-note = Ces clés ne fonctionnent que sur le site où elles ont été ajoutées, pas ici. Retirez celles que vous ne reconnaissez pas.
remove-passkey-title = Retirer « { $name } » ?
remove-passkey-note = Vous ne pourrez plus vous connecter avec cette clé. Elle peut encore apparaître sur votre appareil ; supprimez-la aussi à cet endroit.
remove-passkey = Retirer la clé
removing = Retrait en cours…
keep-passkey = Garder la clé

## Connected services

services-declined = { $count ->
    [one] Vous avez refusé de partager une information demandée par ce service.
    [many] Vous avez refusé de partager { $count } d’informations demandées par ce service.
   *[other] Vous avez refusé de partager { $count } informations demandées par ce service.
}
remove-access = Retirer l’accès
remove-access-title = Retirer l’accès de { $client } ?
remove-access-note = Ce service ne recevra plus rien de votre compte. À votre prochaine connexion, il devra vous le redemander.
keep-access = Garder l’accès
services-note = Pour partager une information que vous avez refusée, retirez l’accès du service, puis connectez-vous à nouveau. Vous pouvez aussi attendre que le service vous la redemande. Ce qu’un service montre aux autres se choisit depuis ce service.

## What policy decided

decisions-none = Aucun service n’a encore fait de demande.
decisions-none-note = Le règlement décide de ce que chacun peut recevoir.
decisions-note = Chaque décision est enregistrée et conservée pour les contrôles.
read-the-policy = Lire le règlement
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Règlement, version { $revision }
