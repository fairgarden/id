# METADATA
# title: "Maple Street Community Garden"
# custom:
#   organization:
#     name: "Maple Street Community Garden"
#     currency: "USD"
#     policyChanges: {approvals: 1}
package handbook["maple-street-community-garden"].organization

import rego.v1

# The organization, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.organization
}

name := record.name
currency := record.currency
policy_changes := record.policyChanges

# Worked out from it: never read back.

responsible_otherwise := {"outcome": "executive", "label": "the executive committee", "authority": "executive"}

step_otherwise := {"outcome": "nobody-in-particular", "label": "nobody in particular"}
