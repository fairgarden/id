## Their details

shown-preferred = অন্যরা “{ $name }” দেখবেন, আপনার আইনি নাম নয়।
shown-legal = অন্যরা আপনার আইনি নাম দেখবেন।
shown-when = সেভ করার কিছুক্ষণ পরে, অথবা কোনো সেবায় পরের বার সাইন ইন করলে, সেটি পরিবর্তনটি দেখতে পাবে।
language-note = আমরা এই ভাষায় আপনাকে লিখি। যেসব সেবার সঙ্গে আপনি প্রোফাইল শেয়ার করেন, সেগুলোও এই ভাষায় আপনাকে সম্বোধন করতে পারে।
mailing-address = চিঠিপত্রের ঠিকানা
residential-address = বাসার ঠিকানা
same-as-mailing = চিঠিপত্রের ঠিকানা আর বাসার ঠিকানা একই
save-details = তথ্য সেভ করুন
check-this = এই ঘরটি দেখে নিন।
saved = সেভ হয়েছে।
locked-meanwhile = এখানে যিনি তথ্য পরীক্ষা করেন, তিনি আপনার বদলানো তথ্যটি লক করেছেন, তাই কিছু সেভ হয়নি। তার পাশে “{ $action }” বেছে নিন: আপনার লেখা সেখানেই আছে। তারপর বাকিটা সেভ করুন।
changed-meanwhile = এই পৃষ্ঠা খোলার পর আপনার অ্যাকাউন্ট বদলেছে, তাই কিছু সেভ হয়নি। এখন যেমন আছে তেমনই দেখানো হচ্ছে, আপনার লেখাসহ। দেখে নিয়ে আবার সেভ করুন।

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = এখনও যাচাই করার কিছু নেই
standing-waiting = পরীক্ষার অপেক্ষায়
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = লক করা। আপনার পরিবর্তন অপেক্ষায় আছে।
standing-tag = লক করা। এটি আপনার নামের ব্যাজে আছে।
standing-legal = লক করা। আপনার আইনি নামই চলছে।
standing-unsaved = সেভ করলে আর যাচাই করা থাকবে না।
# Buttons.
ask-check = যাচাইয়ের অনুরোধ করুন
ask-change = পরিবর্তনের অনুরোধ করুন
see-change = আপনার পরিবর্তন দেখুন
cancel-request = অনুরোধ বাতিল করুন
see-why = কারণ দেখুন
send-request = অনুরোধ পাঠান
# Before they ask: who will see what.
ask-note = { $which ->
    [none] এখানে যিনি তথ্য পরীক্ষা করেন, তিনি শুধু এই তথ্যটি দেখবেন, যেমন সেভ করা আছে।
    [legal] এখানে যিনি তথ্য পরীক্ষা করেন, তিনি শুধু এই তথ্যটি, যেমন সেভ করা আছে, আর আপনার আইনি নাম “{ $name }” দেখবেন, কারণ আপনার কোনও পছন্দের নাম নেই।
   *[preferred] এখানে যিনি তথ্য পরীক্ষা করেন, তিনি শুধু এই তথ্যটি, যেমন সেভ করা আছে, আর আপনি যে নাম ব্যবহার করেন, “{ $name }”, তা দেখবেন।
} আপনার আর কিছু দেখবেন না। { $how ->
    [letter] তিনি আপনাকে চিঠি পাঠাতে পারেন।
   *[show] তিনি আপনাকে কিছু দেখাতে বলতে পারেন।
}
ask-note-preferred = এখানে যিনি তথ্য পরীক্ষা করেন, তিনি এই নামটি দেখবেন, এবং জানাবেন লোকে আপনাকে এই নামে চেনে কি না।
change-note = এটি লক করা, যাতে যেমন পরীক্ষা করা হয়েছিল তেমনই থাকে। এখানে যিনি তথ্য পরীক্ষা করেন তিনি আপনার পরিবর্তন গ্রহণ না করা পর্যন্ত সার্ভিসগুলো এখন যা আছে তা-ই পাবে। তবু আপনি এটি শেয়ার করা বন্ধ করতে পারেন।
change-note-tag = আপনার নামের ব্যাজে যে নাম আছে সেটি লক করা, যাতে ব্যাজটি ঠিক থাকে। এখানে যিনি তথ্য পরীক্ষা করেন তিনি আপনার পরিবর্তন গ্রহণ না করা পর্যন্ত সার্ভিসগুলো এটিই পাবে। তবু আপনি এটি শেয়ার করা বন্ধ করতে পারেন।
change-seen = { $which ->
    [none] এখানে যিনি তথ্য পরীক্ষা করেন, তিনি এখন যা আছে আর আপনি যা চাইছেন তা দেখবেন।
    [legal] এখানে যিনি তথ্য পরীক্ষা করেন, তিনি এখন যা আছে, আপনি যা চাইছেন, আর আপনার আইনি নাম “{ $name }” দেখবেন, কারণ আপনার কোনও পছন্দের নাম নেই।
   *[preferred] এখানে যিনি তথ্য পরীক্ষা করেন, তিনি এখন যা আছে, আপনি যা চাইছেন, আর আপনি যে নাম ব্যবহার করেন, “{ $name }”, তা দেখবেন।
}
change-empty = এটি সরানোর অনুরোধ করতে খালি রাখুন।
request-sent = অনুরোধ পাঠানো হয়েছে।
request-canceled = অনুরোধ বাতিল হয়েছে।
ask-stale = পৃষ্ঠাটি খোলার পর এটি বদলেছে। এখন যেমন আছে তেমনই দেখানো হচ্ছে, আপনার লেখাসহ। দেখে নিয়ে আবার পাঠান।
ask-unlocked = এটির লক এখন খোলা, তাই আপনি নিজেই বদলাতে পারেন। এটি বন্ধ করুন: আপনার লেখা পৃষ্ঠাতেই আছে, সেভ করে নিন।

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = সার্ভিসগুলো এটি আপনার পাতার ঠিকানায় ও নামের ব্যাজে ব্যবহার করতে পারে। আপনি যে নামে পরিচিত, তা থেকে এটি তৈরি হয়, আর সেই নামের সঙ্গে বদলায়।
username-unproven = এই পাতার উপরে আপনার ইমেইল ঠিকানা যাচাই করলে আপনি একটি ব্যবহারকারীর নাম পেতে পারেন।
username-legal = এতে আপনার পাতার ঠিকানা যাঁর কাছে আছে বা যিনি আপনার নামের ব্যাজ দেখেন, তাঁরা আপনার আইনি নাম দেখবেন।
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = এই নামে আগে থেকেই একজন আছেন, তাই আপনারটি কীসে আলাদা হবে তা বেছে নিন।
username-too-many = আপনার অনেকগুলো ব্যবহারকারীর নাম ছিল। আগে ব্যবহার করা কোনো নামে ফিরে যান, অথবা এখানে যিনি তথ্য পরীক্ষা করেন তাঁর কাছে একটি চান।
username-not-made = এই নাম থেকে ব্যবহারকারীর নাম তৈরি করা যায় না। অন্য নাম ব্যবহার করুন, অথবা এখানে যিনি তথ্য পরীক্ষা করেন তাঁর কাছে একটি চান।
username-unavailable = আপনার ব্যবহারকারীর নাম জানা যায়নি। কিছুক্ষণ পরে এই পাতাটি আবার খুলুন।
username-too-many-tries = আপনি এমন অনেক নাম চেষ্টা করেছেন, যেগুলোতে আগে থেকেই কেউ আছেন। { DATETIME($at, timeStyle: "short") } থেকে আবার চেষ্টা করতে পারবেন।
username-asked = এখানে যিনি তথ্য পরীক্ষা করেন, তিনি আপনার জন্য একটি ব্যবহারকারীর নাম খুঁজে দেবেন।
tag-made = আপনার জন্য নামের ব্যাজ তৈরি হয়েছে: { DATETIME($made, dateStyle: "long") }।
# In place of a username.
username-none = এখনও নেই
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = অন্য কারও
username-not-used = ব্যবহার হচ্ছে না
username-once-saved = সেভ করলে, যদি আর কারও না থাকে
username-once-verified = যাচাই করলে, যদি আর কারও না থাকে
username-waiting = উত্তরের অপেক্ষায়
# Buttons.
use-it = এটি ব্যবহার করুন
use-another-name = অন্য নাম ব্যবহার করুন
get-username = ব্যবহারকারীর নাম নিন
use-legal-name = আমার আইনি নাম ব্যবহার করুন
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = এই নামে আগে থেকেই একজন আছেন, তাই আপনার এখনও ব্যবহারকারীর নাম নেই। এই পাতায় “ব্যবহারকারীর নাম” দেখুন।
username-legal-now = এই নামে আপনার ব্যবহারকারীর নামে আইনি নাম দেখা যেত, তাই আপনার এখনও ব্যবহারকারীর নাম নেই। এই পাতায় “ব্যবহারকারীর নাম” দেখুন।
username-none-now = এই নামে আপনার কোনো ব্যবহারকারীর নাম নেই। এই পাতায় “ব্যবহারকারীর নাম” দেখুন।
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = আপনার ব্যবহারকারীর নাম “{ $username }”।
username-changed = পৃষ্ঠাটি খোলার পর এটি বদলেছে।
# In the window that those buttons open.
username-would-be = আপনার ব্যবহারকারীর নাম হবে “{ $username }”।
username-taken-by = “{ $username }” নামে আগে থেকেই একজন আছেন, তাই আপনারটি কীসে আলাদা হবে তা বেছে নিন।
shows-legal = এতে আপনার আইনি নাম দেখা যায়।
shows-legal-note = আপনার পাতার ঠিকানা যাঁর কাছে আছে বা যিনি আপনার নামের ব্যাজ দেখেন, তিনি এটি পড়তে পারেন। যেসব সার্ভিসের সঙ্গে আপনি প্রোফাইল শেয়ার করেন সেগুলো এটি পায়, আর তা ফিরিয়ে নেওয়া যায় না।
# A question, and the ways there are.
ways = আপনারটি কীসে আলাদা হবে?
way-initial = মাঝের নামের প্রথম অক্ষর
way-initial-note = আপনার নাম ও পদবির মাঝখানে।
way-last = পদবির আরও কিছু অক্ষর
way-last-note = যতটা আপনি চান।
way-other = মানুষ আপনাকে ডাকেন এমন অন্য নাম
way-other-note = মানুষ ব্যবহার করলে ডাকনামও চলবে।
way-ask = এখানে যিনি তথ্য পরীক্ষা করেন তাঁকে বলুন
way-ask-note = আপনি যে নামে পরিচিত, তিনি তা দেখবেন এবং তার কাছাকাছি একটি ব্যবহারকারীর নাম খুঁজে দেবেন। আপনাকে ইমেইলে জানানো হবে।
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = আপনি “{ $name }” নামে পরিচিত হবেন, আর আপনার ব্যবহারকারীর নাম হবে “{ $username }”।
username-locked = আপনার পছন্দের নাম লক করা, তাই এখানে যিনি তথ্য পরীক্ষা করেন তাঁকে বলুন।
middle-initial = মাঝের নামের প্রথম অক্ষর
last-name = পদবি, বা তার অংশ
save-preferred-name = নাম সেভ করুন
changes-preferred = এতে আপনার পছন্দের নাম বদলায়, যা অন্যরা দেখেন।
# What is wrong with what they typed there.
initial-missing = একটি অক্ষর লিখুন।
last-name-missing = আপনার পদবির কিছু অংশ লিখুন।
other-name-missing = মানুষ আপনাকে যে নামে ডাকেন, এমন একটি নাম লিখুন।
username-none-of = এটি থেকে ব্যবহারকারীর নাম তৈরি করা যায় না। প্রতিটি শব্দ একটিমাত্র বর্ণমালায় লিখুন।
# Variables: as above.
username-same = এতে এখনও “{ $username }” হয়। আরও এক-দুটি অক্ষর যোগ করুন।
username-taken-too = “{ $username }” নামেও আগে থেকেই একজন আছেন। অন্য কিছু চেষ্টা করুন।

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = আপনার পদ
positions-note = যেসব সেবা আপনাকে সদস্য হিসেবে জানে, তারা এগুলোও জানে।
position-from = { DATETIME($from, dateStyle: "long") } থেকে।
position-from-until = { DATETIME($from, dateStyle: "long") } থেকে { DATETIME($until, dateStyle: "long") } পর্যন্ত।
position-until = { DATETIME($until, dateStyle: "long") } পর্যন্ত।
position-begins = { DATETIME($from, dateStyle: "long") } থেকে শুরু হবে।
position-begins-until = { DATETIME($from, dateStyle: "long") } থেকে শুরু হবে, { DATETIME($until, dateStyle: "long") } পর্যন্ত।
position-meeting = যেখানে সিদ্ধান্ত হয়েছে: { $meeting }, { DATETIME($on, dateStyle: "long") }।
position-minutes = কার্যবিবরণী পড়ুন
position-by-meetings = এটি সভায় বদলায়।
position-by-hand = আপনার সংগঠনের পদ যিনি লিখে রাখেন, তিনি বদলালে এটি বদলায়।

