## Their details

shown-preferred = Andere sehen dann „{ $name }“ und nicht Ihren amtlichen Namen.
shown-legal = Andere sehen dann Ihren amtlichen Namen.
shown-when = Ein Dienst sieht eine Änderung kurz nach dem Speichern oder sobald Sie sich dort das nächste Mal anmelden.
language-note = In dieser Sprache schreiben wir Ihnen. Auch Dienste, mit denen Sie Ihr Profil teilen, können Sie in dieser Sprache begrüßen.
mailing-address = Postanschrift
residential-address = Wohnanschrift
same-as-mailing = Gleich wie meine Postanschrift
save-details = Daten speichern
check-this = Bitte prüfen Sie das.
saved = Gespeichert.
locked-meanwhile = Jemand, der hier Angaben prüft, hat gesperrt, was Sie geändert haben. Es wurde nichts gespeichert. Wählen Sie daneben „{ $action }“: Was Sie eingegeben haben, steht dort. Speichern Sie dann den Rest.
changed-meanwhile = Ihr Konto hat sich geändert, nachdem Sie diese Seite geöffnet haben. Es wurde nichts gespeichert. Sie sehen es, wie es jetzt ist, mit dem, was Sie eingegeben haben. Sehen Sie es sich an und speichern Sie noch einmal.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = Noch nichts zu bestätigen
standing-waiting = Wartet auf Prüfung
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = Gesperrt. Ihre Änderung wartet.
standing-tag = Gesperrt. Steht auf Ihrem Namensschild.
standing-legal = Gesperrt. Sie verwenden Ihren amtlichen Namen.
standing-unsaved = Nach dem Speichern nicht mehr bestätigt.
# Buttons.
ask-check = Prüfen lassen
ask-change = Änderung beantragen
see-change = Änderung ansehen
cancel-request = Antrag zurückziehen
see-why = Grund ansehen
send-request = Antrag senden
# Before they ask: who will see what.
ask-note = { $which ->
    [none] Wer hier Angaben prüft, sieht diese eine, so wie sie gespeichert ist.
    [legal] Wer hier Angaben prüft, sieht diese eine, so wie sie gespeichert ist, und Ihren amtlichen Namen, „{ $name }“, weil Sie keinen bevorzugten Namen haben.
   *[preferred] Wer hier Angaben prüft, sieht diese eine, so wie sie gespeichert ist, und den Namen, den Sie verwenden, „{ $name }“.
} Sonst ist nichts von Ihnen zu sehen. { $how ->
    [letter] Vielleicht bekommen Sie einen Brief.
   *[show] Vielleicht werden Sie gebeten, etwas zu zeigen.
}
ask-note-preferred = Wer hier Angaben prüft, sieht diesen Namen und sagt, ob man Sie unter ihm kennt.
change-note = Diese Angabe ist gesperrt, damit sie so bleibt, wie sie geprüft wurde. Dienste bekommen weiter, was jetzt dort steht, bis hier jemand Ihre Änderung annimmt. Sie können trotzdem aufhören, sie zu teilen.
change-note-tag = Der Name auf Ihrem Namensschild ist gesperrt, damit das Schild richtig bleibt. Dienste bekommen ihn weiter, bis hier jemand, der Angaben prüft, Ihre Änderung annimmt. Sie können trotzdem aufhören, ihn zu teilen.
change-seen = { $which ->
    [none] Wer hier Angaben prüft, sieht, was jetzt dort steht und was Sie beantragen.
    [legal] Wer hier Angaben prüft, sieht, was jetzt dort steht, was Sie beantragen, und Ihren amtlichen Namen, „{ $name }“, weil Sie keinen bevorzugten Namen haben.
   *[preferred] Wer hier Angaben prüft, sieht, was jetzt dort steht, was Sie beantragen, und den Namen, den Sie verwenden, „{ $name }“.
}
change-empty = Lassen Sie das leer, wenn die Angabe entfallen soll.
request-sent = Antrag gesendet.
request-canceled = Antrag zurückgezogen.
ask-stale = Das hat sich geändert, nachdem Sie die Seite geöffnet haben. Sie sehen es, wie es jetzt ist, mit dem, was Sie eingegeben haben. Sehen Sie es sich an und senden Sie es noch einmal.
ask-unlocked = Das ist jetzt entsperrt, Sie können es also selbst ändern. Schließen Sie das hier: Was Sie eingegeben haben, steht auf der Seite, und Sie können es speichern.

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = Dienste können ihn in der Adresse Ihrer Seite und auf einem Namensschild verwenden. Er entsteht aus dem Namen, den Sie verwenden, und ändert sich mit ihm.
username-unproven = Sie können einen Benutzernamen haben, sobald Sie oben auf dieser Seite Ihre E-Mail-Adresse bestätigt haben.
username-legal = Damit sieht jeder Ihren amtlichen Namen, der die Adresse Ihrer Seite hat oder Ihr Namensschild sieht.
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = So nennt sich hier schon jemand. Wählen Sie, was Ihren Namen unterscheidet.
username-too-many = Sie hatten schon viele Benutzernamen. Kehren Sie zu einem früheren Namen zurück, oder bitten Sie hier jemanden, der Angaben prüft, um einen.
username-not-made = Aus diesem Namen lässt sich kein Benutzername machen. Verwenden Sie einen anderen Namen, oder bitten Sie hier jemanden, der Angaben prüft, um einen.
username-unavailable = Wir konnten Ihren Benutzernamen nicht ermitteln. Öffnen Sie diese Seite später noch einmal.
username-too-many-tries = Sie haben viele Namen versucht, die schon vergeben sind. Ab { DATETIME($at, timeStyle: "short") } Uhr können Sie es wieder versuchen.
username-asked = Wer hier Angaben prüft, findet einen Benutzernamen für Sie.
tag-made = Für Sie wurde am { DATETIME($made, dateStyle: "long") } ein Namensschild erstellt.
# In place of a username.
username-none = Noch keiner
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = Vergeben
username-not-used = Nicht in Gebrauch
username-once-saved = Nach dem Speichern, falls noch frei
username-once-verified = Nach der Bestätigung, falls noch frei
username-waiting = Wartet auf Antwort
# Buttons.
use-it = Verwenden
use-another-name = Anderen Namen verwenden
get-username = Benutzernamen bekommen
use-legal-name = Amtlichen Namen verwenden
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = So nennt sich hier schon jemand, deshalb haben Sie noch keinen Benutzernamen. Sehen Sie auf dieser Seite unter „Benutzername“ nach.
username-legal-now = Mit diesem Namen würde Ihr Benutzername Ihren amtlichen Namen zeigen, deshalb haben Sie noch keinen. Sehen Sie auf dieser Seite unter „Benutzername“ nach.
username-none-now = Mit diesem Namen haben Sie keinen Benutzernamen. Sehen Sie auf dieser Seite unter „Benutzername“ nach.
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = Ihr Benutzername ist „{ $username }“.
username-changed = Das hat sich geändert, nachdem Sie die Seite geöffnet haben.
# In the window that those buttons open.
username-would-be = Ihr Benutzername wäre „{ $username }“.
username-taken-by = „{ $username }“ gehört schon jemandem. Wählen Sie, was Ihren Namen unterscheidet.
shows-legal = Das zeigt Ihren amtlichen Namen.
shows-legal-note = Jeder kann ihn lesen, der die Adresse Ihrer Seite hat oder Ihr Namensschild sieht. Dienste, mit denen Sie Ihr Profil teilen, erfahren ihn, und das lässt sich nicht zurücknehmen.
# A question, and the ways there are.
ways = Was unterscheidet Ihren Namen?
way-initial = Der erste Buchstabe eines zweiten Vornamens
way-initial-note = Zwischen Vornamen und Nachnamen.
way-last = Mehr von Ihrem Nachnamen
way-last-note = So viel davon, wie Sie möchten.
way-other = Ein anderer Name, mit dem man Sie anspricht
way-other-note = Ein Spitzname ist in Ordnung, wenn man Sie so nennt.
way-ask = Jemanden fragen, der hier Angaben prüft
way-ask-note = Die Person sieht den Namen, den Sie verwenden, und findet einen ähnlichen Benutzernamen. Sie bekommen eine E-Mail.
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = Man kennt Sie dann als „{ $name }“, und Ihr Benutzername ist „{ $username }“.
username-locked = Ihr bevorzugter Name ist gesperrt. Fragen Sie jemanden, der hier Angaben prüft.
middle-initial = Buchstabe
last-name = Nachname oder ein Teil davon
save-preferred-name = Namen speichern
changes-preferred = Das ändert Ihren bevorzugten Namen, den andere sehen.
# What is wrong with what they typed there.
initial-missing = Geben Sie einen Buchstaben ein.
last-name-missing = Geben Sie einen Teil Ihres Nachnamens ein.
other-name-missing = Geben Sie einen Namen ein, mit dem man Sie anspricht.
username-none-of = Daraus lässt sich kein Benutzername machen. Schreiben Sie jedes Wort in nur einem Alphabet.
# Variables: as above.
username-same = Das ergibt immer noch „{ $username }“. Fügen Sie ein, zwei Buchstaben hinzu.
username-taken-too = Auch „{ $username }“ ist schon vergeben. Versuchen Sie etwas anderes.

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = Ihre Ämter
positions-note = Dienste, die Sie als Mitglied kennen, kennen auch diese.
position-from = Seit { DATETIME($from, dateStyle: "long") }.
position-from-until = Seit { DATETIME($from, dateStyle: "long") }, bis { DATETIME($until, dateStyle: "long") }.
position-until = Bis { DATETIME($until, dateStyle: "long") }.
position-begins = Ab { DATETIME($from, dateStyle: "long") }.
position-begins-until = Ab { DATETIME($from, dateStyle: "long") }, bis { DATETIME($until, dateStyle: "long") }.
position-meeting = Beschlossen: { $meeting }, { DATETIME($on, dateStyle: "long") }.
position-minutes = Protokoll lesen
position-by-meetings = Es ändert sich in einer Versammlung.
position-by-hand = Es ändert sich, wenn es jemand ändert, der die Ämter Ihrer Organisation einträgt.

