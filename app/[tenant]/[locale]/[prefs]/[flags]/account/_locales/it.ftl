## Their details

shown-preferred = Le altre persone vedranno “{ $name }” e non il suo nome anagrafico.
shown-legal = Le altre persone vedranno il suo nome anagrafico.
shown-when = Un servizio vede una modifica al suo prossimo accesso a quel servizio.
language-note = È la lingua in cui le scriviamo e in cui possono salutarla i servizi con cui condivide il profilo.
mailing-address = Indirizzo postale
residential-address = Indirizzo di residenza
same-as-mailing = Uguale all’indirizzo postale
save-details = Salva i dati
check-this = Controlli questo campo.
saved = Salvato.
locked-meanwhile = Qualcuno che controlla i dati qui ha bloccato quello che lei ha modificato, quindi non è stato salvato niente. Scelga “{ $action }” accanto a quel dato: lì c’è quello che ha scritto. Poi salvi il resto.
changed-meanwhile = Il suo account è cambiato dopo l’apertura di questa pagina, quindi non è stato salvato niente. È mostrato com’è adesso, con quello che ha scritto. Lo guardi e salvi di nuovo.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = Ancora niente da verificare
standing-waiting = In attesa di controllo
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = Bloccato. La sua modifica è in attesa.
standing-unsaved = Non più verificato una volta salvato.
# Buttons.
ask-check = Chiedi la verifica
ask-change = Chiedi una modifica
see-change = Vedi la modifica
cancel-request = Annulla richiesta
see-why = Vedi il motivo
send-request = Invia richiesta
# Before they ask: who will see what.
ask-note = { $which ->
    [none] Chi controlla i dati qui vedrà questo, così come è salvato.
    [legal] Chi controlla i dati qui vedrà questo, così come è salvato, e il suo nome anagrafico, “{ $name }”, perché non ha indicato un nome che preferisce.
   *[preferred] Chi controlla i dati qui vedrà questo, così come è salvato, e il nome che lei usa, “{ $name }”.
} Non vede nient’altro di lei. { $how ->
    [letter] Potrebbe inviarle una lettera.
   *[show] Potrebbe chiederle di mostrare qualcosa.
}
ask-note-preferred = Chi controlla i dati qui vedrà questo nome e dirà se la conoscono così.
change-note = Questo dato è bloccato, perché resti come è stato controllato. I servizi continuano a ricevere quello che c’è adesso, finché chi controlla i dati qui non accetta la sua modifica. Può comunque smettere di condividerlo.
change-seen = { $which ->
    [none] Chi controlla i dati qui vedrà quello che c’è adesso e quello che lei chiede.
    [legal] Chi controlla i dati qui vedrà quello che c’è adesso, quello che lei chiede e il suo nome anagrafico, “{ $name }”, perché non ha indicato un nome che preferisce.
   *[preferred] Chi controlla i dati qui vedrà quello che c’è adesso, quello che lei chiede e il nome che lei usa, “{ $name }”.
}
change-empty = Lo lasci vuoto per chiedere che venga tolto.
request-sent = Richiesta inviata.
request-canceled = Richiesta annullata.
ask-stale = Questo è cambiato dopo l’apertura della pagina. È mostrato com’è adesso, con quello che ha scritto. Lo guardi e lo invii di nuovo.
ask-unlocked = Adesso è sbloccato, quindi può modificarlo da sé. Chiuda qui: quello che ha scritto è nella pagina, pronto da salvare.

## What others did to their details

done-lede = Quello che le persone che controllano i dati qui hanno fatto ai suoi. Solo lei può vedere questo elenco.
done-none = Nessuno ha ancora fatto niente ai suoi dati.
done-none-note = Per farne verificare uno, lo chieda accanto a quel dato.
done-refused = La modifica che ha chiesto non è stata accettata.

## Passkeys

passkey-name = Nome della passkey
save-name = Salva il nome
rename = Rinomina
remove = Rimuovi
passkey-unused = Aggiunta il { DATETIME($added, dateStyle: "medium") }, non ancora usata
passkey-used = Aggiunta il { DATETIME($added, dateStyle: "medium") }, usata l’ultima volta il { DATETIME($used, dateStyle: "medium") }
passkey-synced = Sincronizzata
passkey-this-device = Solo su questo dispositivo
passkeys-none = Non ci sono ancora passkey.
passkeys-none-note = Senza una passkey si accede con un codice inviato per email.
passkeys-unsupported = Questo browser non può creare passkey.
passkeys-preview = Questa è un’anteprima del sito. Una passkey aggiunta qui funziona solo qui.
passkeys-elsewhere = Aggiunte altrove
passkeys-elsewhere-note = Queste passkey funzionano solo sul sito in cui sono state aggiunte, non qui. Rimuova quelle che non riconosce.
remove-passkey-title = Rimuovere “{ $name }”?
remove-passkey-note = Non potrà più usarla per accedere. Potrebbe comparire ancora sul suo dispositivo: la elimini anche lì.
remove-passkey = Rimuovi la passkey
removing = Rimozione…
keep-passkey = Mantieni la passkey

## Connected services

services-declined = { $count ->
    [one] Ha scelto di non condividere uno dei dati richiesti.
   *[other] Ha scelto di non condividere { $count } dei dati richiesti.
}
remove-access = Rimuovi l’accesso
remove-access-title = Rimuovere l’accesso di { $client }?
remove-access-note = Il servizio non riceverà più nulla dal suo account. Al prossimo accesso dovrà chiederglielo di nuovo.
keep-access = Mantieni l’accesso
services-note = Per condividere qualcosa che aveva rifiutato, rimuova l’accesso del servizio e acceda di nuovo, oppure lo condivida quando il servizio lo richiede. Ciò che un servizio mostra agli altri si sceglie da quel servizio.

## What policy decided

decisions-none = Nessun servizio ha ancora chiesto nulla.
decisions-none-note = Il regolamento stabilisce che cosa può avere ciascuno.
decisions-note = Ogni decisione viene registrata e conservata per i controlli.
read-the-policy = Leggi il regolamento
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Regolamento { $revision }
