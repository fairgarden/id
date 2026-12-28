# METADATA
# title: "Who may serve as an officer"
# description: >-
#   Officers act for everyone, so they should keep up their own part as members,
#   and give others a turn.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#who-may-serve-as-an-officer"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "who-may-serve"
#     title: "Who may serve as an officer"
#     comments: "file://./comments.md#who-may-serve-as-an-officer"
#     kind: "permission"
#     topic: "officers"
#     subject: "A member"
#     action: "serve as an officer"
#     facts:
#       - id: "in-good-standing"
#         type: "yes-no"
#         label: "the member is in good standing"
#         negative: "the member is not in good standing"
#         policy: "member-in-good-standing"
#       - id: "served-two-terms"
#         type: "yes-no"
#         label: "the member has just served two terms in a row in this office"
#         negative: "the member has not just served two terms in a row in
#           this office"
#       - id: "holds-another-office"
#         type: "yes-no"
#         label: "the member holds another office"
#         negative: "the member holds no other office"
#     requirements:
#       - id: "good-standing"
#         condition:
#           match: "all"
#           tests: [{fact: "in-good-standing", is: true}]
#       - id: "term-limit"
#         condition:
#           match: "all"
#           tests: [{fact: "served-two-terms", is: false}]
#         reason: "After that many terms in a row, someone else gets a turn.
#           You can stand again after a term away, or for another office."
#       - id: "one-office"
#         condition:
#           match: "all"
#           tests: [{fact: "holds-another-office", is: false}]
#         reason: "Officers hold one office at a time."
package handbook["maple-street-community-garden"].policies["who-may-serve"]

import rego.v1

# METADATA
# title: "Who may serve as an officer"
# description: >-
#   A member may serve as an officer only if all of these are true:
#
#   (a) the member is in good standing;
#
#   (b) the member has not just served two terms in a row in this office;
#
#   (c) the member holds no other office.
# entrypoint: true
# custom:
#   kind: permission
#   topic: "officers"
#   facts:
#     - "in-good-standing"
#     - "served-two-terms"
#     - "holds-another-office"
#   answered_by:
#     in-good-standing: "member-in-good-standing"
#   standard: "membership.fairgarden.org/policies/holding-office"
decision := {"allow": allow, "reasons": reasons, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# in-good-standing: whether the member is in good standing; true or false
# served-two-terms: whether the member has just served two terms in a row in
# this office; true or false
# holds-another-office: whether the member holds another office; true or false
told_fact("in-good-standing") := input.facts["in-good-standing"] if is_boolean(input.facts["in-good-standing"])

told_fact("served-two-terms") := input.facts["served-two-terms"] if is_boolean(input.facts["served-two-terms"])

told_fact("holds-another-office") := input.facts["holds-another-office"] if {
	is_boolean(input.facts["holds-another-office"])
}

fact_pairs contains [id, value] if {
	some id in ["in-good-standing", "served-two-terms", "holds-another-office"]
	value := told_fact(id)
}

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
missing := [id | some id in ["in-good-standing", "served-two-terms", "holds-another-office"]; not id in told]

default allow := false

# Yes only when every fact is known and no requirement stands in the way.
allow if {
	count(missing) == 0
	count(reasons) == 0
}

# (a) the member is in good standing
met contains "good-standing" if facts["in-good-standing"] == true

# (b) the member has not just served two terms in a row in this office
met contains "term-limit" if facts["served-two-terms"] == false

# (c) the member holds no other office
met contains "one-office" if facts["holds-another-office"] == false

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
#     "good-standing": "It must be true that the member is in good standing."
#     "term-limit": "After that many terms in a row, someone else gets a turn.
#       You can stand again after a term away, or for another office."
#     "one-office": "Officers hold one office at a time."
reason_words := said.custom.reason_words if said := rego.metadata.rule()
