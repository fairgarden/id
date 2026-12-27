# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = Was geprüft werden soll, das Älteste zuerst. Was in einer Angabe steht, sehen Sie, wenn Sie sie öffnen.
queue-none = Es wartet nichts.
queue-none-note = Neue Anträge erscheinen hier.
# Variables:
#   $at (Date) - When they asked.
asked-at = Beantragt am { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = Änderung einer gesperrten Angabe
# In place of the name of somebody who has given none.
nameless = Jemand ohne Namen
unknown-title = Das lässt sich gerade nicht prüfen.
unknown-note = Wir konnten nicht feststellen, ob Sie hier Angaben prüfen dürfen. Versuchen Sie es später noch einmal.
not-yours = Das macht hier jemand anderes.
gone = Hier gibt es nichts zu prüfen. Vielleicht wurde der Antrag zurückgezogen.
show-more = Mehr anzeigen (noch { $count })

## One detail

request-title = Eine Angabe prüfen
answer = Was haben Sie festgestellt?
answer-right = Sie stimmt
# Of a change that somebody asks for.
answer-accept = Die Änderung stimmt
answer-wrong = Sie stimmt nicht, und ich weiß, was richtig ist
answer-none = Ich konnte sie nicht prüfen
# Of a preferred name, which only the person themselves chooses.
answer-known = Man kennt die Person unter diesem Namen
answer-other = Die Person braucht einen anderen Namen
how = Wie haben Sie geprüft?
how-letter = Ein Brief ist angekommen, und die Person hat ein Wort daraus genannt
how-official-mail = Etwas Amtliches ist dort bei der Person angekommen
how-document = Ein Führerschein oder ein anderer Ausweis
how-document-address = Ein Führerschein oder ein anderer Ausweis mit dieser Adresse
how-voided-check = Ein ungültig gemachter Scheck
how-payment = Der Name auf einer Zahlung der Person
how-in-use = Man nennt die Person hier so
how-in-person = Die Person hat es mir selbst gesagt
how-other = Auf andere Weise
how-other-said = Auf welche Weise?
how-other-note = In wenigen Worten. Die Person liest es in ihrem Konto. Ohne das, was in einem Dokument steht, und ohne dessen Nummer.
how-other-missing = Schreiben Sie, wie Sie geprüft haben.
correction-same = Das steht schon da. Wenn es stimmt, wählen Sie „{ $answer }“.
correction-asked = Das ist beantragt. Wenn es stimmt, wählen Sie „{ $answer }“.
correction-kept = Das steht schon da. Soll es so bleiben, wählen Sie „{ $answer }“ und schreiben Sie den Grund.
reason = Grund
reason-note = Die Person liest ihn in ihrem Konto.
reason-missing = Schreiben Sie den Grund.
lock = Sperren
lock-note = Die Person kann die Angabe nicht mehr selbst ändern. Sie beantragt eine Änderung, und jemand nimmt sie an.
save-answer = Antwort speichern
seen-by = Die Person sieht Ihren Namen, „{ $name }“, neben dem, was Sie gemacht haben.
told = Gespeichert. Die Person erfährt per E-Mail, dass das gemacht wurde.
changed = Das hat sich geändert, nachdem Sie es geöffnet haben. Es wurde nichts gespeichert. Sie sehen es, wie es jetzt ist. Sehen Sie es sich an und antworten Sie noch einmal. Was Sie eingegeben haben, ist noch da.
answered-title = Das wurde schon beantwortet.
answered-note = Was Sie hier eingegeben haben, wurde nicht gespeichert.
came-accepted = Die Änderung wurde angenommen.
came-refused = Die Änderung wurde nicht angenommen.
came-nothing = Es ließ sich nicht prüfen.
were-told = Die Person wurde per E-Mail benachrichtigt. In ihrem Konto kann sie das lesen und auch, wer es war.
# Buttons.
lock-now = Sperren
unlock-now = Entsperren
make-tag = Namensschild erstellen
too-many-picked = { $count } sind schon ausgewählt. Drucken Sie zuerst diese und erstellen Sie dann dieses.

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = Der Name ergibt „{ $username }“, und das ist schon vergeben.
username-none-made = Aus dem Namen lässt sich kein Benutzername machen.
answer-username = Gibt es einen, den die Person haben kann?
answer-given = Sie kann diesen haben
given-username = Benutzername
given-note = Bleiben Sie nah am Namen. Nur Buchstaben und Bindestriche, keine Zahlen.
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = Daraus wird „{ $username }“.
given-missing = Schreiben Sie ihn mit Buchstaben und Bindestrichen, in einem Alphabet und ohne Zahlen.
given-taken = „{ $username }“ ist vergeben. Versuchen Sie einen anderen.
given-unavailable = Im Moment kann niemand einen Benutzernamen bekommen. Versuchen Sie es später noch einmal.

## Putting something right with nobody having asked

person-lede = Für Menschen, die keinen Computer benutzen. Geben Sie deren vollständige E-Mail-Adresse ein.
open-record = Eintrag öffnen
person-none = Es gibt kein Konto mit dieser Adresse, oder nichts darin, was Sie berichtigen können.
put-right = Berichtigen

locked-lede = Diese Angaben lassen sich nur auf Antrag ändern. Entsperren Sie eine, dann kann die Person sie wieder selbst ändern.
locked-none = Es ist nichts gesperrt.
locked-none-note = Was Sie entsperren können, erscheint hier, sobald es gesperrt ist.
unlock-title = Diese Angabe entsperren?
unlock-note = Die Person kann sie wieder selbst ändern und erfährt es per E-Mail.
unlocked-already = Das war schon entsperrt.
locked-again = Die Angabe ist noch gesperrt: Sie wurde entsperrt und wieder gesperrt, nachdem diese Seite geöffnet wurde. Um sie trotzdem zu entsperren, wählen Sie noch einmal „{ $action }“.
