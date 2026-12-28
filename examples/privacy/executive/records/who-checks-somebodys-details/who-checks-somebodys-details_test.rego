# The examples of Who checks somebody’s details, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["who-checks-somebodys-details_test"]

import data.handbook["maple-street-community-garden"].policies["who-checks-somebodys-details"] as policy
import rego.v1

# Example: A legal name, before a check is made out to it
# The answer should be the Records Committee.

# METADATA
# title: "A legal name, before a check is made out to it"
# custom:
#   example:
#     id: "any-detail"
#     title: "A legal name, before a check is made out to it"
#     facts: {}
#     expect: {outcome: "whoever"}
test_any_detail if {
	answer := policy.decision with input as {"facts": {}}
	answer.outcome == "whoever"
}
