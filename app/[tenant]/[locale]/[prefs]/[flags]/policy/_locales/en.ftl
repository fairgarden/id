# The policy page. The rules' own titles and descriptions are the
# organization's, in its own words, and are not here.

policy-none = There is no such policy.
policy-builtin-lede = What decides who can see and change what here, and what each service may ask of you.
# Variables:
#   $organization (String) - Whose rules they are.
policy-lede = The rules { $organization } keeps for its services: who can see and change what, and what each service may ask of you.
policy-unnamed-lede = The rules the organization keeps for its services: who can see and change what, and what each service may ask of you.
policy-builtin-note = No organization has set a policy here, so the service’s own rules decide.
policy-recorded = Every decision is recorded. Yours are in your account, with what each one decided.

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
# A label on a file the organization wrote.
layer-organization = The organization’s
# Variables:
#   $name (String) - The package a file came from, with its version when it has one.
layer-from = From { $name }
settings = Settings
read-settings = Read the settings the rules use
hide-settings = Hide the settings
