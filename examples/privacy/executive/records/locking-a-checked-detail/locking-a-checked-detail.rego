# METADATA
# title: "Locking a detail that was checked"
# description: >-
#   What was checked stays what was checked, until somebody has checked again.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#locking-a-detail-that-was-checked"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "locking-a-checked-detail"
#     title: "Locking a detail that was checked"
#     comments: "file://./comments.md#locking-a-detail-that-was-checked"
#     kind: "choice"
#     topic: "records"
#     lead: "A detail that was checked is"
#     facts:
#       - id: "which-detail"
#         type: "choice"
#         label: "the detail"
#         choices:
#           - {id: "legal-name", label: "their legal name"}
#           - {id: "preferred-name", label: "the name they go by"}
#           - {id: "address", label: "where they get mail"}
#           - {id: "residence", label: "where they live"}
#     outcomes:
#       - id: "locked"
#         label: "locked, and is changed only once the change is checked"
#       - id: "open"
#         label: "theirs to change at any time"
#     cases:
#       - id: "one-that-is-locked"
#         condition:
#           match: "all"
#           tests:
#             - fact: "which-detail"
#               among: ["legal-name", "preferred-name", "address"]
#         outcome: "locked"
#     otherwise: "open"
package handbook["maple-street-community-garden"].policies["locking-a-checked-detail"]

import rego.v1

# METADATA
# title: "Locking a detail that was checked"
# description: >-
#   A detail that was checked is the first of these that applies:
#
#   (a) locked, and is changed only once the change is checked,
#   if the detail is their legal name, the name they go by,
#   or where they get mail;
#
#   (b) theirs to change at any time, in any other case.
# entrypoint: true
# custom:
#   kind: choice
#   topic: "records"
#   facts:
#     - "which-detail"
#   standard: "accounts.fairgarden.org/policies/locks"
decision := {"outcome": outcome, "label": label, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# which-detail: the detail; one of legal-name, preferred-name,
# address, residence
told_fact("which-detail") := input.facts["which-detail"] if {
	is_string(input.facts["which-detail"])
	input.facts["which-detail"] in {"legal-name", "preferred-name", "address", "residence"}
}

fact_pairs contains ["which-detail", value] if value := told_fact("which-detail")

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
default missing := []

missing := ["which-detail"] if not "which-detail" in told

# (a) locked, and is changed only once the change is checked,
#     if the detail is their legal name, the name they go by,
#     or where they get mail
fits contains "one-that-is-locked" if facts["which-detail"] in {"legal-name", "preferred-name", "address"}

default first_fit := "open"

# The first case that fits is the answer, and otherwise the last.
first_fit := "locked" if {
	"one-that-is-locked" in fits
}

default outcome := null

# No answer while a fact is missing.
outcome := first_fit if count(missing) == 0

default label := null

label := labels[outcome]

# What each outcome is called.
labels := {"locked": "locked, and is changed only once the change is checked", "open": "theirs to change at any time"}
