package handbook.club.policies["passing-on-what-we-know_test"]

import data.handbook.club.policies["passing-on-what-we-know"] as passing_on
import rego.v1

test_what_somebody_said_yes_to_may_be_passed_on if {
	passing_on.decision.allow with input as {"facts": {"person-said-yes": true}}
}

test_nothing_is_passed_on_without_asking if {
	decided := passing_on.decision with input as {"facts": {}}
	decided.allow == false
	decided.reasons == {"grounds": "Ask them first."}
}
