# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = Quién ocupa cada cargo. Los demás servicios de su organización se guían por esta lista.
by-hand = Usted lleva esta lista a mano.
by-hand-until = Cuando haya una elección en Meetings, los cargos electivos cambiarán solo allí.
by-meetings = Los cargos electivos cambian en una reunión. El resto de esta lista lo lleva usted a mano.
meetings-link = Ir a Meetings
may-until = Usted todavía puede cambiar los cargos hasta el { DATETIME($on, dateStyle: "long") }, cuando empieza { $person }.
only-give = Los documentos de su organización ahora dejan esta lista a otra persona. Todavía hace falta alguien para: { $positions }. Hasta ahora la lista la llevaba usted, así que puede asignar eso a otro miembro. Es lo único que puede cambiar aquí, y solo hasta que esa persona empiece.
usual = Los documentos de su organización no dicen qué cargos hay, así que estos son los habituales.
officers = Directiva
board = Junta directiva
executive = Comité ejecutivo
others = Otros cargos
row-give = Asignar este cargo
row-change = Cambiar
row-see = Ver

## About one position

vacant = Nadie ocupa este cargo.
held = { $person }
held-from = { $person }, desde el { DATETIME($from, dateStyle: "medium") }
held-until = { $person }, hasta el { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }, desde el { DATETIME($from, dateStyle: "medium") }, hasta el { DATETIME($until, dateStyle: "medium") }
held-begins = { $person }, a partir del { DATETIME($from, dateStyle: "medium") }
held-begins-until = { $person }, a partir del { DATETIME($from, dateStyle: "medium") }, hasta el { DATETIME($until, dateStyle: "medium") }
from = Desde el { DATETIME($from, dateStyle: "long") }
from-until = Desde el { DATETIME($from, dateStyle: "long") }, hasta el { DATETIME($until, dateStyle: "long") }
until = Hasta el { DATETIME($until, dateStyle: "long") }
begins = A partir del { DATETIME($from, dateStyle: "long") }
begins-until = A partir del { DATETIME($from, dateStyle: "long") }, hasta el { DATETIME($until, dateStyle: "long") }
from-unknown = No se sabe desde cuándo.
somebody = Alguien cuyo nombre no consta aquí
waiting-count = { $count ->
    [one] { $count } persona aún no ha creado su cuenta
   *[other] { $count } personas aún no han creado su cuenta
}
elected = Por elección
gone = Ya no está en sus documentos
term = { $years ->
    [one] { $years } año cada vez
   *[other] { $years } años cada vez
}
seats = { $seats ->
    [one] { $seats } puesto
   *[other] { $seats } puestos
}

## One that is not listed

another = Otro cargo
another-note = Para uno que no está en la lista. Una organización puede tener los cargos que quiera, como el de cuidar el cobertizo de herramientas.
another-name = Cómo se llama
another-open = Continuar

## Nothing to see

not-yours-title = Otra persona anota los cargos
not-yours-note = Sus propios cargos están con sus datos. Los documentos de su organización deciden quién puede anotar los cargos.
prove-first = Debe confirmar su dirección de correo electrónico antes de poder ver o cambiar quién ocupa cada cargo. Solo después se sabrá si le corresponde hacerlo.
none-such = Ese cargo no existe.
unknown-title = No pudimos saber qué puede cambiar
unknown-note = Un servicio necesario para esto no respondió. Inténtelo de nuevo en un rato.
