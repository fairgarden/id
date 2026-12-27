## Their details

shown-preferred = Las demás personas verán «{ $name }», y no su nombre legal.
shown-legal = Las demás personas verán su nombre legal.
shown-when = Un servicio ve los cambios la próxima vez que usted inicia sesión en él.
language-note = El idioma en que le escribimos, y en el que pueden saludarle los servicios con los que comparta su perfil.
mailing-address = Dirección postal
residential-address = Dirección residencial
same-as-mailing = Igual que mi dirección postal
save-details = Guardar datos
check-this = Revise esto.
saved = Guardado.
locked-meanwhile = Alguien que comprueba datos aquí bloqueó lo que usted cambió, así que no se guardó nada. Elija «{ $action }» junto a ese dato: ahí está lo que escribió. Después guarde lo demás.
changed-meanwhile = Su cuenta cambió después de abrirse esta página, así que no se guardó nada. Se muestra como está ahora, con lo que usted escribió. Mírelo y vuelva a guardar.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = Todavía no hay nada que verificar
standing-waiting = En espera de comprobación
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = Bloqueado. Su cambio está en espera.
standing-unsaved = Dejará de estar verificado al guardar.
# Buttons.
ask-check = Pedir verificación
ask-change = Pedir un cambio
see-change = Ver su cambio
cancel-request = Cancelar solicitud
see-why = Ver el motivo
send-request = Enviar solicitud
# Before they ask: who will see what.
ask-note = { $which ->
    [none] Quien comprueba datos aquí verá este, tal como está guardado.
    [legal] Quien comprueba datos aquí verá este, tal como está guardado, y su nombre legal, «{ $name }», porque usted no tiene un nombre preferido.
   *[preferred] Quien comprueba datos aquí verá este, tal como está guardado, y el nombre que usted usa, «{ $name }».
} No ve nada más de usted. { $how ->
    [letter] Puede enviarle una carta.
   *[show] Puede pedirle que le muestre algo.
}
ask-note-preferred = Quien comprueba datos aquí verá este nombre y dirá si la gente le conoce por él.
change-note = Este dato está bloqueado para que siga como se comprobó. Los servicios reciben lo que hay ahora hasta que alguien que comprueba datos aquí acepte su cambio. Aun así, puede dejar de compartirlo.
change-seen = { $which ->
    [none] Quien comprueba datos aquí verá lo que hay ahora y lo que usted pide.
    [legal] Quien comprueba datos aquí verá lo que hay ahora, lo que usted pide y su nombre legal, «{ $name }», porque usted no tiene un nombre preferido.
   *[preferred] Quien comprueba datos aquí verá lo que hay ahora, lo que usted pide y el nombre que usted usa, «{ $name }».
}
change-empty = Déjelo vacío para pedir que se quite.
request-sent = Solicitud enviada.
request-canceled = Solicitud cancelada.
ask-stale = Esto cambió después de abrirse la página. Se muestra como está ahora, con lo que usted escribió. Mírelo y vuelva a enviarlo.
ask-unlocked = Ahora está desbloqueado, así que puede cambiarlo por su cuenta. Cierre esto: lo que escribió está en la página, para que lo guarde.

## What others did to their details

done-lede = Lo que hicieron con sus datos las personas que los comprueban aquí. Solo usted puede ver esta lista.
done-none = Todavía nadie ha hecho nada con sus datos.
done-none-note = Para verificar uno, pídalo junto a ese dato.
done-refused = No se aceptó el cambio que usted pidió.

## Passkeys

passkey-name = Nombre de la llave de acceso
save-name = Guardar nombre
rename = Cambiar nombre
remove = Quitar
passkey-unused = Agregada el { DATETIME($added, dateStyle: "medium") }, todavía sin usar
passkey-used = Agregada el { DATETIME($added, dateStyle: "medium") }, usada por última vez el { DATETIME($used, dateStyle: "medium") }
passkey-synced = Sincronizada
passkey-this-device = Solo en este dispositivo
passkeys-none = Todavía no tiene llaves de acceso.
passkeys-none-note = Mientras no tenga una, iniciará sesión con un código que enviaremos a su correo.
passkeys-unsupported = Este navegador no puede crear llaves de acceso.
passkeys-preview = Esta es una vista previa del sitio. Una llave de acceso que añada aquí solo funciona aquí.
passkeys-elsewhere = Añadidas en otro sitio
passkeys-elsewhere-note = Estas llaves solo funcionan en el sitio donde se añadieron, no aquí. Quite las que no reconozca.
remove-passkey-title = ¿Quitar «{ $name }»?
remove-passkey-note = Ya no podrá iniciar sesión con ella. Es posible que siga apareciendo en su dispositivo; elimínela también allí.
remove-passkey = Quitar la llave
removing = Quitando…
keep-passkey = Conservar la llave

## Connected services

services-declined = { $count ->
    [one] Usted no quiso compartir un dato que pidió este servicio.
    [many] Usted no quiso compartir { $count } de datos que pidió este servicio.
   *[other] Usted no quiso compartir { $count } datos que pidió este servicio.
}
remove-access = Quitar acceso
remove-access-title = ¿Quitar el acceso de { $client }?
remove-access-note = El servicio no recibirá nada más de su cuenta. La próxima vez que inicie sesión en él, tendrá que volver a pedírselo.
keep-access = Mantener el acceso
services-note = Si cambia de opinión y quiere compartir un dato, quite el acceso del servicio y vuelva a iniciar sesión en él, o compártalo cuando el servicio se lo pida de nuevo. Lo que un servicio muestra a otras personas se elige desde ese servicio.

## What policy decided

decisions-none = Ningún servicio ha pedido nada todavía.
decisions-none-note = El reglamento decide qué puede recibir cada uno.
decisions-note = Cada decisión queda registrada y se guarda para auditorías.
read-the-policy = Leer el reglamento
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Reglamento, versión { $revision }
