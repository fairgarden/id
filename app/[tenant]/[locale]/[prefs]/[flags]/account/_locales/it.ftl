## Their details

shown-preferred = Le altre persone vedranno “{ $name }” e non il suo nome anagrafico.
shown-legal = Le altre persone vedranno il suo nome anagrafico.
shown-when = Un servizio vede una modifica poco dopo il salvataggio, oppure al suo prossimo accesso a quel servizio.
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
standing-tag = Bloccato. È sul suo cartellino.
standing-legal = Bloccato. Usa il suo nome anagrafico.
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
change-note-tag = Il nome sul suo cartellino è bloccato, perché il cartellino resti giusto. I servizi continuano a riceverlo, finché chi controlla i dati qui non accetta la sua modifica. Può comunque smettere di condividerlo.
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

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = I servizi possono usarlo nell’indirizzo della sua pagina e su un cartellino. Deriva dal nome che usa, e cambia con quello.
username-unproven = Potrà avere un nome utente quando avrà verificato il suo indirizzo email, in cima a questa pagina.
username-legal = Questo mostrerebbe il suo nome anagrafico a chiunque abbia l’indirizzo della sua pagina o veda il suo cartellino.
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = Qualcuno usa già questo nome, quindi scelga che cosa distingue il suo.
username-too-many = Ha già avuto molti nomi utente. Torni a un nome che usava prima, oppure ne chieda uno a chi controlla i dati qui.
username-not-made = Da questo nome non si può ricavare un nome utente. Usi un altro nome, oppure ne chieda uno a chi controlla i dati qui.
username-unavailable = Non siamo riusciti a trovare il suo nome utente. Riapra questa pagina tra un po’.
username-too-many-tries = Ha provato molti nomi che qualcuno usa già. Può riprovare dalle { DATETIME($at, timeStyle: "short") }.
username-asked = Chi controlla i dati qui troverà un nome utente per lei.
tag-made = Il { DATETIME($made, dateStyle: "long") } è stato fatto un cartellino per lei.
# In place of a username.
username-none = Ancora nessuno
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = Già usato
username-not-used = Non in uso
username-once-saved = Quando salva, se è libero
username-once-verified = Dopo la verifica, se è libero
username-waiting = In attesa di risposta
# Buttons.
use-it = Usa questo
use-another-name = Usa un altro nome
get-username = Ottieni un nome utente
use-legal-name = Usa il mio nome anagrafico
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = Qualcuno usa già quel nome, quindi non ha ancora un nome utente. Veda “Nome utente” in questa pagina.
username-legal-now = Con quel nome, il suo nome utente mostrerebbe il suo nome anagrafico, quindi non ne ha ancora uno. Veda “Nome utente” in questa pagina.
username-none-now = Con quel nome non ha un nome utente. Veda “Nome utente” in questa pagina.
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = Il suo nome utente è “{ $username }”.
username-changed = Questo è cambiato dopo l’apertura della pagina.
# In the window that those buttons open.
username-would-be = Il suo nome utente sarebbe “{ $username }”.
username-taken-by = Qualcuno usa già “{ $username }”, quindi scelga che cosa distingue il suo.
shows-legal = Questo mostra il suo nome anagrafico.
shows-legal-note = Chiunque abbia l’indirizzo della sua pagina o veda il suo cartellino può leggerlo. I servizi con cui condivide il profilo lo ricevono, e non si può tornare indietro.
# A question, and the ways there are.
ways = Che cosa distingue il suo?
way-initial = L’iniziale di un secondo nome
way-initial-note = Tra il nome e il cognome.
way-last = Più lettere del cognome
way-last-note = Quante ne vuole.
way-other = Un altro nome con cui la chiamano
way-other-note = Un soprannome va bene se le persone lo usano.
way-ask = Chiedere a chi controlla i dati qui
way-ask-note = Vede il nome che usa e trova un nome utente simile. Riceverà un’email.
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = La conosceranno come “{ $name }”, e il suo nome utente sarà “{ $username }”.
username-locked = Il nome che preferisce è bloccato, quindi chieda a chi controlla i dati qui.
middle-initial = Iniziale del secondo nome
last-name = Cognome, o una parte
save-preferred-name = Salva il nome
changes-preferred = Questo cambia il nome che preferisce, che gli altri vedono.
# What is wrong with what they typed there.
initial-missing = Scriva una lettera.
last-name-missing = Scriva una parte del suo cognome.
other-name-missing = Scriva un nome con cui la chiamano.
username-none-of = Da questo non si può ricavare un nome utente. Scriva ogni parola in un solo alfabeto.
# Variables: as above.
username-same = Questo dà ancora “{ $username }”. Aggiunga una o due lettere.
username-taken-too = Qualcuno usa già anche “{ $username }”. Provi qualcos’altro.

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = Le sue cariche
positions-note = I servizi che sanno che lei è membro conoscono anche queste.
position-from = Dal giorno { DATETIME($from, dateStyle: "long") }.
position-from-until = Dal giorno { DATETIME($from, dateStyle: "long") } al giorno { DATETIME($until, dateStyle: "long") }.
position-until = Fino al giorno { DATETIME($until, dateStyle: "long") }.
position-begins = A partire dal giorno { DATETIME($from, dateStyle: "long") }.
position-begins-until = A partire dal giorno { DATETIME($from, dateStyle: "long") }, fino al giorno { DATETIME($until, dateStyle: "long") }.
position-meeting = Deciso in: { $meeting }, { DATETIME($on, dateStyle: "long") }.
position-minutes = Leggi il verbale
position-by-meetings = Cambia in una riunione.
position-by-hand = Cambia quando la modifica chi annota le cariche della sua organizzazione.

