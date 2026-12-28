# METADATA
# title: "What another service is given"
# description: "An account is theirs, and so is what is in it."
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#what-another-service-is-given"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "giving-a-service-what-it-asks"
#     title: "What another service is given"
#     comments: "file://./comments.md#what-another-service-is-given"
#     kind: "permission"
#     topic: "records"
#     subject: "Another service"
#     action: "be given something from somebody’s account"
#     facts:
#       - id: "person-agreed"
#         type: "yes-no"
#         label: "they agreed to it"
#         negative: "they have not agreed to it"
#       - id: "which-detail"
#         type: "choice"
#         label: "what it asks for"
#         choices:
#           - {id: "email", label: "their email address"}
#           - {id: "profile", label: "the name they go by"}
#           - {id: "legal-name", label: "their legal name"}
#           - {id: "phone", label: "their phone number"}
#           - {id: "address", label: "where they get mail"}
#           - {id: "residence", label: "where they live"}
#           - {id: "membership", label: "their membership"}
#           - {id: "another", label: "something else"}
#       - id: "service-is-ours"
#         type: "yes-no"
#         label: "the service is one of our own"
#         negative: "somebody else runs the service"
#     requirements:
#       - id: "they-agree"
#         condition: {match: "all", tests: [{fact: "person-agreed", is: true}]}
#         reason: "They agreed to it."
#       - id: "where-they-live"
#         condition:
#           match: "any"
#           tests:
#             - {fact: "which-detail", among: ["residence"], not: true}
#             - {fact: "service-is-ours", is: true}
#         reason: "Only a service of our own is told where somebody lives."
package handbook["maple-street-community-garden"].policies["giving-a-service-what-it-asks"]

import rego.v1

# METADATA
# title: "What another service is given"
# description: >-
#   Another service may be given something from somebody’s account only
#   if all of these are true:
#
#   (a) they agreed to it;
#
#   (b) at least one of these is true:
#         (i) what it asks for is not where they live;
#         (ii) the service is one of our own.
# entrypoint: true
# custom:
#   kind: permission
#   topic: "records"
#   facts:
#     - "person-agreed"
#     - "which-detail"
#     - "service-is-ours"
#   standard: "accounts.fairgarden.org/policies/sharing"
decision := {"allow": allow, "reasons": reasons, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# person-agreed: whether they agreed to it; true or false
# which-detail: what it asks for; one of email, profile, legal-name, phone,
# address, residence, membership, another
# service-is-ours: whether the service is one of our own; true or false
told_fact("person-agreed") := input.facts["person-agreed"] if is_boolean(input.facts["person-agreed"])

told_fact("which-detail") := input.facts["which-detail"] if {
	is_string(input.facts["which-detail"])
	input.facts["which-detail"] in {
		"email",
		"profile",
		"legal-name",
		"phone",
		"address",
		"residence",
		"membership",
		"another",
	}
}

told_fact("service-is-ours") := input.facts["service-is-ours"] if is_boolean(input.facts["service-is-ours"])

fact_pairs contains [id, value] if {
	some id in ["person-agreed", "which-detail", "service-is-ours"]
	value := told_fact(id)
}

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
missing := [id | some id in ["person-agreed", "which-detail", "service-is-ours"]; not id in told]

default allow := false

# Yes only when every fact is known and no requirement stands in the way.
allow if {
	count(missing) == 0
	count(reasons) == 0
}

# (a) they agreed to it
met contains "they-agree" if facts["person-agreed"] == true

# (b) at least one of these is true:
#       (i) what it asks for is not where they live;
#       (ii) the service is one of our own
met contains "where-they-live" if facts["which-detail"] != "residence"

met contains "where-they-live" if facts["service-is-ours"] == true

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
#     "they-agree": "They agreed to it."
#     "where-they-live": "Only a service of our own is told
#       where somebody lives."
reason_words := said.custom.reason_words if said := rego.metadata.rule()
