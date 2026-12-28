# METADATA
# title: "When something about people gets out"
# related_resources:
#   - ref: "file://./comments.md"
#     description: "Comments on it: not binding"
# custom:
#   procedure:
#     id: "when-it-gets-out"
#     title: "When something about people gets out"
#     purpose: "file://./comments.md#purpose"
#     trigger: "A list, a laptop or a message with people’s details in it is
#       lost, or goes to the wrong person"
#     outcome: "Everyone it is about knows, and it cannot happen that way again"
#     steps:
#       - id: "tell"
#         actor: "Whoever notices"
#         action: "tells the secretary the same day, whoever’s fault it was"
#         policies: []
#       - id: "stop"
#         actor: "The secretary"
#         action: "stops it going any further: a password changed,
#           a message taken back"
#         policies: []
#       - id: "say"
#         actor: "The secretary"
#         action: "tells everyone it is about within 3 days:
#           what got out, and what they can do"
#         policies:
#           - policy: "telling-people-it-got-out"
#             otherwise: "Tell them now, and say why it took so long."
package handbook["maple-street-community-garden"].procedures["when-it-gets-out"]

import rego.v1

# The procedure, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.procedure
}

id := record.id
title := record.title

# METADATA
# description: "So people can protect themselves, and it does not happen again."
purpose := said.description if said := rego.metadata.rule()

trigger := record.trigger
outcome := record.outcome
steps := record.steps

# Worked out from it: never read back.

# METADATA
# custom:
#   step_responsibilities:
#     "when-it-gets-out-tell":
#       says: "When something about people gets out:
#         tells the secretary the same day, whoever’s fault it was"
#       outcome: "whoever-notices"
#       label: "whoever notices"
#     "when-it-gets-out-stop":
#       says: "When something about people gets out: stops it going any further:
#         a password changed, a message taken back"
#       outcome: "secretary"
#       label: "the secretary"
#       authority: "position:secretary"
#     "when-it-gets-out-say":
#       says: "When something about people gets out:
#         tells everyone it is about within 3 days:
#         what got out, and what they can do"
#       outcome: "secretary"
#       label: "the secretary"
#       authority: "position:secretary"
step_responsibilities := said.custom.step_responsibilities if said := rego.metadata.rule()
