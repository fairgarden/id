continue = Weiter
checking = Wird geprüft …
sign-in-failed = Die Anmeldung hat nicht geklappt.
status-warning = Achtung

## While it loads, and once it is over

signing-in = Sie werden angemeldet …
signed-in = Sie sind angemeldet
cancelled = Abgebrochen
returning = Wir bringen Sie zurück zu { $client } …
link-failed = Dieser Link hat nicht funktioniert.
other-browser = Machen Sie in Ihrem anderen Browser weiter
other-browser-lede = Diese Anmeldung wurde in einem anderen Browser begonnen. Öffnen Sie dort den Link aus der E-Mail oder geben Sie dort den Code aus der E-Mail ein.

## Which language to go on in

prefer-language = Ich kommuniziere lieber auf Deutsch

## Who is signing in

login-title = Bei { $client } anmelden
login-lede = Geben Sie Ihre E-Mail-Adresse ein, um Ihr Konto bei { $issuer } zu benutzen. Neu hier? Dann richten wir ein Konto für Sie ein.
login-note = Bevor { $client } etwas über Sie sieht, werden Sie gefragt.
use-passkey = Mit Passkey anmelden
email-address = E-Mail-Adresse
    .placeholder = name@example.com
email-missing = Geben Sie Ihre E-Mail-Adresse ein.

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = Benutzen Sie Ihren Passkey
passkey-wanted-lede = Das Konto für { $email } hat einen Passkey. Er ist vielleicht auf diesem Gerät oder auf Ihrem Handy.
email-code = Code per E-Mail senden
sending = Wird gesendet …

## The code from the email

code-title = Sehen Sie in Ihren E-Mails nach
code-lede = Wir haben einen Code an { $email } geschickt. Geben Sie ihn hier ein oder öffnen Sie den Link aus der E-Mail in diesem Browser.
code = Code
code-note = Sechs Ziffern. Der Code ist 15 Minuten gültig.
code-malformed = Geben Sie die sechs Ziffern aus der E-Mail ein.
code-resent = Gesendet. Der Code in der neuen E-Mail ersetzt den alten.
send-again = Erneut senden
send-again-in = Erneut senden in { $seconds } s
use-different-email = Andere E-Mail-Adresse
code-missing-note = Nichts bekommen? Sehen Sie in Ihrem Spam-Ordner nach oder lassen Sie sich den Code erneut senden.
mock-mailbox-title = Lokale Entwicklung.
mock-mailbox-note = Von hier werden keine E-Mails verschickt.
mock-mailbox-link = Im Test-Postfach lesen

## Somebody is signed in to it, who may not be who is asking

whose-title = Wer meldet sich an?
whose-lede-typed = Sie haben { $typed } eingegeben, aber diese Anmeldung ist für { $email }.
whose-lede = Diese Anmeldung ist für { $email }.
whose-note = Wenn das nicht Ihre Adresse ist oder ein Fehler darin steckt, fangen Sie neu an.
go-on-as = Weiter als { $email }
start-again = Neu anfangen

## A new account's name and gender

profile-title = Willkommen
profile-lede = Ergänzen Sie ein paar Angaben, um Ihr Konto einzurichten.
profile-note = Sie können diese Angaben in Ihrem Konto ändern. Wir teilen sie nur, wenn Sie zustimmen.

## A passkey, offered to a new account, and after signing in by email

passkey-title = Nächstes Mal schneller anmelden
passkey-lede = Fügen Sie einen Passkey hinzu. Dann melden Sie sich mit Fingerabdruck, Gesicht oder Bildschirmsperre an und müssen nicht auf eine E-Mail warten.
not-now = Nicht jetzt
passkey-own-device = Fügen Sie einen Passkey nur auf Ihrem eigenen Gerät hinzu, nicht auf einem, das Sie mit anderen teilen oder geliehen haben.
passkey-removed-title = Fügen Sie einen neuen Passkey hinzu
passkey-removed-lede = Ihre E-Mail-Adresse ist jetzt bestätigt. Deshalb haben wir die Passkeys entfernt, die vorher hinzugefügt wurden. Fügen Sie einen neuen hinzu, damit Sie beim Anmelden nicht auf eine E-Mail warten müssen.

## What the service may see

