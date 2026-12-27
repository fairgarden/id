package handbook.club.policies["name-tag-colors_test"]

import data.handbook.club.policies["name-tag-colors"] as colors
import rego.v1

terms_for(roles) := answer.terms if {
	answer := colors.decision with input as {"facts": {"roles": roles}}
}

test_the_treasurer_and_the_garden_committee_have_a_color if {
	terms_for(["treasurer"]) == {"color": "orange", "role": "Treasurer"}
	terms_for(["officers", "Garden Committee"]) == {"color": "green", "role": "Garden Committee"}
}

test_the_first_of_two_counts if {
	terms_for(["Garden Committee", "Treasurer"]).role == "Treasurer"
}

test_everybody_else_has_a_white_one if {
	terms_for([]) == {"color": "white"}
	terms_for(["officers"]) == {"color": "white"}
}
