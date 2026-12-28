# METADATA
# title: "Closing an account"
# description: "Leaving is up to them."
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#closing-an-account"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "closing-an-account"
#     title: "Closing an account"
#     comments: "file://./comments.md#closing-an-account"
#     kind: "permission"
#     topic: "records"
#     subject: "An account"
#     verb: "is"
#     action: "closed as it should be"
#     facts:
#       - id: "person-asked"
#         type: "yes-no"
#         label: "whoever it is about asked for it"
#         negative: "whoever it is about has not asked for it"
#       - id: "days-since-asked"
#         type: "number"
#         label: "the time since they asked"
#         unit: "days"
#     requirements:
#       - id: "they-asked"
#         condition: {match: "all", tests: [{fact: "person-asked", is: true}]}
#         reason: "Whoever it is asks for it."
#       - id: "in-time"
#         condition:
#           match: "all"
#           tests:
#             - {fact: "days-since-asked", compare: "at-most", to: {number: 30}}
#         reason: "It is closed within 30 days of their asking."
package handbook["maple-street-community-garden"].policies["closing-an-account"]

import rego.v1

# METADATA
# title: "Closing an account"
# description: >-
#   An account is closed as it should be only if all of these are true:
#
#   (a) whoever it is about asked for it;
#
#   (b) the time since they asked is at most 30 days.
# entrypoint: true
# custom:
#   kind: permission
#   topic: "records"
#   facts:
#     - "person-asked"
#     - "days-since-asked"
#   standard: "accounts.fairgarden.org/policies/closing"
decision := {"allow": allow, "reasons": reasons, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# person-asked: whether whoever it is about asked for it; true or false
# days-since-asked: the time since they asked; a number of days
told_fact("person-asked") := input.facts["person-asked"] if is_boolean(input.facts["person-asked"])

told_fact("days-since-asked") := input.facts["days-since-asked"] if is_number(input.facts["days-since-asked"])

fact_pairs contains [id, value] if {
	some id in ["person-asked", "days-since-asked"]
	value := told_fact(id)
}

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
missing := [id | some id in ["person-asked", "days-since-asked"]; not id in told]

default allow := false

# Yes only when every fact is known and no requirement stands in the way.
allow if {
	count(missing) == 0
	count(reasons) == 0
}

# (a) whoever it is about asked for it
met contains "they-asked" if facts["person-asked"] == true

# (b) the time since they asked is at most 30 days
met contains "in-time" if facts["days-since-asked"] <= 30

# Once every fact is known, each requirement with a reason that is neither met
# nor waived stands in the way.
failing contains id if {
	count(missing) == 0
	some id, _ in reason_words
	not id in met
}

# What each requirement that stands in the way says.
reasons[id] := reason_words[id] if some id in failing

# Each requirement’s reason, in words.
# METADATA
# custom:
#   reason_words:
#     "they-asked": "Whoever it is asks for it."
#     "in-time": "It is closed within 30 days of their asking."
reason_words := said.custom.reason_words if said := rego.metadata.rule()
