site-description = Acceda a { $name } e scelga che cosa può vedere ogni servizio.

## Said on more than one page

status-error = Errore
status-information = Informazione
load-failed = Caricamento non riuscito.
no-scripts-title = Questa pagina ha bisogno di JavaScript
no-scripts-note = JavaScript è disattivato in questo browser. Lo attivi nelle impostazioni del browser, poi ricarichi questa pagina.
save-failed = Salvataggio non riuscito.
saving = Salvataggio…
sending = Invio…
loading = Caricamento…
optional = (facoltativo)
cancel = Annulla
go-to-account = Vai all’account
something-went-wrong = Qualcosa è andato storto
error-unreachable = Non riusciamo a contattare il server. Controlli la connessione e riprovi.
error-unanswered = Non è arrivata nessuna risposta, quindi non si sa se l’invio è riuscito. Controlli la connessione, poi riprovi.
error-unknown = Qualcosa è andato storto. Riprovi.
try-again = Riprova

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
home = Pagina iniziale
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
error-signed-out = Non c’è più accesso al suo account. Acceda di nuovo in un’altra scheda, poi torni qui e riprovi.
sign-in-elsewhere = Apri un’altra scheda per accedere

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
    .with-username = Il suo nome, il suo nome utente e come rivolgersi a lei: lingua, genere e pronomi.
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
scope-membership = Iscrizione e cariche
    .description = La sua iscrizione, tenuta da { $source }, e le cariche che ricopre.
scope-supplied = Quello che { $source } conserva su di lei.
scope-offline-access = Accesso continuo
    .description = Il servizio mantiene l’accesso anche quando non lo usa, finché lei non lo rimuove.

## Details that somebody checked, and the pages for checking them

verified = Verificato
not-verified = Non verificato
# Of a username that somebody asked for, as somebody else has the one of their name.
username-given = È stato dato un nome utente.
# A button beside their email address, which opens what is left to do.
verify-address = Verifica indirizzo
# What a detail reads, beside what it would: “Now”, “Change to”.
reads-now = Adesso
reads-then = Da cambiare in
reads-nothing = Ancora niente
# In place of what a detail would read, where they ask for it to be gone.
taken-away = Niente: il dato viene tolto.
# A group in the sidebar, for people who check other people's details, and its
# two pages: what waits for them, and putting something right with nobody
# having asked. Name no office or committee: an organization has its own.
checking-details = Controllo dei dati
checks = Dati da controllare
checks-person = Correggere un dato
checks-locked = Dati bloccati
name-tags = Cartellini
organization = Organizzazione
positions = Cariche
checks-waiting = { $count ->
    [one] { $count } in attesa
   *[other] { $count } in attesa
}
# A page of somebody's own account: what those people did to their details.
checks-done = Controlli sui suoi dati
checks-unproven = Potrà controllare qui i dati di altre persone quando il suo indirizzo email sarà verificato.

# Variables:
#   $since (Date) - When it was locked.
locked-since = Bloccato dal { DATETIME($since, dateStyle: "medium") }
done-by = { $name }, { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
done-by-gone = Qualcuno che non ha più un account qui, { DATETIME($at, dateStyle: "medium", timeStyle: "short") }

## The parts of an address

street-address = Via e numero
locality = Città o comune
region = Stato o regione
postal-code = Codice postale
country = Paese

## Passkeys, from the account page and from signing in

add-passkey = Aggiungi una passkey
adding = Aggiunta in corso…
add-failed = Non è stato possibile aggiungerla.

## Signing in to the account itself

sign-in = Accedi
not-signed-in = L’accesso non è stato effettuato
not-signed-in-cancelled = Ha annullato l’accesso.
not-signed-in-expired = L’accesso ha richiesto troppo tempo.
not-signed-in-not-kept = Il suo browser non ha conservato l’accesso. Consenta i cookie per questo sito, o lo apra in un altro browser.
not-signed-in-failed = L’accesso non è riuscito.
not-signed-in-since = Dopo l’apertura di questa pagina è stato chiuso l’accesso al suo account.

## A sign-in that is over: on its own page, and on the one that a tab left open is sent to

sign-in-ended = Questo accesso è terminato
sign-in-ended-lede = È scaduto o era già stato completato. Torni al servizio a cui voleva accedere e ricominci.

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
signed-out-everywhere-lede = Non c’è più accesso al suo account su nessun dispositivo. A ogni servizio viene chiesto di chiudere il suo accesso.
signed-out-of-lede = Su questo dispositivo non c’è più accesso a { $client } né a questo account.
sign-in-again = Accedi di nuovo
sign-out-everywhere = Esci ovunque
lost-device = Se un dispositivo è stato perso o rubato, rimuova qui anche la sua passkey. Si può ancora usare per accedere.
