# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = Quello che è stato chiesto di controllare, dal più vecchio. Vedrà cosa dice un dato quando lo apre.
queue-none = Non c’è niente in attesa.
queue-none-note = Le nuove richieste compaiono qui.
# Variables:
#   $at (Date) - When they asked.
asked-at = Richiesto il { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = modifica di un dato bloccato
# In place of the name of somebody who has given none.
nameless = Qualcuno senza nome
unknown-title = In questo momento non è possibile controllarlo.
unknown-note = Non siamo riusciti a sapere se lei può controllare i dati qui. Riprovi tra un po’.
not-yours = Questo spetta a qualcun altro qui.
gone = Qui non c’è niente da controllare. Forse la richiesta è stata annullata.
show-more = Mostra altri (ancora { $count })

## One detail

request-title = Controllare un dato
answer = Che cosa ha trovato?
answer-right = È giusto
# Of a change that somebody asks for.
answer-accept = La modifica è giusta
answer-wrong = È sbagliato, e so che cosa è giusto
answer-none = Non è stato possibile controllarlo
# Of a preferred name, which only the person themselves chooses.
answer-known = Questa persona è conosciuta con questo nome
answer-other = A questa persona serve un altro nome
how = Come lo ha controllato?
how-letter = Le è arrivata una lettera, e ha ripetuto una parola che c’era scritta
how-official-mail = Le è arrivato qualcosa di ufficiale a quell’indirizzo
how-document = Una patente o un altro documento d’identità
how-document-address = Una patente o un altro documento d’identità con questo indirizzo
how-voided-check = Un assegno annullato
how-payment = Il nome su un pagamento che ha inviato
how-in-use = Qui la chiamano così
how-in-person = Me lo ha detto di persona
how-other = In un altro modo
how-other-said = In quale modo?
how-other-note = In poche parole. La persona lo leggerà nel suo account. Non scriva che cosa dice un documento, né il suo numero.
how-other-missing = Scriva come lo ha controllato.
correction-same = È quello che c’è già. Se è giusto, scelga “{ $answer }”.
correction-asked = È quello che la persona chiede. Se è giusto, scelga “{ $answer }”.
correction-kept = È quello che c’è già. Per lasciarlo così, scelga “{ $answer }” e scriva il motivo.
reason = Motivo
reason-note = La persona lo leggerà nel suo account.
reason-missing = Scriva il motivo.
lock = Bloccare il dato
lock-note = La persona non può più modificarlo da sé. Chiede una modifica, e qualcuno la accetta.
save-answer = Salva risposta
seen-by = La persona vedrà il suo nome, “{ $name }”, accanto a quello che lei ha fatto.
told = Salvato. La persona viene avvisata per email che è stato fatto.
changed = Questo è cambiato dopo che lei lo ha aperto, quindi non è stato salvato niente. È mostrato com’è adesso. Lo guardi e risponda di nuovo. Quello che ha scritto è ancora qui.
answered-title = C’è già una risposta.
answered-note = Quello che ha indicato qui non è stato salvato.
came-accepted = La modifica è stata accettata.
came-refused = La modifica non è stata accettata.
came-nothing = Non è stato possibile controllarlo.
were-told = La persona è stata avvisata per email. Nel suo account può leggere questo, e chi lo ha fatto.
# Buttons.
lock-now = Blocca
unlock-now = Sblocca
make-tag = Fai il cartellino
too-many-picked = Sono già state scelte { $count } persone. Stampi prima i loro cartellini, poi faccia questo.

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = Dal suo nome si ricava “{ $username }”, che è già usato.
username-none-made = Dal suo nome non si può ricavare un nome utente.
answer-username = Ce n’è uno che può avere?
answer-given = Può avere questo
given-username = Nome utente
given-note = Resti vicino al suo nome. Solo lettere e trattini, senza numeri.
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = Sarà “{ $username }”.
given-missing = Lo scriva con lettere e trattini, in un solo alfabeto e senza numeri.
given-taken = “{ $username }” è già usato. Ne provi un altro.
given-unavailable = In questo momento non si può dare un nome utente a nessuno. Riprovi tra un po’.

## Putting something right with nobody having asked

person-lede = Per chi non usa il computer. Inserisca il suo indirizzo email completo.
open-record = Apri scheda
person-none = Non c’è nessun account con questo indirizzo, o niente che lei possa correggere.
put-right = Correggi

locked-lede = Questi dati cambiano solo su richiesta. Ne sblocchi uno, e la persona potrà di nuovo modificarlo da sé.
locked-none = Non c’è niente di bloccato.
locked-none-note = Quello che lei può sbloccare compare qui quando viene bloccato.
unlock-title = Sbloccare questo dato?
unlock-note = La persona potrà di nuovo modificarlo da sé, e viene avvisata per email.
unlocked-already = Era già sbloccato.
locked-again = È ancora bloccato: è stato sbloccato e bloccato di nuovo dopo l’apertura di questa pagina. Per sbloccarlo comunque, scelga di nuovo “{ $action }”.
