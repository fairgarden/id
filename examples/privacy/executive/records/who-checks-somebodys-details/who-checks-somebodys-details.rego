# METADATA
# title: "Who checks somebody’s details"
# description: "Everybody knows whom to show a document to, and whom not to."
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#who-checks-somebodys-details"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "who-checks-somebodys-details"
#     title: "Who checks somebody’s details"
#     comments: "file://./comments.md#who-checks-somebodys-details"
#     kind: "choice"
#     topic: "records"
#     lead: "Somebody’s name or address is checked by"
#     facts: []
#     outcomes:
#       - {id: "whoever", label: "the Records Committee"}
#     cases: []
#     otherwise: "whoever"
package handbook["maple-street-community-garden"].policies["who-checks-somebodys-details"]

import rego.v1

# METADATA
# title: "Who checks somebody’s details"
# description: "Somebody’s name or address is checked by the Records Committee."
# entrypoint: true
# custom:
#   kind: choice
#   topic: "records"
#   facts: []
#   standard: "accounts.fairgarden.org/policies/checkers"
decision := {"outcome": outcome, "label": label, "missing": missing, "authority": authority}

# It reads no facts, so none can be missing.
missing := []

# The first case that fits is the answer, and otherwise the last.
first_fit := "whoever"

default outcome := null

# No answer while a fact is missing.
outcome := first_fit if count(missing) == 0

default label := null

label := labels[outcome]

# What each outcome is called.
labels := {"whoever": "the Records Committee"}

default authority := null

authority := authorities[outcome]

# The role that has the authority, for each that is one:
# the name it is assigned by. Or the policy that says.
authorities := {"whoever": "committee:records-committee"}
