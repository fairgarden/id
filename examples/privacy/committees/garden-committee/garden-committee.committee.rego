# METADATA
# title: "Garden Committee"
# related_resources:
#   - ref: "file://./page.md"
#     description: "In words"
# custom:
#   committee:
#     id: "garden-committee"
#     name: "Garden Committee"
#     head: "garden-committee-head"
package handbook["maple-street-community-garden"].committees["garden-committee"]

import rego.v1

# The committee, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.committee
}

id := record.id
name := record.name
head := record.head

# Worked out from it: never read back.

responsibilities := {
	"garden-committee-chair": {
		"says": "Chairs the meetings of the Garden Committee",
		"outcome": "garden-committee-head",
		"label": "the Garden Committee Head",
		"authority": "position:garden-committee-head",
	},
	"garden-committee-minutes": {
		"says": "Keeps the minutes and records of the Garden Committee",
		"outcome": "garden-committee-head",
		"label": "the Garden Committee Head",
		"authority": "position:garden-committee-head",
	},
}
