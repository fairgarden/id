# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = Lei

## The page of one position

trail = Dove si trova questa pagina
trail-more = Altri livelli
holders = Chi la ricopre
elected-elsewhere = Questa è una carica elettiva: cambia in una riunione e non qui.
gone = I documenti della sua organizzazione non hanno più questa carica.
gone-end = Se qualcuno la ricopre ancora, può terminarla qui.
not-yours = Chi ricopre questa carica lo annota qualcun altro.
at-meeting = { $meeting }, { DATETIME($on, dateStyle: "long") }.
minutes = Leggi il verbale
decided-since = Qualcuno è stato anche eletto alla carica: { $meeting }, { DATETIME($on, dateStyle: "long") }.
end = Termina…
waits = Questa persona avrà la carica quando si registrerà con questo indirizzo.
stop-waiting = Ritira…

## Giving it to somebody

give = Assegna questa carica
give-more = Assegnala a qualcun altro
seats-taken = { $seats ->
    [one] C’è un solo posto, quindi la persona a cui assegna la carica prende il posto di chi la ricopre ora.
   *[other] Tutti i { $seats } posti sono occupati, quindi la persona a cui assegna la carica prende il posto di qualcuno che la ricopre ora.
}
member = Membro
member-note = Parte del nome con cui si conosce la persona, o il suo nome utente.
find = Cerca membri
find-again = Cerca qualcun altro
found = { $count ->
    [one] { $count } persona trovata
   *[other] { $count } persone trovate
}
found-more = Ce ne sono altre. Scriva una parte più lunga del nome per trovarle.
found-none = Nessuno trovato con questo nome. Solo un membro in regola può ricevere una carica.
choose = Scegli
give-to = { $position }: { $person }
place = Chi la ricopre ora
in-place = Al posto di { $person }, il cui mandato è finito
in-place-to-come = Al posto di { $person }, il cui mandato non è ancora iniziato
as-well = Oltre a { $person }
as-well-all = Oltre a tutti quelli che la ricoprono ora
first-day = Primo giorno
first-day-note = Lo lasci vuoto per oggi.
first-day-note-place = Se prende il posto di qualcuno, quella persona ha la carica fino ad allora.
term-ends = Fine del mandato
term-ends-note = Lo lasci vuoto se non c’è un giorno stabilito. La carica continua anche dopo quel giorno, finché non viene terminata qui.
term-said = { $years ->
    [one] I vostri documenti dicono un anno.
   *[other] I vostri documenti dicono { $years } anni.
}
give-now = Assegna la carica

## The question before something ends

end-trail = Termina
end-title = { $person } non ricopre più questa carica: { $position }?
end-lede = Finisce oggi. Resta annotato che questa persona l’ha ricoperta, e fino a quando.
end-own = Questa carica è sua. Dopo, potrebbe non poter più annotare chi ricopre quale carica.
end-how = Com’è finita?
end-term-over = Il mandato è finito
end-resigned = Per dimissioni
end-removed = Per revoca
keep = Torna indietro senza terminarla
stop-title = { $position }: ritirare la carica a { $email }?
stop-lede = Chi si registrerà con questo indirizzo non avrà la carica.
stop-now = Ritira
stop-keep = Torna indietro senza ritirarla
withdraw-title = { $position }: ritirare la carica a { $person }?
withdraw-lede = Questa persona doveva averla a partire dal giorno { DATETIME($from, dateStyle: "long") } e non l’avrà. Resta annotato che le era stata assegnata.

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = Cronologia
history-none = Non è ancora annotato nulla.
was-elected = Elezione di { $person }
was-filled = Una riunione ha assegnato la carica a { $person }
was-given = Carica assegnata a { $person }
was-founding = { $person } la ricopriva quando è iniziato questo registro
was-over = Fine del mandato di { $person }
was-resigned = Dimissioni di { $person }
was-removed = Revoca di { $person }
was-never = { $person } non ha mai iniziato
taken-back = Non è mai successo: il verbale è stato corretto.
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = Da prima dell’inizio di questo registro
written-by = Annotato da { $name }, { DATETIME($at, dateStyle: "medium") }
written = Annotato: { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = La carica è assegnata.
told-given-later = È annotato. Questa persona ha la carica dal suo primo giorno.
told-handed = La carica è passata di mano, ed entrambi i mandati sono annotati.
told-handed-later = È annotato. La carica passa di mano in quel primo giorno, e fino ad allora non cambia nulla.
told-ended = È terminata, ed è annotato.
told-withdrawn = La carica è ritirata. Questa persona non inizierà.
told-stopped = È ritirata. Registrarsi con quell’indirizzo non la dà più a nessuno.
nothing-changed = Non è cambiato nulla.
why-changed = Qualcun altro l’ha modificata mentre lei aveva la pagina aperta. Ora è così.
why-elected = Questa è una carica elettiva: cambia in una riunione.
why-holds = Questa persona ricopre già la carica. Per un nuovo mandato, gliela assegni al posto di quello attuale.
why-seats = Quel giorno tutti i posti sono occupati.
why-not-member = Solo un membro in regola può ricevere una carica, e questa persona ora non lo è.
why-not-themselves = Non può assegnare questa carica a sé: chi la ricopre tiene questo elenco da quel momento. Scelga un altro membro.
why-over = Era già terminata.
why-last = Dopo, nessuno potrebbe più annotare chi ricopre quale carica. Assegni prima a qualcun altro una carica che lo permette.
why-until = La fine del mandato è prima del primo giorno.
why-before = Il primo giorno è prima di quello di chi ha la carica fino ad allora.
why-too-long = Il nome della carica è troppo lungo. Può avere al massimo { $most } lettere.
why-another = Un’altra carica si chiama già così.
why-several = Più di una carica si chiama così. La scelga dall’elenco delle cariche.
all-positions = Tutte le cariche
why-missing = Qualcosa è rimasto vuoto o non è una data. Riprovi.
why-refused = Questo lo annota qualcun altro.
why-documents = I documenti della sua organizzazione non sono ancora arrivati dal servizio che li conserva. Riprovi tra un po’.
why-signed-out = Non c’era più accesso al suo account. Acceda e poi riprovi.
