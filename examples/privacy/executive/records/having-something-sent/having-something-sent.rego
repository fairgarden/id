# METADATA
# title: "Having something sent to somebody"
# description: >-
#   Where somebody can be reached is theirs, and nobody asked them first.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#having-something-sent-to-somebody"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "having-something-sent"
#     title: "Having something sent to somebody"
#     comments: "file://./comments.md#having-something-sent-to-somebody"
#     kind: "permission"
#     topic: "records"
#     subject: "A service"
#     action: "have something sent to somebody"
#     facts:
#       - id: "how-it-goes"
#         type: "choice"
#         label: "the way it is sent"
#         choices:
#           - {id: "email", label: "email"}
#           - {id: "mail", label: "mail"}
#           - {id: "certified-mail", label: "certified mail"}
#           - {id: "in-person", label: "hand"}
#       - id: "service-is-ours"
#         type: "yes-no"
#         label: "the service is one of our own"
#         negative: "somebody else runs the service"
#     requirements:
#       - id: "by-email-or-ours"
#         condition:
#           match: "any"
#           tests:
#             - {fact: "how-it-goes", among: ["email"]}
#             - {fact: "service-is-ours", is: true}
#         reason: "It goes by email, or the service is one of our own."
package handbook["maple-street-community-garden"].policies["having-something-sent"]

import rego.v1

# METADATA
# title: "Having something sent to somebody"
# description: >-
#   A service may have something sent to somebody only
#   if at least one of these is true:
#     (i) the way it is sent is email;
#     (ii) the service is one of our own.
# entrypoint: true
# custom:
#   kind: permission
#   topic: "records"
#   facts:
#     - "how-it-goes"
#     - "service-is-ours"
#   standard: "accounts.fairgarden.org/policies/writing"
decision := {"allow": allow, "reasons": reasons, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# how-it-goes: the way it is sent; one of email, mail, certified-mail, in-person
# service-is-ours: whether the service is one of our own; true or false
told_fact("how-it-goes") := input.facts["how-it-goes"] if {
	is_string(input.facts["how-it-goes"])
	input.facts["how-it-goes"] in {"email", "mail", "certified-mail", "in-person"}
}

told_fact("service-is-ours") := input.facts["service-is-ours"] if is_boolean(input.facts["service-is-ours"])

fact_pairs contains [id, value] if {
	some id in ["how-it-goes", "service-is-ours"]
	value := told_fact(id)
}

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
missing := [id | some id in ["how-it-goes", "service-is-ours"]; not id in told]

default allow := false

# Yes only when every fact is known and no requirement stands in the way.
allow if {
	count(missing) == 0
	count(reasons) == 0
}

# (a) at least one of these is true:
#       (i) the way it is sent is email;
#       (ii) the service is one of our own
met contains "by-email-or-ours" if facts["how-it-goes"] == "email"

met contains "by-email-or-ours" if facts["service-is-ours"] == true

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
#     "by-email-or-ours": "It goes by email, or the service is one of our own."
reason_words := said.custom.reason_words if said := rego.metadata.rule()
