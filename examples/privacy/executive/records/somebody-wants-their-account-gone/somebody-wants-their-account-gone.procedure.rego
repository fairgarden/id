# METADATA
# title: "Somebody wants their account gone"
# related_resources:
#   - ref: "file://./comments.md"
#     description: "Comments on it: not binding"
# custom:
#   procedure:
#     id: "somebody-wants-their-account-gone"
#     title: "Somebody wants their account gone"
#     purpose: "file://./comments.md#purpose"
#     trigger: "Somebody asks to have their account closed"
#     outcome: "Nothing is kept of it but what the law requires"
#     steps:
#       - id: "ask"
#         actor: "The secretary"
#         action: "makes sure that it is them who asks, and never asks why"
#         policies: []
#       - id: "close"
#         actor: "The secretary"
#         action: "closes it within 30 days, and takes out what it had"
#         policies:
#           - policy: "closing-an-account"
#             otherwise: "Close it today, and say sorry."
#       - id: "say"
#         actor: "The secretary"
#         action: "writes to them once it is gone, and says what is still kept,
#           and why"
#         policies: []
package handbook["maple-street-community-garden"].procedures["somebody-wants-their-account-gone"]

import rego.v1

# The procedure, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.procedure
}

id := record.id
title := record.title

# METADATA
# description: "So leaving is as easy as coming."
purpose := said.description if said := rego.metadata.rule()

trigger := record.trigger
outcome := record.outcome
steps := record.steps

# Worked out from it: never read back.

# METADATA
# custom:
#   step_responsibilities:
#     "somebody-wants-their-account-gone-ask":
#       says: "Somebody wants their account gone:
#         makes sure that it is them who asks, and never asks why"
#       outcome: "secretary"
#       label: "the secretary"
#       authority: "position:secretary"
#     "somebody-wants-their-account-gone-close":
#       says: "Somebody wants their account gone:
#         closes it within 30 days, and takes out what it had"
#       outcome: "secretary"
#       label: "the secretary"
#       authority: "position:secretary"
#     "somebody-wants-their-account-gone-say":
#       says: "Somebody wants their account gone:
#         writes to them once it is gone, and says what is still kept, and why"
#       outcome: "secretary"
#       label: "the secretary"
#       authority: "position:secretary"
step_responsibilities := said.custom.step_responsibilities if said := rego.metadata.rule()