consent-title = Mit { $client } teilen?
consent-lede = Wählen Sie, was { $client } sehen darf. Sie können das später in Ihrem Konto ändern.
consent-failed = Das Speichern hat nicht geklappt.
allow = Erlauben
consent-policy = Die Regeln der Organisation legen fest, welche Daten { $client } bekommen darf.
read-the-policy = Regeln lesen
signed-in-as = Angemeldet als { $email }.
scope-name-stays = Auch wenn Sie das nicht mehr teilen, bleibt Ihr Name bei dem stehen, was Sie dort getan haben.
scope-empty = Noch nichts eingetragen.
member = Mitglied
member-since = Mitglied seit dem { DATETIME($day, dateStyle: "long") }
member-advisor = Beratend, nicht Mitglied
member-advisor-since = Beratend seit dem { DATETIME($day, dateStyle: "long") }, nicht Mitglied
member-probationary = Mitglied auf Probe
member-lapsed = Mitgliedschaft abgelaufen
member-suspended = Mitgliedschaft gesperrt
member-organizer = Richtet die Organisation ein
member-joined = Beigetreten am { DATETIME($day, dateStyle: "long") }
member-holds = Ämter und Ausschüsse:
member-comma = ,{ " " }
member-holds-none = Keine Ämter oder Ausschüsse
member-as-officer = Gilt bis zum Abschluss der Einrichtung als Vorstand
gender-is = Geschlecht:
language-is = Sprache:
pronouns-are = Pronomen auf Englisch:
not-shared = Nicht geteilt:
not-shared-unsaid = Ein Teil davon wird nicht geteilt, und { $source } nennt keinen Grund.
supplied-none = nichts
supplied-more = Und { $count } weitere
supplied-all = Alles von { $source } anzeigen
supplied-less = Weniger von { $source } anzeigen
supplied-cut = Es gibt noch mehr, wofür auf dieser Seite kein Platz ist.
supplied-unanswered = { $source } hat nicht geantwortet. Darum kann diese Seite nicht zeigen, was dort über Sie steht. Wenn Sie es erlauben, wird es trotzdem geteilt.
ask-again = { $source } noch einmal fragen
still-unanswered = { $source } antwortet noch immer nicht. Versuchen Sie es später noch einmal.
scope-unverified = Wird erst geteilt, wenn Sie den Link öffnen, den wir an { $email } geschickt haben.
scope-required = Wird immer geteilt
scope-verified = Geprüft
scope-sensitive = Sensible Daten
scope-source = Von { $source }
scope-unavailable = Nicht verfügbar für { $client }
scope-unexplained = Die Regeln der Organisation lassen das nicht zu.
legal-name-shown = Das ist Ihr amtlicher Name. Sie können stattdessen einen bevorzugten Namen teilen.
legal-name-locked = Das ist Ihr amtlicher Name, und er ist gesperrt. Wenn Sie einen anderen verwenden möchten, beantragen Sie in Ihrem Konto eine Änderung.
preferred-name-everywhere = Er wird in Ihrem Konto gespeichert. Jeder Dienst, mit dem Sie Ihr Profil teilen, sieht ihn kurz danach oder sobald Sie sich dort das nächste Mal anmelden.
preferred-name-missing = Geben Sie den Namen ein, den Sie bevorzugen.
use-name = Diesen Namen verwenden
legal-name-kept = Ihr amtlicher Name wird nicht geteilt.
legal-name-choice = Ihr amtlicher Name wird nur geteilt, wenn Sie ihn auswählen.
legal-name-needed = { $client } braucht Ihren amtlichen Namen und bekommt ihn. Andere sehen Ihren bevorzugten Namen, sobald Sie einen haben.
legal-name-allowed = Sie haben { $client } schon erlaubt, Ihren amtlichen Namen zu bekommen.

## Asked by itself: what the service may show the other people who use it

show-title = Was andere in { $client } sehen können
show-lede = Andere Personen, die { $client } nutzen, sehen, was Sie auswählen. Sie können das später über { $client } ändern.
save-choices = Auswahl speichern
phone-number-kept = Sie wird in Ihrem Konto gespeichert.
add-number = Diese Nummer hinzufügen
phone-number-wrong = Geben Sie eine Telefonnummer mit Ländervorwahl ein, zum Beispiel +1 555 010 0000.

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = Geben Sie Ihre E-Mail-Adresse ein, um Ihr Konto bei { $issuer } zu benutzen.
setup-key = Einrichtungsschlüssel
setup-key-note = Hier hat noch niemand ein Konto. Wer das erste anlegt, richtet diese Website ein, und zwar mit dem Schlüssel, den er oder sie dafür bekommen hat.
setup-key-again = Nur wenn Sie diese Website eröffnet haben und nicht mehr in Ihr Konto kommen: Geben Sie den Schlüssel und eine Adresse ein, deren E-Mails Sie lesen können.
setup-key-missing = Geben Sie den Einrichtungsschlüssel ein.
setup-key-wrong = Das ist nicht der Schlüssel für diese Website.
setup-none-title = Diese Website ist noch nicht bereit
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = Hier kann niemand ein Konto haben, bis die Person, die diese Website betreibt, einen Einrichtungsschlüssel festgelegt hat ({ $variable }).
setup-opening = Diese Website wird noch eingerichtet. Neue Konten gibt es, sobald die Mitglieder eingeladen werden.
setup-refused = Zu dieser Adresse gibt es kein Konto, und neue gibt es erst, wenn diese Website eingerichtet ist.
