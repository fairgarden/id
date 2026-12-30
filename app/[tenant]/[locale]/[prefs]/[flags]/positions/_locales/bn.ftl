# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = কোন পদে কে আছেন। আপনার সংগঠনের অন্য সেবাগুলো এই তালিকা মেনে চলে।
by-hand = এই তালিকা আপনি নিজে হাতে রাখেন।
by-hand-until = Meetings-এ একবার নির্বাচন হলে নির্বাচিত পদ শুধু সেখানেই বদলাবে।
by-meetings = নির্বাচিত পদ সভায় বদলায়। তালিকার বাকিটা আপনি নিজে হাতে রাখেন।
meetings-link = Meetings-এ যান
may-until = আপনি { DATETIME($on, dateStyle: "long") } পর্যন্ত পদ বদলাতে পারবেন, যেদিন { $person }-এর মেয়াদ শুরু হবে।
only-give = আপনার সংগঠনের নথি এখন এই তালিকা অন্য কারও হাতে ছেড়ে দেয়। এর জন্য এখনও কাউকে দরকার: { $positions }। এত দিন তালিকাটি আপনার হাতে ছিল, তাই আপনি এটি অন্য কোনো সদস্যকে দিতে পারেন। এখানে আপনি শুধু এটুকুই বদলাতে পারেন, তাও তিনি শুরু না করা পর্যন্ত।
usual = কী কী পদ আছে তা আপনার সংগঠনের নথিতে নেই, তাই এখানে সাধারণ পদগুলো দেওয়া হলো।
officers = কর্মকর্তা
board = পরিচালনা পর্ষদ
executive = নির্বাহী কমিটি
others = অন্যান্য পদ
row-give = এই পদ দিন
row-change = বদলান
row-see = দেখুন

## About one position

vacant = এই পদে এখন কেউ নেই।
held = { $person }
held-from = { $person }, { DATETIME($from, dateStyle: "medium") } থেকে
held-until = { $person }, { DATETIME($until, dateStyle: "medium") } পর্যন্ত
held-from-until = { $person }, { DATETIME($from, dateStyle: "medium") } থেকে { DATETIME($until, dateStyle: "medium") } পর্যন্ত
held-begins = { $person }, { DATETIME($from, dateStyle: "medium") } থেকে শুরু হবে
held-begins-until = { $person }, { DATETIME($from, dateStyle: "medium") } থেকে শুরু হবে, { DATETIME($until, dateStyle: "medium") } পর্যন্ত
from = { DATETIME($from, dateStyle: "long") } থেকে
from-until = { DATETIME($from, dateStyle: "long") } থেকে { DATETIME($until, dateStyle: "long") } পর্যন্ত
until = { DATETIME($until, dateStyle: "long") } পর্যন্ত
begins = { DATETIME($from, dateStyle: "long") } থেকে শুরু হবে
begins-until = { DATETIME($from, dateStyle: "long") } থেকে শুরু হবে, { DATETIME($until, dateStyle: "long") } পর্যন্ত
from-unknown = কবে থেকে, তা জানা নেই।
somebody = এমন কেউ যাঁর নাম এখানে নেই
waiting-count = { $count ->
    [one] { $count } জন এখনও সাইন আপ করেননি
   *[other] { $count } জন এখনও সাইন আপ করেননি
}
elected = নির্বাচিত পদ
gone = আপনার নথিতে আর নেই
term = { $years ->
    [one] প্রতিবার { $years } বছর
   *[other] প্রতিবার { $years } বছর
}
seats = { $seats ->
    [one] { $seats }টি আসন
   *[other] { $seats }টি আসন
}

## One that is not listed

another = অন্য একটি পদ
another-note = তালিকায় নেই এমন পদের জন্য। একটি সংগঠনে যেকোনো পদ থাকতে পারে, যেমন যন্ত্রপাতির ঘরের তত্ত্বাবধায়ক।
another-name = পদের নাম
another-open = এগিয়ে যান

## Nothing to see

not-yours-title = পদগুলো অন্য কেউ লিখে রাখেন
not-yours-note = আপনার নিজের পদগুলো আপনার তথ্যে আছে। কে পদ লিখতে পারেন, তা আপনার সংগঠনের নথি ঠিক করে।
prove-first = কোন পদে কে আছেন তা দেখতে বা বদলাতে হলে আগে আপনার ইমেইল ঠিকানা যাচাই করতে হবে। আপনি তা পারেন কি না, সেটি এর পরেই জানা যাবে।
none-such = এমন কোনো পদ নেই।
unknown-title = আপনি কী বদলাতে পারেন, আমরা জানতে পারিনি
unknown-note = এর জন্য দরকারি একটি সেবা সাড়া দেয়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।
