# METADATA
# title: "What it takes to change the bylaws"
# custom:
#   changes:
#     noticeDays: 14
#     votes: {numerator: 2, denominator: 3, atLeast: true}
package handbook["maple-street-community-garden"].bylaws.changes

import rego.v1

# The changes, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.changes
}

notice_days := record.noticeDays
votes := record.votes

# Worked out from it: never read back.

# METADATA
# title: "Changing the bylaws"
# description: >-
#   The members may change these bylaws only if all of these are true:
#
#   (a) the time every member had the change, word for word,
#   before the meeting is at least 14 days;
#
#   (b) the number of votes for the motion is at least two-thirds of the
#   votes cast.
# entrypoint: true
# custom:
#   kind: permission
#   topic: "amendments"
#   facts:
#     - "change-notice"
#     - "votes-for"
#     - "votes-cast"
#   standard: "procedure.fairgarden.org/policies/amending-the-bylaws"
decision := {"allow": allow, "reasons": reasons, "missing": missing}

# What it was told, each fact only in a form it can use:
# true or false for a yes or no, a number for a number or an amount,
# and one of the choices for a choice. Anything else is as good as not told.
# change-notice: the time every member had the change, word for word,
# before the meeting; a number of days
# votes-for: the number of votes for the motion; a number
# votes-cast: the number of votes cast; a number
told_fact("change-notice") := input.facts["change-notice"] if is_number(input.facts["change-notice"])

told_fact("votes-for") := input.facts["votes-for"] if is_number(input.facts["votes-for"])

told_fact("votes-cast") := input.facts["votes-cast"] if is_number(input.facts["votes-cast"])

fact_pairs contains [id, value] if {
	some id in ["change-notice", "votes-for", "votes-cast"]
	value := told_fact(id)
}

facts[id] := value if some [id, value] in fact_pairs

told := object.keys(facts)

# Facts it was not told, or not in a form it can use.
# With any of them, the answer is no.
missing := [id | some id in ["change-notice", "votes-for", "votes-cast"]; not id in told]

# A number in hundredths, as a whole number, so that a share of it is
# compared exactly.
hundredths(x) := round(x * 100)

default allow := false

# Yes only when every fact is known and no requirement stands in the way.
allow if {
	count(missing) == 0
	count(reasons) == 0
}

# (a) the time every member had the change, word for word,
#     before the meeting is at least 14 days
met contains "notice" if facts["change-notice"] >= 14

# (b) the number of votes for the motion is at least two-thirds of the
#     votes cast
met contains "votes" if hundredths(facts["votes-for"]) * 3 >= 2 * hundredths(facts["votes-cast"])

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
#     notice: "Every member has to see the change, word for word,
#       14 days before the meeting. Decide it at a later one."
#     votes: "The number of votes for the motion must be at least two-thirds of
#       the votes cast."
reason_words := said.custom.reason_words if said := rego.metadata.rule()