## What others did to their details

done-lede = Quello che le persone che controllano i dati qui hanno fatto ai suoi. Solo lei può vedere questo elenco.
done-none = Nessuno ha ancora fatto niente ai suoi dati.
done-none-note = Per farne verificare uno, lo chieda accanto a quel dato.
done-refused = La modifica che ha chiesto non è stata accettata.
# Of a username they asked for and were not given.
done-no-username = Non è stato dato nessun nome utente.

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
passkey-already = Questo dispositivo ha già una passkey per il suo account.
passkeys-preview = Questa è un’anteprima del sito. Una passkey aggiunta qui funziona solo qui.
passkeys-elsewhere = Aggiunte altrove
passkeys-elsewhere-note = Queste passkey funzionano solo sul sito in cui sono state aggiunte, non qui. Rimuova quelle che non riconosce.
remove-passkey-title = Rimuovere “{ $name }”?
remove-passkey-note = Non potrà più usarla per accedere. Potrebbe comparire ancora sul suo dispositivo: la elimini anche lì.
remove-passkey = Rimuovi la passkey
removing = Rimozione…
keep-passkey = Mantieni la passkey

## Signing out everywhere, under the passkeys

sign-out-everywhere = Esci ovunque
sign-out-everywhere-note = Uscirà da questo account su tutti i dispositivi. A ogni servizio viene chiesto di chiudere il suo accesso. Quello che condivide con ciascun servizio non cambia.
sign-out-everywhere-title = Vuole uscire ovunque?
sign-out-everywhere-after = Dopo dovrà accedere di nuovo su ogni dispositivo e in ogni servizio.
sign-out-everywhere-stay = Non uscire da questo account su questo dispositivo
signing-out = Uscita in corso…
signed-out-elsewhere = Altrove non c’è più accesso al suo account. A ogni servizio viene chiesto di chiudere il suo accesso.

## Connected services

services-declined = { $count ->
    [one] Ha scelto di non condividere uno dei dati richiesti.
   *[other] Ha scelto di non condividere { $count } dei dati richiesti.
}
remove-access = Rimuovi l’accesso
remove-access-title = Rimuovere l’accesso di { $client }?
remove-access-note = Il servizio non riceverà più nulla dal suo account. Al prossimo accesso dovrà chiederglielo di nuovo.
remove-access-note-name = Il servizio non riceverà più nulla dal suo account. Al prossimo accesso dovrà chiederglielo di nuovo. Il suo nome resterà su ciò che ha fatto lì.
keep-access = Mantieni l’accesso
services-note = Per condividere qualcosa che aveva rifiutato, rimuova l’accesso del servizio e acceda di nuovo, oppure lo condivida quando il servizio lo richiede. Ciò che un servizio mostra agli altri si sceglie da quel servizio.
written-to = Inviato a lei
written-note = Un servizio può farle inviare qualcosa. Quel servizio non riceve il suo indirizzo: lo riceve solo quello che fa la consegna.
written-email = Per email, l’ultima volta il { DATETIME($at, dateStyle: "long") }
written-mail = Al suo indirizzo postale, l’ultima volta il { DATETIME($at, dateStyle: "long") }
written-in-person = Al suo indirizzo di residenza, l’ultima volta il { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = Nessun servizio ha ancora chiesto nulla.
decisions-none-note = Il regolamento stabilisce che cosa può avere ciascuno.
decisions-note = Ogni decisione su ciò che è permesso viene registrata e conservata per i controlli.
read-the-policy = Leggi il regolamento
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Regolamento { $revision }
