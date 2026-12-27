# METADATA
# title: Locking a detail
# description: Somebody checks what people say of themselves, once they ask.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
package handbook.club.policies["locking-a-detail"]

import rego.v1

# METADATA
# title: Locking a detail
# description: |-
#   Somebody may lock a detail of another member’s only if all of these are true:
#
#   (a) they are an officer, or on the Records Committee;
#   (b) it is a name or a mailing address.
# entrypoint: true
# custom:
#   kind: permission
#   standard: accounts.fairgarden.org/policies/locking
decision := {"allow": count(reasons) == 0, "reasons": reasons, "missing": []}

# As the service that keeps the membership names them.
whoever_checks if {
	some role in input.facts.roles
	lower(role) in {"officers", "records committee"}
}

reasons["not-theirs"] := "An officer does this, or somebody on the Records Committee." if not whoever_checks

reasons["not-locked"] := "Where somebody lives is never locked." if input.facts["which-detail"] == "residence"
