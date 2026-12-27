# METADATA
# title: Who checks a detail
# description: Somebody checks what people say of themselves, once they ask.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
package handbook.club.policies["who-checks-a-detail"]

import rego.v1

# METADATA
# title: Who checks a detail
# description: |-
#   Somebody may say that a detail of another member’s was checked only if this is true:
#
#   (a) they are an officer, or on the Records Committee.
# entrypoint: true
# custom:
#   kind: permission
#   standard: accounts.fairgarden.org/policies/verifying
decision := {"allow": count(reasons) == 0, "reasons": reasons, "missing": []}

# As the service that keeps the membership names them.
whoever_checks if {
	some role in input.facts.roles
	lower(role) in {"officers", "records committee"}
}

reasons["not-theirs"] := "An officer does this, or somebody on the Records Committee." if not whoever_checks
