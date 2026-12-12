your-account = Ihr Konto

## Until they prove their email address

status-warning = Achtung
verify-title = Bestätigen Sie Ihre E-Mail-Adresse.
verify-note = Öffnen Sie den Link, den wir an { $email } geschickt haben. Bis dahin geben wir Ihre Adresse nicht an Dienste weiter. Manche Dienste bitten Sie vielleicht, sie zuerst zu bestätigen.
verify-again = Link erneut senden
verify-sent = An { $email } gesendet.
verify-failed = Das Senden hat nicht geklappt.
verify-change = Andere Adresse
email-address = E-Mail-Adresse
send-link = Link senden

## While they have no passkey

passkey-missing-title = Fügen Sie einen Passkey hinzu.
passkey-missing-note = Melden Sie sich mit Fingerabdruck, Gesicht oder Bildschirmsperre an, statt jedes Mal auf eine E-Mail zu warten.

## Their details

your-details = Ihre Daten
name = Name
language-note = In dieser Sprache schreiben wir Ihnen. Auch Dienste, mit denen Sie Ihr Profil teilen, können Sie in dieser Sprache begrüßen.
phone-number = Telefonnummer
phone-number-note = Mit der Ländervorwahl, zum Beispiel +1 555 010 0000.
mailing-address = Postanschrift
residential-address = Wohnanschrift
same-as-mailing = Gleich wie meine Postanschrift
street-address = Straße und Hausnummer
locality = Stadt oder Ort
region = Bundesstaat oder Region
postal-code = Postleitzahl
country = Land
save-details = Daten speichern
check-this = Bitte prüfen Sie das.
saved = Gespeichert.

## Passkeys

passkeys = Passkeys
passkey-name = Name des Passkeys
save-name = Namen speichern
rename = Umbenennen
remove = Entfernen
passkey-unused = Hinzugefügt am { DATETIME($added, dateStyle: "medium") }, noch nicht benutzt
passkey-used = Hinzugefügt am { DATETIME($added, dateStyle: "medium") }, zuletzt benutzt am { DATETIME($used, dateStyle: "medium") }
passkey-synced = Synchronisiert
passkey-this-device = Nur auf diesem Gerät
passkeys-none = Sie haben noch keine Passkeys. Ohne Passkey melden Sie sich mit einem Code an, den wir Ihnen per E-Mail schicken.
passkeys-unsupported = Dieser Browser kann keine Passkeys erstellen.

## Connected services

connected-services = Verbundene Dienste
services-none = Sie haben sich noch bei keinem Dienst angemeldet.
services-declined = { $count ->
    [one] Sie haben eine Angabe nicht geteilt, um die der Dienst gebeten hat.
   *[other] Sie haben { $count } Angaben nicht geteilt, um die der Dienst gebeten hat.
}
remove-access = Zugriff entfernen
services-note = Möchten Sie etwas doch noch teilen? Entfernen Sie den Zugriff des Dienstes und melden Sie sich dort neu an. Oder teilen Sie es, wenn der Dienst wieder danach fragt.

## What policy decided

decisions = Entscheidungen nach den Regeln
decisions-none = Bisher hat kein Dienst nach Daten gefragt. Die Regeln der Organisation legen fest, welche Daten jeder Dienst bekommen darf.
decisions-note = Jede Entscheidung wird gespeichert und für Prüfungen aufbewahrt.
read-the-policy = Regeln lesen
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Regeln, Version { $revision }

## Appearance

appearance = Darstellung
theme = Design
theme-system = Wie auf diesem Gerät
theme-light = Hell
theme-dark = Dunkel
