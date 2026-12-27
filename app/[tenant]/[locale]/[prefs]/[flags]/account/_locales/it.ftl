## Their details

legal-name-verified = Il suo nome anagrafico è stato verificato. Se lo cambia, dovrà essere verificato di nuovo.
shown-preferred = Le altre persone vedranno “{ $name }” e non il suo nome anagrafico.
shown-legal = Le altre persone vedranno il suo nome anagrafico.
shown-when = Un servizio vede una modifica al suo prossimo accesso a quel servizio.
language-note = È la lingua in cui le scriviamo e in cui possono salutarla i servizi con cui condivide il profilo.
mailing-address = Indirizzo postale
residential-address = Indirizzo di residenza
same-as-mailing = Uguale all’indirizzo postale
address-verified = Questo indirizzo è stato verificato. Se lo cambia, dovrà essere verificato di nuovo.
street-address = Via e numero
locality = Città o comune
region = Stato o regione
postal-code = Codice postale
country = Paese
save-details = Salva i dati
check-this = Controlli questo campo.
saved = Salvato.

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
