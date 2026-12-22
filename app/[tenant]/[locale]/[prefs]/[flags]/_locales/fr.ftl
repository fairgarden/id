site-description = Connectez-vous à { $name } et choisissez ce que chaque service peut voir.

## Said on more than one page

status-error = Erreur
status-information = Information
load-failed = Le chargement a échoué.
save-failed = L’enregistrement a échoué.
saving = Enregistrement…
loading = Chargement…
optional = (facultatif)
cancel = Annuler
go-to-account = Aller à votre compte
something-went-wrong = Un problème est survenu
error-unreachable = Impossible de joindre le serveur. Vérifiez votre connexion à internet et réessayez.
error-unknown = Un problème est survenu. Réessayez.

## The bar over every page, and the sidebar beside an account's

skip-to-content = Aller au contenu principal
menu = Menu
close = Fermer
account = Compte
site-home = Accueil de { $name }

theme = Thème
theme-system = Auto
theme-light = Clair
theme-dark = Sombre

notifications = Notifications
status-success = Terminé

your-account = Votre compte
your-services = Vos services
your-details = Vos informations
passkeys = Clés d’accès
privacy = Confidentialité
what-you-share = Ce que vous partagez
decisions = Ce que le règlement a décidé
policy = Politique de confidentialité

## The first page: the services someone has signed in to

your-services-lede = Tous les services que vous utilisez avec ce compte.
services-none = Vous n’utilisez encore aucun service.
services-none-note = Quand un service vous enverra ici pour vous connecter, il apparaîtra sur cette page.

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

## When the API refuses, in a language it does not speak

error-too-many = Trop d’essais. Attendez un peu, puis réessayez.
error-expired = Cela a expiré, ou a déjà été utilisé. Recommencez depuis le début.
error-invalid = Quelque chose n’est pas correct. Vérifiez, puis réessayez.
error-refused = Cela n’a pas marché. Réessayez, ou essayez autrement.
error-conflict = Quelque chose a changé depuis l’ouverture de cette page. Rechargez-la, puis réessayez.

## How to address someone, asked as they set up and kept in their account

language = Langue
gender = Genre
gender-male = Masculin
gender-female = Féminin
gender-other = Autre
gender-unshared = Je préfère ne pas répondre
gender-missing = Choisissez une réponse.
gender-why = Pourquoi nous demandons votre genre
gender-why-note = Dans beaucoup de langues, les mots changent selon le genre de la personne. Votre réponse nous aide à nous adresser à vous correctement. Elle aide aussi les services avec lesquels vous partagez votre profil.
pronouns = Vos pronoms en anglais
pronouns-note = Pour écrire à votre sujet en anglais, par exemple « They already did the chores ». Choisissez une série ou écrivez la vôtre.
pronouns-invalid = Écrivez quatre formes séparées par « / », par exemple they / them / their / themself.
pronouns-show = Afficher les suggestions
pronouns-clear = Effacer
pronouns-none = Absent de notre liste, mais vous pouvez utiliser vos propres pronoms.

## What a service may ask for

scope-openid = Identifiant de votre compte
    .description = Permet au service de vous reconnaître quand vous revenez.
scope-email = Adresse e-mail
    .description = Votre adresse e-mail, une fois que vous l’avez confirmée.
scope-profile = Profil
    .description = Votre nom et la façon de s’adresser à vous : votre langue, votre genre et vos pronoms.
scope-phone = Numéro de téléphone
    .description = Votre numéro de téléphone.
scope-address = Adresse postale
    .description = L’adresse où vous recevez votre courrier.
scope-residential-address = Adresse du domicile
    .description = L’adresse où vous habitez.
scope-offline-access = Garder la connexion
    .description = Le service garde l’accès même quand vous ne l’utilisez pas. Vous pouvez retirer cet accès à tout moment.

## Passkeys, from the account page and from signing in

add-passkey = Ajouter une clé d’accès
adding = Ajout…
add-failed = L’ajout a échoué.

## Signing in to the account itself

sign-in = Se connecter
sign-in-loading = Connexion
sign-in-title = Connectez-vous à votre compte
sign-in-lede = Voyez ce que vous partagez avec chaque service, et gérez vos clés d’accès et vos informations.
sign-in-note = Utilisez une clé d’accès, ou un code envoyé à votre adresse e-mail. C’est votre première visite ? Nous vous créerons un compte.

## An error the provider could not hand back to the service

error-lede = Le service d’où vous venez a demandé quelque chose que nous n’avons pas pu faire.
error-no-detail = Nous n’avons pas plus de détails.

## Signing out

sign-out = Se déconnecter
sign-out-title = Se déconnecter ?
sign-out-lede = Votre session sera fermée sur cet appareil.
sign-out-asked-lede = { $client } a demandé de vous déconnecter. Votre session sera fermée sur cet appareil.
stay-signed-in = { $gender ->
    [female] Rester connectée
    [male] Rester connecté
   *[other] Ne pas me déconnecter
}
signed-out-title = { $gender ->
    [female] Vous êtes déconnectée
    [male] Vous êtes déconnecté
   *[other] Déconnexion réussie
}
signed-out-lede = Votre session est fermée sur cet appareil.
signed-out-of-lede = Sur cet appareil, votre session est fermée pour { $client } et pour ce compte.
sign-in-again = Se reconnecter
