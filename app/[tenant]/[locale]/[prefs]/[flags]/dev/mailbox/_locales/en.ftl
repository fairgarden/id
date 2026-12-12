# The mock mailbox, for developers: only served on a local host.

mailbox = Mock mailbox
mailbox-lede = What would have been emailed, newest first. Sign-in links only work in the browser that asked for them.
mailbox-off-lede = Email is really sent here, so there is nothing to show.
mailbox-off-note = The mock mailbox is only used on a local host without FG_ID_SMTP_URL.
empty-mailbox = Empty the Mailbox
nothing-yet = Nothing yet.
# Variables:
#   $address (String) - Who the email is to.
#   $at (Date) - When it would have been sent.
sent-to = To { $address }, { DATETIME($at, timeStyle: "medium") }
open-link = Open the Link
