policy-none = Diese Regeln gibt es nicht.
privacy-lede = Was Ihr Konto über Sie speichert, wer es bekommt, wie lange es gespeichert wird und was Sie tun können.
kept = Was über Sie gespeichert wird
kept-email = Um Sie anzumelden und Ihnen wegen Ihres Kontos zu schreiben.
kept-profile = Ihr amtlicher Name, Ihr bevorzugter Name, falls Sie einen angegeben haben, Ihre Sprache und wie wir Sie ansprechen. Geschlecht und Pronomen können Sie weglassen.
# Of what services have for them in the address of their page, such as “maya-o”.
kept-username = Ihr Benutzername und Ihre früheren, damit sie nie zu jemand anderem führen. Sie erhalten ihn, wenn Sie beitreten möchten; auch das wird gespeichert. Gibt es Ihr Konto nicht mehr, bleibt nur ein Zeichen, dass sie vergeben sind; lesen kann es niemand.
kept-if-given = Nur, wenn Sie sie angeben.
checked = Was geprüft wurde
kept-checks = Was Sie prüfen lassen wollten; wer hier Angaben prüft, sieht davon jeweils nur eine. Und was damit gemacht wurde: wie, von wem und wann. Nie eine Nummer oder eine Kopie eines Dokuments.
kept-name-tags = Was auf jedem Ihrer Namensschilder steht, wer es erstellt hat und wann. Hat es die Farbe Ihres Amtes oder Ausschusses, steht auch das darauf. Wer hier Namensschilder erstellt, kann das sehen.
kept-passkeys = Womit sie geprüft werden, wie jeder heißt und wann er zuletzt verwendet wurde. Ihr Fingerabdruck oder Gesicht verlässt nie Ihr Gerät.
sign-ins = Wo Sie angemeldet sind
kept-sign-ins = Jeder Browser, in dem Sie angemeldet sind, und die Dienste, die Sie von dort aus genutzt haben.
written-to = Was Ihnen geschickt wurde
kept-written-to = Welche Dienste Ihnen etwas schicken ließen, an welche Ihrer Adressen und wann zuletzt. Nicht, was es war.
kept-decisions = Jedes Mal, wenn eine Regel etwas zu Ihrem Konto erlaubt oder abgelehnt hat, und warum.
cookies = Cookies
kept-cookies = Einige wenige in Ihrem Browser: damit Sie angemeldet bleiben und damit Ihre Sprache und die Darstellung der Seiten gespeichert bleiben. Keines verfolgt Sie auf anderen Websites.
shared = Wer es bekommt
shared-note = Ein Dienst bekommt nur, womit Sie bei der Anmeldung einverstanden sind. Er erfährt, wenn sich davon etwas ändert und wenn Sie sich abmelden. Sie erfahren, wonach er fragt, worauf er nicht verzichten kann und was die Regeln ihm vorenthalten.
services-here = Bei diesen Diensten melden Sie sich mit diesem Konto an
service-keeps = { $service } speichert ebenfalls Angaben über Sie. Andere Dienste bekommen sie nur, wenn Sie einverstanden sind.
service-delivers = { $service } stellt zu, was die anderen für Sie haben. Deshalb erfährt dieser Dienst bei Bedarf Ihre E-Mail-Adresse oder Postanschrift, ohne Sie vorher zu fragen. Die anderen erfahren sie nicht.
shared-hosts = Auch die Unternehmen, die diese Website hosten und ihre E-Mails zustellen, verarbeiten diese Daten.
how-long = Wie lange es gespeichert wird
how-long-account = Solange Sie ein Konto haben
how-long-shared = { $time }, oder bis Sie es beenden
choices = Was Sie tun können
choice-details = Ihre Angaben ansehen und berichtigen
choice-sharing = Ansehen, was jeder Dienst bekommt, und es beenden
choice-decisions = Ansehen, was über Sie entschieden wurde und warum
choice-remove = Wenn Ihr Konto gelöscht werden soll, wenden Sie sich an { $keeper }. Was darüber entschieden wurde, bleibt so lange gespeichert wie oben angegeben.
about = Was wir mit dem tun, was wir über Menschen wissen
cited-bylaws = Abschnitt { $number } der Satzung (für Mitglieder)
cited-procedures = { $place }, in den Richtlinien und Verfahren (für Mitglieder)
rules = Die Regeln dahinter
rules-note = Die Regeln legen fest, wer hier was sehen und ändern darf und nach welchen Daten jeder Dienst Sie fragen darf.
policy-builtin-note = Hier hat keine Organisation eigene Regeln festgelegt. Deshalb gelten die Regeln des Dienstes.
policy-recorded = Jede Entscheidung darüber, was erlaubt ist, wird gespeichert. Die Entscheidungen über Ihre Daten finden Sie in Ihrem Konto, jeweils mit dem Ergebnis.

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
read-rego = Rego lesen
hide-rego = Rego ausblenden
layer-organization = Von der Organisation
layer-from = Aus { $name }
settings = Einstellungen
read-settings = Die Einstellungen lesen, die die Regeln benutzen
hide-settings = Die Einstellungen ausblenden
