# METADATA
# title: What color name tags are
# description: The club gives name tags a color by what somebody does in it.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
package handbook.club.policies["name-tag-colors"]

import rego.v1

# METADATA
# title: What color name tags are
# description: |-
#   A name tag is orange for the treasurer, and green for the Garden Committee.
#   Everybody else has a white one.
# entrypoint: true
# custom:
#   kind: statement
#   terms:
#     - color
#     - role
#   standard: accounts.fairgarden.org/policies/name-tag
decision := {
	"statement": "A name tag is orange for the treasurer, and green for the Garden Committee. Everybody else has a white one.",
	"terms": terms,
	"missing": [],
}

# In the order in which they count, and with what the tag says in words.
colors := [
	{"color": "orange", "role": "Treasurer"},
	{"color": "green", "role": "Garden Committee"},
]

# As the service that keeps the membership names them.
theirs := [given |
	some given in colors
	some role in input.facts.roles
	lower(role) == lower(given.role)
]

terms := {"color": "white"} if count(theirs) == 0

terms := theirs[0] if count(theirs) > 0
