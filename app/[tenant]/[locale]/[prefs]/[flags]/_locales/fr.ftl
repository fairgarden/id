site-description = Connectez-vous à { $name } et choisissez ce que chaque service peut voir.

## Said on more than one page

status-error = Erreur
status-information = Information
load-failed = Le chargement a échoué.
save-failed = L’enregistrement a échoué.
saving = Enregistrement…
optional = (facultatif)
cancel = Annuler
go-to-account = Aller à votre compte
something-went-wrong = Un problème est survenu
error-unreachable = Impossible de joindre le serveur. Vérifiez votre connexion à internet et réessayez.
error-unknown = Un problème est survenu. Réessayez.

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

## The first page

home-title = Un seul compte pour tous les services
home-lede = Connectez-vous aux services de { $name } avec une clé d’accès ou votre adresse e-mail, et décidez de ce que chacun peut voir.
manage-account = Gérer votre compte
home-note = Les services vous envoient ici pour vous connecter. Vous n’avez pas besoin de commencer par cette page.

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
