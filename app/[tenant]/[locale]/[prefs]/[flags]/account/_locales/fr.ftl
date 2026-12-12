your-account = Votre compte

## Until they prove their email address

status-warning = Attention
verify-title = Confirmez votre adresse e-mail.
verify-note = Ouvrez le lien envoyé à { $email }. En attendant, nous ne donnons pas votre adresse aux services, et certains peuvent vous demander de la confirmer d’abord.
verify-again = Envoyer le lien à nouveau
verify-sent = Envoyé à { $email }.
verify-failed = L’envoi a échoué.
verify-change = Utiliser une autre adresse
email-address = Adresse e-mail
send-link = Recevoir un lien

## While they have no passkey

passkey-missing-title = Ajoutez une clé d’accès.
passkey-missing-note = Connectez-vous avec votre empreinte digitale, votre visage ou le verrouillage de votre écran, sans attendre un e-mail à chaque fois.

## Their details

your-details = Vos informations
name = Nom
language-note = La langue dans laquelle nous vous écrivons. Les services avec lesquels vous partagez votre profil peuvent aussi l’utiliser pour vous accueillir.
phone-number = Numéro de téléphone
phone-number-note = Avec l’indicatif du pays, par exemple +1 555 010 0000.
mailing-address = Adresse postale
residential-address = Adresse du domicile
same-as-mailing = Identique à mon adresse postale
street-address = Numéro et rue
locality = Ville ou village
region = État ou région
postal-code = Code postal
country = Pays
save-details = Enregistrer les informations
check-this = Vérifiez ceci.
saved = C’est enregistré.

## Passkeys

passkeys = Clés d’accès
passkey-name = Nom de la clé d’accès
save-name = Enregistrer le nom
rename = Renommer
remove = Retirer
passkey-unused = Ajoutée le { DATETIME($added, dateStyle: "medium") }, pas encore utilisée
passkey-used = Ajoutée le { DATETIME($added, dateStyle: "medium") }, utilisée pour la dernière fois le { DATETIME($used, dateStyle: "medium") }
passkey-synced = Synchronisée
passkey-this-device = Sur cet appareil seulement
passkeys-none = Vous n’avez pas encore de clé d’accès. Sans clé, vous vous connectez avec un code envoyé à votre adresse e-mail.
passkeys-unsupported = Ce navigateur ne peut pas créer de clé d’accès.

## Connected services

connected-services = Services connectés
services-none = Vous n’utilisez encore aucun service.
services-declined = { $count ->
    [one] Vous avez refusé de partager une information demandée par ce service.
    [many] Vous avez refusé de partager { $count } d’informations demandées par ce service.
   *[other] Vous avez refusé de partager { $count } informations demandées par ce service.
}
remove-access = Retirer l’accès
services-note = Pour partager une information que vous avez refusée, retirez l’accès du service, puis connectez-vous à nouveau. Vous pouvez aussi attendre que le service vous la redemande.

## What policy decided

decisions = Ce que le règlement a décidé
decisions-none = Aucun service n’a encore fait de demande. Le règlement décide de ce que chacun peut recevoir.
decisions-note = Chaque décision est enregistrée et conservée pour les contrôles.
read-the-policy = Lire le règlement
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Règlement, version { $revision }

## Appearance

appearance = Apparence
theme = Thème
theme-system = Comme cet appareil
theme-light = Clair
theme-dark = Sombre
