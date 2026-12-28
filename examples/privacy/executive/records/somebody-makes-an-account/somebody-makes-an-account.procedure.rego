# METADATA
# title: "Somebody makes an account"
# related_resources:
#   - ref: "file://./comments.md"
#     description: "Comments on it: not binding"
# custom:
#   procedure:
#     id: "somebody-makes-an-account"
#     title: "Somebody makes an account"
#     purpose: "file://./comments.md#purpose"
#     trigger: "Somebody signs up"
#     outcome: "They have an account, and nobody else is told of it"
#     steps:
#       - id: "asks"
#         actor: "Whoever wants one"
#         action: "makes an account with their email address"
#         policies:
#           - policy: "having-an-account-here"
#             otherwise: "Ask a parent or guardian to say yes first."
#       - id: "shares"
#         actor: "Whoever has one"
#         action: "sees what a service asks for before it is given anything"
#         policies:
#           - policy: "giving-a-service-what-it-asks"
#             otherwise: "It is given nothing. They can still use the rest of
#               the site."
package handbook["maple-street-community-garden"].procedures["somebody-makes-an-account"]

import rego.v1

# The procedure, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.procedure
}

id := record.id
title := record.title

# METADATA
# description: "So they know what they are agreeing to before they do."
purpose := said.description if said := rego.metadata.rule()

trigger := record.trigger
outcome := record.outcome
steps := record.steps

# Worked out from it: never read back.

step_responsibilities := {
	"somebody-makes-an-account-asks": {
		"says": "Somebody makes an account: makes an account with their email address",
		"outcome": "whoever-wants-one",
		"label": "whoever wants one",
	},
	"somebody-makes-an-account-shares": {
		"says": "Somebody makes an account: sees what a service asks for before it is given anything",
		"outcome": "whoever-has-one",
		"label": "whoever has one",
	},
}
