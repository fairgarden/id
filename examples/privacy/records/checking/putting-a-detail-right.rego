# METADATA
# title: Putting a detail right for somebody
# description: Somebody checks what people say of themselves, once they ask.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
package handbook.club.policies["putting-a-detail-right"]

import rego.v1

# METADATA
# title: Putting a detail right for somebody
# description: |-
#   Somebody may change a detail of another member’s only if all of these are true:
#
#   (a) they are an officer, or on the Records Committee;
#   (b) the member asked for it, unless it is a name or a mailing address.
# entrypoint: true
# custom:
#   kind: permission
#   standard: accounts.fairgarden.org/policies/correcting
decision := {"allow": count(reasons) == 0, "reasons": reasons, "missing": []}

# As the service that keeps the membership names them.
whoever_checks if {
	some role in input.facts.roles
	lower(role) in {"officers", "records committee"}
}

reasons["not-theirs"] := "An officer does this, or somebody on the Records Committee." if not whoever_checks

reasons["not-asked"] := "Where somebody lives is changed only once they ask." if {
	input.facts["which-detail"] == "residence"
	not input.facts["person-asked"]
}