## What others did to their details

done-lede = এখানে যাঁরা তথ্য পরীক্ষা করেন, তাঁরা আপনার তথ্য নিয়ে কী করেছেন। এই তালিকা শুধু আপনিই দেখতে পান।
done-none = এখনও কেউ আপনার তথ্য নিয়ে কিছু করেননি।
done-none-note = কোনও তথ্য যাচাই করাতে তার পাশেই অনুরোধ করুন।
done-refused = আপনি যে পরিবর্তন চেয়েছিলেন, তা গৃহীত হয়নি।
# Of a username they asked for and were not given.
done-no-username = কোনো ব্যবহারকারীর নাম দেওয়া হয়নি।

## Passkeys

passkey-name = পাসকির নাম
save-name = নাম সেভ করুন
rename = নাম বদলান
remove = মুছে ফেলুন
passkey-unused = { DATETIME($added, dateStyle: "medium") } তারিখে যোগ করা হয়েছে, এখনো ব্যবহার করা হয়নি
passkey-used = { DATETIME($added, dateStyle: "medium") } তারিখে যোগ করা হয়েছে, শেষ ব্যবহার { DATETIME($used, dateStyle: "medium") } তারিখে
passkey-synced = সিঙ্ক করা
passkey-this-device = শুধু এই ডিভাইসে
passkeys-none = এখনো কোনো পাসকি নেই।
passkeys-none-note = পাসকি না থাকলে আপনার ইমেইলে পাঠানো কোড দিয়ে সাইন ইন করতে হয়।
passkeys-unsupported = এই ব্রাউজারে পাসকি তৈরি করা যায় না।
passkey-already = এই ডিভাইসে আপনার অ্যাকাউন্টের একটি পাসকি আগে থেকেই আছে।
passkeys-preview = এটি সাইটের একটি প্রিভিউ। এখানে যোগ করা পাসকি শুধু এখানেই কাজ করে।
passkeys-elsewhere = অন্য কোথাও যোগ করা
passkeys-elsewhere-note = এগুলো শুধু যে সাইটে যোগ করা হয়েছিল সেখানেই কাজ করে, এখানে নয়। কোনোটি চিনতে না পারলে মুছে ফেলুন।
remove-passkey-title = “{ $name }” মুছে ফেলবেন?
remove-passkey-note = এটি দিয়ে আর সাইন ইন করা যাবে না। আপনার ডিভাইসে এটি এখনো দেখা যেতে পারে, তাই সেখান থেকেও মুছে ফেলুন।
remove-passkey = পাসকি মুছে ফেলুন
removing = মুছে ফেলা হচ্ছে…
keep-passkey = পাসকি রেখে দিন

