site-description = Acceda a { $name } e scelga che cosa può vedere ogni servizio.

## Said on more than one page

status-error = Errore
status-information = Informazione
load-failed = Caricamento non riuscito.
save-failed = Salvataggio non riuscito.
saving = Salvataggio…
loading = Caricamento…
optional = (facoltativo)
cancel = Annulla
go-to-account = Vai all’account
something-went-wrong = Qualcosa è andato storto
error-unreachable = Non riusciamo a contattare il server. Controlli la connessione e riprovi.
error-unknown = Qualcosa è andato storto. Riprovi.

## The bar over every page, and the sidebar beside an account's

skip-to-content = Vai al contenuto principale
menu = Menu
close = Chiudi
account = Account
site-home = Pagina iniziale di { $name }

theme = Tema
theme-system = Auto
theme-light = Chiaro
theme-dark = Scuro

notifications = Notifiche
status-success = Fatto

your-account = Il suo account
your-services = I suoi servizi
your-details = I suoi dati
passkeys = Passkey
privacy = Privacy
what-you-share = Che cosa condivide
decisions = Che cosa ha deciso il regolamento
policy = Informativa sulla privacy

## The first page: the services someone has signed in to

your-services-lede = Tutti i servizi a cui ha effettuato l’accesso con questo account.
services-none = Non ha ancora effettuato l’accesso a nessun servizio.
services-none-note = Quando un servizio la manderà qui per accedere, comparirà in questa pagina.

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

## When the API refuses, in a language it does not speak

error-too-many = Troppi tentativi. Aspetti un po’, poi riprovi.
error-expired = È scaduto o è già stato usato. Ricominci da capo.
error-invalid = C’è qualcosa che non va. Controlli e riprovi.
error-refused = Non ha funzionato. Riprovi, oppure provi in un altro modo.
error-conflict = Qualcosa è cambiato da quando ha aperto questa pagina. La ricarichi e riprovi.

## Someone’s two names, asked as they set up and kept in their account

legal-name = Nome anagrafico
legal-name-note = Il suo nome come appare sui documenti ufficiali. Può servire a un servizio che gestisce denaro. Quando aggiunge il nome che preferisce, quello anagrafico resta privato, a meno che lei non scelga di condividerlo.
legal-name-missing = Scriva il suo nome anagrafico.
preferred-name = Nome che preferisce
preferred-name-note = Il nome con cui la chiamano, mostrato al posto di quello anagrafico. Un soprannome va bene se le persone lo usano. Scriva almeno un nome per intero: le consigliamo il nome e l’iniziale del cognome, come “Giulia R.”
name-too-long = Usi al massimo 200 caratteri.
preferred-name-initials = Scriva almeno un nome per intero, come “Giulia R.”
preferred-name-dotted = La chiamano con queste lettere? Se sì, le scriva senza punti, come “TJ”. Altrimenti scriva almeno un nome per intero, come “Giulia R.”
preferred-name-letters = Scriva un nome in lettere, senza emoji, simboli, @, _ o /.
preferred-name-legal = Questo è il suo nome anagrafico. Scriva un altro nome o lasci vuoto questo campo.
preferred-name-ask = La chiamano “{ $name }”?
preferred-name-ask-note = Se sì, scelga di nuovo “{ $action }”. Altrimenti scriva il nome che usano, con almeno un nome per intero.

## Their phone number, in their account and where they choose to show it

phone-number = Numero di telefono
phone-number-note = Con il prefisso internazionale, per esempio +1 555 010 0000.

## How to address someone, asked as they set up and kept in their account

language = Lingua
gender = Genere
gender-male = Maschile
gender-female = Femminile
gender-other = Altro
gender-unshared = Preferisco non dirlo
gender-missing = Scelga una risposta.
gender-why = Perché chiediamo il suo genere
gender-why-note = In molte lingue le parole cambiano secondo il genere della persona. Se ce lo dice, noi e i servizi con cui condivide il profilo possiamo rivolgerci a lei nel modo giusto.
pronouns = I suoi pronomi in inglese
pronouns-note = Per scrivere di lei in inglese, per esempio “They already did the chores.” Scelga un gruppo dall’elenco o scriva i suoi.
pronouns-invalid = Scriva quattro forme separate da “ / ”, per esempio they / them / their / themself.
pronouns-show = Mostra i suggerimenti
pronouns-clear = Cancella
pronouns-none = Non è nel nostro elenco, ma può usare i suoi pronomi.

## What a service may ask for

scope-openid = Il suo ID account
    .description = Permette al servizio di riconoscerla quando torna.
scope-email = Indirizzo email
    .description = Il suo indirizzo email, dopo che lo avrà confermato.
scope-email-shown = Indirizzo email visibile ad altre persone
    .description = Lo vedranno le altre persone che usano { $client }.
scope-profile = Profilo
    .description = Il suo nome e come rivolgersi a lei: lingua, genere e pronomi.
scope-legal-name = Nome anagrafico
    .description = Il suo nome come appare sui documenti ufficiali.
scope-phone = Numero di telefono
    .description = Il suo numero di telefono.
scope-phone-shown = Numero di telefono visibile ad altre persone
    .description = Lo vedranno le altre persone che usano { $client }.
scope-address = Indirizzo postale
    .description = Dove riceve la posta.
scope-residential-address = Indirizzo di residenza
    .description = Dove abita.
scope-offline-access = Accesso continuo
    .description = Il servizio mantiene l’accesso anche quando non lo usa, finché lei non lo rimuove.

## Passkeys, from the account page and from signing in

add-passkey = Aggiungi una passkey
adding = Aggiunta in corso…
add-failed = Non è stato possibile aggiungerla.

## Signing in to the account itself

sign-in = Accedi
sign-in-loading = Accesso
sign-in-title = Acceda al suo account
sign-in-lede = Veda che cosa condivide con ogni servizio e gestisca le sue passkey e i suoi dati.
sign-in-note = Con una passkey o con un codice inviato alla sua email. È la prima volta? Creeremo un account per lei.

## An error the provider could not hand back to the service

error-lede = Il servizio che l’ha mandata qui ha chiesto qualcosa che non possiamo fare.
error-no-detail = Non abbiamo altri dettagli.

## Signing out

sign-out = Esci
sign-out-title = Vuole uscire?
sign-out-lede = Uscirà dal suo account su questo dispositivo.
sign-out-asked-lede = { $client } ha chiesto di farla uscire. Uscirà dal suo account su questo dispositivo.
stay-signed-in = Non uscire
signed-out-title = Uscita completata
signed-out-lede = Su questo dispositivo non c’è più accesso al suo account.
signed-out-of-lede = Su questo dispositivo non c’è più accesso a { $client } né a questo account.
sign-in-again = Accedi di nuovo
