package handbook.club.policies["writing-to-a-member_test"]

import data.handbook.club.policies["writing-to-a-member"] as writing
import rego.v1

asked(how, ours) := {"facts": {"which-service": "events", "how-it-goes": how, "service-is-ours": ours}}

test_any_service_may_email_a_member if {
	writing.decision.allow with input as asked("email", false)
}

test_a_letter_is_for_the_clubs_own_services_to_send if {
	writing.decision.allow with input as asked("certified-mail", true)
	elsewhere := writing.decision with input as asked("mail", false)
	elsewhere.reasons == {"paper": "Only the club’s own services may send something to your address."}
}
