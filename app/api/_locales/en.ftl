# The emails this service sends. `$name` is what the deployment calls itself,
# in every message that has it.

## A code to sign in with

# Variables:
#   $code (String) - Six digits. Keep it first: mail apps cut a long subject.
#   $name (String)
sign-in-subject = { $code } is your { $name } sign-in code
# The code itself follows, on a line of its own.
# Variables:
#   $name (String)
sign-in-code = Your { $name } sign-in code is
# The link follows, as a button or an address.
sign-in-link-note = Or sign in with this link, in the browser where you started:
# Variables:
#   $name (String)
sign-in-link = Sign in to { $name }
# Variables:
#   $minutes (Number)
sign-in-ignore = Both expire in { $minutes } minutes. If you did not try to sign in, you can ignore this email.

## Asking a new person to verify their address

# Variables:
#   $name (String)
verify-subject = Verify your email address for { $name }
# Variables:
#   $name (String)
verify-intro = Welcome to { $name }. Your account is ready to use. There is one thing left, for when you have a moment: verify that this is your email address.
verify-why = Until you do, the services you sign in to are not told your address, and some may ask you to verify it first.
# The link follows, as a button or an address.
verify-link = Verify My Email Address
# Variables:
#   $days (Number)
verify-ignore = The link works for { $days } days. If you did not make this account, you can ignore this email: nobody can use your address without verifying it.

## Telling a member of the organization that they can come in

# Variables:
#   $name (String)
invite-subject = { $name } invites you
# Variables:
#   $name (String)
invite-intro = You are on the list of members of { $name }. Sign in with this email address to see your membership and take part.
invite-how = New here? Your account is made when you sign in, and there is no password to remember.
invite-link = Accept the Invitation
invite-ignore = If you were not expecting this, you can ignore this email.
