# The page of one position, for whoever writes down who holds it: Secretary, Treasurer, Tool Shed Keeper; and the question before
# somebody’s ends. Say “position”, and not “role” or “office”. What it is called is never translated: it comes from the
# organization’s own documents.

## About one position

# Beside the name of whoever reads the page.
you = You

## The page of one position

# What the way from all of them to this one is called, for somebody who hears the page; and a button in it that opens the levels there is no room for.
trail = Where this page is
trail-more = More levels
holders = Who holds it
# Where it changes at a meeting. A link to Meetings comes after it.
elected-elsewhere = This is an elected position, so it changes at a meeting and not here.
# In its place for one that the organization’s documents had before, wherever that changed until then.
gone = Your organization’s documents don’t have this position any more.
# After it, for somebody who may.
gone-end = If somebody still holds it, you can end that here.
not-yours = Somebody else writes down who holds this position.
# Under somebody's name, and after what is said of them: the meeting that decided it. The link “Read the Minutes” comes after it.
# Variables:
#   $meeting (String) - What the meeting was called.
#   $on (Date) - Its day.
at-meeting = { $meeting }, { DATETIME($on, dateStyle: "long") }.
minutes = Read the Minutes
# Under somebody who was given it by hand and has yet to begin, where a meeting has elected somebody to it after that. The link “Read
# the Minutes” comes after it, and the button “Take It Back…” is under it.
# Variables:
#   $meeting (String) - What the meeting was called.
#   $on (Date) - Its day.
decided-since = Somebody was elected to it as well: { $meeting }, { DATETIME($on, dateStyle: "long") }.
# A button under somebody's name, which leads to a question.
end = End…
# Under an address that nobody has signed up with yet, which was given the position. The button leads to a question, and is under
# somebody who has yet to begin as well.
waits = They have the position once they sign up with this address.
stop-waiting = Take It Back…

## Giving it to somebody

give = Give this position
# The same where somebody holds it: in their place, or as well.
give-more = Give it to somebody else
# Variables:
#   $seats (Number) - How many there are.
seats-taken = { $seats ->
    [one] There is one seat, so whoever you give it to takes the place of whoever holds it now.
   *[other] All { $seats } seats are taken, so whoever you give it to takes the place of somebody who holds it now.
}
member = Member
member-note = Part of the name they go by, or their username.
find = Find Members
find-again = Find Somebody Else
# Variables:
#   $count (Number) - How many.
found = { $count ->
    [one] { $count } person found
   *[other] { $count } people found
}
found-more = There are more. Write more of the name to find them.
found-none = Nobody found by that name. Only a member in good standing can be given a position.
# A button under each of their names.
choose = Choose
# Over the form for the last step.
# Variables:
#   $person (String) - Who is to have it.
#   $position (String) - What it is called.
give-to = { $position }: { $person }
# Over the choices that follow, one of which is made as somebody is given it.
place = Who Holds It Now
# Variables:
#   $person (String) - Who holds it, or is to from a day that has yet to come.
in-place = In place of { $person }, whose term is over
in-place-to-come = In place of { $person }, who has yet to begin
as-well = As well as { $person }
# The same where several hold it.
as-well-all = As well as everybody who holds it now
first-day = First Day
first-day-note = Leave it empty for today.
# After it, where it can be in somebody’s place.
first-day-note-place = If they take somebody’s place, that person has the position until then.
term-ends = Term Ends
term-ends-note = Leave it empty if there is no set day. They go on after that day until it is ended here.
# Variables:
#   $years (Number) - How long a term is, by the organization’s documents.
term-said = { $years ->
    [one] Your documents say one year.
   *[other] Your documents say { $years } years.
}
give-now = Give Position

## The question before something ends

# What the page is called, after the position's own name: “Positions / Secretary / End”.
end-trail = End
# Variables:
#   $person (String) - Who holds it.
#   $position (String) - What it is called.
end-title = Is { $person } no longer { $position }?
end-lede = It ends today. It stays on record that they held it, and until when.
# To whoever ends what they hold themselves.
end-own = This is a position of your own. You may not be able to write down who holds what after this.
end-how = How did it end?
end-term-over = Their Term Is Over
end-resigned = They Resigned
end-removed = They Were Removed
keep = Go Back Without Ending It
# Variables:
#   $email (String) - The address.
#   $position (String) - What it is called.
stop-title = Take { $position } back from { $email }?
stop-lede = They will not have the position when they sign up with this address.
stop-now = Take It Back
stop-keep = Go Back Without Taking It Back
# The same for somebody who was given it from a day that has yet to come. The buttons are those two.
# Variables:
#   $person (String) - Who was to begin.
#   $position (String) - What it is called.
withdraw-title = Take { $position } back from { $person }?
# Variables:
#   $from (Date) - The day they were to begin.
withdraw-lede = They were to have it from { DATETIME($from, dateStyle: "long") } on, and never will. It stays on record that they were given it.

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = History
history-none = Nothing is written down yet.
# Variables:
#   $person (String) - Who.
was-elected = { $person } was elected
was-filled = { $person } was given it by a meeting
was-given = { $person } was given it
was-founding = { $person } held it when this record began
was-over = The term of { $person } ended
was-resigned = { $person } resigned
was-removed = { $person } was removed
# Somebody whose time was over before it began.
was-never = { $person } never began
taken-back = This never was: the minutes were corrected.
# Variables:
#   $on (Date) - The day.
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = Since before this record began
# Variables:
#   $name (String) - Who wrote it down.
#   $at (Date) - When.
written-by = Written down by { $name }, { DATETIME($at, dateStyle: "medium") }
# Where a service said so, whoever runs the site, or somebody who has no account here any more.
written = Written down { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = They have the position.
# From a day that has yet to come.
told-given-later = It is written down. They have the position from their first day on.
# In somebody’s place: both are written down.
told-handed = It is handed over, and both terms are on record.
# In somebody’s place, from a day that has yet to come.
told-handed-later = It is written down. It is handed over on that first day, and nothing changes until then.
told-ended = It ended, and is on record.
# Of somebody who had yet to begin.
told-withdrawn = It is taken back. They will not begin.
told-stopped = It is taken back. Signing up with that address does not give it to anybody any more.
nothing-changed = Nothing was changed.
why-changed = Somebody else changed this while you had it open. This is how it is now.
why-elected = This is an elected position, so it changes at a meeting.
why-holds = They hold it already. For a new term, give it to them in place of the one they have.
why-seats = Every seat is taken on that day.
why-not-member = Only a member in good standing can be given a position, and they are none right now.
why-not-themselves = You can’t give this to yourself: whoever has it keeps this list from then on. Choose another member.
why-over = It had ended already.
why-last = Nobody could write down who holds which position after that. Give somebody else a position that lets them first.
why-until = The day the term ends is before the first day.
why-before = The first day is before that of whoever has the position until then.
# Variables:
#   $most (Number) - How many letters there can be.
why-too-long = What it is called is too long. It can have { $most } letters.
why-another = Another position is called that already.
why-several = More than one position is called that. Choose it from the list of positions.
all-positions = All Positions
why-missing = Something was left empty, or is no date. Try again.
why-refused = You are not the one who writes this down.
why-documents = Your organization’s documents have not come yet from the service that keeps them. Try again in a while.
why-signed-out = You had been signed out. Sign in, then try again.
