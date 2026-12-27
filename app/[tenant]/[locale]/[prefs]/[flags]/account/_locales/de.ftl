## Their details

legal-name-verified = Ihr amtlicher Name wurde geprüft. Wenn Sie ihn ändern, muss er neu geprüft werden.
shown-preferred = Andere sehen dann „{ $name }“ und nicht Ihren amtlichen Namen.
shown-legal = Andere sehen dann Ihren amtlichen Namen.
shown-when = Ein Dienst sieht eine Änderung, sobald Sie sich dort das nächste Mal anmelden.
language-note = In dieser Sprache schreiben wir Ihnen. Auch Dienste, mit denen Sie Ihr Profil teilen, können Sie in dieser Sprache begrüßen.
mailing-address = Postanschrift
residential-address = Wohnanschrift
same-as-mailing = Gleich wie meine Postanschrift
address-verified = Diese Adresse wurde geprüft. Wenn Sie sie ändern, muss sie neu geprüft werden.
street-address = Straße und Hausnummer
locality = Stadt oder Ort
region = Bundesstaat oder Region
postal-code = Postleitzahl
country = Land
save-details = Daten speichern
check-this = Bitte prüfen Sie das.
saved = Gespeichert.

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
