# The examples of Passing on what we know about somebody, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["passing-on-what-we-know_test"]

import data.handbook["maple-street-community-garden"].policies["passing-on-what-we-know"] as policy
import data.org.fairgarden.documents.policies["personal-information"] as standard
import rego.v1

# Example: A reference they asked for
# They said yes to it, whoever asks does not need it for that,
# and no law requires it.
# The answer should be yes.

# METADATA
# title: "A reference they asked for"
# custom:
#   example:
#     id: "a-reference"
#     title: "A reference they asked for"
#     facts:
#       "person-said-yes": true
#       "needs-it-to-help-them": false
#       "law-requires-it": false
#     expect: {allow: true}
test_a_reference if {
	answer := policy.decision with input as {"facts": {
		"person-said-yes": true,
		"needs-it-to-help-them": false,
		"law-requires-it": false,
	}}
	answer.allow == true
}

# Example: An address, for whoever drives the food there
# They have not been asked, or said no, somebody in the group needs it to do
# their part for them, and no law requires it.
# The answer should be yes.

# METADATA
# title: "An address, for whoever drives the food there"
# custom:
#   example:
#     id: "the-driver"
#     title: "An address, for whoever drives the food there"
#     facts:
#       "person-said-yes": false
#       "needs-it-to-help-them": true
#       "law-requires-it": false
#     expect: {allow: true}
test_the_driver if {
	answer := policy.decision with input as {"facts": {
		"person-said-yes": false,
		"needs-it-to-help-them": true,
		"law-requires-it": false,
	}}
	answer.allow == true
}

# Example: A court order
# They have not been asked, or said no, whoever asks does not need it for that,
# and the law requires it.
# The answer should be yes.

# METADATA
# title: "A court order"
# custom:
#   example:
#     id: "a-court"
#     title: "A court order"
#     facts:
#       "person-said-yes": false
#       "needs-it-to-help-them": false
#       "law-requires-it": true
#     expect: {allow: true}
test_a_court if {
	answer := policy.decision with input as {"facts": {
		"person-said-yes": false,
		"needs-it-to-help-them": false,
		"law-requires-it": true,
	}}
	answer.allow == true
}

# Example: Somebody who says that they are an old friend
# They have not been asked, or said no, whoever asks does not need it for that,
# and no law requires it.
# The answer should be no.

# METADATA
# title: "Somebody who says that they are an old friend"
# custom:
#   example:
#     id: "an-old-friend"
#     title: "Somebody who says that they are an old friend"
#     facts:
#       "person-said-yes": false
#       "needs-it-to-help-them": false
#       "law-requires-it": false
#     expect: {allow: false, because: ["may-be"]}
test_an_old_friend if {
	answer := policy.decision with input as {"facts": {
		"person-said-yes": false,
		"needs-it-to-help-them": false,
		"law-requires-it": false,
	}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"may-be"}
}

# What it allows in "A reference they asked for",
# nothing these documents follow refuses outright in the standard it answers.
test_a_reference_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"person-said-yes": true,
		"needs-it-to-help-them": false,
		"law-requires-it": false,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# What it allows in "An address, for whoever drives the food there",
# nothing these documents follow refuses outright in the standard it answers.
test_the_driver_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"person-said-yes": false,
		"needs-it-to-help-them": true,
		"law-requires-it": false,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# What it allows in "A court order", nothing these documents follow refuses
# outright in the standard it answers.
test_a_court_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"person-said-yes": false,
		"needs-it-to-help-them": false,
		"law-requires-it": true,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# This policy’s own answer, among those the standard puts together.
own := `handbook["maple-street-community-garden"].policies["passing-on-what-we-know"].decision`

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
