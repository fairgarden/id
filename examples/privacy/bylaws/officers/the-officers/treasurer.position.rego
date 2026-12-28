# METADATA
# title: "Treasurer"
# custom:
#   position:
#     id: "treasurer"
#     title: "Treasurer"
#     duties: "Looks after the money, keeps the accounts, and pays the bills."
#     chosen: "elected"
#     "on": ["officers", "executive"]
#     covers: "officers"
package handbook["maple-street-community-garden"].positions.treasurer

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
	"looks-after-the-money": {
		"says": "Looks after the money",
		"outcome": "treasurer",
		"label": "the Treasurer",
		"authority": "position:treasurer",
	},
	"keeps-the-accounts": {
		"says": "Keeps the accounts",
		"outcome": "treasurer",
		"label": "the Treasurer",
		"authority": "position:treasurer",
	},
	"pays-the-bills": {
		"says": "Pays the bills",
		"outcome": "treasurer",
		"label": "the Treasurer",
		"authority": "position:treasurer",
	},
}
