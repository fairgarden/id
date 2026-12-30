# The pages for whoever writes down who holds which position: Secretary, Treasurer, Tool Shed Keeper. Say “position”, and not
# “role” or “office”. What a position is called is never translated: it comes from the organization’s own documents.
#
# “Meetings” is the name of the service that keeps an organization’s meetings.

## All of them

lede = Who holds each position. Your organization’s other services go by this list.
by-hand = You keep this list by hand.
# After it, where the organization keeps its meetings in Meetings, until one has decided who is elected.
by-hand-until = Once an election is held in Meetings, elected positions change only there.
# From then on. A link to Meetings comes after it, called what “meetings-link” says.
by-meetings = Elected positions change at a meeting. You keep the rest of this list by hand.
meetings-link = Go to Meetings
# To whoever set the organization up, once they have given somebody a position that lets them do this, from a day to come.
# Variables:
#   $on (Date) - The day on which that one begins.
#   $person (String) - Who that is.
may-until = You can still change positions until { DATETIME($on, dateStyle: "long") }, when { $person } begins.
# To whoever kept this list until the documents left it to others, until the first of those has begun: which positions need somebody, and that giving those is all they can do.
# Variables:
#   $positions (String) - What those are called: “Registrar”, or “Registrar or Treasurer”.
only-give = Your organization’s documents now leave this list to somebody else. Somebody is still needed as { $positions }. You kept the list until now, so that is yours to give to another member. It is all you can change here, and only until they begin.
# Where the organization has no documents that say so, for the four that are listed.
usual = Your organization’s documents don’t say which positions there are, so these are the usual ones.
officers = Officers
board = Board
executive = Executive committee
# Those that belong to none of these, in a group of their own.
others = Other positions
# Under each position in the list, the one thing to press: where nobody holds it, where somebody does, and where whoever reads it may only look.
row-give = Give This Position
row-change = Change
row-see = See

## About one position

vacant = Nobody holds this position.
# One line about each person: “Sam Ortiz, since March 1, 2025, until February 28, 2027”.
# Variables:
#   $person (String) - What they go by.
#   $from (Date) - From which day.
#   $until (Date) - When their term is over.
held = { $person }
held-from = { $person }, since { DATETIME($from, dateStyle: "medium") }
held-until = { $person }, until { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }, since { DATETIME($from, dateStyle: "medium") }, until { DATETIME($until, dateStyle: "medium") }
# The same of somebody who has yet to begin: “Sam Ortiz, from March 1, 2027 on”.
held-begins = { $person }, from { DATETIME($from, dateStyle: "medium") } on
held-begins-until = { $person }, from { DATETIME($from, dateStyle: "medium") } on, until { DATETIME($until, dateStyle: "medium") }
# The same without the name, which is over it.
from = Since { DATETIME($from, dateStyle: "long") }
from-until = Since { DATETIME($from, dateStyle: "long") }, until { DATETIME($until, dateStyle: "long") }
until = Until { DATETIME($until, dateStyle: "long") }
# Somebody who has yet to begin.
begins = From { DATETIME($from, dateStyle: "long") } on
begins-until = From { DATETIME($from, dateStyle: "long") } on, until { DATETIME($until, dateStyle: "long") }
from-unknown = It is not known since when.
# In place of a name, for an account that was deleted, or that has none.
somebody = Somebody without a name here
# Variables:
#   $count (Number) - How many people wait.
waiting-count = { $count ->
    [one] { $count } person has yet to sign up
   *[other] { $count } people have yet to sign up
}
# Of one that somebody is elected to.
elected = Elected
# Of one that the organization’s documents had before.
gone = No longer in your documents
# Variables:
#   $years (Number) - How long a term is.
term = { $years ->
    [one] { $years } year at a time
   *[other] { $years } years at a time
}
# Variables:
#   $seats (Number) - How many people can hold it at once.
seats = { $seats ->
    [one] { $seats } seat
   *[other] { $seats } seats
}

## One that is not listed

another = Another position
another-note = For one that is not listed. An organization can have any position it likes, such as Tool Shed Keeper.
another-name = What It Is Called
another-open = Continue

## Nothing to see

not-yours-title = Positions are written down by somebody else
not-yours-note = Your own positions are in your details. What your organization’s documents say decides who may write them down.
# Under the title, in place of all of it, to somebody who has yet to prove that their own address is theirs. How to do that comes after it.
prove-first = Your email address has to be verified before you can see or change who holds a position. Whether you may is found out after that.
none-such = There is no such position.
unknown-title = We could not find out what you may change
unknown-note = A service that this needs did not answer. Try again in a while.
