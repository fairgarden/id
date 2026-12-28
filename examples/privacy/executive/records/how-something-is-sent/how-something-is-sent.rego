# METADATA
# title: "How something is sent"
# description: >-
#   What somebody has to know should reach them,
#   and the rest should come as they like it.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#how-something-is-sent"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "how-something-is-sent"
#     title: "How something is sent"
#     comments: "file://./comments.md#how-something-is-sent"
#     kind: "choice"
#     topic: "records"
#     lead: "What we send somebody goes by"
#     facts:
#       - id: "what-is-sent"
#         type: "choice"
#         label: "what is sent"
#         choices:
#           - id: "news"
#             label: "news, or a reminder"
#           - id: "notice"
#             label: "something they have to know,
#               such as a notice of a meeting"
#           - id: "deadline"
#             label: "something that starts a deadline,
#               or can cost somebody their place"
#           - id: "by-law"
#             label: "something that the law or the bylaws say goes by
#               certified mail"
#     outcomes:
#       - id: "as-they-chose"
#         label: "email or mail, as they chose"
#       - id: "until-it-arrives"
#         label: "email, and by mail where that does not arrive"
#       - id: "certified"
#         label: "certified mail"
#     cases:
#       - id: "news"
#         condition:
#           match: "all"
#           tests: [{fact: "what-is-sent", among: ["news"]}]
#         outcome: "as-they-chose"
#       - id: "to-be-sure"
#         condition:
#           match: "all"
#           tests: [{fact: "what-is-sent", among: ["deadline", "by-law"]}]
#         outcome: "certified"
#     otherwise: "until-it-arrives"
package handbook["maple-street-community-garden"].policies["how-something-is-sent"]

import rego.v1

# METADATA
# title: "How something is sent"
# description: >-
#   What we send somebody goes by the first of these that applies:
#
#   (a) email or mail, as they chose, if what is sent is news, or a reminder;
#
#   (b) certified mail, if what is sent is something that starts a deadline,
#   or can cost somebody their place or something that the law
#   or the bylaws say goes by certified mail;
#
#   (c) email, and by mail where that does not arrive, in any other case.
# entrypoint: true
# custom:
#   kind: choice
#   topic: "records"
#   facts:
#     - "what-is-sent"
#   standard: "delivery.fairgarden.org/policies/ways"
decision := {"outcome": outcome, "label": label, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# what-is-sent: what is sent; one of news, notice, deadline, by-law
told_fact("what-is-sent") := input.facts["what-is-sent"] if {
	is_string(input.facts["what-is-sent"])
	input.facts["what-is-sent"] in {"news", "notice", "deadline", "by-law"}
}

fact_pairs contains ["what-is-sent", value] if value := told_fact("what-is-sent")

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
default missing := []

missing := ["what-is-sent"] if not "what-is-sent" in told

# (a) email or mail, as they chose, if what is sent is news, or a reminder
fits contains "news" if facts["what-is-sent"] == "news"

# (b) certified mail, if what is sent is something that starts a deadline,
#     or can cost somebody their place or something that the law
#     or the bylaws say goes by certified mail
fits contains "to-be-sure" if facts["what-is-sent"] in {"deadline", "by-law"}

default first_fit := "until-it-arrives"

# The first case that fits is the answer, and otherwise the last.
first_fit := "as-they-chose" if {
	"news" in fits
} else := "certified" if {
	"to-be-sure" in fits
}

default outcome := null

# No answer while a fact is missing.
outcome := first_fit if count(missing) == 0

default label := null

label := labels[outcome]

# What each outcome is called.
labels := {
	"as-they-chose": "email or mail, as they chose",
	"until-it-arrives": "email, and by mail where that does not arrive",
	"certified": "certified mail",
}
