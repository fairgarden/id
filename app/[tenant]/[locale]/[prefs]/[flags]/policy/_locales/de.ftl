policy-none = Diese Regeln gibt es nicht.
policy-builtin-lede = Die Regeln legen fest, wer hier was sehen und ändern darf und nach welchen Daten jeder Dienst Sie fragen darf.
policy-lede = Diese Regeln hat { $organization } für die eigenen Dienste festgelegt: wer was sehen und ändern darf und nach welchen Daten jeder Dienst Sie fragen darf.
policy-unnamed-lede = Diese Regeln hat die Organisation für ihre Dienste festgelegt: wer was sehen und ändern darf und nach welchen Daten jeder Dienst Sie fragen darf.
policy-builtin-note = Hier hat keine Organisation eigene Regeln festgelegt. Deshalb gelten die Regeln des Dienstes.
policy-recorded = Jede Entscheidung wird gespeichert. Die Entscheidungen über Ihre Daten finden Sie in Ihrem Konto, jeweils mit dem Ergebnis.

## When the rules are not the ones in force

refused = Diese Regeln gelten zurzeit nicht.
refused-detail = Solange die Organisation sie nicht unterschrieben hat, ist nichts möglich, wofür eine Entscheidung nötig ist.
unavailable = Die Regeln konnten nicht gelesen werden.
unavailable-detail = Bis das wieder geht, ist nichts möglich, wofür eine Entscheidung nötig ist. Versuchen Sie es in ein paar Minuten noch einmal.
undisclosed = Die Regeln liegen an einer anderen Stelle.
undisclosed-detail = Ein anderer Server trifft diese Entscheidungen. Er teilt nicht mit, welche Regeln er hat.
past-revision = Version { $revision }
past-revision-since = Dieser Dienst hat sie am { DATETIME($since, dateStyle: "long") } zum ersten Mal benutzt.
read-current = Die jetzt gültigen Regeln lesen

## Where the rules came from

revision = Version
built-from = Erstellt aus
built-from-commit = Commit { $commit }
signed = Unterschrieben
signed-with = Mit dem Schlüssel { $id }
kept-at = Gespeichert unter
download-policy = Für Open Policy Agent herunterladen
withheld = Einen Teil dieser Regeln behält die Organisation für sich, etwa ihre Vereinbarungen mit anderen. Dieser Teil fehlt hier.

## The rules themselves

read-source = { $path } lesen
hide-source = { $path } ausblenden
layer-organization = Von der Organisation
layer-from = Aus { $name }
settings = Einstellungen
read-settings = Die Einstellungen lesen, die die Regeln benutzen
hide-settings = Die Einstellungen ausblenden
