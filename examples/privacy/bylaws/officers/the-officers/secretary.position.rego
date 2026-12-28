# METADATA
# title: "Secretary"
# custom:
#   position:
#     id: "secretary"
#     title: "Secretary"
#     duties: "Keeps the list of members and the minutes,
#       and sends out notices."
#     chosen: "elected"
#     "on": ["officers", "executive"]
#     covers: "officers"
package handbook["maple-street-community-garden"].positions.secretary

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
	"keeps-the-list-of-members-and-the-minutes": {
		"says": "Keeps the list of members and the minutes",
		"outcome": "secretary",
		"label": "the Secretary",
		"authority": "position:secretary",
	},
	"sends-out-notices": {
		"says": "Sends out notices",
		"outcome": "secretary",
		"label": "the Secretary",
		"authority": "position:secretary",
	},
}
