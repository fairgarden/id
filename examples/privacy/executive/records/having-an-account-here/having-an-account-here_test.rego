# The examples of Having an account here, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["having-an-account-here_test"]

import data.handbook["maple-street-community-garden"].policies["having-an-account-here"] as policy
import data.org.fairgarden.accounts.policies.eligibility as standard
import rego.v1

# Example: Somebody just old enough
# Their age is 13 and no parent or guardian has said yes.
# The answer should be yes.

# METADATA
# title: "Somebody just old enough"
# custom:
#   example:
#     id: "just-old-enough"
#     title: "Somebody just old enough"
#     facts: {"persons-age": 13, "guardian-agreed": false}
#     expect: {allow: true}
test_just_old_enough if {
	answer := policy.decision with input as {"facts": {"persons-age": 13, "guardian-agreed": false}}
	answer.allow == true
}

# Example: A child whose mother said yes
# Their age is 10 and a parent or guardian said yes.
# The answer should be yes.

# METADATA
# title: "A child whose mother said yes"
# custom:
#   example:
#     id: "with-a-parent"
#     title: "A child whose mother said yes"
#     facts: {"persons-age": 10, "guardian-agreed": true}
#     expect: {allow: true}
test_with_a_parent if {
	answer := policy.decision with input as {"facts": {"persons-age": 10, "guardian-agreed": true}}
	answer.allow == true
}

# Example: A child on their own
# Their age is 12 and no parent or guardian has said yes.
# The answer should be no.

# METADATA
# title: "A child on their own"
# custom:
#   example:
#     id: "alone"
#     title: "A child on their own"
#     facts: {"persons-age": 12, "guardian-agreed": false}
#     expect: {allow: false, because: ["old-enough"]}
test_alone if {
	answer := policy.decision with input as {"facts": {"persons-age": 12, "guardian-agreed": false}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"old-enough"}
}

# What it allows in "Somebody just old enough", nothing these documents follow
# refuses outright in the standard it answers.
test_just_old_enough_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"persons-age": 13,
		"guardian-agreed": false,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# What it allows in "A child whose mother said yes",
# nothing these documents follow refuses outright in the standard it answers.
test_with_a_parent_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"persons-age": 10,
		"guardian-agreed": true,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# This policy’s own answer, among those the standard puts together.
own := `handbook["maple-street-community-garden"].policies["having-an-account-here"].decision`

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
