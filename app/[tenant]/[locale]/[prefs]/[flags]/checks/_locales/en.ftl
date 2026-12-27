# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = What people asked to have checked, the oldest first. You see what a detail says once you open it.
queue-none = Nothing is waiting.
queue-none-note = New requests are listed here.
# Variables:
#   $at (Date) - When they asked.
asked-at = Asked { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = change to a locked detail
# In place of the name of somebody who has given none.
nameless = Somebody without a name
unknown-title = This can’t be checked right now.
unknown-note = We could not find out whether you may check details here. Try again in a while.
not-yours = This is for somebody else here to do.
gone = There is nothing to check here. The request may have been canceled.
# A button under a list.
# Variables:
#   $count (Number) - How many there are after these.
show-more = Show More ({ $count } Left)

## One detail

request-title = Check a detail
answer = What did you find?
answer-right = It is right
# Of a change that somebody asks for.
answer-accept = The change is right
answer-wrong = It is wrong, and I know what is right
answer-none = I could not check it
# Of a preferred name, which only the person themselves chooses.
answer-known = People know them by this name
answer-other = They need another name
how = How did you check it?
how-letter = A letter reached them, and they told back a word in it
how-official-mail = Something official came to them there
how-document = A driver’s license or other identification
how-document-address = A driver’s license or other identification with this address
how-voided-check = A voided check
how-payment = The name on a payment they sent
# Of a preferred name.
how-in-use = People here call them this
how-in-person = They told me in person
how-other = Another way
# Asked with a field to write in, once they choose “Another way”.
how-other-said = Which way?
how-other-note = In a few words. They will read this in their account. Leave out what a document says, and its number.
how-other-missing = Write how you checked it.
# Under what they entered as right, where that is what the detail reads.
# Variables:
#   $answer (String) - The answer “It is right”.
correction-same = This is what is there already. If it is right, choose “{ $answer }”.
# The same, where it is the change that was asked for.
# Variables:
#   $answer (String) - The answer “The change is right”.
correction-asked = This is what they ask for. If it is right, choose “{ $answer }”.
# The same, where it is what the change was to replace.
# Variables:
#   $answer (String) - The answer “I could not check it”.
correction-kept = This is what is there already. To leave it so, choose “{ $answer }” and write the reason.
reason = Reason
reason-note = They will read this in their account.
reason-missing = Write the reason.
lock = Lock it
lock-note = They can no longer change it themselves. They ask for a change, and somebody accepts it.
save-answer = Save Answer
# Variables:
#   $name (String) - Their own name.
seen-by = They will see your name, “{ $name }”, beside what you did.
told = Saved. They are told by email that this was done.
# When an answer is refused, because the detail is another by now.
changed = This changed after you opened it, so nothing was saved. It is shown as it is now. Look at it, then answer again. What you typed is still here.
# When an answer is refused because somebody has given one; what that was, by whom and when, comes after.
answered-title = This was answered already.
answered-note = What you entered here was not saved.
# What came of it, before who decided it and when.
came-accepted = The change was accepted.
came-refused = The change was not accepted.
came-nothing = It could not be checked.
were-told = They were told by email. In their account they can read this, and who did it.
# Buttons.
lock-now = Lock It
unlock-now = Unlock It
# To the page that makes name tags, with this person picked.
make-tag = Make Their Name Tag
# In place of that button, with a way to the page where those are picked.
# Variables:
#   $count (Number) - As many as tags are made for at a time.
too-many-picked = { $count } are picked already. Print those first, then make this one.

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = Their name makes “{ $username }”, which is taken.
username-none-made = No username can be made of their name.
answer-username = Is there one that they can have?
answer-given = They can have this one
given-username = Username
given-note = Keep it close to their name. Letters and hyphens only, with no numbers.
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = It will be “{ $username }”.
given-missing = Write it in letters and hyphens, in one alphabet, with no numbers.
given-taken = “{ $username }” is taken. Try another.
# When this service can’t make sure that nobody has it, or ever had.
given-unavailable = Nobody can be given a username right now. Try again in a while.

## Putting something right with nobody having asked

person-lede = For people who do not use a computer. Enter the whole of their email address.
open-record = Open Record
person-none = There is no account with that address, or nothing in it for you to put right.
put-right = Put It Right

## What is locked

locked-lede = People can change these only by asking. Unlock one, and they can change it themselves again.
locked-none = Nothing is locked.
locked-none-note = What you may unlock is listed here once it is locked.
unlock-title = Unlock this detail?
unlock-note = They can change it themselves again, and are told by email.
unlocked-already = It was unlocked already.
# Variables:
#   $action (String) - The button that unlocks it, which this is over.
locked-again = It is still locked: it was unlocked and locked again after this page opened. To unlock it all the same, choose “{ $action }” again.
