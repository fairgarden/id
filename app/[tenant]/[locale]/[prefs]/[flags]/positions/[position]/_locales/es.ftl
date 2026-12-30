# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = Usted

## The page of one position

trail = Dónde está esta página
trail-more = Más niveles
holders = Quién lo ocupa
elected-elsewhere = Este es un cargo electivo, así que cambia en una reunión y no aquí.
gone = Los documentos de su organización ya no tienen este cargo.
gone-end = Si alguien todavía lo ocupa, puede terminarlo aquí.
not-yours = Otra persona anota quién ocupa este cargo.
at-meeting = { $meeting }, { DATETIME($on, dateStyle: "long") }.
minutes = Leer el acta
decided-since = También se eligió a alguien para este cargo: { $meeting }, { DATETIME($on, dateStyle: "long") }.
end = Terminar…
waits = Esta persona tendrá el cargo cuando cree una cuenta con esta dirección.
stop-waiting = Retirarlo…

## Giving it to somebody

give = Asignar este cargo
give-more = Asignarlo a otra persona
seats-taken = { $seats ->
    [one] Hay un solo puesto, así que la persona a quien se lo asigne sustituye a quien lo ocupa ahora.
   *[other] Los { $seats } puestos están ocupados, así que la persona a quien se lo asigne sustituye a alguien que lo ocupa ahora.
}
member = Miembro
member-note = Parte del nombre por el que se conoce a la persona, o su nombre de usuario.
find = Buscar miembros
find-again = Buscar a otra persona
found = { $count ->
    [one] { $count } persona encontrada
   *[other] { $count } personas encontradas
}
found-more = Hay más. Escriba más del nombre para encontrarlas.
found-none = No se encontró a nadie con ese nombre. Solo un miembro que esté al día puede recibir un cargo.
choose = Elegir
give-to = { $position }: { $person }
place = Quién lo ocupa ahora
in-place = En lugar de { $person }, cuyo mandato terminó
in-place-to-come = En lugar de { $person }, cuyo mandato aún no empieza
as-well = Además de { $person }
as-well-all = Además de todos los que lo ocupan ahora
first-day = Primer día
first-day-note = Déjelo vacío para hoy.
first-day-note-place = Si sustituye a alguien, esa persona tiene el cargo hasta entonces.
term-ends = Fin del mandato
term-ends-note = Déjelo vacío si no hay un día fijado. El cargo sigue después de ese día hasta que se termine aquí.
term-said = { $years ->
    [one] Sus documentos dicen un año.
   *[other] Sus documentos dicen { $years } años.
}
give-now = Asignar cargo

## The question before something ends

end-trail = Terminar
end-title = ¿{ $person } ya no ocupa este cargo: { $position }?
end-lede = Termina hoy. Queda registrado que lo ocupó, y hasta cuándo.
end-own = Este cargo es suyo. Después de esto, quizá no pueda anotar quién ocupa cada cargo.
end-how = ¿Cómo terminó?
end-term-over = Terminó el mandato
end-resigned = Por renuncia
end-removed = Por destitución
keep = Volver sin terminarlo
stop-title = { $position }: ¿retirar el cargo a { $email }?
stop-lede = Quien cree una cuenta con esta dirección no tendrá el cargo.
stop-now = Retirarlo
stop-keep = Volver sin retirarlo
withdraw-title = { $position }: ¿retirar el cargo a { $person }?
withdraw-lede = Iba a tener el cargo a partir del { DATETIME($from, dateStyle: "long") }, y ya no lo tendrá. Queda registrado que se le asignó.

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = Historial
history-none = Todavía no hay nada anotado.
was-elected = Elección de { $person }
was-filled = Una reunión asignó el cargo a { $person }
was-given = Se asignó el cargo a { $person }
was-founding = { $person } lo ocupaba cuando empezó este registro
was-over = Terminó el mandato de { $person }
was-resigned = Renuncia de { $person }
was-removed = Destitución de { $person }
was-never = { $person } no llegó a empezar
taken-back = Esto nunca ocurrió: se corrigió el acta.
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = Desde antes de que empezara este registro
written-by = Anotado por { $name }, { DATETIME($at, dateStyle: "medium") }
written = Anotado el { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = El cargo está asignado.
told-given-later = Quedó anotado. Tiene el cargo a partir de su primer día.
told-handed = El cargo pasó a otra persona, y ambos mandatos quedaron registrados.
told-handed-later = Quedó anotado. El cargo pasa a otra persona ese primer día, y hasta entonces no cambia nada.
told-ended = Terminó, y quedó registrado.
told-withdrawn = El cargo está retirado. Esa persona no empezará.
told-stopped = El cargo está retirado. Crear una cuenta con esa dirección ya no se lo da a nadie.
nothing-changed = No se cambió nada.
why-changed = Otra persona cambió esto mientras usted lo tenía abierto. Así está ahora.
why-elected = Este es un cargo electivo, así que cambia en una reunión.
why-holds = Esta persona ya ocupa el cargo. Para un mandato nuevo, asígneselo en lugar del que tiene.
why-seats = Ese día están ocupados todos los puestos.
why-not-member = Solo un miembro que esté al día puede recibir un cargo, y esta persona ahora no lo está.
why-not-themselves = No puede asignarse este cargo: quien lo tenga llevará esta lista desde entonces. Elija a otro miembro.
why-over = Ya había terminado.
why-last = Después de eso, nadie podría anotar quién ocupa cada cargo. Asigne antes a otra persona un cargo que se lo permita.
why-until = El fin del mandato es anterior al primer día.
why-before = El primer día es anterior al de quien ocupa el cargo hasta entonces.
why-too-long = El nombre del cargo es demasiado largo. El máximo es de { $most } letras.
why-another = Otro cargo ya se llama así.
why-several = Más de un cargo se llama así. Elíjalo en la lista de cargos.
all-positions = Todos los cargos
why-missing = Algo quedó vacío o no es una fecha. Inténtelo de nuevo.
why-refused = Eso lo anota otra persona.
why-documents = Los documentos de su organización todavía no han llegado del servicio que los guarda. Inténtelo de nuevo en un rato.
why-signed-out = Su sesión estaba cerrada. Inicie sesión e inténtelo de nuevo.
