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
passkeys-none = Non ci sono ancora passkey. Senza una passkey si accede con un codice inviato per email.
passkeys-unsupported = Questo browser non può creare passkey.

## Connected services

services-declined = { $count ->
    [one] Ha scelto di non condividere uno dei dati richiesti.
   *[other] Ha scelto di non condividere { $count } dei dati richiesti.
}
remove-access = Rimuovi l’accesso
services-note = Per condividere qualcosa che aveva rifiutato, rimuova l’accesso del servizio e acceda di nuovo, oppure lo condivida quando il servizio lo richiede.

## What policy decided

decisions-none = Nessun servizio ha ancora chiesto nulla. Il regolamento stabilisce che cosa può avere ciascuno.
decisions-note = Ogni decisione viene registrata e conservata per i controlli.
read-the-policy = Leggi il regolamento
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Regolamento { $revision }

## Appearance

theme = Tema
theme-system = Come questo dispositivo
theme-light = Chiaro
theme-dark = Scuro
