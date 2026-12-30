# METADATA
# title: "What the checklist’s templates were answered, and wrote"
# custom:
#   templates:
#     answers:
#       "kind-of-organization":
#         kind: "charity"
#         under: ""
#         which: ""
#         support: "public"
#         supports: ""
#         tie: "chosen"
#         cited: "yes"
#       officers:
#         offices:
#           - title: "President"
#             duties: "Runs the meetings, and speaks for the group."
#           - title: "Vice President"
#             duties: "Books the place for meetings,
#               runs the meetings when the president is away,
#               and becomes president if that office empties."
#           - title: "Secretary"
#             duties: "Keeps the list of members and the minutes,
#               and sends out notices."
#           - title: "Treasurer"
#             duties: "Looks after the money, keeps the accounts,
#               and pays the bills."
#         term: "1"
#         successors: "or"
#         begins: "close"
#         "in-a-row": "2"
#         "two-offices": "no"
#         volunteers: "yes"
#         standing: "yes"
#       "example-accounts-on-our-site":
#         age: "13"
#         shared: "but-home"
#         kept: "365"
#         closed: "30"
#         closes: "the secretary"
#       "example-what-we-know-about-people":
#         list: "members"
#         named: "the membership committee"
#         within: "3"
#         told: "the secretary"
#         less: "yes"
#       "example-checking-somebodys-details":
#         who: "the Records Committee"
#         legal: ["shown", "check", "payment"]
#         mail: ["letter"]
#         lives: ["shown"]
#         "goes-by": "known"
#         right: "asked"
#         locked: ["legal-name", "preferred-name", "address"]
#       "example-name-tag-colors":
#         orange: "the treasurer"
#         purple: ""
#         red: ""
#         yellow: ""
#         blue: ""
#         green: "the Garden Committee"
#         "everybody-else": "white"
#         "which-counts": "position-first"
#       "example-writing-to-people":
#         writes: "mail"
#         certified: "deadline"
#         reads: "the secretary"
#         within: "5"
#     written:
#       "basic:kind-of-organization":
#         of: "72796b6481a9c2d99cbb8040ee3ee0493d7f7bed"
#         wrote:
#           "policies/kind-of-organization.json": "31c8bbf39e58d0d167d98d2d9741c3f07dc24931"
#       "basic:officers":
#         of: "bae84680ef6a2e1f941c227296a60e4c49a59a1f"
#         wrote:
#           "policies/the-officers.json": "103b5bca9c436cddb37a9cb1de76582723fed6a8"
#           "policies/who-may-serve.json": "d9fc7871fd5f7613a0e4600beebc42674ef82422"
#           "policies/removing-an-officer.json": "7d5f77bec6ab5bb2860f11ada08ff528715dc961"
#       "starter:accounts-on-our-site":
#         of: "1bdc725597bc4a0a0eba19e68f963019c8819be3"
#         wrote:
#           "policies/having-an-account-here.json": "c2ada8586e5a8ce31ba6a63f55f5093bb060dffd"
#           "policies/giving-a-service-what-it-asks.json": "a23094ace7e4a40a3398fae2022f9527d76924fb"
#           "policies/how-long-we-keep-what-you-do.json": "4404d6846cd8e2dbc513392e7aaee47475526e67"
#           "policies/closing-an-account.json": "8ffc86a7d89ae1e7750aa1e5fc72f23a14196154"
#           "procedures/somebody-makes-an-account.json": "346bc13db87f6b1d8fc79e230491a4ed4a452a4a"
#           "procedures/somebody-wants-their-account-gone.json": "3da3955ceee021e035a7e1af603284aaf6a8fb0c"
#       "starter:what-we-know-about-people":
#         of: "1528dcaa3d08352e11a162195dea633ad8900600"
#         wrote:
#           "policies/who-sees-the-list-of-members.json": "dafb84c3032a906b123ea9ddd6f256f565e1ea06"
#           "policies/passing-on-what-we-know.json": "70d7daafdcc0484912c866981e3678a59a059d61"
#           "policies/telling-people-it-got-out.json": "d2acd8e27ed8686ae73f454c7a0b9d395ffca63b"
#           "procedures/when-it-gets-out.json": "035380880819f093e39310ec8279c1fc6b0cda29"
#           "procedures/somebody-asks-about-somebody.json": "fcf244a1f24c1c0a97df24167888c132f1876081"
#       "starter:checking-somebodys-details":
#         of: "6dda793c6d98b39c2056684afb5b652afb993eb3"
#         wrote:
#           "policies/who-checks-somebodys-details.json": "a994267e454ded217715f1185766c94cc075ef52"
#           "policies/putting-a-detail-right.json": "77c0782653c0a2e53bc6949fefd35bf83a43cb19"
#           "policies/locking-a-checked-detail.json": "2617bc72c4b49b46b4d303824f520318c71531d8"
#           "procedures/somebody-has-a-detail-checked.json": "fdaba4db4f3b53a46cd20408b75cc9c02a2069f2"
#       "starter:name-tag-colors":
#         of: "20ee0d70b478aa22e91cdc53b5131182a4856209"
#         wrote:
#           "policies/what-color-name-tags-are.json": "2b0b1facf1da5320ef4dab36ac199c4e4c47c6a2"
#       "starter:writing-to-people":
#         of: "82a4b063b52091ffdd8cf56b872fc531b036633e"
#         wrote:
#           "policies/having-something-sent.json": "a6f5ac770e2b7972af1136b06face00bd4dab38b"
#           "policies/how-something-is-sent.json": "a44e5c29fab757e5e0fe5768018c51c174bcd5db"
#           "procedures/writing-to-somebody.json": "bd3e9e861778ef91129c88f357375e5e6afd4088"
package handbook["maple-street-community-garden"].templates

import rego.v1

# The templates, as the METADATA above says it.
record := found if {
	some entry in rego.metadata.chain()
	found := entry.annotations.custom.templates
}

answers := record.answers
written := record.written
