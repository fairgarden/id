# METADATA
# title: "Somebody asks about somebody"
# related_resources:
#   - ref: "file://./comments.md"
#     description: "Comments on it: not binding"
# custom:
#   procedure:
#     id: "somebody-asks-about-somebody"
#     title: "Somebody asks about somebody"
#     purpose: "file://./comments.md#purpose"
#     trigger: "Somebody asks for something the group knows about a person"
#     outcome: "It was passed on only as it may be"
#     steps:
#       - id: "check"
#         actor: "Whoever is asked"
#         action: "checks before saying anything,
#           even that the person is known here"
#         policies:
#           - policy: "passing-on-what-we-know"
#             otherwise: "Say no, and offer to pass a message on."
#       - id: "list"
#         actor: "Whoever is asked for the list of members"
#         action: "shows it to nobody whom it is not for"
#         policies: [{policy: "who-sees-the-list-of-members"}]
package handbook["maple-street-community-garden"].procedures["somebody-asks-about-somebody"]

import rego.v1

# The procedure, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.procedure
}

id := record.id
title := record.title

# METADATA
# description: >-
#   So nobody’s details are passed on because somebody sounded sure
#   of themselves.
purpose := said.description if said := rego.metadata.rule()

trigger := record.trigger
outcome := record.outcome
steps := record.steps

# Worked out from it: never read back.

step_responsibilities := {
	"somebody-asks-about-somebody-check": {
		"says": "Somebody asks about somebody: checks before saying anything, even that the person is known here",
		"outcome": "whoever-is-asked",
		"label": "whoever is asked",
	},
	"somebody-asks-about-somebody-list": {
		"says": "Somebody asks about somebody: shows it to nobody whom it is not for",
		"outcome": "whoever-is-asked-for-the-list-of-members",
		"label": "whoever is asked for the list of members",
	},
}
