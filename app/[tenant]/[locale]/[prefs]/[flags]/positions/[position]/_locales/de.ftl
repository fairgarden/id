# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = Sie

## The page of one position

trail = Wo diese Seite ist
trail-more = Weitere Ebenen
holders = Wer es hat
elected-elsewhere = Dies ist ein Wahlamt. Es ändert sich in einer Versammlung und nicht hier.
gone = Dieses Amt gibt es in den Dokumenten Ihrer Organisation nicht mehr.
gone-end = Hat es noch jemand, können Sie das hier beenden.
not-yours = Wer dieses Amt hat, trägt hier jemand anderes ein.
at-meeting = { $meeting }, { DATETIME($on, dateStyle: "long") }.
minutes = Protokoll lesen
decided-since = In das Amt wurde auch jemand gewählt: { $meeting }, { DATETIME($on, dateStyle: "long") }.
end = Beenden …
waits = Sie bekommt das Amt, sobald sich jemand mit dieser Adresse registriert.
stop-waiting = Zurücknehmen …

## Giving it to somebody

give = Dieses Amt vergeben
give-more = An jemand anderen vergeben
seats-taken = { $seats ->
    [one] Es gibt einen Sitz. Wem Sie das Amt geben, ersetzt also, wer es jetzt hat.
   *[other] Alle { $seats } Sitze sind besetzt. Wem Sie das Amt geben, ersetzt also jemanden, der es jetzt hat.
}
member = Mitglied
member-note = Ein Teil des Namens, unter dem man die Person kennt, oder ihr Benutzername.
find = Mitglieder suchen
find-again = Jemand anderen suchen
found = { $count ->
    [one] { $count } Person gefunden
   *[other] { $count } Personen gefunden
}
found-more = Es gibt noch mehr. Schreiben Sie mehr vom Namen, um sie zu finden.
found-none = Niemand mit diesem Namen gefunden. Nur ordentliche Mitglieder können ein Amt bekommen.
choose = Auswählen
give-to = { $position }: { $person }
place = Wer es jetzt hat
in-place = Anstelle von { $person }, die Amtszeit ist vorbei
in-place-to-come = Anstelle von { $person }, die Amtszeit hat noch nicht begonnen
as-well = Zusätzlich zu { $person }
as-well-all = Zusätzlich zu allen, die es jetzt haben
first-day = Erster Tag
first-day-note = Für heute lassen Sie das Feld leer.
first-day-note-place = Wird jemand ersetzt, hat diese Person das Amt bis dahin.
term-ends = Ende der Amtszeit
term-ends-note = Lassen Sie das Feld leer, wenn kein Tag feststeht. Das Amt läuft auch nach diesem Tag weiter, bis es hier beendet wird.
term-said = { $years ->
    [one] In Ihren Dokumenten steht ein Jahr.
   *[other] In Ihren Dokumenten stehen { $years } Jahre.
}
give-now = Amt vergeben

## The question before something ends

end-trail = Beenden
end-title = Hat { $person } dieses Amt nicht mehr: { $position }?
end-lede = Es endet heute. Dass die Person das Amt hatte und bis wann, bleibt festgehalten.
end-own = Das ist Ihr eigenes Amt. Danach können Sie vielleicht nicht mehr eintragen, wer welches Amt hat.
end-how = Wie ging es zu Ende?
end-term-over = Die Amtszeit ist vorbei
end-resigned = Durch Rücktritt
end-removed = Durch Abberufung
keep = Zurück, ohne es zu beenden
stop-title = { $position }: Amt von { $email } zurücknehmen?
stop-lede = Wer sich mit dieser Adresse registriert, bekommt das Amt dann nicht.
stop-now = Zurücknehmen
stop-keep = Zurück, ohne es zurückzunehmen
withdraw-title = { $position }: Amt von { $person } zurücknehmen?
withdraw-lede = Die Person sollte das Amt ab { DATETIME($from, dateStyle: "long") } haben und bekommt es nun nicht. Dass es vergeben war, bleibt festgehalten.

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = Verlauf
history-none = Bisher ist nichts eingetragen.
was-elected = { $person } wurde gewählt
was-filled = { $person } hat es von einer Versammlung bekommen
was-given = { $person } hat es bekommen
was-founding = { $person } hatte es, als diese Aufzeichnung begann
was-over = Die Amtszeit von { $person } ging zu Ende
was-resigned = { $person } ist zurückgetreten
was-removed = { $person } wurde abberufen
was-never = { $person } hat das Amt nie angetreten
taken-back = So war es nie: Das Protokoll wurde berichtigt.
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = Schon bevor diese Aufzeichnung begann
written-by = Eingetragen von { $name }, { DATETIME($at, dateStyle: "medium") }
written = Eingetragen am { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = Das Amt ist vergeben.
told-given-later = Es ist eingetragen. Ab dem ersten Tag hat die Person das Amt.
told-handed = Das Amt ist übergeben, und beide Amtszeiten sind festgehalten.
told-handed-later = Es ist eingetragen. Das Amt wird an diesem ersten Tag übergeben, und bis dahin ändert sich nichts.
told-ended = Es ist beendet, und das ist festgehalten.
told-withdrawn = Es ist zurückgenommen. Die Person tritt das Amt nicht an.
told-stopped = Es ist zurückgenommen. Mit dieser Adresse bekommt es niemand mehr.
nothing-changed = Es wurde nichts geändert.
why-changed = Jemand anderes hat das geändert, während Sie es offen hatten. So steht es jetzt.
why-elected = Dies ist ein Wahlamt. Es ändert sich in einer Versammlung.
why-holds = Die Person hat das Amt schon. Für eine neue Amtszeit vergeben Sie es anstelle der jetzigen.
why-seats = An diesem Tag sind alle Sitze besetzt.
why-not-member = Nur ordentliche Mitglieder können ein Amt bekommen, und das ist diese Person gerade nicht.
why-not-themselves = Sie können sich dieses Amt nicht selbst geben: Wer es hat, führt von da an diese Liste. Wählen Sie ein anderes Mitglied.
why-over = Es war schon beendet.
why-last = Danach könnte niemand mehr eintragen, wer welches Amt hat. Geben Sie zuerst jemand anderem ein Amt, mit dem das geht.
why-until = Der letzte Tag der Amtszeit liegt vor dem ersten.
why-before = Der erste Tag liegt vor dem ersten Tag der Person, die das Amt bis dahin hat.
why-too-long = Der Name des Amts ist zu lang. Er kann { $most } Buchstaben haben.
why-another = Ein anderes Amt heißt schon so.
why-several = Mehrere Ämter heißen so. Wählen Sie es in der Liste der Ämter aus.
all-positions = Alle Ämter
why-missing = Etwas blieb leer oder ist kein Datum. Versuchen Sie es noch einmal.
why-refused = Das trägt hier jemand anderes ein.
why-documents = Die Dokumente Ihrer Organisation sind von dem Dienst, der sie führt, noch nicht angekommen. Versuchen Sie es später noch einmal.
why-signed-out = Sie waren abgemeldet. Melden Sie sich an und versuchen Sie es dann noch einmal.
