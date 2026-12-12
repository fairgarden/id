# The account page: details, passkeys, services, and what policy decided.

your-account = Your account

## Until they prove their email address

status-warning = Warning
verify-title = Verify your email address.
# Variables:
#   $email (String)
verify-note = Open the link we sent to { $email }. Until you do, services are not told your address, and some may ask you to verify it first.
verify-again = Send the Link Again
# Variables:
#   $email (String)
verify-sent = Sent to { $email }.
verify-failed = Couldn't send it.
verify-change = Use a Different Address
email-address = Email Address
send-link = Send Me a Link

## While they have no passkey

passkey-missing-title = Add a passkey.
passkey-missing-note = Sign in with your fingerprint, face or screen lock, instead of waiting for an email every time.

## Their details

your-details = Your details
name = Name
language-note = What we write to you in, and what services you share your profile with can greet you in.
phone-number = Phone Number
phone-number-note = With the country code, like +1 555 010 0000.
mailing-address = Mailing Address
residential-address = Residential Address
same-as-mailing = Same as My Mailing Address
street-address = Street Address
locality = City or Town
region = State or Region
postal-code = Postal Code
country = Country
save-details = Save Details
check-this = Check this.
saved = Saved.

## Passkeys

passkeys = Passkeys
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
passkeys-none = No passkeys yet. Without one, you sign in with a code sent to your email.
passkeys-unsupported = This browser cannot make passkeys.

## Connected services

connected-services = Connected services
services-none = You have not signed in to any services yet.
# Variables:
#   $count (Number) - How many things they kept from the service.
services-declined = { $count ->
    [one] You declined to share one thing it asked for.
   *[other] You declined to share { $count } things it asked for.
}
remove-access = Remove Access
services-note = To share something you declined, remove the service’s access and sign in to it again, or share it when the service asks again.

## What policy decided

decisions = What policy decided
decisions-none = No service has asked for anything yet. Policy decides what each may have.
decisions-note = Every decision is recorded, and kept for audits.
read-the-policy = Read the policy
# Variables:
#   $at (Date) - When it was decided.
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# The rules that made a decision.
# Variables:
#   $revision (String) - The policy's revision.
policy-revision = Policy { $revision }

## Appearance

appearance = Appearance
theme = Theme
theme-system = Match This Device
theme-light = Light
theme-dark = Dark
