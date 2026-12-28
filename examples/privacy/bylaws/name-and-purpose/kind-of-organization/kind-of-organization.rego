# METADATA
# title: "What kind of non-profit it is"
# description: >-
#   So everyone who runs it, gives to it or joins it knows the rules it
#   lives by.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#what-kind-of-non-profit-it-is"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "kind-of-organization"
#     title: "What kind of non-profit it is"
#     comments: "file://./comments.md#what-kind-of-non-profit-it-is"
#     kind: "statement"
#     topic: "membership"
#     terms:
#       - id: "kind"
#         label: "What kind of organization it is"
#         type: "choice"
#         value: "charity"
#         choices:
#           - {id: "charity", label: "a charity: its work is for the public"}
#       - id: "support"
#         label: "What it mostly lives on"
#         type: "choice"
#         value: "public"
#         choices:
#           - id: "public"
#             label: "It is a public charity: most of what it lives on is gifts
#               and grants, from many people."
package handbook["maple-street-community-garden"].policies["kind-of-organization"]

import rego.v1

# METADATA
# title: "What kind of non-profit it is"
# description: >-
#   It is a charity: its work is for the public.
#
#
#   It is a public charity: most of what it lives on is gifts and grants,
#   from many people.
#
#
#   This is section 501(c)(3), and 509(a)(1) of the U.S. tax law.
#   It goes by these rules, whether or not it has asked the tax office to agree:
#
#   - What it has or earns never goes to the people who run it,
#   or to those close to them. They can be paid fairly for work they do,
#   and paid back what they spend for it.
#
#   - It takes no side for or against anybody running for public office.
#
#   - It speaks up about laws only as a small part of what it does.
#
#   - If it ends, what is left goes to another charity,
#   or to a government for the good of the public.
# entrypoint: true
# custom:
#   kind: statement
#   topic: "membership"
#   terms:
#     - "kind"
#     - "support"
#   standard: "finances.fairgarden.org/policies/kind-of-organization"
decision := {"statement": statement, "terms": terms}

# What it says, in words.
# METADATA
# description: >-
#   It is a charity: its work is for the public.
#
#
#   It is a public charity: most of what it lives on is gifts and grants,
#   from many people.
#
#
#   This is section 501(c)(3), and 509(a)(1) of the U.S. tax law.
#   It goes by these rules, whether or not it has asked the tax office to agree:
#
#   - What it has or earns never goes to the people who run it,
#   or to those close to them. They can be paid fairly for work they do,
#   and paid back what they spend for it.
#
#   - It takes no side for or against anybody running for public office.
#
#   - It speaks up about laws only as a small part of what it does.
#
#   - If it ends, what is left goes to another charity,
#   or to a government for the good of the public.
statement := said.description if said := rego.metadata.rule()

# What it settles.
terms := {
	# What kind of organization it is
	"kind": "charity",
	# What it mostly lives on
	"support": "public",
}
