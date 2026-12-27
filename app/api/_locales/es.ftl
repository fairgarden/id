## A code to sign in with

sign-in-subject = { $code } es su código para iniciar sesión en { $name }
sign-in-code = Este es su código para iniciar sesión en { $name }:
sign-in-link-note = O inicie sesión con este enlace, en el mismo navegador donde empezó:
sign-in-link = Iniciar sesión en { $name }
sign-in-ignore = El código y el enlace vencen en { $minutes } minutos. Si usted no intentó iniciar sesión, puede ignorar este correo.

## Asking a new person to verify their address

verify-subject = Confirme su correo electrónico para { $name }
verify-intro = Le damos la bienvenida a { $name }. Su cuenta ya está lista para usarse. Solo falta una cosa, para cuando tenga un momento: confirmar que esta dirección de correo electrónico es suya.
verify-why = Hasta que lo haga, no daremos su dirección a los servicios en los que inicie sesión, y es posible que algunos le pidan confirmarla primero.
verify-link = Confirmar mi correo electrónico
verify-ignore = El enlace funciona durante { $days } días. Si usted no creó esta cuenta, puede ignorar este correo: nadie puede usar su dirección sin confirmarla.

## Telling a member of the organization that they can come in

# Variables:
#   $name (String)
invite-subject = { $name } le invita
# Variables:
#   $name (String)
invite-intro = Usted está en la lista de miembros de { $name }. Inicie sesión con este correo electrónico para ver su membresía y participar.
invite-how = ¿Es su primera vez aquí? Su cuenta se crea al iniciar sesión, y no hay que recordar ninguna contraseña.
invite-link = Aceptar la invitación
invite-ignore = Si no esperaba este correo, puede ignorarlo.

## Telling somebody what was done to one of their details

# Variables:
#   $name (String)
#   $detail (String) - One of the four above.
detail-subject = Su cuenta de { $name }: { $detail }
# The detail follows, on a line of its own, and what was done to it under that.
# Variables:
#   $name (String)
detail-intro = Una persona que comprueba datos en { $name } hizo algo con uno de los suyos:
detail-turned-down = Sin verificar. El motivo está en su cuenta.
detail-refused = No se aceptó el cambio que usted pidió. El motivo está en su cuenta.
username-found = Se encontró un nombre de usuario para usted. Puede verlo en su cuenta.
username-turned-down = Todavía no tiene nombre de usuario. El motivo está en su cuenta.
# A button.
detail-link = Ver qué se hizo
# Variables:
#   $name (String)
detail-surprised = Si no esperaba esto, avise a alguien de { $name }.
