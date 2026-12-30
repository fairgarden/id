# METADATA
# title: "The officers"
# description: "So everyone knows who does what, and who to ask."
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#the-officers"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "the-officers"
#     title: "The officers"
#     comments: "file://./comments.md#the-officers"
#     kind: "statement"
#     topic: "officers"
#     terms:
#       - id: "offices"
#         label: "The officers"
#         type: "list"
#         value:
#           - id: "president"
#             label: "a President, who runs the meetings,
#               and speaks for the group"
#           - id: "vice-president"
#             label: "a Vice President, who books the place for meetings,
#               runs the meetings when the president is away,
#               and becomes president if that office empties"
#           - id: "secretary"
#             label: "a Secretary, who keeps the list of members
#               and the minutes, and sends out notices"
#           - id: "treasurer"
#             label: "a Treasurer, who looks after the money,
#               keeps the accounts, and pays the bills"
#       - id: "term"
#         label: "How long a term is"
#         type: "number"
#         value: 1
#         unit: "years"
#       - id: "until"
#         label: "Whether an officer can be removed as any decision is made,
#           or only for something they did"
#         type: "choice"
#         value: "or"
#         choices: [{id: "or", label: "or"}, {id: "and", label: "and"}]
#       - id: "begins"
#         label: "When a new officer starts"
#         type: "choice"
#         value: "close"
#         choices:
#           - {id: "close", label: "the close of the meeting that elects them"}
#           - {id: "once", label: "the moment they are elected"}
#       - id: "in-a-row"
#         label: "How many terms somebody can serve in a row in one office"
#         type: "number"
#         value: 2
#         unit: "terms"
#       - id: "two-offices"
#         label: "Whether one person can hold two offices at once"
#         type: "yes-no"
#         value: false
#         "yes": ""
#         "no": "Nobody holds two offices at once."
package handbook["maple-street-community-garden"].policies["the-officers"]

import rego.v1

# METADATA
# title: "The officers"
# description: >-
#   The group has four officers: a President, who runs the meetings,
#   and speaks for the group; a Vice President, who books the place for
#   meetings, runs the meetings when the president is away,
#   and becomes president if that office empties;
#   a Secretary, who keeps the list of members and the minutes,
#   and sends out notices; and a Treasurer, who looks after the money,
#   keeps the accounts, and pays the bills. Each serves a term of 1 year or
#   until a successor is elected, from the close of the meeting
#   that elects them. Nobody serves more than 2 terms in a row in the same
#   office, where more than half of a term counts as a whole one.
#   Nobody holds two offices at once.
# entrypoint: true
# custom:
#   kind: statement
#   topic: "officers"
#   terms:
#     - "offices"
#     - "term"
#     - "until"
#     - "begins"
#     - "in-a-row"
#     - "two-offices"
#   standard: "membership.fairgarden.org/policies/officers"
decision := {"statement": statement, "terms": terms}

# What it says, in words.
# METADATA
# description: >-
#   The group has four officers: a President, who runs the meetings,
#   and speaks for the group; a Vice President, who books the place for
#   meetings, runs the meetings when the president is away,
#   and becomes president if that office empties;
#   a Secretary, who keeps the list of members and the minutes,
#   and sends out notices; and a Treasurer, who looks after the money,
#   keeps the accounts, and pays the bills. Each serves a term of 1 year or
#   until a successor is elected, from the close of the meeting
#   that elects them. Nobody serves more than 2 terms in a row in the same
#   office, where more than half of a term counts as a whole one.
#   Nobody holds two offices at once.
statement := said.description if said := rego.metadata.rule()

# What it settles.
terms := {
	# The officers
	"offices": ["president", "vice-president", "secretary", "treasurer"],
	# How long a term is
	"term": 1,
	# Whether an officer can be removed as any decision is made,
	# or only for something they did
	"until": "or",
	# When a new officer starts
	"begins": "close",
	# How many terms somebody can serve in a row in one office
	"in-a-row": 2,
	# Whether one person can hold two offices at once
	"two-offices": false,
}
