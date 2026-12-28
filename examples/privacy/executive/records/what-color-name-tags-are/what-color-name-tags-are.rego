# METADATA
# title: "What color name tags are"
# description: "So that somebody new sees at a glance whom to ask."
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#what-color-name-tags-are"
#     description: "How it reads them, and why: not binding"
# custom:
#   withheld: true
#   policy:
#     id: "what-color-name-tags-are"
#     title: "What color name tags are"
#     comments: "file://./comments.md#what-color-name-tags-are"
#     kind: "statement"
#     topic: "records"
#     terms:
#       - id: "orange"
#         label: "Whose name tags are orange"
#         type: "text"
#         value: "the treasurer"
#       - id: "green"
#         label: "Whose name tags are green"
#         type: "text"
#         value: "the Garden Committee"
#       - id: "everybody-else"
#         label: "What color everybody else’s are"
#         type: "choice"
#         value: "white"
#         choices:
#           - {id: "white", label: "white"}
#           - {id: "orange", label: "orange"}
#           - {id: "purple", label: "purple"}
#           - {id: "red", label: "red"}
#           - {id: "yellow", label: "yellow"}
#           - {id: "blue", label: "blue"}
#           - {id: "green", label: "green"}
#       - id: "which-counts"
#         label: "What somebody with two of these roles has"
#         type: "choice"
#         value: "position-first"
#         choices:
#           - id: "position-first"
#             label: "the color of their position before that of a committee,
#               and otherwise the color that comes first here"
#           - id: "first-here"
#             label: "the color that comes first here"
#     readers: "members"
package handbook["maple-street-community-garden"].policies["what-color-name-tags-are"]

import rego.v1

# METADATA
# title: "What color name tags are"
# description: >-
#   Name tags are orange for the treasurer, green for the Garden Committee,
#   and white for everybody else. Somebody with two of these roles has the color
#   of their position before that of a committee,
#   and otherwise the color that comes first here.
# entrypoint: true
# custom:
#   kind: statement
#   topic: "records"
#   terms:
#     - "orange"
#     - "green"
#     - "everybody-else"
#     - "which-counts"
#   standard: "accounts.fairgarden.org/policies/name-tag-colors"
decision := {"statement": statement, "terms": terms, "colors": colors}

# What it says, in words.
# METADATA
# description: >-
#   Name tags are orange for the treasurer, green for the Garden Committee,
#   and white for everybody else. Somebody with two of these roles has the color
#   of their position before that of a committee,
#   and otherwise the color that comes first here.
statement := said.description if said := rego.metadata.rule()

# What it settles.
terms := {
	# Whose name tags are orange
	"orange": "the treasurer",
	# Whose name tags are green
	"green": "the Garden Committee",
	# What color everybody else’s are
	"everybody-else": "white",
	# What somebody with two of these roles has
	"which-counts": "position-first",
}

# Each role that has a color, in the order in which they count:
# somebody with two of them has the first.
colors := [
	{"color": "orange", "role": "position:treasurer", "name": "Treasurer"},
	{"color": "green", "role": "committee:garden-committee", "name": "Garden Committee"},
]
