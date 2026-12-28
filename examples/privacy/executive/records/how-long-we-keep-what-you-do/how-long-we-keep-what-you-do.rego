# METADATA
# title: "How long we keep what an account did"
# description: "What is not kept cannot get out."
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#how-long-we-keep-what-an-account-did"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "how-long-we-keep-what-you-do"
#     title: "How long we keep what an account did"
#     comments: "file://./comments.md#how-long-we-keep-what-an-account-did"
#     kind: "statement"
#     topic: "records"
#     terms:
#       - id: "sharing-days"
#         label: "How long what somebody shared is remembered"
#         type: "number"
#         value: 365
#         unit: "days"
#       - id: "decision-days"
#         label: "How long a decision about an account is kept"
#         type: "number"
#         value: 365
#         unit: "days"
package handbook["maple-street-community-garden"].policies["how-long-we-keep-what-you-do"]

import rego.v1

# METADATA
# title: "How long we keep what an account did"
# description: >-
#   What somebody agreed to share with a service is remembered for 365 days,
#   or until they stop sharing it, and each decision made about their account
#   for 365 days. After that it is thrown away.
# entrypoint: true
# custom:
#   kind: statement
#   topic: "records"
#   terms:
#     - "sharing-days"
#     - "decision-days"
#   standard: "accounts.fairgarden.org/policies/retention"
decision := {"statement": statement, "terms": terms}

# What it says, in words.
# METADATA
# description: >-
#   What somebody agreed to share with a service is remembered for 365 days,
#   or until they stop sharing it, and each decision made about their account
#   for 365 days. After that it is thrown away.
statement := said.description if said := rego.metadata.rule()

# What it settles.
terms := {
	# How long what somebody shared is remembered
	"sharing-days": 365,
	# How long a decision about an account is kept
	"decision-days": 365,
}
