# METADATA
# title: Passing on what we know about somebody
# description: People tell the club things they would not tell everybody.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
package handbook.club.policies["passing-on-what-we-know"]

import rego.v1

# One of the club's own policies, as the procedure service writes them: its
# words are on page.md, and are what is binding. It answers the standard for
# what is done with what is known of people, so id’s page shows it with what
# id keeps. id decides nothing by it.

# METADATA
# title: Passing on what we know about somebody
# description: |-
#   Something the club knows about a person may be passed on only if at least one of these is true:
#
#   (i) they said yes to it;
#   (ii) somebody in the club needs it to do their part for them;
#   (iii) the law requires it.
# entrypoint: true
# custom:
#   kind: permission
#   standard: documents.fairgarden.org/policies/personal-information
decision := {"allow": count(reasons) == 0, "reasons": reasons, "missing": []}

grounds contains ground if {
	some ground in ["person-said-yes", "needs-it-to-help-them", "law-requires-it"]
	input.facts[ground] == true
}

reasons["grounds"] := "Ask them first." if count(grounds) == 0
