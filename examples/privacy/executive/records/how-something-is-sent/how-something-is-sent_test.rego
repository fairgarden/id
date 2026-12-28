# The examples of How something is sent, as tests:
# opa test shows whether the rules give the answers the organization says
# they should.
package handbook["maple-street-community-garden"].tests["how-something-is-sent_test"]

import data.handbook["maple-street-community-garden"].policies["how-something-is-sent"] as policy
import rego.v1

# Example: A newsletter
# What is sent is news, or a reminder.
# The answer should be email or mail, as they chose.

# METADATA
# title: "A newsletter"
# custom:
#   example:
#     id: "a-newsletter"
#     title: "A newsletter"
#     facts: {"what-is-sent": "news"}
#     expect: {outcome: "as-they-chose"}
test_a_newsletter if {
	answer := policy.decision with input as {"facts": {"what-is-sent": "news"}}
	answer.outcome == "as-they-chose"
}

# Example: A notice of a meeting
# What is sent is something they have to know, such as a notice of a meeting.
# The answer should be email, and by mail where that does not arrive.

# METADATA
# title: "A notice of a meeting"
# custom:
#   example:
#     id: "a-meeting"
#     title: "A notice of a meeting"
#     facts: {"what-is-sent": "notice"}
#     expect: {outcome: "until-it-arrives"}
test_a_meeting if {
	answer := policy.decision with input as {"facts": {"what-is-sent": "notice"}}
	answer.outcome == "until-it-arrives"
}

# Example: A warning that says until when something has to be put right
# What is sent is something that starts a deadline,
# or can cost somebody their place.
# The answer should be certified mail.

# METADATA
# title: "A warning that says until when something has to be put right"
# custom:
#   example:
#     id: "a-warning"
#     title: "A warning that says until when something has to be put right"
#     facts: {"what-is-sent": "deadline"}
#     expect: {outcome: "certified"}
test_a_warning if {
	answer := policy.decision with input as {"facts": {"what-is-sent": "deadline"}}
	answer.outcome == "certified"
}

# Example: A notice that the law says to send by certified mail
# What is sent is something that the law or the bylaws say goes by
# certified mail.
# The answer should be certified mail.

# METADATA
# title: "A notice that the law says to send by certified mail"
# custom:
#   example:
#     id: "as-the-law-says"
#     title: "A notice that the law says to send by certified mail"
#     facts: {"what-is-sent": "by-law"}
#     expect: {outcome: "certified"}
test_as_the_law_says if {
	answer := policy.decision with input as {"facts": {"what-is-sent": "by-law"}}
	answer.outcome == "certified"
}
