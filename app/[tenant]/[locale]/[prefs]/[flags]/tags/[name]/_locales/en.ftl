# The page of name tags that were made at once: printing them, and writing their chips.
# What all pages of the tags say is one folder up.

## Tags that were made

all-tags = All Name Tags
outdated-title = Some of these are out of date.
# Before the names they go by now.
outdated-note = Their tags have another name or address than they have now, so they are left out here:
# The same for those whose name and address are still right. Color and role are both on the tag.
outdated-color = The color or the role on their tags is not right any more, so they are left out here:
make-again = Make These Again
# Beside one tag, for a card that is spoiled or lost.
make-this-again = Make This One Again
impossible-title = Some of these can’t be printed now.
# Before names.
impossible-note = They are left out here:
# In place of a file, or of printing the page. The next is under it, and why after that, or that somebody is left out and who.
nothing-made-yet = Nothing was made yet.
changed-meanwhile = Something has changed since you opened this page.
print = Print
the-tags = The tags
# Under each, as the ones of all pages are: “Name checked”, “Locked”.
name-unlocked = Not locked
# What a picture shows. Also in the name of its file.
# Variables:
#   $name (String) - Whose tag.
front-of = Front of { $name }
back-of = Back of { $name }
front = Front
back = Back

## Printing cards in a tray

download-pdf = Download PDF
download-all = Download All
# Under the picture that it is of.
download = Download
step-settings = In the printer’s settings, choose these.
# Before the steps, for a tray that nobody has checked yet.
check-first = Check the position first.
check-first-note = It takes one card for each place in the tray.
check-position = Check the Position
step-fill = Put a card in every place of the tray, even for one tag.
# Variables:
#   $page (Number) - The page with the fronts.
step-print-fronts = Print only page { $page }.
step-dry = Let the ink dry before you touch it.
# In place of that, for cards with a color.
step-dry-wipe = Let the ink dry. Then turn the tray over to take the cards out, and wipe it: the ink goes over their edges.
step-turn = Turn each card over in its own place. Its top edge stays on the same side.
# In place of that, once the cards are out.
# Variables:
#   $page (Number) - The page with the fronts.
step-turn-back = Put each card back where it was, turned over, or it gets the back of somebody else’s. Its top edge stays on the same side. Page { $page } shows whose goes where.
# Variables:
#   $page (Number) - The page with the backs.
step-backs = Print only page { $page } the same way, and let the ink dry again.
# In place of that, for cards with a color. The code on a back leads to somebody’s page, whose address is under it.
# Variables:
#   $page (Number) - The page with the backs.
step-backs-wipe = Print only page { $page } the same way. Let the ink dry, take the cards out, and wipe the tray again. Check each card: the name on its front and the address on its back belong to the same person.
# Variables:
#   $front (Number) - The page with their fronts.
#   $back (Number) - The page with their backs.
step-next = Do the same with the next cards: pages { $front } and { $back }.
# The same where there are more after those.
step-next-ones = Do the same with the next cards: pages { $front } and { $back }, and so on.
which-pages = Whose cards are on which pages
# Variables:
#   $front (Number) - The page with the fronts.
#   $back (Number) - The page with the backs.
pages-of = Pages { $front } and { $back }
pictures-note = Each picture is 3.375 by 2.125 inches (85.7 by 54 mm) with 600 dots to the inch, and has no bleed. Print it at that size.
# In its place, where all of the tags have a color, and where some have.
pictures-note-color = Each picture is 3.5 by 2.25 inches (88.9 by 57.2 mm) with 600 dots to the inch: the card and its bleed, 1/16 inch (1.6 mm) on each side. Print it at that size, over the edges of the card.
pictures-note-both = Pictures of tags with a color are 3.5 by 2.25 inches (88.9 by 57.2 mm): the card and its bleed. Those of white ones are 3.375 by 2.125 inches (85.7 by 54 mm), and have none. All have 600 dots to the inch. Print each at its size.

## Printing on paper

paper-note = They are printed from a page of their own, at the size they are.
print-fold = Print at the real size, 100%. Cut along the outer line, and fold along the dashed one.
print-sheets = Print on both sides, turned on the long edge, at the real size, 100%. Each back is then behind its front.
# After these, where a tag has a color, which goes over where it is cut.
marks-fold = Tags with a color have marks around them in place of lines. Cut from mark to mark, through the color, and fold from one dashed mark to the other.
marks-sheets = A page with a color has marks at its edges in place of lines. Cut from mark to mark, through the color.

## Locking the names

lock-title = Lock the names
lock-note = A name on a tag should stay as it is. Once it is locked, people ask for a change, and somebody here accepts it.
lock-own = Your own name is for somebody else here to lock.
lock-names = Lock These Names
all-locked = All of these names are locked.
lock-changed = Not all are locked: some go by another name now, so their tags are left out here.
# Before names.
lock-refused = Not locked, as that is for somebody else here to do:

## Chips

chips = Write the chips
chips-note = A phone that is held to the chip in a card opens the same page as the code. Write one card after the other.
# Before the name of whose card it is.
next-card = Next card
write-to-chip = Write to a Chip
chip-hold = Hold the card against the back of your phone.
chip-written = The address is on the chip. Take this card away.
# The card may be the one before, which is still against the phone.
chip-taken = This chip has something on it already. If it is the card before this one, take it away and write again.
write-over = Write Over It
chip-refused = Allow this site to use NFC in your browser, then write again.
chip-off = Turn on NFC in your phone’s settings, then write again.
chip-unfit = Turn on NFC in your phone’s settings. If it is on, this card has no chip that can be written.
chip-failed = Not written. Hold the card still against your phone, and write again.
chip-elsewhere = This browser can’t write to a chip. Open this page in Chrome on an Android phone, or give this address to an app that writes NFC tags, as a link. Don’t let it lock the chip: that can’t be undone.
chip-too-long = This address is longer than a chip in these cards has room for. The code on the card leads to the same page.
copy-address = Copy Address
address-copied = Address copied.
address-not-copied = Select the address and copy it yourself. This browser didn’t allow it.
mark-written = Mark as Written
mark-unwritten = Not Written After All
skip-card = Skip This Card
# Variables:
#   $at (Date) - When.
chip-written-at = Written { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
chip-unwritten = Not written
chips-done = Every chip is written.
go-to-next = Go to Next Card
