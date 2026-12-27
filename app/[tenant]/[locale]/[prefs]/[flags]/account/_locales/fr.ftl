## Their details

legal-name-verified = Votre nom légal a été vérifié. Si vous le changez, il devra être vérifié de nouveau.
shown-preferred = Les autres verront « { $name } », et non votre nom légal.
shown-legal = Les autres verront votre nom légal.
shown-when = Un service voit un changement à votre prochaine connexion à ce service.
language-note = La langue dans laquelle nous vous écrivons. Les services avec lesquels vous partagez votre profil peuvent aussi l’utiliser pour vous accueillir.
mailing-address = Adresse postale
residential-address = Adresse du domicile
same-as-mailing = Identique à mon adresse postale
address-verified = Cette adresse a été vérifiée. Si vous la changez, elle devra être vérifiée de nouveau.
street-address = Numéro et rue
locality = Ville ou village
region = État ou région
postal-code = Code postal
country = Pays
save-details = Enregistrer les informations
check-this = Vérifiez ceci.
saved = C’est enregistré.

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
