# Signing in to a service, one step at a time. `$client` is the service's name
# and `$issuer` this site's, in every message that has them.

continue = Continue
checking = Checking…
sign-in-failed = Couldn't sign in.
status-warning = Warning

## While it loads, and once it is over

signing-in = Signing in…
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

## Who is signing in

# Variables:
#   $client (String)
login-title = Sign in to { $client }
# Variables:
#   $issuer (String)
login-lede = Use your { $issuer } account. New here? Enter your email and we will set one up.
# Variables:
#   $client (String)
login-note = { $client } will ask before it sees anything about you.
use-passkey = Sign In With a Passkey
email-address = Email Address
    .placeholder = name@example.com
email-missing = Enter your email address.
email-code = Email Me a Code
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

## A new account's name

profile-title = Welcome
profile-lede = What should we call you?
your-name = Your Name
your-name-note = Services you choose to share your name with will see it.
your-name-missing = Enter the name you go by.
profile-note = Your phone number and addresses can be added from your account, and are only shared when you say so.

## A passkey, offered after signing in by email

passkey-title = Sign in faster next time
passkey-lede = Add a passkey to sign in with your fingerprint, face or screen lock instead of waiting for an email.
not-now = Not Now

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
signed-in-as = Signed in as { $email }.
scope-empty = Nothing added yet.
scope-required = Always Shared
scope-sensitive = Sensitive
# Variables:
#   $source (String) - The service that keeps it.
scope-source = From { $source }
# Variables:
#   $client (String)
scope-unavailable = Not Available to { $client }
