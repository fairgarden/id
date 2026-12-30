continue = Continuer
checking = Vérification…
sign-in-failed = La connexion a échoué.
status-warning = Attention

## While it loads, and once it is over

signing-in = Connexion en cours…
signed-in = { $gender ->
    [female] Vous êtes connectée
    [male] Vous êtes connecté
   *[other] Connexion réussie
}
cancelled = Connexion annulée
returning = Retour à { $client }…
link-failed = Ce lien n’a pas marché.
other-browser = Continuez dans votre autre navigateur
other-browser-lede = Vous avez commencé à vous connecter dans un autre navigateur. Retournez-y pour ouvrir le lien reçu par e-mail, ou pour taper le code de l’e-mail.

## Which language to go on in

prefer-language = Je préfère communiquer en français

## Who is signing in

login-title = Connectez-vous à { $client }
login-lede = Entrez votre adresse e-mail pour utiliser votre compte { $issuer }. C’est votre première visite ? Nous vous créerons un compte.
login-note = { $client } vous demandera votre accord avant de voir quoi que ce soit sur vous.
use-passkey = Se connecter avec une clé d’accès
email-address = Adresse e-mail
    .placeholder = name@example.com
email-missing = Entrez votre adresse e-mail.

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = Utilisez votre clé d’accès
passkey-wanted-lede = Le compte { $email } a une clé d’accès. Elle est peut-être sur cet appareil, ou sur votre téléphone.
email-code = Recevoir plutôt un code par e-mail
sending = Envoi…

## The code from the email

code-title = Consultez vos e-mails
code-lede = Nous avons envoyé un code à { $email }. Tapez-le ici, ou ouvrez le lien de l’e-mail dans ce navigateur.
code = Code
code-note = Six chiffres. Il fonctionne pendant 15 minutes.
code-malformed = Entrez les six chiffres indiqués dans l’e-mail.
code-resent = C’est envoyé. Le code du nouvel e-mail remplace l’ancien.
send-again = Envoyer à nouveau
send-again-in = Envoyer à nouveau dans { $seconds } s
use-different-email = Utiliser une autre adresse e-mail
code-missing-note = Vous n’avez rien reçu ? Regardez dans vos courriers indésirables (spam), ou demandez un nouvel envoi.
mock-mailbox-title = Développement local.
mock-mailbox-note = Aucun e-mail n’est envoyé d’ici.
mock-mailbox-link = Le lire dans la boîte mail de test

## Somebody is signed in to it, who may not be who is asking

whose-title = Qui se connecte ?
whose-lede-typed = Vous avez tapé { $typed }, mais cette connexion est pour { $email }.
whose-lede = Cette connexion est pour { $email }.
whose-note = Si cette adresse n’est pas la vôtre, ou si elle contient une erreur, recommencez.
go-on-as = Continuer avec { $email }
start-again = Recommencer

## A new account's name and gender

profile-title = Bienvenue
profile-lede = Ajoutez quelques informations pour configurer votre compte.
profile-note = Vous pouvez modifier ces informations dans votre compte. Elles ne sont partagées que si vous êtes d’accord.

## A passkey, offered to a new account, and after signing in by email

passkey-title = Connectez-vous plus vite la prochaine fois
passkey-lede = Ajoutez une clé d’accès pour vous connecter avec votre empreinte digitale, votre visage ou le verrouillage de votre écran, sans attendre un e-mail.
not-now = Pas maintenant
passkey-own-device = Ajoutez-la seulement sur votre propre appareil, pas sur un appareil partagé ou prêté.
passkey-removed-title = Ajoutez une nouvelle clé d’accès
passkey-removed-lede = Maintenant que votre adresse e-mail est confirmée, nous avons retiré les clés d’accès ajoutées auparavant. Ajoutez-en une nouvelle pour vous connecter sans attendre un e-mail.

## What the service may see

