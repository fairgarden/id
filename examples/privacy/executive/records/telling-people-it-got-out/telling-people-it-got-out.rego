# METADATA
# title: "Telling people that something got out"
# description: "People can only protect themselves from what they know about."
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#telling-people-that-something-got-out"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "telling-people-it-got-out"
#     title: "Telling people that something got out"
#     comments: "file://./comments.md#telling-people-that-something-got-out"
#     kind: "permission"
#     topic: "records"
#     subject: "The people it is about"
#     verb: "are"
#     action: "told in time"
#     facts:
#       - id: "days-since-found"
#         type: "number"
#         label: "the time since somebody noticed"
#         unit: "days"
#       - id: "told-what-got-out"
#         type: "yes-no"
#         label: "they are told what got out, and what they can do"
#         negative: "they are told only that something happened"
#     requirements:
#       - id: "in-time"
#         condition:
#           match: "all"
#           tests:
#             - {fact: "days-since-found", compare: "at-most", to: {number: 3}}
#         reason: "They are told within 3 days of somebody noticing."
#       - id: "what"
#         condition:
#           match: "all"
#           tests: [{fact: "told-what-got-out", is: true}]
#         reason: "They are told what got out, and what they can do."
package handbook["maple-street-community-garden"].policies["telling-people-it-got-out"]

import rego.v1

# METADATA
# title: "Telling people that something got out"
# description: >-
#   The people it is about are told in time only if all of these are true:
#
#   (a) the time since somebody noticed is at most 3 days;
#
#   (b) they are told what got out, and what they can do.
# entrypoint: true
# custom:
#   kind: permission
#   topic: "records"
#   facts:
#     - "days-since-found"
#     - "told-what-got-out"
#   standard: "accounts.fairgarden.org/policies/leaks"
decision := {"allow": allow, "reasons": reasons, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# days-since-found: the time since somebody noticed; a number of days
# told-what-got-out: whether they are told what got out, and what they can do;
# true or false
told_fact("days-since-found") := input.facts["days-since-found"] if is_number(input.facts["days-since-found"])

told_fact("told-what-got-out") := input.facts["told-what-got-out"] if is_boolean(input.facts["told-what-got-out"])

fact_pairs contains [id, value] if {
	some id in ["days-since-found", "told-what-got-out"]
	value := told_fact(id)
}

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
missing := [id | some id in ["days-since-found", "told-what-got-out"]; not id in told]

default allow := false

# Yes only when every fact is known and no requirement stands in the way.
allow if {
	count(missing) == 0
	count(reasons) == 0
}

# (a) the time since somebody noticed is at most 3 days
met contains "in-time" if facts["days-since-found"] <= 3

# (b) they are told what got out, and what they can do
met contains "what" if facts["told-what-got-out"] == true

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
#     "in-time": "They are told within 3 days of somebody noticing."
#     what: "They are told what got out, and what they can do."
reason_words := said.custom.reason_words if said := rego.metadata.rule()
