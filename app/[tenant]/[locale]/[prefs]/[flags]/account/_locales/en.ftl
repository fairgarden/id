# The account page: details, passkeys, services, and what policy decided.

## Their details

# Under their legal name, where somebody has checked it, before they change it.
legal-name-verified = Your legal name has been verified. If you change it, it has to be verified again.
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
# Over either of those, where somebody has checked it, before they change it.
address-verified = This address has been verified. If you change it, it has to be verified again.
street-address = Street Address
locality = City or Town
region = State or Region
postal-code = Postal Code
country = Country
save-details = Save Details
check-this = Check this.
saved = Saved.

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
