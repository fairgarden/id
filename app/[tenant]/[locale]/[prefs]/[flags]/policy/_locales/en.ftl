# The policy page, which is a privacy policy to whoever reads it: what is kept
# about them, who gets it, and what they can do about it. The rules' own titles
# and descriptions are the organization's, in its own words, and are not here.

policy-none = There is no such policy.
privacy-lede = What your account keeps about you, who gets it, how long it is kept, and what you can do about it.

## What is kept, in a list: each has what it is for beside it

kept = What is kept about you
kept-email = To sign you in, and to write to you about your account.
# Of someone's names, language, gender and pronouns.
kept-profile = Your legal name, your preferred name if you gave one, your language, and how to address you. You can leave out your gender and pronouns.
# Of what services have for them in the address of their page, such as “maya-o”.
kept-username = Your username, and the ones you had before, so that they never lead to anybody else. You get one when you ask to join, so that is kept too. Once your account is gone, what is left is a mark that nobody can read, which only says that they are taken.
# Of a phone number, or an address.
kept-if-given = Only if you give it.
checked = What has been verified
kept-checks = What you asked to have checked, which whoever checks details here sees, one at a time. And what they did about it: how, who and when. Never a number or a copy from a document.
# Of the tags with their name that were made for them. Somebody has a position, “Treasurer”, or is on a committee.
kept-name-tags = What each of yours says, who made it, and when. If it has a color for your position or committee, it says that, too. Whoever makes name tags here can see this.
kept-passkeys = What checks them, what each is called, and when it was last used. Your fingerprint or face never leaves your device.
# Beside it is what is kept of them, or for how long.
sign-ins = Where you are signed in
kept-sign-ins = Each browser you are signed in with, and the services you went on to.
written-to = What was sent to you
kept-written-to = Which services had something sent to you, to which of your addresses, and when last. Not what it was.
kept-decisions = Each time a rule allowed or refused something about your account, and why.
cookies = Cookies
kept-cookies = A few, in your browser: to keep you signed in, and to remember your language and how the pages look. None of them follows you to other sites.

## Who gets it

shared = Who gets it
shared-note = A service gets only what you agree to when you sign in to it. It is told when any of that changes, and when you sign out. You are told what it asks for, what it cannot do without, and what the rules keep from it.
# Over a list of their names.
services-here = These services sign you in with this account
# Variables:
#   $service (String) - One of them, such as Members.
service-keeps = { $service } also keeps details about you. Another service gets those only once you agree.
# Variables:
#   $service (String) - The one that delivers email and mail for the others, such as Delivery.
service-delivers = { $service } delivers what the others have for you, so it is told your email or postal address when it needs it, without asking you first. The others are not told.
shared-hosts = The companies that host this site and deliver its email handle it too.

## How long it is kept: each has a length of time beside it, such as “14 days”

how-long = How long it is kept
how-long-account = For as long as you have an account
# Variables:
#   $time (String) - Such as “365 days”.
how-long-shared = { $time }, or until you stop

## What they can do: the first three are links

choices = What you can do
choice-details = See and correct your details
choice-sharing = See what each service gets, and stop it
choice-decisions = See what was decided about you, and why
# Variables:
#   $keeper (String) - Whose site it is: the organization.
choice-remove = To have your account removed, ask { $keeper }. What was decided about it stays on record for the time above.

## The rules

# The organization's own policies, each with its title and what it says.
about = What we do with what we know about people
# Under one of them, where it is in the organization's documents: a link, which only its members can go on from.
# Variables:
#   $number (String) - Such as “3.2”, or “3.2(1)”.
cited-bylaws = Section { $number } of the bylaws (for members)
# Variables:
#   $place (String) - Such as “Personal information, 1.2”.
cited-procedures = { $place }, in the policies and procedures (for members)
rules = The rules behind this
rules-note = The rules as they run here: who can see and change what, and what each service may ask you for.
policy-builtin-note = No organization has set a policy here, so the service’s own rules decide.
policy-recorded = Every decision on what is allowed is recorded. Yours are in your account, with what each one decided.

## When the rules are not the ones in force

refused = This policy is not in force.
refused-detail = Until it is signed by the organization, nothing that needs a decision can be done.
unavailable = The policy could not be read.
unavailable-detail = Until it can, nothing that needs a decision can be done. Try again shortly.
undisclosed = The rules are held elsewhere.
undisclosed-detail = A policy server makes these decisions, and it does not say what its rules are.
# Variables:
#   $revision (String) - The revision shown.
past-revision = Revision { $revision }
# Variables:
#   $since (Date) - The day this service first ran it.
past-revision-since = This service first ran it { DATETIME($since, dateStyle: "long") }.
read-current = Read the policy in force now

## Where the rules came from

revision = Revision
built-from = Built from
# Variables:
#   $commit (String) - The start of its hash.
built-from-commit = commit { $commit }
signed = Signed
# Variables:
#   $id (String) - The start of the key's id.
signed-with = With key { $id }
kept-at = Kept at
# A file holding all of it, which the program that reads such rules opens.
download-policy = Download for Open Policy Agent
# Where part of it is not for whoever comes by.
withheld = The organization keeps some of its policy to itself, such as its agreements with others. That part is left out here.

## The rules themselves

# Variables:
#   $path (String) - The file's path.
read-source = Read { $path }
# Variables:
#   $path (String) - The file's path.
hide-source = Hide { $path }
# The rules a policy is, in Rego, the language a program reads them in: under the policy’s own words.
read-rego = Read the Rego
hide-rego = Hide the Rego
# A label on a file the organization wrote.
layer-organization = The organization’s
# Variables:
#   $name (String) - The package a file came from, with its version when it has one.
layer-from = From { $name }
settings = Settings
read-settings = Read the settings the rules use
hide-settings = Hide the settings