## What others did to their details

done-lede = Was diejenigen, die hier Angaben prüfen, mit Ihren gemacht haben. Nur Sie können diese Liste sehen.
done-none = Bisher hat niemand etwas mit Ihren Angaben gemacht.
done-none-note = Um eine bestätigen zu lassen, beantragen Sie es neben dieser Angabe.
done-refused = Die Änderung, um die Sie gebeten haben, wurde nicht angenommen.
# Of a username they asked for and were not given.
done-no-username = Es wurde kein Benutzername vergeben.

## Passkeys

passkey-name = Name des Passkeys
save-name = Namen speichern
rename = Umbenennen
remove = Entfernen
passkey-unused = Hinzugefügt am { DATETIME($added, dateStyle: "medium") }, noch nicht benutzt
passkey-used = Hinzugefügt am { DATETIME($added, dateStyle: "medium") }, zuletzt benutzt am { DATETIME($used, dateStyle: "medium") }
passkey-synced = Synchronisiert
passkey-this-device = Nur auf diesem Gerät
passkeys-none = Sie haben noch keine Passkeys.
passkeys-none-note = Ohne Passkey melden Sie sich mit einem Code an, den wir Ihnen per E-Mail schicken.
passkeys-unsupported = Dieser Browser kann keine Passkeys erstellen.
passkey-already = Dieses Gerät hat schon einen Passkey für Ihr Konto.
passkeys-preview = Dies ist eine Vorschau der Website. Ein Passkey, den Sie hier hinzufügen, funktioniert nur hier.
passkeys-elsewhere = Anderswo hinzugefügt
passkeys-elsewhere-note = Diese funktionieren nur auf der Website, auf der sie hinzugefügt wurden, nicht hier. Entfernen Sie alle, die Sie nicht kennen.
remove-passkey-title = „{ $name }“ entfernen?
remove-passkey-note = Damit können Sie sich dann nicht mehr anmelden. Auf Ihrem Gerät kann er noch angezeigt werden; löschen Sie ihn auch dort.
remove-passkey = Passkey entfernen
removing = Wird entfernt…
keep-passkey = Passkey behalten

