# What every page of the id service may say. Each page's own words are in the
# `_locales/` beside it.
#
# What the API answers with, and the names of what a service asks for, come
# from the server in English, and are not here yet.

# Variables:
#   $name (String) - What the deployment calls itself.
site-description = Sign in to { $name }, and choose what each service can see.

## Said on more than one page

status-error = Error
status-information = Information
load-failed = Couldn't load.
save-failed = Couldn't save.
saving = Saving…
cancel = Cancel
go-to-account = Go to Your Account
something-went-wrong = Something went wrong
# What the browser says itself, when the server's answer never came or said nothing.
error-unreachable = Could not reach the server. Check your connection and try again.
error-unknown = Something went wrong. Try again.

## Passkeys, from the account page and from signing in

add-passkey = Add a Passkey
adding = Adding…
add-failed = Couldn't add it.

## The first page

home-title = One account for every service
# Variables:
#   $name (String) - What the deployment calls itself.
home-lede = Sign in to { $name } services with a passkey or your email, and decide what each one can see.
manage-account = Manage Your Account
home-note = Services send you here to sign in; you do not need to start from this page.

## Signing in to the account itself

sign-in = Sign In
sign-in-loading = Sign in
sign-in-title = Sign in to your account
sign-in-lede = See what you share with each service, and manage your passkeys and details.
sign-in-note = With a passkey, or a code sent to your email.

## An error the provider could not hand back to the service

error-lede = The service that sent you here asked for something we could not do.
error-no-detail = No more detail was given.

## Signing out

sign-out = Sign Out
sign-out-title = Sign out?
sign-out-lede = You will be signed out on this device.
# Variables:
#   $client (String) - The service that asked.
sign-out-asked-lede = { $client } asked to sign you out. You will be signed out on this device.
stay-signed-in = Stay Signed In
signed-out-title = You are signed out
signed-out-lede = You signed out on this device.
# Variables:
#   $client (String) - The service they signed out of.
signed-out-of-lede = You signed out of { $client } and this account on this device.
sign-in-again = Sign In Again
