# The examples of Telling people that something got out, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["telling-people-it-got-out_test"]

import data.handbook["maple-street-community-garden"].policies["telling-people-it-got-out"] as policy
import data.org.fairgarden.accounts.policies.leaks as standard
import rego.v1

# Example: A list sent to the wrong address, and a call the same day
# The time since somebody noticed is 0 days and they are told what got out,
# and what they can do.
# The answer should be yes.

# METADATA
# title: "A list sent to the wrong address, and a call the same day"
# custom:
#   example:
#     id: "the-same-day"
#     title: "A list sent to the wrong address, and a call the same day"
#     facts: {"days-since-found": 0, "told-what-got-out": true}
#     expect: {allow: true}
test_the_same_day if {
	answer := policy.decision with input as {"facts": {"days-since-found": 0, "told-what-got-out": true}}
	answer.allow == true
}

# Example: Only once it was sure who had it
# The time since somebody noticed is 4 days and they are told what got out,
# and what they can do.
# The answer should be no, because of (a).

# METADATA
# title: "Only once it was sure who had it"
# custom:
#   example:
#     id: "once-it-was-sure"
#     title: "Only once it was sure who had it"
#     facts: {"days-since-found": 4, "told-what-got-out": true}
#     expect: {allow: false, because: ["in-time"]}
test_once_it_was_sure if {
	answer := policy.decision with input as {"facts": {"days-since-found": 4, "told-what-got-out": true}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"in-time"}
}

# Example: “There was an incident”
# The time since somebody noticed is 0 days and they are told only
# that something happened.
# The answer should be no, because of (b).

# METADATA
# title: "“There was an incident”"
# custom:
#   example:
#     id: "an-incident"
#     title: "“There was an incident”"
#     facts: {"days-since-found": 0, "told-what-got-out": false}
#     expect: {allow: false, because: ["what"]}
test_an_incident if {
	answer := policy.decision with input as {"facts": {"days-since-found": 0, "told-what-got-out": false}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"what"}
}

# What it allows in "A list sent to the wrong address, and a call the same day",
# nothing these documents follow refuses outright in the standard it answers.
test_the_same_day_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"days-since-found": 0,
		"told-what-got-out": true,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# This policy’s own answer, among those the standard puts together.
own := `handbook["maple-street-community-garden"].policies["telling-people-it-got-out"].decision`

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