## Signing out everywhere, under the passkeys

sign-out-everywhere = Überall abmelden
sign-out-everywhere-note = Sie werden auf allen Geräten von diesem Konto abgemeldet. Jeder Dienst wird angewiesen, Sie abzumelden. Was Sie mit den einzelnen Diensten teilen, bleibt unverändert.
sign-out-everywhere-title = Überall abmelden?
sign-out-everywhere-after = Danach müssen Sie sich auf jedem Gerät und in jedem Dienst neu anmelden.
sign-out-everywhere-stay = Auf diesem Gerät bei diesem Konto angemeldet bleiben
signing-out = Abmeldung läuft…
signed-out-elsewhere = Sie sind überall sonst abgemeldet. Jeder Dienst wird angewiesen, Sie abzumelden.

## Connected services

services-declined = { $count ->
    [one] Sie haben eine Angabe nicht geteilt, um die der Dienst gebeten hat.
   *[other] Sie haben { $count } Angaben nicht geteilt, um die der Dienst gebeten hat.
}
remove-access = Zugriff entfernen
remove-access-title = Zugriff für { $client } entfernen?
remove-access-note = Der Dienst bekommt nichts mehr aus Ihrem Konto. Wenn Sie sich das nächste Mal dort anmelden, muss er wieder fragen.
remove-access-note-name = Der Dienst bekommt nichts mehr aus Ihrem Konto. Wenn Sie sich das nächste Mal dort anmelden, muss er wieder fragen. Ihr Name bleibt bei dem stehen, was Sie dort getan haben.
keep-access = Zugriff behalten
services-note = Möchten Sie etwas doch noch teilen? Entfernen Sie den Zugriff des Dienstes und melden Sie sich dort neu an. Oder teilen Sie es, wenn der Dienst wieder danach fragt. Was ein Dienst anderen zeigt, wählen Sie in diesem Dienst.
written-to = An Sie geschickt
written-note = Ein Dienst kann Ihnen etwas schicken lassen. Er selbst erfährt Ihre Adresse nicht, nur der Dienst, der es zustellt.
written-email = Per E-Mail, zuletzt am { DATETIME($at, dateStyle: "long") }
written-mail = An Ihre Postanschrift, zuletzt am { DATETIME($at, dateStyle: "long") }
written-in-person = An Ihre Wohnanschrift, zuletzt am { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = Bisher hat kein Dienst nach Daten gefragt.
decisions-none-note = Die Regeln der Organisation legen fest, welche Daten jeder Dienst bekommen darf.
decisions-note = Jede Entscheidung darüber, was erlaubt ist, wird gespeichert und für Prüfungen aufbewahrt.
read-the-policy = Regeln lesen
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Regeln, Version { $revision }
