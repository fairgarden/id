# The account page: details, passkeys, services, and what policy decided.

## Their details

# Under the two names, as they type them: what saving them comes to.
# Variables:
#   $name (String) - The name they prefer.
shown-preferred = Other people will see “{ $name }”, and not your legal name.
shown-legal = Other people will see your legal name.
shown-when = A service sees a change soon after you save it, or the next time you sign in to it.
language-note = What we write to you in, and what services you share your profile with can greet you in.
mailing-address = Mailing Address
residential-address = Residential Address
same-as-mailing = Same as My Mailing Address
save-details = Save Details
check-this = Check this.
saved = Saved.
# When saving is refused.
# Variables:
#   $action (String) - What the button says.
locked-meanwhile = Somebody who checks details here locked what you changed, so nothing was saved. Choose “{ $action }” beside it: what you typed is there. Then save the rest.
changed-meanwhile = Your account changed after this page opened, so nothing was saved. It is shown as it is now, with what you typed. Look at it, then save again.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = Nothing to verify yet
standing-waiting = Waiting to be checked
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = Locked. Your change is waiting.
# The same, as short, of the name that is on their name tag.
standing-tag = Locked. It is on your name tag.
# The same, as short, of a preferred name where they have none: the lock is on the name they go by.
standing-legal = Locked. You go by your legal name.
# After “Verified”, as they type something else there. Keep it short: there is room for one line on a phone.
standing-unsaved = No longer verified once you save.
# Buttons.
ask-check = Get This Verified
ask-change = Request a Change
see-change = See Your Change
cancel-request = Cancel Request
see-why = See Why
send-request = Send Request
# Before they ask: who will see what, and what may be asked of them, by the ways there are to check that detail.
ask-note = { $which ->
    [none] Whoever checks details here will see this one, as it is saved.
    [legal] Whoever checks details here will see this one, as it is saved, and your legal name, “{ $name }”, as you have no preferred name.
   *[preferred] Whoever checks details here will see this one, as it is saved, and the name you go by, “{ $name }”.
} They see nothing else of yours. { $how ->
    [letter] They may send you a letter.
   *[show] They may ask you to show them something.
}
ask-note-preferred = Whoever checks details here will see this name, and say whether people know you by it.
change-note = This is locked, so that it stays as it was checked. Services keep getting what is there now until somebody who checks details here accepts your change. You can still stop sharing it.
# The same, where it is locked as it is on their name tag.
change-note-tag = The name on your name tag is locked, so that the tag stays right. Services keep getting it until somebody who checks details here accepts your change. You can still stop sharing it.
# Variables: as above.
change-seen = { $which ->
    [none] Whoever checks details here will see what is there now and what you ask for.
    [legal] Whoever checks details here will see what is there now, what you ask for, and your legal name, “{ $name }”, as you have no preferred name.
   *[preferred] Whoever checks details here will see what is there now, what you ask for, and the name you go by, “{ $name }”.
}
change-empty = Leave it empty to ask for it to be taken away.
request-sent = Request sent.
request-canceled = Request canceled.
# When what they ask of a detail is refused, because it is another by now.
ask-stale = This changed after the page opened. It is shown as it is now, with what you typed. Look at it, then send it again.
ask-unlocked = This is unlocked now, so you can change it yourself. Close this: what you typed is on the page, for you to save.

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = Services can use this in the address of your page and on a name tag. It is made of the name you go by, and changes with it.
# The address is at the top of the page, with a button to verify it.
username-unproven = You can have a username once you have verified your email address, at the top of this page.
username-legal = This would show your legal name to anybody who has the address of your page or sees your name tag.
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = Somebody already goes by this name, so choose what sets yours apart.
username-too-many = You have had many usernames. Go back to a name you went by before, or ask whoever checks details here for one.
username-not-made = No username can be made of this name. Go by another name, or ask whoever checks details here for one.
username-unavailable = We could not find out your username. Open this page again in a while.
# After many names, one after the other, that others go by already.
# Variables:
#   $at (Date) - When they can go on, within the hour.
username-too-many-tries = You tried many names that somebody already goes by. You can try again at { DATETIME($at, timeStyle: "short") }.
username-asked = Whoever checks details here will find a username for you.
# Variables:
#   $made (Date) - When whoever makes name tags here last made one for them.
tag-made = A name tag was made for you on { DATETIME($made, dateStyle: "long") }.
# In place of a username.
username-none = None yet
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = Taken
username-not-used = Not in use
username-once-saved = Once you save, if nobody has it
username-once-verified = Once verified, if nobody has it
username-waiting = Waiting for an answer
# Buttons.
use-it = Use It
use-another-name = Use Another Name
get-username = Get a Username
use-legal-name = Use My Legal Name
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = Somebody already goes by that name, so you have no username yet. See “Username” on this page.
# The same, when it makes one that they are asked about first.
username-legal-now = With that name, your username would show your legal name, so you have none yet. See “Username” on this page.
# The same, when they have none by it for any other reason, which is said there.
username-none-now = You have no username with that name. See “Username” on this page.
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = Your username is “{ $username }”.
# When it was settled in another window, before it is said what it is now.
username-changed = This changed after the page opened.
# In the window that those buttons open.
username-would-be = Your username would be “{ $username }”.
username-taken-by = Somebody already goes by “{ $username }”, so choose what sets yours apart.
shows-legal = This shows your legal name.
shows-legal-note = Anybody who has the address of your page or sees your name tag can read it. Services you share your profile with are told it, and that can’t be taken back.
# A question, and the ways there are.
ways = What sets yours apart?
way-initial = A middle initial
way-initial-note = The first letter of a middle name.
way-last = More of your last name
way-last-note = As much of it as you like.
way-other = Another name people call you
way-other-note = A nickname is fine if people use it.
way-ask = Ask whoever checks details here
way-ask-note = They see the name you go by, and find a username close to it. You are told by email.
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = You go by “{ $name }”, and your username is “{ $username }”.
username-locked = Your preferred name is locked, so ask whoever checks details here.
middle-initial = Middle Initial
last-name = Last Name, or Part of It
save-preferred-name = Save Name
changes-preferred = This changes your preferred name, which other people see.
# What is wrong with what they typed there.
initial-missing = Enter one letter.
last-name-missing = Enter some of your last name.
other-name-missing = Enter a name people call you.
username-none-of = No username can be made of this. Write each word in one alphabet.
# Variables: as above.
username-same = This still makes “{ $username }”. Add a letter or two.
username-taken-too = Somebody already goes by “{ $username }” too. Try something else.

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = Your positions
positions-note = Services that know you as a member know these too.
# Under what it is called.
# Variables:
#   $from (Date) - From which day.
#   $until (Date) - When their term is over.
position-from = Since { DATETIME($from, dateStyle: "long") }.
position-from-until = Since { DATETIME($from, dateStyle: "long") }, until { DATETIME($until, dateStyle: "long") }.
position-until = Until { DATETIME($until, dateStyle: "long") }.
# One that has yet to begin.
position-begins = From { DATETIME($from, dateStyle: "long") } on.
position-begins-until = From { DATETIME($from, dateStyle: "long") } on, until { DATETIME($until, dateStyle: "long") }.
# The link “Read the Minutes” comes after it.
# Variables:
#   $meeting (String) - What the meeting was called.
#   $on (Date) - Its day.
position-meeting = Decided at { $meeting }, { DATETIME($on, dateStyle: "long") }.
position-minutes = Read the Minutes
# Where it changes.
position-by-meetings = It changes at a meeting.
position-by-hand = It changes when whoever writes down your organization’s positions changes it.

