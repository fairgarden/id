# The examples of Removing an officer, as tests: opa test shows whether the
# rules give the answers the organization says they should.
package handbook["maple-street-community-garden"].tests["removing-an-officer_test"]

import data.handbook["maple-street-community-garden"].policies["removing-an-officer"] as policy
import data.org.fairgarden.membership.policies["officer-removal"] as standard
import rego.v1

# Example: A treasurer who stopped keeping the accounts;
# everyone was told, and it is seven votes to five
# Every member was told beforehand that this would be proposed,
# the number of members who may vote is 20, the number of votes for the motion
# is 7 (35%), the number of votes against the motion is 5,
# and the number of votes cast is 12.
# The answer should be yes.

# METADATA
# title: "A treasurer who stopped keeping the accounts; everyone was told, and it is seven votes to five"
# custom:
#   example:
#     id: "accounts-not-kept"
#     title: "A treasurer who stopped keeping the accounts;
#       everyone was told, and it is seven votes to five"
#     facts:
#       "members-told": true
#       "voting-members": 20
#       "votes-for": 7
#       "votes-against": 5
#       "votes-cast": 12
#     expect: {allow: true}
test_accounts_not_kept if {
	answer := policy.decision with input as {"facts": {
		"members-told": true,
		"voting-members": 20,
		"votes-for": 7,
		"votes-against": 5,
		"votes-cast": 12,
	}}
	answer.allow == true
}

# Example: Nobody was told, and it is eight votes to four
# Not every member was told beforehand that this would be proposed,
# the number of members who may vote is 20, the number of votes for the motion
# is 8 (40%), the number of votes against the motion is 4,
# and the number of votes cast is 12.
# The answer should be yes.

# METADATA
# title: "Nobody was told, and it is eight votes to four"
# custom:
#   example:
#     id: "untold-two-thirds"
#     title: "Nobody was told, and it is eight votes to four"
#     facts:
#       "members-told": false
#       "voting-members": 20
#       "votes-for": 8
#       "votes-against": 4
#       "votes-cast": 12
#     expect: {allow: true}
test_untold_two_thirds if {
	answer := policy.decision with input as {"facts": {
		"members-told": false,
		"voting-members": 20,
		"votes-for": 8,
		"votes-against": 4,
		"votes-cast": 12,
	}}
	answer.allow == true
}

# Example: Nobody was told, and 11 of all 20 members vote for it
# Not every member was told beforehand that this would be proposed,
# the number of members who may vote is 20, the number of votes for the motion
# is 11 (55%), the number of votes against the motion is 7,
# and the number of votes cast is 18.
# The answer should be yes.

# METADATA
# title: "Nobody was told, and 11 of all 20 members vote for it"
# custom:
#   example:
#     id: "untold-most-of-all"
#     title: "Nobody was told, and 11 of all 20 members vote for it"
#     facts:
#       "members-told": false
#       "voting-members": 20
#       "votes-for": 11
#       "votes-against": 7
#       "votes-cast": 18
#     expect: {allow: true}
test_untold_most_of_all if {
	answer := policy.decision with input as {"facts": {
		"members-told": false,
		"voting-members": 20,
		"votes-for": 11,
		"votes-against": 7,
		"votes-cast": 18,
	}}
	answer.allow == true
}

# Example: Nobody was told, and it is seven votes to five
# Not every member was told beforehand that this would be proposed,
# the number of members who may vote is 20, the number of votes for the motion
# is 7 (35%), the number of votes against the motion is 5,
# and the number of votes cast is 12.
# The answer should be no, because of (b).

# METADATA
# title: "Nobody was told, and it is seven votes to five"
# custom:
#   example:
#     id: "sprung-on-them"
#     title: "Nobody was told, and it is seven votes to five"
#     facts:
#       "members-told": false
#       "voting-members": 20
#       "votes-for": 7
#       "votes-against": 5
#       "votes-cast": 12
#     expect: {allow: false, because: ["told"]}
test_sprung_on_them if {
	answer := policy.decision with input as {"facts": {
		"members-told": false,
		"voting-members": 20,
		"votes-for": 7,
		"votes-against": 5,
		"votes-cast": 12,
	}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"told"}
}

# Example: Everyone was told, and it is six votes to six
# Every member was told beforehand that this would be proposed,
# the number of members who may vote is 20, the number of votes for the motion
# is 6 (30%), the number of votes against the motion is 6,
# and the number of votes cast is 12.
# The answer should be no, because of (a).

# METADATA
# title: "Everyone was told, and it is six votes to six"
# custom:
#   example:
#     id: "members-split"
#     title: "Everyone was told, and it is six votes to six"
#     facts:
#       "members-told": true
#       "voting-members": 20
#       "votes-for": 6
#       "votes-against": 6
#       "votes-cast": 12
#     expect: {allow: false, because: ["majority"]}
test_members_split if {
	answer := policy.decision with input as {"facts": {
		"members-told": true,
		"voting-members": 20,
		"votes-for": 6,
		"votes-against": 6,
		"votes-cast": 12,
	}}
	answer.allow == false
	answer.missing == []
	object.keys(answer.reasons) == {"majority"}
}

# What it allows in "A treasurer who stopped keeping the accounts;
# everyone was told, and it is seven votes to five",
# nothing these documents follow refuses outright in the standard it answers.
test_accounts_not_kept_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"members-told": true,
		"voting-members": 20,
		"votes-for": 7,
		"votes-against": 5,
		"votes-cast": 12,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# What it allows in "Nobody was told, and it is eight votes to four",
# nothing these documents follow refuses outright in the standard it answers.
test_untold_two_thirds_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"members-told": false,
		"voting-members": 20,
		"votes-for": 8,
		"votes-against": 4,
		"votes-cast": 12,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# What it allows in "Nobody was told, and 11 of all 20 members vote for it",
# nothing these documents follow refuses outright in the standard it answers.
test_untold_most_of_all_nothing_beneath_refuses if {
	answers := [answer | answer := standard.decision with input as {"facts": {
		"members-told": false,
		"voting-members": 20,
		"votes-for": 11,
		"votes-against": 7,
		"votes-cast": 18,
	}}]
	every answer in answers {
		not refused_beneath(answer)
	}
}

# This policy’s own answer, among those the standard puts together.
own := `handbook["maple-street-community-garden"].policies["removing-an-officer"].decision`

# Whether an answer beneath this one, of an organization these documents follow,
# refuses outright: for what it was told, and not for what it was not.
refused_beneath(answer) if {
	some mine in answer.by
	mine.by == own
	some other in answer.by
	other.layer < mine.layer
	other.decision.allow == false
	not lacking(other)
}

# Whether an answer wants facts it was not told.
lacking(other) if count(other.decision.missing) > 0
