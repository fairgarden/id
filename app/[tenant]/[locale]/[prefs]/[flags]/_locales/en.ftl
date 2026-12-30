# What every page of the id service may say. Each page's own words are in the
# `_locales/` beside it.
#
# What the API answers with, and the reasons the organization's policy gives,
# come from the server in English. In another language a page says what went
# wrong itself, less exactly: see "When the API refuses" below.
#
# `$gender` is `male`, `female` or `other`, for a language that agrees with it:
# `other` is also anyone who has not said.

# Variables:
#   $name (String) - What the deployment calls itself.
site-description = Sign in to { $name }, and choose what each service can see.

## Said on more than one page

status-error = Error
status-information = Information
load-failed = Couldn't load.
# In place of a page that is made in the browser, where the browser has JavaScript turned off. The note is under it.
no-scripts-title = This page needs JavaScript
no-scripts-note = JavaScript is turned off in this browser. Turn it on in the browser’s settings, then load this page again.
save-failed = Couldn't save.
saving = Saving…
# On the button that sends a request to somebody, until there is an answer.
sending = Sending…
loading = Loading…
optional = (optional)
cancel = Cancel
go-to-account = Go to Your Account
something-went-wrong = Something went wrong
# What the browser says itself, when the server's answer never came or said nothing.
error-unreachable = Could not reach the server. Check your connection and try again.
# When something was sent and no answer came in half a minute, or the connection broke: whether it was done is not known, and to send it again does no harm.
error-unanswered = No answer came, so it is not known whether this got through. Check your connection, then try again.
error-unknown = Something went wrong. Try again.
# A button under one of those, which goes on from wherever it got to.
try-again = Try Again

## The bar over every page, and the sidebar beside an account's

skip-to-content = Skip to main content
# The button that opens the sidebar on a narrow screen, and the one that closes it.
menu = Menu
close = Close
# What this service is, after the site's name beside the logo: “FairGarden
# Account”. And the button in the bar that says who is signed in.
account = Account
# What the logo links to, for someone who hears the page.
# Variables:
#   $name (String) - What is beside the logo: the site, and this service on it.
site-home = { $name } home

# At the foot of the account menu, side by side: one short word each.
theme = Theme
# Light or dark, as the device is set.
theme-system = Auto
theme-light = Light
theme-dark = Dark

# The bar at the foot of the window that says something was done, for someone who hears the page.
notifications = Notifications
status-success = Done

# Each is a page, or a group of them, and the title of the page itself.
your-account = Your account
# First in the account menu: the first page of the site’s members, which is the way to everything else.
home = Home
your-services = Your services
your-details = Your details
passkeys = Passkeys
privacy = Privacy
what-you-share = What you share
decisions = What policy decided
# What is kept about you, and the rules for it: the page people look for by this name.
policy = Privacy policy

## The first page: the services someone has signed in to

your-services-lede = Everything you have signed in to with this account.
services-none = You have not signed in to any services yet.
services-none-note = When a service sends you here to sign in, it will be listed on this page.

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

## When the API refuses, in a language it does not speak

error-too-many = Too many tries. Wait a while, then try again.
error-expired = That has expired, or was used already. Start again.
error-invalid = Something there is not right. Check it, and try again.
error-refused = That did not work. Try again, or try another way.
error-conflict = Something changed since this page opened. Reload it, and try again.
# Where the page was open since before, and what they typed is still on it; and the link after that.
error-signed-out = You have been signed out. Sign in again in another tab, then come back here and try again.
sign-in-elsewhere = Open another tab to sign in

## Someone’s two names, asked as they set up and kept in their account

# Their name on official documents: use the ordinary words a respectful form has
# for it in your language. Neither name is to sound less real than the other.
legal-name = Legal Name
legal-name-note = Your name as it is on official documents. A service that handles money may need it. Once you add a preferred name, it stays private unless you choose to share it.
legal-name-missing = Enter your legal name.
# What they would rather be called.
preferred-name = Preferred Name
# How people shorten a name where your language is spoken, with one that is usual
# there: a first name and the first letter of a last name, only where names are
# written that way. Otherwise say what the short form is.
preferred-name-note = The name people call you, shown in place of your legal name. A nickname is fine if people use it. Write at least one name in full: we suggest your first name and last initial, like “Maya O.”
# What is wrong with a name, under its field.
name-too-long = Use 200 characters or fewer.
# Of a preferred name that is only initials, such as “M. O.”
preferred-name-initials = Write at least one name in full, like “Maya O.”
# Of two or three capitals with dots, such as “T.J.”, which may be what people say.
preferred-name-dotted = Do people call you by these letters? If they do, write them without dots, like “TJ”. If they don’t, write at least one name in full, like “Maya O.”
# Of one with no letters, or with something no name has.
preferred-name-letters = Write a name in letters, without emoji, symbols, @, _ or /.
preferred-name-legal = That is your legal name. Enter another name, or leave this empty.
# Asked of one that may be initials, such as “MO”, which some people are called: it is a question, and
# suspects nobody of anything.
# Variables:
#   $name (String) - What they typed.
preferred-name-ask = Do people call you “{ $name }”?
# Variables:
#   $action (String) - What the button they pressed says.
preferred-name-ask-note = If they do, choose “{ $action }” again. If they don’t, enter the name they use, with at least one name in full.

## Their phone number, in their account and where they choose to show it

phone-number = Phone Number
phone-number-note = With the country code, like +1 555 010 0000.

## How to address someone, asked as they set up and kept in their account