## What others did to their details

done-lede = What people who check details here did to yours. Only you can see this list.
done-none = Nobody has done anything to your details yet.
done-none-note = To have one verified, ask for it beside that detail.
done-refused = The change you asked for was not accepted.
# Of a username they asked for and were not given.
done-no-username = No username was given.

## Passkeys

passkey-name = Passkey Name
save-name = Save Name
rename = Rename
remove = Remove
# Variables:
#   $added (Date) - When the passkey was made.
passkey-unused = Added { DATETIME($added, dateStyle: "medium") }, not used yet
# Variables:
#   $added (Date) - When the passkey was made.
#   $used (Date) - When it last signed them in.
passkey-used = Added { DATETIME($added, dateStyle: "medium") }, last used { DATETIME($used, dateStyle: "medium") }
passkey-synced = Synced
passkey-this-device = This Device Only
passkeys-none = No passkeys yet.
passkeys-none-note = Without one, you sign in with a code sent to your email.
passkeys-unsupported = This browser cannot make passkeys.
# When they add one where there is one already.
passkey-already = This device already has a passkey for your account.
passkeys-preview = This is a preview of the site. A passkey you add here works only here.
# Passkeys for other domains the same account is reached at, such as a staging site.
passkeys-elsewhere = Added Elsewhere
passkeys-elsewhere-note = These work only on the site they were added on, not here. Remove any you do not recognize.
# Asked before one is removed.
# Variables:
#   $name (String) - What they call it.
remove-passkey-title = Remove “{ $name }”?
remove-passkey-note = You will not be able to sign in with it any more. Your device may still show it, so delete it there too.
remove-passkey = Remove Passkey
removing = Removing…
keep-passkey = Keep Passkey

