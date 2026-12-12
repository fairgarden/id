your-account = Il suo account

## Until they prove their email address

status-warning = Attenzione
verify-title = Confermi il suo indirizzo email.
verify-note = Apra il link che abbiamo inviato a { $email }. Fino ad allora i servizi non vedranno il suo indirizzo, e alcuni potrebbero chiederle di confermarlo prima.
verify-again = Invia di nuovo il link
verify-sent = Inviato a { $email }.
verify-failed = Invio non riuscito.
verify-change = Usa un altro indirizzo
email-address = Indirizzo email
send-link = Invia il link

## While they have no passkey

passkey-missing-title = Aggiunga una passkey.
passkey-missing-note = Acceda con l’impronta digitale, il volto o il blocco schermo, invece di aspettare un’email ogni volta.

## Their details

your-details = I suoi dati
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

passkeys = Passkey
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

connected-services = Servizi collegati
services-none = Non ha ancora effettuato l’accesso a nessun servizio.
services-declined = { $count ->
    [one] Ha scelto di non condividere uno dei dati richiesti.
   *[other] Ha scelto di non condividere { $count } dei dati richiesti.
}
remove-access = Rimuovi l’accesso
services-note = Per condividere qualcosa che aveva rifiutato, rimuova l’accesso del servizio e acceda di nuovo, oppure lo condivida quando il servizio lo richiede.

## What policy decided

decisions = Che cosa ha deciso il regolamento
decisions-none = Nessun servizio ha ancora chiesto nulla. Il regolamento stabilisce che cosa può avere ciascuno.
decisions-note = Ogni decisione viene registrata e conservata per i controlli.
read-the-policy = Leggi il regolamento
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Regolamento { $revision }

## Appearance

appearance = Aspetto
theme = Tema
theme-system = Come questo dispositivo
theme-light = Chiaro
theme-dark = Scuro
