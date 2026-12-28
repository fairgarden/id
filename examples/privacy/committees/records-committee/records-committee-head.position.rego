# METADATA
# title: "Records Committee Head"
# custom:
#   position:
#     id: "records-committee-head"
#     title: "Records Committee Head"
#     "on": ["committee:records-committee"]
package handbook["maple-street-community-garden"].positions["records-committee-head"]

import rego.v1

# The position, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.position
}

id := record.id
title := record.title
on := record.on
