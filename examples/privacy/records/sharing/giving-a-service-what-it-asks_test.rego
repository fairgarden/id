package handbook.club.policies["giving-a-service-what-it-asks_test"]

import data.handbook.club.policies["giving-a-service-what-it-asks"] as giving
import rego.v1

asked(detail, ours) := {"facts": {"which-detail": detail, "person-agreed": true, "service-is-ours": ours}}

test_what_they_agree_to_is_given if {
	giving.decision.allow with input as asked("email", false)
	not giving.decision.allow with input as {"facts": {"which-detail": "email", "person-agreed": false, "service-is-ours": true}}
}

test_where_they_live_is_for_the_clubs_own_services if {
	giving.decision.allow with input as asked("residence", true)
	elsewhere := giving.decision with input as asked("residence", false)
	elsewhere.reasons == {"where-they-live": "Only the club’s own services may ask where you live."}
}
