# METADATA
# title: "Who sees the list of members"
# description: "Everybody knows who can find them there."
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#who-sees-the-list-of-members"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "who-sees-the-list-of-members"
#     title: "Who sees the list of members"
#     comments: "file://./comments.md#who-sees-the-list-of-members"
#     kind: "choice"
#     topic: "records"
#     lead: "The list of members is for"
#     facts: []
#     outcomes:
#       - {id: "every-member", label: "every member"}
#     cases: []
#     otherwise: "every-member"
package handbook["maple-street-community-garden"].policies["who-sees-the-list-of-members"]

import rego.v1

# METADATA
# title: "Who sees the list of members"
# description: "The list of members is for every member."
# entrypoint: true
# custom:
#   kind: choice
#   topic: "records"
#   facts: []
#   standard: "membership.fairgarden.org/policies/list-readers"
decision := {"outcome": outcome, "label": label, "missing": missing}

# It reads no facts, so none can be missing.
missing := []

# The first case that fits is the answer, and otherwise the last.
first_fit := "every-member"

default outcome := null

# No answer while a fact is missing.
outcome := first_fit if count(missing) == 0

default label := null

label := labels[outcome]

# What each outcome is called.
labels := {"every-member": "every member"}
