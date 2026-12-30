# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = Wer welches Amt hat. Die anderen Dienste Ihrer Organisation richten sich nach dieser Liste.
by-hand = Sie führen diese Liste von Hand.
by-hand-until = Sobald in Meetings gewählt wurde, ändern sich Wahlämter nur noch dort.
by-meetings = Wahlämter ändern sich in einer Versammlung. Den Rest dieser Liste führen Sie von Hand.
meetings-link = Zu Meetings
may-until = Sie können Ämter noch bis zum { DATETIME($on, dateStyle: "long") } ändern. Dann beginnt { $person }.
only-give = Die Dokumente Ihrer Organisation überlassen diese Liste jetzt jemand anderem. Dafür wird noch jemand gebraucht: { $positions }. Bisher haben Sie die Liste geführt, deshalb können Sie das einem anderen Mitglied geben. Sonst können Sie hier nichts ändern, und auch das nur, bis diese Person beginnt.
usual = In den Dokumenten Ihrer Organisation steht nicht, welche Ämter es gibt. Deshalb stehen hier die üblichen.
officers = Vorstandsämter
board = Vorstand
executive = Geschäftsführender Ausschuss
others = Andere Ämter
row-give = Dieses Amt vergeben
row-change = Ändern
row-see = Ansehen

## About one position

vacant = Dieses Amt hat gerade niemand.
held = { $person }
held-from = { $person }, seit { DATETIME($from, dateStyle: "medium") }
held-until = { $person }, bis { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }, seit { DATETIME($from, dateStyle: "medium") }, bis { DATETIME($until, dateStyle: "medium") }
held-begins = { $person }, ab { DATETIME($from, dateStyle: "medium") }
held-begins-until = { $person }, ab { DATETIME($from, dateStyle: "medium") }, bis { DATETIME($until, dateStyle: "medium") }
from = Seit { DATETIME($from, dateStyle: "long") }
from-until = Seit { DATETIME($from, dateStyle: "long") }, bis { DATETIME($until, dateStyle: "long") }
until = Bis { DATETIME($until, dateStyle: "long") }
begins = Ab { DATETIME($from, dateStyle: "long") }
begins-until = Ab { DATETIME($from, dateStyle: "long") }, bis { DATETIME($until, dateStyle: "long") }
from-unknown = Es ist nicht bekannt, seit wann.
somebody = Jemand, dessen Name hier nicht bekannt ist
waiting-count = { $count ->
    [one] { $count } Person hat sich noch nicht registriert
   *[other] { $count } Personen haben sich noch nicht registriert
}
elected = Wird gewählt
gone = Nicht mehr in Ihren Dokumenten
term = { $years ->
    [one] Jeweils { $years } Jahr
   *[other] Jeweils { $years } Jahre
}
seats = { $seats ->
    [one] { $seats } Sitz
   *[other] { $seats } Sitze
}

## One that is not listed

another = Ein anderes Amt
another-note = Für eines, das nicht in der Liste steht. Eine Organisation kann jedes Amt haben, das sie möchte, zum Beispiel eines für den Geräteschuppen.
another-name = Wie es heißt
another-open = Weiter

## Nothing to see

not-yours-title = Ämter trägt jemand anderes ein
not-yours-note = Ihre eigenen Ämter stehen bei Ihren Angaben. Wer Ämter eintragen darf, ergibt sich aus den Dokumenten Ihrer Organisation.
prove-first = Ihre E-Mail-Adresse muss bestätigt sein, bevor Sie sehen oder ändern können, wer welches Amt hat. Ob Sie das dürfen, stellt sich erst danach heraus.
none-such = Dieses Amt gibt es nicht.
unknown-title = Wir konnten nicht feststellen, was Sie ändern dürfen
unknown-note = Ein Dienst, der dafür gebraucht wird, hat nicht geantwortet. Versuchen Sie es später noch einmal.
