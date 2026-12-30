continue = Continua
checking = Verifica…
sign-in-failed = Accesso non riuscito.
status-warning = Attenzione

## While it loads, and once it is over

signing-in = Accesso in corso…
signed-in = Accesso effettuato
cancelled = Annullato
returning = La riportiamo a { $client }…
link-failed = Il link non ha funzionato.
other-browser = Continui nell’altro browser
other-browser-lede = Ha iniziato questo accesso in un altro browser. Apra lì il link ricevuto per email, oppure scriva lì il codice dell’email.

## Which language to go on in

prefer-language = Preferisco comunicare in italiano

## Who is signing in

login-title = Acceda a { $client }
login-lede = Scriva il suo indirizzo email per usare il suo account { $issuer }. È la prima volta? Ne creeremo uno per lei.
login-note = { $client } le chiederà il permesso prima di vedere qualsiasi informazione su di lei.
use-passkey = Accedi con una passkey
email-address = Indirizzo email
    .placeholder = name@example.com
email-missing = Scriva il suo indirizzo email.

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = Usi la sua passkey
passkey-wanted-lede = L’account di { $email } ha una passkey. Può essere su questo dispositivo o sul suo telefono.
email-code = Ricevi un codice per email
sending = Invio…

## The code from the email

code-title = Controlli la sua email
code-lede = Abbiamo inviato un codice a { $email }. Lo scriva qui, oppure apra il link dell’email in questo browser.
code = Codice
code-note = Sei cifre. Vale per 15 minuti.
code-malformed = Scriva le sei cifre ricevute per email.
code-resent = Inviato. Il codice della nuova email sostituisce quello precedente.
send-again = Invia di nuovo
send-again-in = Invia di nuovo tra { $seconds } s
use-different-email = Usa un’altra email
code-missing-note = Non è arrivato? Controlli la cartella dello spam, oppure lo invii di nuovo.
mock-mailbox-title = Sviluppo locale.
mock-mailbox-note = Da qui non vengono inviate email.
mock-mailbox-link = La legga nella casella di prova

## Somebody is signed in to it, who may not be who is asking

whose-title = Chi sta accedendo?
whose-lede-typed = Ha scritto { $typed }, ma questo accesso è per { $email }.
whose-lede = Questo accesso è per { $email }.
whose-note = Se non è il suo indirizzo, o se contiene un errore, ricominci.
go-on-as = Continua come { $email }
start-again = Ricomincia

## A new account's name and gender

profile-title = Le diamo il benvenuto
profile-lede = Aggiunga qualche dato per configurare il suo account.
profile-note = Può cambiare questi dati nel suo account. Li condividiamo solo con il suo consenso.

## A passkey, offered to a new account, and after signing in by email

passkey-title = La prossima volta acceda più in fretta
passkey-lede = Aggiunga una passkey per accedere con l’impronta digitale, il volto o il blocco schermo, senza aspettare un’email.
not-now = Non ora
passkey-own-device = La aggiunga solo su un dispositivo suo, non su uno condiviso o in prestito.
passkey-removed-title = Aggiunga una nuova passkey
passkey-removed-lede = Ora che il suo indirizzo email è confermato, abbiamo rimosso le passkey aggiunte in precedenza. Ne aggiunga una nuova per accedere senza aspettare un’email.

## What the service may see

