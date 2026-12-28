# The examples of Who sees the list of members, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["who-sees-the-list-of-members_test"]

import data.handbook["maple-street-community-garden"].policies["who-sees-the-list-of-members"] as policy
import rego.v1

# Example: Anybody who asks to see it
# The answer should be every member.

# METADATA
# title: "Anybody who asks to see it"
# custom:
#   example:
#     id: "anybody-who-asks"
#     title: "Anybody who asks to see it"
#     facts: {}
#     expect: {outcome: "every-member"}
test_anybody_who_asks if {
	answer := policy.decision with input as {"facts": {}}
	answer.outcome == "every-member"
}
