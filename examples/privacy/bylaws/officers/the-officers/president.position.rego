# METADATA
# title: "President"
# custom:
#   position:
#     id: "president"
#     title: "President"
#     duties: "Runs the meetings, and speaks for the group."
#     chosen: "elected"
#     "on": ["officers", "executive"]
#     covers: "officers"
package handbook["maple-street-community-garden"].positions.president

import rego.v1

# The position, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.position
}

id := record.id
title := record.title
duties := record.duties
chosen := record.chosen
on := record.on
covers := record.covers

# Worked out from it: never read back.

responsibilities := {
	"runs-the-meetings": {
		"says": "Runs the meetings",
		"outcome": "president",
		"label": "the President",
		"authority": "position:president",
	},
	"speaks-for-the-group": {
		"says": "Speaks for the group",
		"outcome": "president",
		"label": "the President",
		"authority": "position:president",
	},
}
