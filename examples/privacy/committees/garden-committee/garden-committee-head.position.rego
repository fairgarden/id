# METADATA
# title: "Garden Committee Head"
# custom:
#   position:
#     id: "garden-committee-head"
#     title: "Garden Committee Head"
#     "on": ["committee:garden-committee"]
package handbook["maple-street-community-garden"].positions["garden-committee-head"]

import rego.v1

# The position, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.position
}

id := record.id
title := record.title
on := record.on
