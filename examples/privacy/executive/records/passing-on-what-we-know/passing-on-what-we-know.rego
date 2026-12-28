# METADATA
# title: "Passing on what we know about somebody"
# description: "People tell the group things they would not tell everybody."
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#passing-on-what-we-know-about-somebody"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "passing-on-what-we-know"
#     title: "Passing on what we know about somebody"
#     comments: "file://./comments.md#passing-on-what-we-know-about-somebody"
#     kind: "permission"
#     topic: "records"
#     subject: "Something the group knows about a person"
#     action: "be passed on"
#     facts:
#       - id: "person-said-yes"
#         type: "yes-no"
#         label: "they said yes to it"
#         negative: "they have not been asked, or said no"
#       - id: "needs-it-to-help-them"
#         type: "yes-no"
#         label: "somebody in the group needs it to do their part for them"
#         negative: "whoever asks does not need it for that"
#       - id: "law-requires-it"
#         type: "yes-no"
#         label: "the law requires it"
#         negative: "no law requires it"
#     requirements:
#       - id: "may-be"
#         condition:
#           match: "any"
#           tests:
#             - {fact: "person-said-yes", is: true}
#             - {fact: "needs-it-to-help-them", is: true}
#             - {fact: "law-requires-it", is: true}
#         reason: "They said yes, somebody here needs it to do their part for
#           them, or the law requires it."
package handbook["maple-street-community-garden"].policies["passing-on-what-we-know"]

import rego.v1

# METADATA
# title: "Passing on what we know about somebody"
# description: >-
#   Something the group knows about a person may be passed on only
#   if at least one of these is true:
#     (i) they said yes to it;
#     (ii) somebody in the group needs it to do their part for them;
#     (iii) the law requires it.
# entrypoint: true
# custom:
#   kind: permission
#   topic: "records"
#   facts:
#     - "person-said-yes"
#     - "needs-it-to-help-them"
#     - "law-requires-it"
#   standard: "documents.fairgarden.org/policies/personal-information"
decision := {"allow": allow, "reasons": reasons, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# person-said-yes: whether they said yes to it; true or false
# needs-it-to-help-them: whether somebody in the group needs it to do their part
# for them; true or false
# law-requires-it: whether the law requires it; true or false
told_fact("person-said-yes") := input.facts["person-said-yes"] if is_boolean(input.facts["person-said-yes"])

told_fact("needs-it-to-help-them") := input.facts["needs-it-to-help-them"] if {
	is_boolean(input.facts["needs-it-to-help-them"])
}

told_fact("law-requires-it") := input.facts["law-requires-it"] if is_boolean(input.facts["law-requires-it"])

fact_pairs contains [id, value] if {
	some id in ["person-said-yes", "needs-it-to-help-them", "law-requires-it"]
	value := told_fact(id)
}

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
missing := [id | some id in ["person-said-yes", "needs-it-to-help-them", "law-requires-it"]; not id in told]

default allow := false

# Yes only when every fact is known and no requirement stands in the way.
allow if {
	count(missing) == 0
	count(reasons) == 0
}

# (a) at least one of these is true:
#       (i) they said yes to it;
#       (ii) somebody in the group needs it to do their part for them;
#       (iii) the law requires it
met contains "may-be" if facts["person-said-yes"] == true

met contains "may-be" if facts["needs-it-to-help-them"] == true

met contains "may-be" if facts["law-requires-it"] == true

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
#     "may-be": "They said yes, somebody here needs it to do their part for
#       them, or the law requires it."
reason_words := said.custom.reason_words if said := rego.metadata.rule()
