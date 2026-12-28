# METADATA
# title: "Somebody has a detail checked"
# related_resources:
#   - ref: "file://./comments.md"
#     description: "Comments on it: not binding"
# custom:
#   procedure:
#     id: "somebody-has-a-detail-checked"
#     title: "Somebody has a detail checked"
#     purpose: "file://./comments.md#purpose"
#     trigger: "Somebody asks to have their name or address checked,
#       or the group has to rely on it"
#     outcome: "It is marked as checked, or they know what is still needed"
#     steps:
#       - id: "ask"
#         actor: "Whoever it is about"
#         action: "asks for it in their account, or in person"
#         policies: []
#       - id: "look"
#         actor: "The Records Committee"
#         action: "tells them what to bring or to wait for,
#           and sees whether the detail is right"
#         details: "A legal name is checked by a document
#           that they show (such as a driver’s license),
#           a voided check of theirs, or the name on a payment from them.
#           Where they get mail is checked by a letter sent there,
#           with a word in it that they tell whoever checks.
#           Where they live is checked by a document
#           that they show (such as a driver’s license).
#           The name they go by is right if people here know them by it."
#         policies:
#           - policy: "who-checks-somebodys-details"
#             otherwise: "Send them to whoever does,
#               and look at nothing yourself."
#       - id: "right"
#         actor: "The Records Committee"
#         action: "puts right what is wrong, if anything is"
#         details: "The name they go by is theirs to choose.
#           Where people here do not know them by it,
#           they are asked for another."
#         policies:
#           - policy: "putting-a-detail-right"
#             otherwise: "Leave it as it is, and tell them what looks wrong."
#       - id: "keep"
#         actor: "The Records Committee"
#         action: "marks it as checked, and gives back whatever they were shown"
#         details: "Nothing is kept of a document but how it was looked at,
#           by whom and when: no copy, no picture and no number."
#         policies: []
#       - id: "lock"
#         actor: "The Records Committee"
#         action: "locks it, if it is one that is locked"
#         policies: [{policy: "locking-a-checked-detail"}]
#       - id: "say"
#         actor: "The Records Committee"
#         action: "tells them what was done: that it was checked,
#           what was changed, or what is still needed and why"
#         policies: []
package handbook["maple-street-community-garden"].procedures["somebody-has-a-detail-checked"]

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
#   So that a name or an address can be relied on,
#   and nobody hands over more than it takes.
purpose := said.description if said := rego.metadata.rule()

trigger := record.trigger
outcome := record.outcome
steps := record.steps

# Worked out from it: never read back.

# METADATA
# custom:
#   step_responsibilities:
#     "somebody-has-a-detail-checked-ask":
#       says: "Somebody has a detail checked: asks for it in their account,
#         or in person"
#       outcome: "whoever-it-is-about"
#       label: "whoever it is about"
#     "somebody-has-a-detail-checked-look":
#       says: "Somebody has a detail checked: tells them what to bring
#         or to wait for, and sees whether the detail is right"
#       outcome: "records-committee"
#       label: "the Records Committee"
#       authority: "committee:records-committee"
#     "somebody-has-a-detail-checked-right":
#       says: "Somebody has a detail checked: puts right what is wrong,
#         if anything is"
#       outcome: "records-committee"
#       label: "the Records Committee"
#       authority: "committee:records-committee"
#     "somebody-has-a-detail-checked-keep":
#       says: "Somebody has a detail checked: marks it as checked,
#         and gives back whatever they were shown"
#       outcome: "records-committee"
#       label: "the Records Committee"
#       authority: "committee:records-committee"
#     "somebody-has-a-detail-checked-lock":
#       says: "Somebody has a detail checked: locks it,
#         if it is one that is locked"
#       outcome: "records-committee"
#       label: "the Records Committee"
#       authority: "committee:records-committee"
#     "somebody-has-a-detail-checked-say":
#       says: "Somebody has a detail checked: tells them what was done:
#         that it was checked, what was changed,
#         or what is still needed and why"
#       outcome: "records-committee"
#       label: "the Records Committee"
#       authority: "committee:records-committee"
step_responsibilities := said.custom.step_responsibilities if said := rego.metadata.rule()
