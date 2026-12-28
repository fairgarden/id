# METADATA
# title: "Putting a detail right"
# description: >-
#   What an account says of somebody is theirs, and is never changed behind
#   their back.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#putting-a-detail-right"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "putting-a-detail-right"
#     title: "Putting a detail right"
#     comments: "file://./comments.md#putting-a-detail-right"
#     kind: "choice"
#     topic: "records"
#     lead: "What is wrong in somebody’s account is put right by"
#     facts:
#       - id: "person-asked"
#         type: "yes-no"
#         label: "whoever it is about asked for it"
#         negative: "whoever it is about has not asked for it"
#       - id: "which-detail"
#         type: "choice"
#         label: "the detail"
#         choices:
#           - {id: "legal-name", label: "their legal name"}
#           - {id: "preferred-name", label: "the name they go by"}
#           - {id: "address", label: "where they get mail"}
#           - {id: "residence", label: "where they live"}
#     outcomes:
#       - {id: "whoever", label: "the Records Committee"}
#       - {id: "themselves", label: "nobody but them"}
#     cases:
#       - id: "they-asked"
#         condition:
#           match: "any"
#           tests:
#             - fact: "person-asked"
#               is: true
#             - fact: "which-detail"
#               among: ["legal-name", "preferred-name", "address"]
#         outcome: "whoever"
#     otherwise: "themselves"
package handbook["maple-street-community-garden"].policies["putting-a-detail-right"]

import rego.v1

# METADATA
# title: "Putting a detail right"
# description: "What is wrong in somebody’s account is put right by the first of
#   these that applies:\n(a) the Records Committee,
#   if at least one of these is true:\n      (i) whoever it is about asked for
#   it;\n      (ii) the detail is their legal name, the name they go by,
#   or where they get mail;\n(b) nobody but them, in any other case."
# entrypoint: true
# custom:
#   kind: choice
#   topic: "records"
#   facts:
#     - "person-asked"
#     - "which-detail"
#   standard: "accounts.fairgarden.org/policies/corrections"
decision := {"outcome": outcome, "label": label, "missing": missing, "authority": authority}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# person-asked: whether whoever it is about asked for it; true or false
# which-detail: the detail; one of legal-name, preferred-name,
# address, residence
told_fact("person-asked") := input.facts["person-asked"] if is_boolean(input.facts["person-asked"])

told_fact("which-detail") := input.facts["which-detail"] if {
	is_string(input.facts["which-detail"])
	input.facts["which-detail"] in {"legal-name", "preferred-name", "address", "residence"}
}

fact_pairs contains [id, value] if {
	some id in ["person-asked", "which-detail"]
	value := told_fact(id)
}

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
missing := [id | some id in ["person-asked", "which-detail"]; not id in told]

# (a) the Records Committee, if at least one of these is true:
#       (i) whoever it is about asked for it;
#       (ii) the detail is their legal name, the name they go by,
#            or where they get mail
fits contains "they-asked" if facts["person-asked"] == true

fits contains "they-asked" if facts["which-detail"] in {"legal-name", "preferred-name", "address"}

default first_fit := "themselves"

# The first case that fits is the answer, and otherwise the last.
first_fit := "whoever" if {
	"they-asked" in fits
}

default outcome := null

# No answer while a fact is missing.
outcome := first_fit if count(missing) == 0

default label := null

label := labels[outcome]

# What each outcome is called.
labels := {"whoever": "the Records Committee", "themselves": "nobody but them"}

default authority := null

authority := authorities[outcome]

# The role that has the authority, for each that is one:
# the name it is assigned by. Or the policy that says.
authorities := {"whoever": "committee:records-committee"}

# Whose the task it makes somebody’s is:
# see org.fairgarden.authorities.policies.responsibilities.
responsibilities := {
	"putting-a-detail-right": {
		"says": "Putting a detail right",
		"outcome": "putting-a-detail-right",
		"label": "whoever “Putting a detail right” says",
		"authority": "policy:putting-a-detail-right",
	},
}
