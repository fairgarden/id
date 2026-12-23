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
ended = This sign-in has ended
ended-lede = It expired, or was already finished. Go back to where you were signing in and start again.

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

## A new account's name and gender

profile-title = Welcome
profile-lede = How should we address you?
your-name = Your Name
your-name-note = Services you choose to share your name with will see it.
your-name-missing = Enter the name you go by.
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
scope-empty = Nothing added yet.
# Variables:
#   $email (String)
scope-unverified = Not shared until you open the link we sent to { $email }.
scope-required = Always Shared
scope-sensitive = Sensitive
# Variables:
#   $source (String) - The service that keeps it.
scope-source = From { $source }
# Variables:
#   $client (String)
scope-unavailable = Not Available to { $client }
# Over that, where the policy gives no reason of its own.
scope-unexplained = The organization’s policy doesn't allow it.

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
