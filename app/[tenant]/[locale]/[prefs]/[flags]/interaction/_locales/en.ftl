# Signing in to a service, one step at a time. `$client` is the service's name
# and `$issuer` this site's, in every message that has them.

continue = Continue
checking = Checking…
sign-in-failed = Couldn't sign in.
status-warning = Warning

## While it loads, and once it is over

signing-in = Signing in…
# Variables:
#   $gender (String) - Who signed in.
signed-in = Signed in
cancelled = Cancelled
# Variables:
#   $client (String)
returning = Taking you back to { $client }…
link-failed = That link didn't work.
other-browser = Continue in your other browser
other-browser-lede = This sign-in was started in a different browser. Open the link from your email there, or type the code from the email into it.

## Which language to go on in

# A button, in the language it names: every language's is on the same page,
# so each has to say this in itself. Write it as someone would say it of
# themselves, whatever their gender.
prefer-language = I prefer to communicate in English

## Who is signing in

# Variables:
#   $client (String)
login-title = Sign in to { $client }
# Variables:
#   $issuer (String)
login-lede = Enter your email address to use your { $issuer } account. New here? We will set one up for you.
# Variables:
#   $client (String)
login-note = { $client } will ask before it sees anything about you.
use-passkey = Sign In With a Passkey
email-address = Email Address
    .placeholder = name@example.com
email-missing = Enter your email address.

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = Use your passkey
# Variables:
#   $email (String)
passkey-wanted-lede = The account for { $email } has a passkey. It may be on this device, or on your phone.
email-code = Email Me a Code Instead
sending = Sending…

## The code from the email

code-title = Check your email
# Variables:
#   $email (String)
code-lede = We sent a code to { $email }. Type it here, or open the link in the email in this browser.
code = Code
code-note = Six digits. It works for 15 minutes.
code-malformed = Enter the six digits from the email.
code-resent = Sent. The code in the new email replaces the old one.
send-again = Send Again
# Variables:
#   $seconds (Number) - How long until another can be sent.
send-again-in = Send Again in { $seconds }s
use-different-email = Use a Different Email
code-missing-note = Did not get it? Check your spam folder, or send it again.
# Shown only where the app runs on a local host without sending email.
mock-mailbox-title = Local development.
mock-mailbox-note = Email is not sent from here.
mock-mailbox-link = Read it in the mock mailbox

## Somebody is signed in to it, who may not be who is asking

whose-title = Who is signing in?
# Variables:
#   $typed (String) - The address that was entered just now.
#   $email (String) - The address this sign-in is for.
whose-lede-typed = You entered { $typed }, but this sign-in is for { $email }.
# The same, where no address was entered, or nothing says what came of it.
# Variables:
#   $email (String)
whose-lede = This sign-in is for { $email }.
whose-note = If that isn't you, or the address has a mistake in it, start again.
# Variables:
#   $email (String)
go-on-as = Go On as { $email }
start-again = Start Again

## A new account's name and gender

profile-title = Welcome
profile-lede = Add a few details to set up your account.
profile-note = You can change these in your account. They are only shared when you say so.

## A passkey, offered to a new account, and after signing in by email

passkey-title = Sign in faster next time
passkey-lede = Add a passkey to sign in with your fingerprint, face or screen lock instead of waiting for an email.
not-now = Not Now
# Beside the button, as someone may be signing in on a computer that is not theirs.
passkey-own-device = Add one only on your own device, not on one you share or have borrowed.
# In place of the two above, when proving the address just now took away the
# passkeys the account had, as whoever added them never proved it.
passkey-removed-title = Add a new passkey
passkey-removed-lede = Now that your email address is verified, we removed the passkeys added before. Add a new one to sign in without waiting for an email.

## What the service may see

# Variables:
#   $client (String)
consent-title = Share with { $client }?
# Variables:
#   $client (String)
consent-lede = Choose what { $client } can see. You can change this later in your account.
consent-failed = Couldn't save that.
allow = Allow
# Variables:
#   $client (String)
consent-policy = What { $client } may be offered is set by policy.
read-the-policy = Read the policy
# Variables:
#   $email (String)
#   $gender (String) - Who signed in.
signed-in-as = Signed in as { $email }.
# Of what somebody goes by, which a service was told before, and may be told no more.
scope-name-stays = Even if you stop sharing this, your name stays on what you did there.
scope-empty = Nothing added yet.
# Variables:
#   $email (String)
scope-unverified = Not shared until you open the link we sent to { $email }.
scope-required = Always Shared
# Of their legal name, where somebody has checked it.
scope-verified = Verified
scope-sensitive = Sensitive
# Variables:
#   $source (String) - The service that keeps it.
scope-source = From { $source }
# Variables:
#   $client (String)
scope-unavailable = Not Available to { $client }
# Over that, where the policy gives no reason of its own.
scope-unexplained = The organization’s policy doesn't allow it.
# Under their profile, where the name in it is their legal one, over a field for another.
legal-name-shown = This is your legal name. You can share a preferred name instead.
# The same, where they can’t change by themselves what they go by, and there is no field.
legal-name-locked = This is your legal name, and it is locked. To go by another, ask for a change from your account.
# Under that field, after what a preferred name is.
preferred-name-everywhere = It is kept in your account. Every service you share your profile with sees it soon after, or the next time you sign in there.
preferred-name-missing = Enter the name you prefer.
use-name = Use This Name
# In place of all that, where they have a preferred name.
legal-name-kept = Your legal name is not shared.
# The same, where the service asks for their legal name as well, on the same page.
legal-name-choice = Your legal name is shared only if you select it.
# The same, where the service always gets their legal name. Said before they have a preferred name, and after.
# Variables:
#   $client (String)
legal-name-needed = { $client } needs your legal name and will get it. Other people see your preferred name, once you have one.
# The same, where they let the service have their legal name before, and it is not asking now.
# Variables:
#   $client (String)
legal-name-allowed = You already allowed { $client } to get your legal name.

## Asked by itself: what the service may show the other people who use it

# Variables:
#   $client (String)
show-title = What others in { $client } can see
# Variables:
#   $client (String)
show-lede = Other people who use { $client } will see what you select. You can change this later from { $client }.
save-choices = Save Choices
# Under a field for a phone number, where they have none yet, after how to write it.
phone-number-kept = It is kept in your account.
add-number = Add This Number
phone-number-wrong = Enter a phone number with its country code, like +1 555 010 0000.

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = Enter your email address to use your { $issuer } account.
setup-key = Set-Up Key
setup-key-note = Nobody has an account here yet. Whoever makes the first one sets this site up, with the key they were given for it.
# In its place once somebody has opened the site, until they have verified their address.
setup-key-again = Only if you opened this site and can't get back into your account: enter its key and an address you can read.
setup-key-missing = Enter the set-up key.
setup-key-wrong = That is not the key for this site.
setup-none-title = This site is not ready yet
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = Nobody can have an account here until whoever put this site online gives it a set-up key ({ $variable }).
setup-opening = This site is still being set up. New accounts open once its members are invited.
setup-refused = There is no account with that address, and new ones open once this site is set up.
