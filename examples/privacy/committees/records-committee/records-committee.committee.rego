# METADATA
# title: "Records Committee"
# related_resources:
#   - ref: "file://./page.md"
#     description: "In words"
# custom:
#   committee:
#     id: "records-committee"
#     name: "Records Committee"
#     head: "records-committee-head"
package handbook["maple-street-community-garden"].committees["records-committee"]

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
	"records-committee-chair": {
		"says": "Chairs the meetings of the Records Committee",
		"outcome": "records-committee-head",
		"label": "the Records Committee Head",
		"authority": "position:records-committee-head",
	},
	"records-committee-minutes": {
		"says": "Keeps the minutes and records of the Records Committee",
		"outcome": "records-committee-head",
		"label": "the Records Committee Head",
		"authority": "position:records-committee-head",
	},
}
