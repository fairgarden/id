# METADATA
# title: Writing to a member
# description: Nobody is asked first, so it is said here who may.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
package handbook.club.policies["writing-to-a-member"]

import rego.v1

# Another of the club's own policies. It answers the standard for which
# services may have something sent to somebody, so id goes by it each time the
# service that delivers for them asks where to.

# METADATA
# title: Writing to a member
# description: |-
#   A service may have something sent to a member only if at least one of these is true:
#
#   (i) it goes by email;
#   (ii) the service is one of the club's own.
# entrypoint: true
# custom:
#   kind: permission
#   standard: accounts.fairgarden.org/policies/writing
decision := {"allow": count(reasons) == 0, "reasons": reasons, "missing": []}

reasons["paper"] := "Only the club’s own services may send something to your address." if {
	input.facts["how-it-goes"] != "email"
	not input.facts["service-is-ours"]
}
