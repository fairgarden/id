# The examples of Locking a detail that was checked, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["locking-a-checked-detail_test"]

import data.handbook["maple-street-community-garden"].policies["locking-a-checked-detail"] as policy
import rego.v1

# Example: Their legal name, once it is checked
# The detail is their legal name.
# The answer should be locked, and is changed only once the change is checked.

# METADATA
# title: "Their legal name, once it is checked"
# custom:
#   example:
#     id: "checked-legal-name"
#     title: "Their legal name, once it is checked"
#     facts: {"which-detail": "legal-name"}
#     expect: {outcome: "locked"}
test_checked_legal_name if {
	answer := policy.decision with input as {"facts": {"which-detail": "legal-name"}}
	answer.outcome == "locked"
}

# Example: The name they go by, once it is checked
# The detail is the name they go by.
# The answer should be locked, and is changed only once the change is checked.

# METADATA
# title: "The name they go by, once it is checked"
# custom:
#   example:
#     id: "checked-preferred-name"
#     title: "The name they go by, once it is checked"
#     facts: {"which-detail": "preferred-name"}
#     expect: {outcome: "locked"}
test_checked_preferred_name if {
	answer := policy.decision with input as {"facts": {"which-detail": "preferred-name"}}
	answer.outcome == "locked"
}

# Example: Where they get mail, once it is checked
# The detail is where they get mail.
# The answer should be locked, and is changed only once the change is checked.

# METADATA
# title: "Where they get mail, once it is checked"
# custom:
#   example:
#     id: "checked-address"
#     title: "Where they get mail, once it is checked"
#     facts: {"which-detail": "address"}
#     expect: {outcome: "locked"}
test_checked_address if {
	answer := policy.decision with input as {"facts": {"which-detail": "address"}}
	answer.outcome == "locked"
}

# Example: Where they live, once it is checked
# The detail is where they live.
# The answer should be theirs to change at any time.

# METADATA
# title: "Where they live, once it is checked"
# custom:
#   example:
#     id: "checked-residence"
#     title: "Where they live, once it is checked"
#     facts: {"which-detail": "residence"}
#     expect: {outcome: "open"}
test_checked_residence if {
	answer := policy.decision with input as {"facts": {"which-detail": "residence"}}
	answer.outcome == "open"
}
