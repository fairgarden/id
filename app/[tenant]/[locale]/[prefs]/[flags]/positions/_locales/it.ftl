# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = Chi ricopre ogni carica. Gli altri servizi della sua organizzazione seguono questo elenco.
by-hand = Questo elenco lo tiene lei a mano.
by-hand-until = Dopo la prima elezione in Meetings, le cariche elettive cambieranno solo lì.
by-meetings = Le cariche elettive cambiano in una riunione. Il resto di questo elenco lo tiene lei a mano.
meetings-link = Vai a Meetings
may-until = Lei può ancora modificare le cariche fino al giorno { DATETIME($on, dateStyle: "long") }, quando inizia { $person }.
only-give = I documenti della sua organizzazione ora affidano questo elenco a qualcun altro. Serve ancora qualcuno per: { $positions }. Finora l’elenco lo teneva lei, quindi può assegnare questo a un altro membro. È l’unica cosa che può modificare qui, e solo finché quella persona non inizia.
usual = I documenti della sua organizzazione non dicono quali cariche ci sono, quindi queste sono quelle consuete.
officers = Cariche direttive
board = Consiglio direttivo
executive = Comitato esecutivo
others = Altre cariche
row-give = Assegna questa carica
row-change = Modifica
row-see = Vedi

## About one position

vacant = Nessuno ricopre questa carica.
held = { $person }
held-from = { $person }, dal giorno { DATETIME($from, dateStyle: "medium") }
held-until = { $person }, fino al giorno { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }, dal giorno { DATETIME($from, dateStyle: "medium") } al giorno { DATETIME($until, dateStyle: "medium") }
held-begins = { $person }, a partire dal giorno { DATETIME($from, dateStyle: "medium") }
held-begins-until = { $person }, a partire dal giorno { DATETIME($from, dateStyle: "medium") }, fino al giorno { DATETIME($until, dateStyle: "medium") }
from = Dal giorno { DATETIME($from, dateStyle: "long") }
from-until = Dal giorno { DATETIME($from, dateStyle: "long") } al giorno { DATETIME($until, dateStyle: "long") }
until = Fino al giorno { DATETIME($until, dateStyle: "long") }
begins = A partire dal giorno { DATETIME($from, dateStyle: "long") }
begins-until = A partire dal giorno { DATETIME($from, dateStyle: "long") }, fino al giorno { DATETIME($until, dateStyle: "long") }
from-unknown = Non si sa da quando.
somebody = Qualcuno il cui nome qui non è noto
waiting-count = { $count ->
    [one] { $count } persona deve ancora registrarsi
   *[other] { $count } persone devono ancora registrarsi
}
elected = Per elezione
gone = Non più nei suoi documenti
term = { $years ->
    [one] { $years } anno alla volta
   *[other] { $years } anni alla volta
}
seats = { $seats ->
    [one] { $seats } posto
   *[other] { $seats } posti
}

## One that is not listed

another = Un’altra carica
another-note = Per una che non è in elenco. Un’organizzazione può avere tutte le cariche che vuole, per esempio una per il capanno degli attrezzi.
another-name = Come si chiama
another-open = Continua

## Nothing to see

not-yours-title = Le cariche le annota qualcun altro
not-yours-note = Le sue cariche sono tra i suoi dati. I documenti della sua organizzazione stabiliscono chi può annotare le cariche.
prove-first = Deve confermare il suo indirizzo email prima di poter vedere o cambiare chi ricopre ogni carica. Solo dopo si potrà sapere se può farlo.
none-such = Questa carica non esiste.
unknown-title = Non siamo riusciti a sapere che cosa può modificare
unknown-note = Un servizio necessario per questo non ha risposto. Riprovi tra un po’.
