# The examples of What another service is given, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["giving-a-service-what-it-asks_test"]

import data.handbook["maple-street-community-garden"].policies["giving-a-service-what-it-asks"] as policy
import data.org.fairgarden.accounts.policies.sharing as standard
import rego.v1

# Example: Signing in to something with an email address
# They agreed to it, what it asks for is their email address,
# and somebody else runs the service.
# The answer should be yes.

# METADATA
# title: "Signing in to something with an email address"
# custom:
#   example:
#     id: "signing-in"
#     title: "Signing in to something with an email address"
#     facts:
#       "person-agreed": true
#       "which-detail": "email"
#       "service-is-ours": false
#     expect: {allow: true}
test_signing_in if {
	answer := policy.decision with input as {"facts": {
		"person-agreed": true,
		"which-detail": "email",
		"service-is-ours": false,
	}}
	answer.allow == true
}

# Example: A partner who asks for the list
# They have not agreed to it, what it asks for is their email address,
# and somebody else runs the service.
# The answer should be no, because of (a).

# METADATA
# title: "A partner who asks for the list"
# custom:
#   example:
#     id: "quietly"
#     title: "A partner who asks for the list"
#     facts:
#       "person-agreed": false
#       "which-detail": "email"
#       "service-is-ours": false
#     expect: {allow: false, because: ["they-agree"]}
test_quietly if {
	answer := policy.decision with input as {"facts": {
		"person-agreed": false,
		"which-detail": "email",
		"service-is-ours": false,
	}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"they-agree"}
}

# Example: Where they live, for our own events
# They agreed to it, what it asks for is where they live,
# and the service is one of our own.
# The answer should be yes.

# METADATA
# title: "Where they live, for our own events"
# custom:
#   example:
#     id: "our-own"
#     title: "Where they live, for our own events"
#     facts:
#       "person-agreed": true
#       "which-detail": "residence"
#       "service-is-ours": true
#     expect: {allow: true}
test_our_own if {
	answer := policy.decision with input as {"facts": {
		"person-agreed": true,
		"which-detail": "residence",
		"service-is-ours": true,
	}}
	answer.allow == true
}

# Example: Where they live, for somebody else’s app
# They agreed to it, what it asks for is where they live,
# and somebody else runs the service.
# The answer should be no, because of (b).

# METADATA
# title: "Where they live, for somebody else’s app"
# custom:
#   example:
#     id: "where-they-live"
#     title: "Where they live, for somebody else’s app"
#     facts:
#       "person-agreed": true
#       "which-detail": "residence"
#       "service-is-ours": false
#     expect: {allow: false, because: ["where-they-live"]}
test_where_they_live if {
	answer := policy.decision with input as {"facts": {
		"person-agreed": true,
		"which-detail": "residence",
		"service-is-ours": false,
	}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"where-they-live"}
}

# What it allows in "Signing in to something with an email address",
# nothing these documents follow refuses outright in the standard it answers.
test_signing_in_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"person-agreed": true,
		"which-detail": "email",
		"service-is-ours": false,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# What it allows in "Where they live, for our own events",
# nothing these documents follow refuses outright in the standard it answers.
test_our_own_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"person-agreed": true,
		"which-detail": "residence",
		"service-is-ours": true,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# This policy’s own answer, among those the standard puts together.
own := `handbook["maple-street-community-garden"].policies["giving-a-service-what-it-asks"].decision`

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
