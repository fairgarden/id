# The account page: details, passkeys, services, and what policy decided.

## Their details

# Under the two names, as they type them: what saving them comes to.
# Variables:
#   $name (String) - The name they prefer.
shown-preferred = Other people will see “{ $name }”, and not your legal name.
shown-legal = Other people will see your legal name.
shown-when = A service sees a change the next time you sign in to it.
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

## What others did to their details

done-lede = What people who check details here did to yours. Only you can see this list.
done-none = Nobody has done anything to your details yet.
done-none-note = To have one verified, ask for it beside that detail.
done-refused = The change you asked for was not accepted.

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
keep-access = Keep Access
services-note = To share something you declined, remove the service’s access and sign in to it again, or share it when the service asks again. What a service shows other people, you choose from the service.

## What policy decided

decisions-none = No service has asked for anything yet.
decisions-none-note = Policy decides what each may have.
decisions-note = Every decision is recorded, and kept for audits.
read-the-policy = Read the policy
# Variables:
#   $at (Date) - When it was decided.
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# The rules that made a decision.
# Variables:
#   $revision (String) - The policy's revision.
policy-revision = Policy { $revision }
