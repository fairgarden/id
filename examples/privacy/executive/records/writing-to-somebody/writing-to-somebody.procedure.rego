# METADATA
# title: "Writing to somebody"
# related_resources:
#   - ref: "file://./comments.md"
#     description: "Comments on it: not binding"
# custom:
#   procedure:
#     id: "writing-to-somebody"
#     title: "Writing to somebody"
#     purpose: "file://./comments.md#purpose"
#     trigger: "Somebody has something to tell people"
#     outcome: "It arrived, and whoever wrote back has an answer"
#     steps:
#       - id: "write"
#         actor: "Whoever has something to say"
#         action: "writes it in one of the services we use,
#           and says who it is for"
#         policies:
#           - policy: "having-something-sent"
#             otherwise: "Write it in one of our own."
#       - id: "send"
#         actor: "Whoever has something to say"
#         action: "has it sent"
#         policies: [{policy: "how-something-is-sent"}]
#       - id: "answer"
#         actor: "The secretary"
#         action: "reads what people write back,
#           and answers within 5 days or passes it on to whoever can"
#         policies: []
#       - id: "look"
#         actor: "The secretary"
#         action: "looks at what did not arrive, sends it another way,
#           and asks for the right address"
#         policies: []
package handbook["maple-street-community-garden"].procedures["writing-to-somebody"]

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
#   So what people have to know reaches them, and what they answer reaches us.
purpose := said.description if said := rego.metadata.rule()

trigger := record.trigger
outcome := record.outcome
steps := record.steps

# Worked out from it: never read back.

# METADATA
# custom:
#   step_responsibilities:
#     "writing-to-somebody-write":
#       says: "Writing to somebody: writes it in one of the services we use,
#         and says who it is for"
#       outcome: "whoever-has-something-to-say"
#       label: "whoever has something to say"
#     "writing-to-somebody-send":
#       says: "Writing to somebody: has it sent"
#       outcome: "whoever-has-something-to-say"
#       label: "whoever has something to say"
#     "writing-to-somebody-answer":
#       says: "Writing to somebody: reads what people write back,
#         and answers within 5 days or passes it on to whoever can"
#       outcome: "secretary"
#       label: "the secretary"
#       authority: "position:secretary"
#     "writing-to-somebody-look":
#       says: "Writing to somebody: looks at what did not arrive,
#         sends it another way, and asks for the right address"
#       outcome: "secretary"
#       label: "the secretary"
#       authority: "position:secretary"
step_responsibilities := said.custom.step_responsibilities if said := rego.metadata.rule()
