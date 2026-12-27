## Their details

shown-preferred = Andere sehen dann „{ $name }“ und nicht Ihren amtlichen Namen.
shown-legal = Andere sehen dann Ihren amtlichen Namen.
shown-when = Ein Dienst sieht eine Änderung, sobald Sie sich dort das nächste Mal anmelden.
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

## What others did to their details

done-lede = Was diejenigen, die hier Angaben prüfen, mit Ihren gemacht haben. Nur Sie können diese Liste sehen.
done-none = Bisher hat niemand etwas mit Ihren Angaben gemacht.
done-none-note = Um eine bestätigen zu lassen, beantragen Sie es neben dieser Angabe.
done-refused = Die Änderung, um die Sie gebeten haben, wurde nicht angenommen.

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
passkeys-preview = Dies ist eine Vorschau der Website. Ein Passkey, den Sie hier hinzufügen, funktioniert nur hier.
passkeys-elsewhere = Anderswo hinzugefügt
passkeys-elsewhere-note = Diese funktionieren nur auf der Website, auf der sie hinzugefügt wurden, nicht hier. Entfernen Sie alle, die Sie nicht kennen.
remove-passkey-title = „{ $name }“ entfernen?
remove-passkey-note = Damit können Sie sich dann nicht mehr anmelden. Auf Ihrem Gerät kann er noch angezeigt werden; löschen Sie ihn auch dort.
remove-passkey = Passkey entfernen
removing = Wird entfernt…
keep-passkey = Passkey behalten

## Connected services

services-declined = { $count ->
    [one] Sie haben eine Angabe nicht geteilt, um die der Dienst gebeten hat.
   *[other] Sie haben { $count } Angaben nicht geteilt, um die der Dienst gebeten hat.
}
remove-access = Zugriff entfernen
remove-access-title = Zugriff für { $client } entfernen?
remove-access-note = Der Dienst bekommt nichts mehr aus Ihrem Konto. Wenn Sie sich das nächste Mal dort anmelden, muss er wieder fragen.
keep-access = Zugriff behalten
services-note = Möchten Sie etwas doch noch teilen? Entfernen Sie den Zugriff des Dienstes und melden Sie sich dort neu an. Oder teilen Sie es, wenn der Dienst wieder danach fragt. Was ein Dienst anderen zeigt, wählen Sie in diesem Dienst.

## What policy decided

decisions-none = Bisher hat kein Dienst nach Daten gefragt.
decisions-none-note = Die Regeln der Organisation legen fest, welche Daten jeder Dienst bekommen darf.
decisions-note = Jede Entscheidung wird gespeichert und für Prüfungen aufbewahrt.
read-the-policy = Regeln lesen
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Regeln, Version { $revision }
