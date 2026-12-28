# The examples of Having something sent to somebody, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["having-something-sent_test"]

import data.handbook["maple-street-community-garden"].policies["having-something-sent"] as policy
import data.org.fairgarden.accounts.policies.writing as standard
import rego.v1

# Example: An email about something they signed up for
# The way it is sent is email and somebody else runs the service.
# The answer should be yes.

# METADATA
# title: "An email about something they signed up for"
# custom:
#   example:
#     id: "an-email"
#     title: "An email about something they signed up for"
#     facts: {"how-it-goes": "email", "service-is-ours": false}
#     expect: {allow: true}
test_an_email if {
	answer := policy.decision with input as {"facts": {"how-it-goes": "email", "service-is-ours": false}}
	answer.allow == true
}

# Example: A letter, from a service of our own
# The way it is sent is mail and the service is one of our own.
# The answer should be yes.

# METADATA
# title: "A letter, from a service of our own"
# custom:
#   example:
#     id: "our-own-letter"
#     title: "A letter, from a service of our own"
#     facts: {"how-it-goes": "mail", "service-is-ours": true}
#     expect: {allow: true}
test_our_own_letter if {
	answer := policy.decision with input as {"facts": {"how-it-goes": "mail", "service-is-ours": true}}
	answer.allow == true
}

# Example: A letter, from somebody else’s service
# The way it is sent is mail and somebody else runs the service.
# The answer should be no.

# METADATA
# title: "A letter, from somebody else’s service"
# custom:
#   example:
#     id: "their-letter"
#     title: "A letter, from somebody else’s service"
#     facts: {"how-it-goes": "mail", "service-is-ours": false}
#     expect: {allow: false, because: ["by-email-or-ours"]}
test_their_letter if {
	answer := policy.decision with input as {"facts": {"how-it-goes": "mail", "service-is-ours": false}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"by-email-or-ours"}
}

# What it allows in "An email about something they signed up for",
# nothing these documents follow refuses outright in the standard it answers.
test_an_email_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"how-it-goes": "email",
		"service-is-ours": false,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# What it allows in "A letter, from a service of our own",
# nothing these documents follow refuses outright in the standard it answers.
test_our_own_letter_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"how-it-goes": "mail",
		"service-is-ours": true,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# This policy’s own answer, among those the standard puts together.
own := `handbook["maple-street-community-garden"].policies["having-something-sent"].decision`

# Whether an answer beneath this one, of an organization these documents follow,
# refuses outright: for what it was told, and not for what it was not.
refused_beneath(answer) if {
	some mine in answer.by
	mine.by == own
	some other in answer.by
	other.layer < mine.layer
	other.decision.allow == false
	not lacking(other)
}

# Whether an answer wants facts it was not told.
lacking(other) if count(other.decision.missing) > 0
