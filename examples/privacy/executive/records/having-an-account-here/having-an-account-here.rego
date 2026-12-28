# METADATA
# title: "Having an account here"
# description: >-
#   A child should not have to look after what a site knows about them alone.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#having-an-account-here"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "having-an-account-here"
#     title: "Having an account here"
#     comments: "file://./comments.md#having-an-account-here"
#     kind: "permission"
#     topic: "records"
#     subject: "Somebody"
#     action: "have an account to sign in with"
#     facts:
#       - id: "persons-age"
#         type: "number"
#         label: "their age"
#       - id: "guardian-agreed"
#         type: "yes-no"
#         label: "a parent or guardian said yes"
#         negative: "no parent or guardian has said yes"
#     requirements:
#       - id: "old-enough"
#         condition:
#           match: "all"
#           tests:
#             - {fact: "persons-age", compare: "at-least", to: {number: 13}}
#         unless: {match: "all", tests: [{fact: "guardian-agreed", is: true}]}
#         reason: "They are 13 or older, or a parent
#           or guardian said yes to it."
package handbook["maple-street-community-garden"].policies["having-an-account-here"]

import rego.v1

# METADATA
# title: "Having an account here"
# description: >-
#   Somebody may have an account to sign in with only
#   if their age is at least 13, unless a parent or guardian said yes.
# entrypoint: true
# custom:
#   kind: permission
#   topic: "records"
#   facts:
#     - "persons-age"
#     - "guardian-agreed"
#   standard: "accounts.fairgarden.org/policies/eligibility"
decision := {"allow": allow, "reasons": reasons, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# persons-age: their age; a number
# guardian-agreed: whether a parent or guardian said yes; true or false
told_fact("persons-age") := input.facts["persons-age"] if is_number(input.facts["persons-age"])

told_fact("guardian-agreed") := input.facts["guardian-agreed"] if is_boolean(input.facts["guardian-agreed"])

fact_pairs contains [id, value] if {
	some id in ["persons-age", "guardian-agreed"]
	value := told_fact(id)
}

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
missing := [id | some id in ["persons-age", "guardian-agreed"]; not id in told]

default allow := false

# Yes only when every fact is known and no requirement stands in the way.
allow if {
	count(missing) == 0
	count(reasons) == 0
}

# (a) their age is at least 13, unless a parent or guardian said yes
met contains "old-enough" if facts["persons-age"] >= 13

# When (a) is not asked.
waived contains "old-enough" if facts["guardian-agreed"] == true

# Once every fact is known, each requirement with a reason that is neither met
# nor waived stands in the way.
failing contains id if {
	count(missing) == 0
	some id, _ in reason_words
	not id in met
	not id in waived
}

# What each requirement that stands in the way says.
reasons[id] := reason_words[id] if some id in failing

# Each requirement’s reason, in words.
# METADATA
# custom:
#   reason_words:
#     "old-enough": "They are 13 or older, or a parent
#       or guardian said yes to it."
reason_words := said.custom.reason_words if said := rego.metadata.rule()