consent-title = Condividere con { $client }?
consent-lede = Scelga che cosa può vedere { $client }. Potrà cambiare idea in seguito, dal suo account.
consent-failed = Salvataggio non riuscito.
allow = Consenti
consent-policy = Il regolamento stabilisce che cosa può chiedere { $client }.
read-the-policy = Leggi il regolamento
signed-in-as = Accesso effettuato come { $email }.
scope-name-stays = Anche se smette di condividerlo, il suo nome resterà su ciò che ha fatto lì.
scope-empty = Non c’è ancora nulla.
member = Membro
member-since = Membro dal { DATETIME($day, dateStyle: "long") }
member-advisor = Consulenza, senza iscrizione
member-advisor-since = Consulenza dal { DATETIME($day, dateStyle: "long") }, senza iscrizione
member-probationary = Iscrizione in prova
member-lapsed = Iscrizione scaduta
member-suspended = Iscrizione sospesa
member-organizer = Configurazione dell’organizzazione in corso
member-joined = Data di iscrizione: { DATETIME($day, dateStyle: "long") }
member-holds = Cariche e comitati:
member-comma = ,{ " " }
member-holds-none = Nessuna carica né comitato
member-as-officer = Con una carica direttiva fino al termine della configurazione
gender-is = Genere:
language-is = Lingua:
pronouns-are = Pronomi in inglese:
not-shared = Non condiviso:
not-shared-unsaid = Una parte non viene condivisa, e { $source } non dice perché.
supplied-none = niente
supplied-more = E altro: { $count }
supplied-all = Mostra tutto da { $source }
supplied-less = Mostra meno da { $source }
supplied-cut = C’è dell’altro, per cui in questa pagina non c’è spazio.
supplied-unanswered = { $source } non ha risposto, quindi questa pagina non può mostrare che cosa ha su di lei. Se lo consente, sarà condiviso comunque.
ask-again = Chiedi di nuovo a { $source }
still-unanswered = { $source } continua a non rispondere. Riprovi tra un po’.
scope-unverified = Non verrà condiviso finché non apre il link inviato a { $email }.
scope-required = Sempre condiviso
scope-verified = Verificato
scope-sensitive = Dato sensibile
scope-source = Da { $source }
scope-unavailable = Non disponibile per { $client }
scope-unexplained = Le regole dell’organizzazione non lo permettono.
legal-name-shown = Questo è il suo nome anagrafico. Può condividere invece il nome che preferisce.
legal-name-locked = Questo è il suo nome anagrafico, ed è bloccato. Per usarne un altro, chieda una modifica dal suo account.
preferred-name-everywhere = Resta nel suo account. Ogni servizio con cui condivide il profilo lo vedrà poco dopo, oppure al suo prossimo accesso a quel servizio.
preferred-name-missing = Scriva il nome che preferisce.
use-name = Usa questo nome
legal-name-kept = Il suo nome anagrafico non viene condiviso.
legal-name-choice = Il suo nome anagrafico viene condiviso solo se lo seleziona.
legal-name-needed = { $client } ha bisogno del suo nome anagrafico e lo riceverà. Le altre persone vedono il nome che preferisce, quando ne ha uno.
legal-name-allowed = Ha già autorizzato { $client } a ricevere il suo nome anagrafico.

## Asked by itself: what the service may show the other people who use it

show-title = Che cosa possono vedere gli altri in { $client }
show-lede = Le altre persone che usano { $client } vedranno ciò che seleziona. Potrà cambiarlo in seguito, da { $client }.
save-choices = Salva le scelte
phone-number-kept = Resta nel suo account.
add-number = Aggiungi questo numero
phone-number-wrong = Scriva un numero di telefono con il prefisso internazionale, per esempio +1 555 010 0000.

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = Scriva il suo indirizzo email per usare il suo account { $issuer }.
setup-key = Chiave di configurazione
setup-key-note = Qui nessuno ha ancora un account. Chi crea il primo configura questo sito, con la chiave che ha ricevuto per farlo.
setup-key-again = Solo se ha aperto Lei questo sito e non riesce più a entrare nel Suo account: inserisca la chiave e un indirizzo di cui può leggere la posta.
setup-key-missing = Scriva la chiave di configurazione.
setup-key-wrong = Non è la chiave di questo sito.
setup-none-title = Questo sito non è ancora pronto
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = Nessuno può avere un account qui finché chi ha messo online questo sito non gli assegna una chiave di configurazione ({ $variable }).
setup-opening = Questo sito è ancora in fase di configurazione. Si potranno creare nuovi account quando i suoi membri saranno invitati.
setup-refused = Non c’è nessun account con questo indirizzo, e se ne potranno creare di nuovi quando questo sito sarà configurato.
