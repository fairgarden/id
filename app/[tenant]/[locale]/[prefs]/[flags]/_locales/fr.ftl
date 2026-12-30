site-description = Connectez-vous à { $name } et choisissez ce que chaque service peut voir.

## Said on more than one page

status-error = Erreur
status-information = Information
load-failed = Le chargement a échoué.
no-scripts-title = Cette page a besoin de JavaScript
no-scripts-note = JavaScript est désactivé dans ce navigateur. Activez-le dans les réglages du navigateur, puis rechargez cette page.
save-failed = L’enregistrement a échoué.
saving = Enregistrement…
sending = Envoi…
loading = Chargement…
optional = (facultatif)
cancel = Annuler
go-to-account = Aller à votre compte
something-went-wrong = Un problème est survenu
error-unreachable = Impossible de joindre le serveur. Vérifiez votre connexion à internet et réessayez.
error-unanswered = Aucune réponse n’est arrivée : on ne sait pas si l’envoi a abouti. Vérifiez votre connexion, puis réessayez.
error-unknown = Un problème est survenu. Réessayez.
try-again = Réessayer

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
home = Accueil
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
error-signed-out = Votre session est fermée. Reconnectez-vous dans un autre onglet, puis revenez ici et réessayez.
sign-in-elsewhere = Ouvrir un autre onglet pour se connecter

## Someone’s two names, asked as they set up and kept in their account

legal-name = Nom légal
legal-name-note = Votre nom tel qu’il figure sur les documents officiels. Un service qui gère de l’argent peut en avoir besoin. Dès que vous ajoutez un nom préféré, votre nom légal reste privé, sauf si vous choisissez de le partager.
legal-name-missing = Entrez votre nom légal.
preferred-name = Nom préféré
preferred-name-note = Le nom par lequel on vous appelle, affiché à la place de votre nom légal. Un surnom convient si les gens l’utilisent. Écrivez au moins un nom en entier : nous vous conseillons votre prénom et l’initiale de votre nom de famille, comme « Camille D. »
name-too-long = Utilisez 200 caractères au maximum.
preferred-name-initials = Écrivez au moins un nom en entier, comme « Camille D. »
preferred-name-dotted = Est-ce qu’on vous appelle par ces lettres ? Si oui, écrivez-les sans points, comme « TJ ». Sinon, écrivez au moins un nom en entier, comme « Camille D. »
preferred-name-letters = Écrivez un nom en lettres, sans emoji, symbole, @, _ ni /.
preferred-name-legal = C’est votre nom légal. Entrez un autre nom, ou laissez ce champ vide.
preferred-name-ask = Est-ce qu’on vous appelle « { $name } » ?
preferred-name-ask-note = Si oui, choisissez de nouveau « { $action } ». Sinon, entrez le nom que les gens utilisent, avec au moins un nom en entier.

## Their phone number, in their account and where they choose to show it

phone-number = Numéro de téléphone
phone-number-note = Avec l’indicatif du pays, par exemple +1 555 010 0000.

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
scope-email-shown = Adresse e-mail visible par d’autres personnes
    .description = Les autres personnes qui utilisent { $client } la verront.
scope-profile = Profil
    .description = Votre nom et la façon de s’adresser à vous : votre langue, votre genre et vos pronoms.
    .with-username = Votre nom, votre nom d’utilisateur et la façon de s’adresser à vous : votre langue, votre genre et vos pronoms.
scope-legal-name = Nom légal
    .description = Votre nom tel qu’il figure sur vos documents officiels.
scope-phone = Numéro de téléphone
    .description = Votre numéro de téléphone.
scope-phone-shown = Numéro de téléphone visible par d’autres personnes
    .description = Les autres personnes qui utilisent { $client } le verront.
scope-address = Adresse postale
    .description = L’adresse où vous recevez votre courrier.
scope-residential-address = Adresse du domicile
    .description = L’adresse où vous habitez.
scope-membership = Adhésion et fonctions
    .description = Votre adhésion, que tient { $source }, et les fonctions que vous occupez.
scope-supplied = Ce que { $source } conserve à votre sujet.
scope-offline-access = Garder la connexion
    .description = Le service garde l’accès même quand vous ne l’utilisez pas. Vous pouvez retirer cet accès à tout moment.

## Details that somebody checked, and the pages for checking them

verified = Vérifié
not-verified = Non vérifié
# Of a username that somebody asked for, as somebody else has the one of their name.
username-given = Un nom d’utilisateur a été donné.
# A button beside their email address, which opens what is left to do.
verify-address = Vérifier l’adresse
# What a detail reads, beside what it would: “Now”, “Change to”.
reads-now = Maintenant
reads-then = À changer en
reads-nothing = Rien pour l’instant
# In place of what a detail would read, where they ask for it to be gone.
taken-away = Rien : l’information est retirée.
# A group in the sidebar, for people who check other people's details, and its
# two pages: what waits for them, and putting something right with nobody
# having asked. Name no office or committee: an organization has its own.
checking-details = Contrôle des informations
checks = Informations à contrôler
checks-person = Corriger une information
checks-locked = Informations verrouillées
name-tags = Badges
organization = Organisation
positions = Fonctions
checks-waiting = { $count ->
    [one] { $count } en attente
   *[other] { $count } en attente
}
# A page of somebody's own account: what those people did to their details.
checks-done = Contrôles de vos informations
checks-unproven = Vous pourrez contrôler ici les informations d’autres personnes une fois votre propre adresse e-mail vérifiée.

# Variables:
#   $since (Date) - When it was locked.
locked-since = Verrouillé depuis le { DATETIME($since, dateStyle: "medium") }
done-by = { $name }, { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
done-by-gone = Quelqu’un qui n’a plus de compte ici, { DATETIME($at, dateStyle: "medium", timeStyle: "short") }

## The parts of an address

street-address = Numéro et rue
locality = Ville ou village
region = État ou région
postal-code = Code postal
country = Pays

## Passkeys, from the account page and from signing in

add-passkey = Ajouter une clé d’accès
adding = Ajout…
add-failed = L’ajout a échoué.

## Signing in to the account itself

sign-in = Se connecter
not-signed-in = Votre session n’est pas ouverte
not-signed-in-cancelled = Vous avez annulé la connexion.
not-signed-in-expired = La connexion a pris trop de temps.
not-signed-in-not-kept = Votre navigateur n’a pas gardé la connexion. Autorisez les cookies pour ce site, ou ouvrez-le dans un autre navigateur.
not-signed-in-failed = La connexion n’a pas fonctionné.
not-signed-in-since = Votre session a été fermée depuis que cette page est ouverte.

## A sign-in that is over: on its own page, and on the one that a tab left open is sent to

sign-in-ended = Cette demande de connexion n’est plus valable
sign-in-ended-lede = Elle a expiré ou elle a déjà servi. Retournez là où vous vouliez vous connecter et recommencez.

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
signed-out-everywhere-lede = Votre session est fermée sur tous vos appareils. Il est demandé à chaque service de la fermer aussi.
signed-out-of-lede = Sur cet appareil, votre session est fermée pour { $client } et pour ce compte.
sign-in-again = Se reconnecter
sign-out-everywhere = Se déconnecter partout
lost-device = Si un appareil a été perdu ou volé, retirez aussi sa clé d’accès ici. Elle permet encore de se connecter.