## Signing out everywhere, under the passkeys

sign-out-everywhere = Sign Out Everywhere
sign-out-everywhere-note = You will be signed out of this account on every device. Each service is told to sign you out. What you share with each service stays as it is.
sign-out-everywhere-title = Sign out everywhere?
# In the question before it does, with the choice under it.
sign-out-everywhere-after = After that, you have to sign in again on each device, and in each service.
sign-out-everywhere-stay = Stay signed in to this account on this device
signing-out = Signing Out…
# Once it did, for whoever stayed signed in here.
signed-out-elsewhere = You are signed out everywhere else. Each service is told to sign you out.

## Connected services

# Variables:
#   $count (Number) - How many things they kept from the service.
services-declined = { $count ->
    [one] You declined to share one thing it asked for.
   *[other] You declined to share { $count } things it asked for.
}
remove-access = Remove Access
# Asked before it is removed.
# Variables:
#   $client (String) - The service.
remove-access-title = Remove access for { $client }?
remove-access-note = It gets nothing more from your account. When you next sign in to it, it has to ask again.
# The same, of a service that has their name on what they did there.
remove-access-note-name = It gets nothing more from your account. When you next sign in to it, it has to ask again. Your name stays on what you did there.
keep-access = Keep Access
services-note = To share something you declined, remove the service’s access and sign in to it again, or share it when the service asks again. What a service shows other people, you choose from the service.

## What the services had sent to them, under the list of services: each that did

written-to = Sent to you
written-note = A service can have something sent to you. The service itself is not told your address, only the one that delivers it is.
# Each is under the name of a service: to which of their addresses, and when last.
# Variables:
#   $at (Date) - The last time.
written-email = By email, last on { DATETIME($at, dateStyle: "long") }
# Variables:
#   $at (Date) - The last time.
written-mail = To your mailing address, last on { DATETIME($at, dateStyle: "long") }
# By somebody who brings it.
# Variables:
#   $at (Date) - The last time.
written-in-person = To your residential address, last on { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = No service has asked for anything yet.
decisions-none-note = Policy decides what each may have.
decisions-note = Every decision on what is allowed is recorded, and kept for audits.
read-the-policy = Read the policy
# Variables:
#   $at (Date) - When it was decided.
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# The rules that made a decision.
# Variables:
#   $revision (String) - The policy's revision.
policy-revision = Policy { $revision }
