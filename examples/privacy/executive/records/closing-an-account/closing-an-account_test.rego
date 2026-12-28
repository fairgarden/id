# The examples of Closing an account, as tests: opa test shows whether the rules
# give the answers the organization says they should.
package handbook["maple-street-community-garden"].tests["closing-an-account_test"]

import data.handbook["maple-street-community-garden"].policies["closing-an-account"] as policy
import data.org.fairgarden.accounts.policies.closing as standard
import rego.v1

# Example: A member who moves away
# Whoever it is about asked for it and the time since they asked is 30 days.
# The answer should be yes.

# METADATA
# title: "A member who moves away"
# custom:
#   example:
#     id: "moving-away"
#     title: "A member who moves away"
#     facts: {"person-asked": true, "days-since-asked": 30}
#     expect: {allow: true}
test_moving_away if {
	answer := policy.decision with input as {"facts": {"person-asked": true, "days-since-asked": 30}}
	answer.allow == true
}

# Example: Somebody’s former partner asks
# Whoever it is about has not asked for it and the time since they asked is
# 30 days.
# The answer should be no, because of (a).

# METADATA
# title: "Somebody’s former partner asks"
# custom:
#   example:
#     id: "an-ex"
#     title: "Somebody’s former partner asks"
#     facts: {"person-asked": false, "days-since-asked": 30}
#     expect: {allow: false, because: ["they-asked"]}
test_an_ex if {
	answer := policy.decision with input as {"facts": {"person-asked": false, "days-since-asked": 30}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"they-asked"}
}

# Example: An email nobody answered
# Whoever it is about asked for it and the time since they asked is 31 days.
# The answer should be no, because of (b).

# METADATA
# title: "An email nobody answered"
# custom:
#   example:
#     id: "forgotten"
#     title: "An email nobody answered"
#     facts: {"person-asked": true, "days-since-asked": 31}
#     expect: {allow: false, because: ["in-time"]}
test_forgotten if {
	answer := policy.decision with input as {"facts": {"person-asked": true, "days-since-asked": 31}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"in-time"}
}

# What it allows in "A member who moves away", nothing these documents follow
# refuses outright in the standard it answers.
test_moving_away_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"person-asked": true,
		"days-since-asked": 30,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# This policy’s own answer, among those the standard puts together.
own := `handbook["maple-street-community-garden"].policies["closing-an-account"].decision`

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
