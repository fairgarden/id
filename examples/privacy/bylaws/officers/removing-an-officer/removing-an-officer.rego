# METADATA
# title: "Removing an officer"
# description: >-
#   Sometimes an officer stops doing the job, or does it badly,
#   and will not step down. The members chose them, and can choose again:
#   the same way they go back on any other decision,
#   with everyone told first or most of the members behind it.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
#   - ref: "file://./comments.md#removing-an-officer"
#     description: "How it reads them, and why: not binding"
# custom:
#   policy:
#     id: "removing-an-officer"
#     title: "Removing an officer"
#     comments: "file://./comments.md#removing-an-officer"
#     kind: "permission"
#     topic: "officers"
#     subject: "The members"
#     action: "remove an officer before the end of their term"
#     facts:
#       - id: "members-told"
#         type: "yes-no"
#         label: "every member was told beforehand that this would be proposed"
#         negative: "not every member was told beforehand
#           that this would be proposed"
#       - id: "voting-members"
#         type: "number"
#         label: "the number of members who may vote"
#       - id: "votes-for"
#         type: "number"
#         label: "the number of votes for the motion"
#       - id: "votes-against"
#         type: "number"
#         label: "the number of votes against the motion"
#       - id: "votes-cast"
#         type: "number"
#         label: "the number of votes cast"
#         help: "Every vote given, for or against. Abstaining is not a vote."
#     requirements:
#       - id: "majority"
#         condition:
#           match: "all"
#           tests:
#             - fact: "votes-for"
#               compare: "more-than"
#               to: {fact: "votes-against"}
#         reason: "There are not more votes for it than against it."
#       - id: "told"
#         condition: {match: "all", tests: [{fact: "members-told", is: true}]}
#         unless:
#           match: "any"
#           tests:
#             - fact: "votes-for"
#               compare: "at-least"
#               to: {share: {numerator: 2, denominator: 3, of: "votes-cast"}}
#             - fact: "votes-for"
#               compare: "more-than"
#               to:
#                 share: {numerator: 1, denominator: 2, of: "voting-members"}
#         reason: "Not every member knew this was coming.
#           Tell them, and decide it at the next meeting;
#           or it takes two-thirds of the votes,
#           or the votes of more than 50% of all the members."
package handbook["maple-street-community-garden"].policies["removing-an-officer"]

import rego.v1

# METADATA
# title: "Removing an officer"
# description: "The members may remove an officer before the end of their term
#   only if all of these are true:\n(a) the number of votes for the motion is
#   more than the number of votes against the motion;\n(b) every member was told
#   beforehand that this would be proposed, unless at least one of these is
#   true:\n      (i) the number of votes for the motion is at least two-thirds
#   of the votes cast;\n      (ii) the number of votes for the motion is more
#   than 50% of the members who may vote."
# entrypoint: true
# custom:
#   kind: permission
#   topic: "officers"
#   facts:
#     - "members-told"
#     - "voting-members"
#     - "votes-for"
#     - "votes-against"
#     - "votes-cast"
#   standard: "membership.fairgarden.org/policies/officer-removal"
decision := {"allow": allow, "reasons": reasons, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# members-told: whether every member was told beforehand
# that this would be proposed; true or false
# voting-members: the number of members who may vote; a number
# votes-for: the number of votes for the motion; a number
# votes-against: the number of votes against the motion; a number
# votes-cast: the number of votes cast; a number
told_fact("members-told") := input.facts["members-told"] if is_boolean(input.facts["members-told"])

told_fact("voting-members") := input.facts["voting-members"] if is_number(input.facts["voting-members"])

told_fact("votes-for") := input.facts["votes-for"] if is_number(input.facts["votes-for"])

told_fact("votes-against") := input.facts["votes-against"] if is_number(input.facts["votes-against"])

told_fact("votes-cast") := input.facts["votes-cast"] if is_number(input.facts["votes-cast"])

fact_pairs contains [id, value] if {
	some id in ["members-told", "voting-members", "votes-for", "votes-against", "votes-cast"]
	value := told_fact(id)
}

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
missing := [id |
	some id in ["members-told", "voting-members", "votes-for", "votes-against", "votes-cast"]
	not id in told
]

# A number in hundredths, as a whole number, so that a share of it is
# compared exactly.
hundredths(x) := round(x * 100)

default allow := false

# Yes only when every fact is known and no requirement stands in the way.
allow if {
	count(missing) == 0
	count(reasons) == 0
}

# (a) the number of votes for the motion is more than the number of votes
#     against the motion
met contains "majority" if facts["votes-for"] > facts["votes-against"]

# (b) every member was told beforehand that this would be proposed,
#     unless at least one of these is true:
#       (i) the number of votes for the motion is at least two-thirds of the
#           votes cast;
#       (ii) the number of votes for the motion is more than 50% of the members
#            who may vote
met contains "told" if facts["members-told"] == true

# When (b) is not asked.
waived contains "told" if hundredths(facts["votes-for"]) * 3 >= 2 * hundredths(facts["votes-cast"])

waived contains "told" if hundredths(facts["votes-for"]) * 2 > 1 * hundredths(facts["voting-members"])

# Once every fact is known, each requirement with a reason that is neither met
# nor waived stands in the way.
failing contains id if {
	count(missing) == 0
	some id, _ in reason_words
	not id in met
	not id in waived
}

# What each requirement that stands in the way says.
reasons[id] := reason_words[id] if some id in failing

# Each requirement’s reason, in words.
# METADATA
# custom:
#   reason_words:
#     majority: "There are not more votes for it than against it."
#     told: "Not every member knew this was coming.
#       Tell them, and decide it at the next meeting;
#       or it takes two-thirds of the votes, or the votes of more than 50% of
#       all the members."
reason_words := said.custom.reason_words if said := rego.metadata.rule()

# Whose the task it makes somebody’s is:
# see org.fairgarden.authorities.policies.responsibilities.
responsibilities := {
	"removing-an-officer": {
		"says": "Remove an officer before the end of their term",
		"outcome": "membership",
		"label": "the members",
		"authority": "membership",
	},
}
