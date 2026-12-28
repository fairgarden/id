# METADATA
# title: "What it takes to change the bylaws"
# custom:
#   changes:
#     noticeDays: 0
#     votes: {numerator: 1, denominator: 2, atLeast: false}
package handbook["maple-street-community-garden"].bylaws.changes

import rego.v1

# The changes, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.changes
}

notice_days := record.noticeDays
votes := record.votes
