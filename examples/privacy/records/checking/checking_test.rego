package handbook.club.policies.checking_test

import data.handbook.club.policies["locking-a-detail"] as locking
import data.handbook.club.policies["putting-a-detail-right"] as correcting
import data.handbook.club.policies["who-checks-a-detail"] as verifying
import rego.v1

asked(role, detail, by_them) := {"facts": {"roles": [role], "which-detail": detail, "person-asked": by_them}}

test_the_records_committee_and_officers_check_and_nobody_else if {
	verifying.decision.allow with input as asked("Records Committee", "legal-name", true)
	verifying.decision.allow with input as asked("officers", "residence", true)
	not verifying.decision.allow with input as asked("Greeter", "legal-name", true)
}

test_where_somebody_lives_is_put_right_only_as_they_ask if {
	correcting.decision.allow with input as asked("officers", "address", false)
	correcting.decision.allow with input as asked("officers", "residence", true)
	not correcting.decision.allow with input as asked("officers", "residence", false)
}

test_where_somebody_lives_is_never_locked if {
	locking.decision.allow with input as asked("officers", "preferred-name", true)
	not locking.decision.allow with input as asked("officers", "residence", true)
}
