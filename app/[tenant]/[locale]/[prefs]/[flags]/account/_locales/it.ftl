## Their details

name = Nome
language-note = È la lingua in cui le scriviamo e in cui possono salutarla i servizi con cui condivide il profilo.
phone-number = Numero di telefono
phone-number-note = Con il prefisso internazionale, per esempio +1 555 010 0000.
mailing-address = Indirizzo postale
residential-address = Indirizzo di residenza
same-as-mailing = Uguale all’indirizzo postale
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
services-note = Per condividere qualcosa che aveva rifiutato, rimuova l’accesso del servizio e acceda di nuovo, oppure lo condivida quando il servizio lo richiede.

## What policy decided

decisions-none = Nessun servizio ha ancora chiesto nulla.
decisions-none-note = Il regolamento stabilisce che cosa può avere ciascuno.
decisions-note = Ogni decisione viene registrata e conservata per i controlli.
read-the-policy = Leggi il regolamento
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Regolamento { $revision }