consent-title = Partager avec { $client } ?
consent-lede = Choisissez ce que { $client } peut voir. Vous pourrez changer cela plus tard dans votre compte.
consent-failed = L’enregistrement a échoué.
allow = Autoriser
consent-policy = Le règlement fixe les informations qui peuvent être proposées à { $client }.
read-the-policy = Lire le règlement
signed-in-as = { $gender ->
    [female] Vous êtes connectée avec le compte { $email }.
    [male] Vous êtes connecté avec le compte { $email }.
   *[other] Vous utilisez le compte { $email }.
}
scope-name-stays = Même si vous ne partagez plus cela, votre nom reste sur ce que vous y avez fait.
scope-empty = Rien n’a encore été ajouté.
member = Membre
member-since = Membre depuis le { DATETIME($day, dateStyle: "long") }
member-advisor = Rôle de conseil, sans adhésion
member-advisor-since = Rôle de conseil depuis le { DATETIME($day, dateStyle: "long") }, sans adhésion
member-probationary = Adhésion en période d’essai
member-lapsed = Adhésion expirée
member-suspended = Adhésion suspendue
member-organizer = Mise en place de l’organisation
member-joined = Date d’adhésion : { DATETIME($day, dateStyle: "long") }
member-holds = Fonctions et comités :
member-comma = ,{ " " }
member-holds-none = Aucune fonction ni aucun comité
member-as-officer = Compte comme membre du bureau jusqu’à la fin de la mise en place
gender-is = Genre :
language-is = Langue :
pronouns-are = Pronoms en anglais :
not-shared = Non partagé :
not-shared-unsaid = Une partie n’est pas partagée, et { $source } ne dit pas pourquoi.
supplied-none = rien
supplied-more = Et { $count } de plus
supplied-all = Tout afficher de { $source }
supplied-less = Afficher moins de { $source }
supplied-cut = Il y en a plus, mais cette page n’a pas la place de le montrer.
supplied-unanswered = { $source } n’a pas répondu : cette page ne peut donc pas montrer ce que ce service a sur vous. Si vous l’autorisez, ce sera partagé quand même.
ask-again = Redemander à { $source }
still-unanswered = { $source } ne répond toujours pas. Réessayez dans un moment.
scope-unverified = Pas de partage tant que vous n’avez pas ouvert le lien envoyé à { $email }.
scope-required = Partage obligatoire
scope-verified = Vérifié
scope-sensitive = Donnée sensible
scope-source = Source : { $source }
scope-unavailable = Non disponible pour { $client }
scope-unexplained = La politique de l’organisation ne le permet pas.
legal-name-shown = C’est votre nom légal. Vous pouvez partager un nom préféré à la place.
legal-name-locked = C’est votre nom légal, et il est verrouillé. Pour en utiliser un autre, demandez un changement depuis votre compte.
preferred-name-everywhere = Il est conservé dans votre compte. Chaque service avec lequel vous partagez votre profil le verra peu après, ou à votre prochaine connexion à ce service.
preferred-name-missing = Entrez le nom que vous préférez.
use-name = Utiliser ce nom
legal-name-kept = Votre nom légal n’est pas partagé.
legal-name-choice = Votre nom légal n’est partagé que si vous le sélectionnez.
legal-name-needed = { $client } a besoin de votre nom légal et le recevra. Les autres voient votre nom préféré, dès que vous en avez un.
legal-name-allowed = Vous avez déjà autorisé { $client } à recevoir votre nom légal.

## Asked by itself: what the service may show the other people who use it

show-title = Ce que les autres peuvent voir dans { $client }
show-lede = Les autres personnes qui utilisent { $client } verront ce que vous sélectionnez. Vous pourrez changer cela plus tard depuis { $client }.
save-choices = Enregistrer mes choix
phone-number-kept = Il est conservé dans votre compte.
add-number = Ajouter ce numéro
phone-number-wrong = Entrez un numéro de téléphone avec l’indicatif du pays, par exemple +1 555 010 0000.

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = Entrez votre adresse e-mail pour utiliser votre compte { $issuer }.
setup-key = Clé de configuration
setup-key-note = Personne n’a encore de compte ici. La personne qui crée le premier configure ce site, avec la clé qu’on lui a donnée pour cela.
setup-key-again = Seulement si vous avez ouvert ce site et ne pouvez plus accéder à votre compte : saisissez sa clé et une adresse dont vous pouvez lire les messages.
setup-key-missing = Entrez la clé de configuration.
setup-key-wrong = Ce n’est pas la clé de ce site.
setup-none-title = Ce site n’est pas encore prêt
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = Personne ne peut avoir de compte ici tant que la personne qui a mis ce site en ligne ne lui a pas donné de clé de configuration ({ $variable }).
setup-opening = Ce site est encore en cours de configuration. De nouveaux comptes pourront être créés quand ses membres seront invités.
setup-refused = Aucun compte n’existe avec cette adresse, et de nouveaux comptes pourront être créés quand ce site sera configuré.
