# The examples of Putting a detail right, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["putting-a-detail-right_test"]

import data.handbook["maple-street-community-garden"].policies["putting-a-detail-right"] as policy
import rego.v1

# Example: They moved, and asked for it to be changed
# Whoever it is about asked for it and the detail is where they live.
# The answer should be the Records Committee.

# METADATA
# title: "They moved, and asked for it to be changed"
# custom:
#   example:
#     id: "a-new-street"
#     title: "They moved, and asked for it to be changed"
#     facts: {"person-asked": true, "which-detail": "residence"}
#     expect: {outcome: "whoever"}
test_a_new_street if {
	answer := policy.decision with input as {"facts": {"person-asked": true, "which-detail": "residence"}}
	answer.outcome == "whoever"
}

# Example: A neighbor says that they moved
# Whoever it is about has not asked for it and the detail is where they live.
# The answer should be nobody but them.

# METADATA
# title: "A neighbor says that they moved"
# custom:
#   example:
#     id: "from-a-neighbor"
#     title: "A neighbor says that they moved"
#     facts: {"person-asked": false, "which-detail": "residence"}
#     expect: {outcome: "themselves"}
test_from_a_neighbor if {
	answer := policy.decision with input as {"facts": {"person-asked": false, "which-detail": "residence"}}
	answer.outcome == "themselves"
}

# Example: A letter to them came back, with their new street on it
# Whoever it is about has not asked for it and the detail is
# where they get mail.
# The answer should be the Records Committee.

# METADATA
# title: "A letter to them came back, with their new street on it"
# custom:
#   example:
#     id: "a-letter-came-back"
#     title: "A letter to them came back, with their new street on it"
#     facts: {"person-asked": false, "which-detail": "address"}
#     expect: {outcome: "whoever"}
test_a_letter_came_back if {
	answer := policy.decision with input as {"facts": {"person-asked": false, "which-detail": "address"}}
	answer.outcome == "whoever"
}
