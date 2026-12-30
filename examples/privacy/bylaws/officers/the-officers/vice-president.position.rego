# METADATA
# title: "Vice President"
# custom:
#   position:
#     id: "vice-president"
#     title: "Vice President"
#     duties: "Books the place for meetings, runs the meetings
#       when the president is away, and becomes president if
#       that office empties."
#     chosen: "elected"
#     "on": ["officers", "executive"]
#     covers: "officers"
package handbook["maple-street-community-garden"].positions["vice-president"]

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
	"books-the-place-for-meetings": {
		"says": "Books the place for meetings",
		"outcome": "vice-president",
		"label": "the Vice President",
		"authority": "position:vice-president",
	},
	"runs-the-meetings-when-the-president-is-away": {
		"says": "Runs the meetings when the president is away",
		"outcome": "vice-president",
		"label": "the Vice President",
		"authority": "position:vice-president",
	},
	"becomes-president-if-that-office-empties": {
		"says": "Becomes president if that office empties",
		"outcome": "vice-president",
		"label": "the Vice President",
		"authority": "position:vice-president",
	},
}
