# METADATA
# title: What another service is given
# description: An account is theirs, and so is what is in it.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
package handbook.club.policies["giving-a-service-what-it-asks"]

import rego.v1

# Another of the club's own policies. It answers the standard for what a
# service is given from an account, so id goes by it each time one asks for
# something, and shows its page with what id keeps.

# METADATA
# title: What another service is given
# description: |-
#   Another service may be given something from somebody's account only if all of these are true:
#
#   (a) they agreed to it;
#   (b) it is not where they live, unless the service is one of the club's own.
# entrypoint: true
# custom:
#   kind: permission
#   standard: accounts.fairgarden.org/policies/sharing
decision := {"allow": count(reasons) == 0, "reasons": reasons, "missing": []}

reasons["agreed"] := "They have not agreed to it." if not input.facts["person-agreed"]

reasons["where-they-live"] := "Only the club’s own services may ask where you live." if {
	input.facts["which-detail"] == "residence"
	not input.facts["service-is-ours"]
}
