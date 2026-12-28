# The examples of Who may serve as an officer, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["who-may-serve_test"]

import data.handbook["maple-street-community-garden"].policies["who-may-serve"] as policy
import data.org.fairgarden.membership.policies["holding-office"] as standard
import rego.v1

# Example: A member who has never held office
# The member is in good standing, the member has not just served two terms in a
# row in this office, and the member holds no other office.
# The answer should be yes.

# METADATA
# title: "A member who has never held office"
# custom:
#   example:
#     id: "never-held-office"
#     title: "A member who has never held office"
#     facts:
#       "in-good-standing": true
#       "served-two-terms": false
#       "holds-another-office": false
#     expect: {allow: true}
test_never_held_office if {
	answer := policy.decision with input as {"facts": {
		"in-good-standing": true,
		"served-two-terms": false,
		"holds-another-office": false,
	}}
	answer.allow == true
}

# Example: Behind on dues this year
# The member is not in good standing, the member has not just served two terms
# in a row in this office, and the member holds no other office.
# The answer should be no, because of (a).

# METADATA
# title: "Behind on dues this year"
# custom:
#   example:
#     id: "behind-on-dues"
#     title: "Behind on dues this year"
#     facts:
#       "in-good-standing": false
#       "served-two-terms": false
#       "holds-another-office": false
#     expect: {allow: false, because: ["good-standing"]}
test_behind_on_dues if {
	answer := policy.decision with input as {"facts": {
		"in-good-standing": false,
		"served-two-terms": false,
		"holds-another-office": false,
	}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"good-standing"}
}

# Example: Has served two terms in a row, and wants another
# The member is in good standing, the member has just served two terms in a row
# in this office, and the member holds no other office.
# The answer should be no, because of (b).

# METADATA
# title: "Has served two terms in a row, and wants another"
# custom:
#   example:
#     id: "one-more-term"
#     title: "Has served two terms in a row, and wants another"
#     facts:
#       "in-good-standing": true
#       "served-two-terms": true
#       "holds-another-office": false
#     expect: {allow: false, because: ["term-limit"]}
test_one_more_term if {
	answer := policy.decision with input as {"facts": {
		"in-good-standing": true,
		"served-two-terms": true,
		"holds-another-office": false,
	}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"term-limit"}
}

# Example: Already holds one office, and stands for another
# The member is in good standing, the member has not just served two terms in a
# row in this office, and the member holds another office.
# The answer should be no, because of (c).

# METADATA
# title: "Already holds one office, and stands for another"
# custom:
#   example:
#     id: "already-an-officer"
#     title: "Already holds one office, and stands for another"
#     facts:
#       "in-good-standing": true
#       "served-two-terms": false
#       "holds-another-office": true
#     expect: {allow: false, because: ["one-office"]}
test_already_an_officer if {
	answer := policy.decision with input as {"facts": {
		"in-good-standing": true,
		"served-two-terms": false,
		"holds-another-office": true,
	}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"one-office"}
}

# What it allows in "A member who has never held office",
# nothing these documents follow refuses outright in the standard it answers.
test_never_held_office_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"in-good-standing": true,
		"served-two-terms": false,
		"holds-another-office": false,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# This policy’s own answer, among those the standard puts together.
own := `handbook["maple-street-community-garden"].policies["who-may-serve"].decision`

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