## Signing out everywhere, under the passkeys

sign-out-everywhere = সব জায়গা থেকে সাইন আউট করুন
sign-out-everywhere-note = সব ডিভাইসে এই অ্যাকাউন্ট থেকে আপনি সাইন আউট হয়ে যাবেন। আপনাকে সাইন আউট করে দিতে প্রতিটি সেবাকে বলা হয়। প্রতিটি সেবার সঙ্গে আপনি যা শেয়ার করেন তা একই থাকবে।
sign-out-everywhere-title = সব জায়গা থেকে সাইন আউট করবেন?
sign-out-everywhere-after = এরপর প্রতিটি ডিভাইসে ও প্রতিটি সেবায় আবার সাইন ইন করতে হবে।
sign-out-everywhere-stay = এই ডিভাইসে এই অ্যাকাউন্টে সাইন ইন করা থাকুক
signing-out = সাইন আউট করা হচ্ছে…
signed-out-elsewhere = অন্য সব জায়গা থেকে আপনি সাইন আউট করেছেন। আপনাকে সাইন আউট করে দিতে প্রতিটি সেবাকে বলা হয়।

## Connected services

services-declined = { $count ->
    [one] সেবাটি যা যা চেয়েছিল, তার মধ্যে একটি আপনি শেয়ার করেননি।
   *[other] সেবাটি যা যা চেয়েছিল, তার মধ্যে { $count }টি আপনি শেয়ার করেননি।
}
remove-access = অনুমতি তুলে নিন
remove-access-title = { $client }-এর অনুমতি তুলে নেবেন?
remove-access-note = সেবাটি আপনার অ্যাকাউন্ট থেকে আর কিছু পাবে না। পরের বার সেখানে সাইন ইন করলে আবার অনুমতি চাইতে হবে।
remove-access-note-name = সেবাটি আপনার অ্যাকাউন্ট থেকে আর কিছু পাবে না। পরের বার সেখানে সাইন ইন করলে আবার অনুমতি চাইতে হবে। সেখানে আপনি যা করেছেন তাতে আপনার নাম থেকে যাবে।
keep-access = অনুমতি রাখুন
services-note = আগে শেয়ার করেননি এমন কিছু শেয়ার করতে চাইলে সেবাটির অনুমতি তুলে নিয়ে সেখানে আবার সাইন ইন করুন। অথবা সেবাটি আবার চাইলে তখন শেয়ার করুন। কোনো সেবা অন্যদের কী দেখায়, তা সেই সেবা থেকেই বেছে নেওয়া যায়।
written-to = আপনাকে যা পাঠানো হয়েছে
written-note = কোনো সেবা আপনাকে কিছু পাঠাতে পারে। সেবাটিকে আপনার ঠিকানা জানানো হয় না; যে সেবা তা পৌঁছে দেয়, শুধু তাকেই জানানো হয়।
written-email = ইমেইলে, শেষবার { DATETIME($at, dateStyle: "long") }
written-mail = আপনার চিঠিপত্রের ঠিকানায়, শেষবার { DATETIME($at, dateStyle: "long") }
written-in-person = আপনার বাসার ঠিকানায়, শেষবার { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = এখনো কোনো সেবা কিছু চায়নি।
decisions-none-note = কোন সেবা কী পেতে পারে, তা নীতিমালায় ঠিক করা আছে।
decisions-note = কী করা যাবে আর কী যাবে না, সে বিষয়ে প্রতিটি সিদ্ধান্তের রেকর্ড রাখা হয়, যাতে পরে পরীক্ষা করে দেখা যায়।
read-the-policy = নীতিমালা পড়ুন
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = নীতিমালার সংস্করণ { $revision }
