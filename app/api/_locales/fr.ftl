## A code to sign in with

sign-in-subject = { $code } est votre code de connexion à { $name }
sign-in-code = Voici votre code de connexion à { $name } :
sign-in-link-note = Ou connectez-vous avec ce lien, dans le navigateur où vous avez commencé :
sign-in-link = Se connecter à { $name }
sign-in-ignore = Le code et le lien expirent dans { $minutes } minutes. Si vous n’avez pas essayé de vous connecter, vous pouvez ignorer cet e-mail.

## Asking a new person to verify their address

verify-subject = Confirmez votre adresse e-mail pour { $name }
verify-intro = Bienvenue sur { $name }. Votre compte est prêt. Il reste une seule chose à faire, quand vous aurez un moment : confirmer que cette adresse e-mail est bien la vôtre.
verify-why = En attendant, nous ne donnons pas votre adresse aux services que vous utilisez, et certains peuvent vous demander de la confirmer d’abord.
verify-link = Confirmer mon adresse e-mail
verify-ignore = Le lien fonctionne pendant { $days } jours. Si vous n’avez pas créé ce compte, vous pouvez ignorer cet e-mail : personne ne peut utiliser votre adresse sans la confirmer.

## Telling a member of the organization that they can come in

# Variables:
#   $name (String)
invite-subject = { $name } vous invite
# Variables:
#   $name (String)
invite-intro = Vous êtes sur la liste des membres de { $name }. Connectez-vous avec cette adresse e-mail pour voir votre adhésion et participer.
invite-how = C’est votre première visite ? Votre compte est créé quand vous vous connectez, sans mot de passe à retenir.
invite-link = Accepter l’invitation
invite-ignore = Si vous n’attendiez pas cet e-mail, vous pouvez l’ignorer.

## Telling somebody what was done to one of their details

# Variables:
#   $name (String)
#   $detail (String) - One of the four above.
detail-subject = Votre compte { $name } : { $detail }
# The detail follows, on a line of its own, and what was done to it under that.
# Variables:
#   $name (String)
detail-intro = Une personne qui contrôle les informations chez { $name } a fait quelque chose à l’une des vôtres :
detail-turned-down = Non vérifié. La raison se trouve dans votre compte.
detail-refused = Le changement que vous avez demandé n’a pas été accepté. La raison se trouve dans votre compte.
username-found = Un nom d’utilisateur a été trouvé pour vous. Il se trouve dans votre compte.
username-turned-down = Pas encore de nom d’utilisateur. La raison se trouve dans votre compte.
# A button.
detail-link = Voir ce qui a été fait
# Variables:
#   $name (String)
detail-surprised = Si vous ne vous y attendiez pas, parlez-en à quelqu’un chez { $name }.
