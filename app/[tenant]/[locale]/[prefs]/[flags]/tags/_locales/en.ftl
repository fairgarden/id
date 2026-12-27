# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

# Variables:
#   $month (String) - A month and its year, “December 2026”.
member-since = Member since { $month }
# Over the address, which is on the lines after it.
scan-this = Scan the code, or go to

## Whom to make them for

lede = Make them for members, on cards or on paper. The code on the back leads to their page.
whose = Whose tags?
look-for = Part of Their Name
find = Find People
# Over a list of names.
wanting = Without a tag, or with one that is out of date
# After a search, over the names it found.
# Variables:
#   $count (Number) - How many.
found = { $count ->
    [one] { $count } person found
   *[other] { $count } people found
}
# The same, where there are more to look through, with the button “Show More”.
# Variables:
#   $count (Number) - How many so far.
found-so-far = { $count ->
    [one] { $count } person found so far
   *[other] { $count } people found so far
}
found-none-yet = Nobody found so far, but there are more to look through.
# Said too where nobody here can have one yet.
wanting-none = There is nobody new to make a name tag for.
found-none = Nobody found by that name.
members-unknown = Nobody is listed, as we could not find out who is a member. Try again in a while.
# Under the list, whoever is in it.
not-here = Not here? A name tag is for members in good standing who have a username.
# Between two of several things in a row: names, or ways that something is moved. With the space after it, where the language has one.
comma = { ", " }
# After names, or in place of them, for people who don’t go by the name on their tag any more.
# Variables:
#   $count (Number) - How many.
unnamed = { $count ->
    [one] { $count } person whose name is not shown
   *[other] { $count } people whose names are not shown
}
# Under each name, one after the other.
name-checked = Name checked
name-unchecked = Name not checked
name-locked = Locked
# Variables:
#   $made (Date) - When.
tag-made = Tag made { DATETIME($made, dateStyle: "medium") }
tag-outdated = Tag out of date
# What color their tag has, front and back, where it is not white. What the color is for comes after it, as a fact of its own: “Events Committee”.
color-blue = Blue tag
color-green = Green tag
color-yellow = Yellow tag
color-orange = Orange tag
color-red = Red tag
color-purple = Purple tag
unchecked-note = A tag can be made with a name that nobody has checked. Make sure that people know them by it.
show-more = Show More
# Variables:
#   $count (Number) - How many people, on this page or found before.
picked = { $count } picked
clear-picks = Clear All
# Variables:
#   $most (Number) - How many people.
at-most = You can make tags for { $most } people at a time.
pick-somebody = Pick somebody first.

## Where there is nothing to show

unknown-title = Name tags can’t be made right now.
unknown-note = We could not find out whether you may make them here. Try again in a while.
# In its place, where that is the reason.
unknown-members = We could not find out who is a member. Try again in a while.
# The organization’s documents say it, and could not be asked.
unknown-color = We could not find out what color name tags have here. Try again in a while.
not-yours = This is for somebody else here to do.
unproven = You can make name tags here once your own email address is verified.
none-such = There are no such name tags.

## What they are printed on

cards-or-paper = Cards or paper
on-what = What are they printed on?
on-tray = Cards, in a printer’s tray
on-tray-note = A PDF with each card where the tray has it.
on-pictures = Cards, some other way
on-pictures-note = A picture of each side, for a template or a program of your own.
on-fold = Paper, to fold
on-fold-note = Both sides next to each other, to cut out.
on-sheets = Paper, printed on both sides
on-sheets-note = Fronts on one page, and their backs on the next.
tray = Tray
# A layout of the same tray for a printer that has no paper called “Disc Tray M”, which is quoted as its driver has it.
# Variables:
#   $tray (String) - The tray and its printers, “Canon M (TS8000, TS9000)”.
tray-without-m = { $tray }, without “Disc Tray M”
# Variables:
#   $tray (String) - The tray and its printers.
tray-second = { $tray }, second layout
tray-own = A tray of our own
tray-unmeasured = Measure this tray first.
set-up-tray = Set Up This Tray
size = Size
size-card = Card, 3⅜ by 2⅛ inches (86 by 54 mm)
size-neck = Around the neck, 3⅜ by 4¾ inches (86 by 120 mm)
say-since = Say since when they are a member
make-tags = Make Name Tags
making = Making…
no-tag-made = No tag was made.
# Before names.
not-possible = These people can’t have a name tag now:
changed-since = These people go by another name now, or have another username:
leave-out = Leave Them Out

## Tags that were made

made-before = Made before
# Variables:
#   $made (Date) - When.
made-on = Made { DATETIME($made, dateStyle: "medium", timeStyle: "short") }
# Variables:
#   $made (Date) - When.
#   $name (String) - By whom.
made-by = Made by { $name }, { DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

# While a file is made.
drawing = Drawing…
not-drawn = The file could not be made.
step-open = Download the PDF, and open it in a program for PDFs. Don’t print it from a browser, which may change its size.
setting-paper = Paper size
setting-feed = Paper source
setting-kind = Paper type
# Where in a menu something is. Both are quoted as the printer’s driver has them.
# Variables:
#   $kind (String) - The kind of paper, “Printable Disc”.
#   $menu (String) - The menu it is in, “Other Papers”.
setting-under = { $kind }, in “{ $menu }”
setting-scale = Scale
# What a printer’s window calls the choice of which pages to print.
setting-pages = Pages
one-by-one = One at a time
setting-borderless = Borderless
off = Off
# When a printer of Canon’s lists none of the papers to choose.
canon-hint = Are these papers not offered? The printer’s Wi-Fi may be the reason. Connect it with a cable.
step-output-tray = Push in the printer’s output tray.
step-door-closed = Leave the door for the tray closed.
step-open-slot = Open the slot for the tray.
step-wait = Wait until the print head is still.
# A warning, before the step it is about.
step-wait-long = Wait until the print head is quite still. That can take half a minute, and a tray that goes in while it moves can break it.
step-insert = Put the tray in as far as it goes without force.
step-insert-straight = Put the tray in straight, with the arrows on both sides in line.
step-when-asked = When the printer asks for the tray, put it in.
step-when-screen-asks = When the printer’s screen asks for the tray, put it in as far as it goes without force. Then choose “OK” there.
step-yellow-light = When the yellow light blinks, press the large button under the power button.

## Printing from a page

open-print-page = Open Page to Print
print-now = Print
print-by-menu = To print this page, choose “Print” in your browser’s menu.
# Variables:
#   $width (String) - Of the paper, with its unit.
#   $height (String) - Of the paper, with its unit.
print-tray = The PDF is more exact: a browser may change the size, or choose another paper. If you print this page, choose 100%, no margins, and paper of { $width } by { $height }.
print-signed-out = Sign in here first, then open this page again.
# For somebody whose browser has no JavaScript.
print-without = Without JavaScript, there is a page to print.