language = Language
gender = Gender
gender-male = Male
gender-female = Female
gender-other = Other
gender-unshared = I prefer not to share
gender-missing = Choose one.
# The name of a button with a question mark, beside "Gender".
gender-why = Why we ask for your gender
gender-why-note = Many languages change their words to agree with a person’s gender. Yours lets us, and the services you share your profile with, address you correctly in them.
# Asked of someone who answers “Other”. In another language, say they are for
# English: “Your pronouns in English”. Leave the English example as it is.
pronouns = Your Pronouns
pronouns-note = For writing about you in English, as in “They already did the chores.” Pick a set, or type your own.
pronouns-invalid = Write four forms with “ / ” between them, like they / them / their / themself.
pronouns-show = Show suggestions
pronouns-clear = Clear
pronouns-none = Not on our list, and that is fine: yours are welcome.

## What a service may ask for

scope-openid = Your account ID
    .description = Lets it recognise you when you come back.
scope-email = Email address
    .description = Your email address, once you have verified it.
# Variables:
#   $client (String) - The service that asked.
scope-email-shown = Email address others can see
    .description = Other people who use { $client } will see it.
# With a username, for whoever is joining or has joined: nobody else has one.
scope-profile = Profile
    .description = Your name, and how to address you: your language, gender and pronouns.
    .with-username = Your name and username, and how to address you: your language, gender and pronouns.
scope-legal-name = Legal name
    .description = Your name as it is on your official documents.
scope-phone = Phone number
    .description = Your phone number.
# Variables:
#   $client (String) - The service that asked.
scope-phone-shown = Phone number others can see
    .description = Other people who use { $client } will see it.
scope-address = Mailing address
    .description = Where you receive post.
scope-residential-address = Residential address
    .description = Where you live.
# Kept by the service that knows who is a member; which position somebody holds, such as Secretary, is told with it.
# Variables:
#   $source (String) - What that service is called.
scope-membership = Membership and positions
    .description = Your membership, which { $source } keeps, and the positions you hold.
# Variables:
#   $source (String) - The service that keeps it.
scope-supplied = What { $source } keeps about you.
scope-offline-access = Stay connected
    .description = Keep access while you are not using it, until you remove it.

## Details that somebody checked, and the pages for checking them

verified = Verified
not-verified = Not verified
# Of a username that somebody asked for, as somebody else has the one of their name.
username-given = A username was given.
# A button beside their email address, which opens what is left to do.
verify-address = Verify Address
# What a detail reads, beside what it would: “Now”, “Change to”.
reads-now = Now
reads-then = Change to
# Under “Now”, where there is nothing there.
reads-nothing = Nothing yet
# In place of what a detail would read, where they ask for it to be gone.
taken-away = Nothing: it is taken away.
# A group in the sidebar, for people who check other people's details, and its
# two pages: what waits for them, and putting something right with nobody
# having asked. Name no office or committee: an organization has its own.
checking-details = Checking details
checks = Details to check
checks-person = Put a detail right
checks-locked = Locked details
name-tags = Name tags
# A group in the sidebar with what is the whole organization's, and its page for whoever writes down who holds which position: Secretary, Treasurer, Tool Shed Keeper.
organization = Organization
positions = Positions
# Read out after “Details to check”, in place of the number that is seen beside it.
# Variables:
#   $count (Number) - How many wait.
checks-waiting = { $count ->
    [one] { $count } waiting
   *[other] { $count } waiting
}
# A page of somebody's own account: what those people did to their details.
checks-done = What was checked
# To somebody whose part it is to check details, before they have proven that their own address is theirs.
checks-unproven = You can check other people’s details here once your own email address is verified.

# Variables:
#   $since (Date) - When it was locked.
locked-since = Locked since { DATETIME($since, dateStyle: "medium") }
# Variables:
#   $name (String) - Who did it.
#   $at (Date) - When.
done-by = { $name }, { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# Variables:
#   $at (Date) - When.
done-by-gone = Somebody who has no account here any more, { DATETIME($at, dateStyle: "medium", timeStyle: "short") }

## The parts of an address

street-address = Street Address
locality = City or Town
region = State or Region
postal-code = Postal Code
country = Country

## Passkeys, from the account page and from signing in

add-passkey = Add a Passkey
adding = Adding…
add-failed = Couldn't add it.

## Signing in to the account itself

sign-in = Sign In
# The page somebody sees who could not be signed in. Under it is one of the lines
# that follow, which says why, and the button to try again.
not-signed-in = You are not signed in
not-signed-in-cancelled = You cancelled signing in.
not-signed-in-expired = Signing in took too long.
not-signed-in-not-kept = Your browser did not keep the sign-in. Allow cookies for this site, or open it in another browser.
not-signed-in-failed = Signing in did not work.
# In place of a page that was open while they signed out in another tab, over the button to sign in.
not-signed-in-since = You signed out since this page was opened.

## A sign-in that is over: on its own page, and on the one that a tab left open is sent to

sign-in-ended = This sign-in has ended
sign-in-ended-lede = It expired, or was already finished. Go back to where you were signing in and start again.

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
# Variables:
#   $gender (String) - Who it is said to.
stay-signed-in = Stay Signed In
# Variables:
#   $gender (String) - Who it is said to.
signed-out-title = You are signed out
signed-out-lede = You signed out on this device.
signed-out-everywhere-lede = You signed out on every device. Each service is told to sign you out.
# Variables:
#   $client (String) - The service they signed out of.
signed-out-of-lede = You signed out of { $client } and this account on this device.
sign-in-again = Sign In Again
# Over the button for it on another page, and the way there from “Sign out?”.
sign-out-everywhere = Sign out everywhere
# Beside that button; and once it was used, before a link to the passkeys.
lost-device = If a device was lost or stolen, remove its passkey here as well. It can still be used to sign in.
