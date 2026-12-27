# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = { $month } থেকে সদস্য
scan-this = কোড স্ক্যান করুন, বা যান

## Whom to make them for

lede = সদস্যদের জন্য কার্ডে বা কাগজে তৈরি করুন। পেছনের কোডটি তাঁদের পাতায় নিয়ে যায়।
whose = কার ব্যাজ?
look-for = নামের অংশ
find = মানুষ খুঁজুন
wanting = যাঁদের ব্যাজ নেই, বা ব্যাজ পুরোনো
found = { $count ->
    [one] { $count } জনকে পাওয়া গেছে
   *[other] { $count } জনকে পাওয়া গেছে
}
found-so-far = { $count ->
    [one] এ পর্যন্ত { $count } জনকে পাওয়া গেছে
   *[other] এ পর্যন্ত { $count } জনকে পাওয়া গেছে
}
found-none-yet = এ পর্যন্ত কাউকে পাওয়া যায়নি, তবে সবাইকে এখনও দেখা হয়নি।
wanting-none = এখন কারও নতুন নামের ব্যাজ লাগবে না।
found-none = এই নামে কাউকে পাওয়া যায়নি।
members-unknown = কারও নাম দেখানো হচ্ছে না, কারণ কে সদস্য তা আমরা জানতে পারিনি। কিছুক্ষণ পর আবার চেষ্টা করুন।
not-here = কেউ বাদ পড়েছেন? নামের ব্যাজ সেই নিয়মিত সদস্যদের জন্য, যাঁদের ইউজারনেম আছে।
comma = { ", " }
unnamed = { $count ->
    [one] { $count } জন, যাঁর নাম দেখানো হচ্ছে না
   *[other] { $count } জন, যাঁদের নাম দেখানো হচ্ছে না
}
name-checked = নাম পরীক্ষিত
name-unchecked = নাম পরীক্ষা হয়নি
name-locked = লক করা
tag-made = ব্যাজ তৈরি: { DATETIME($made, dateStyle: "medium") }
tag-outdated = ব্যাজ পুরোনো
color-blue = নীল ব্যাজ
color-green = সবুজ ব্যাজ
color-yellow = হলুদ ব্যাজ
color-orange = কমলা ব্যাজ
color-red = লাল ব্যাজ
color-purple = বেগুনি ব্যাজ
unchecked-note = কেউ পরীক্ষা করেনি এমন নাম দিয়েও ব্যাজ তৈরি করা যায়। লোকে তাঁকে এই নামে চেনে কি না, নিশ্চিত হয়ে নিন।
show-more = আরও দেখুন
picked = { $count } জন বাছাই করা
clear-picks = সব বাদ দিন
at-most = একবারে { $most } জনের ব্যাজ তৈরি করা যায়।
pick-somebody = আগে কাউকে বেছে নিন।

## Where there is nothing to show

unknown-title = এখন নামের ব্যাজ তৈরি করা যাচ্ছে না।
unknown-note = আপনি এখানে এগুলো তৈরি করতে পারেন কি না, আমরা জানতে পারিনি। কিছুক্ষণ পর আবার চেষ্টা করুন।
unknown-members = কে সদস্য তা আমরা জানতে পারিনি। কিছুক্ষণ পর আবার চেষ্টা করুন।
unknown-color = এখানে ব্যাজের রং কী তা আমরা জানতে পারিনি। কিছুক্ষণ পর আবার চেষ্টা করুন।
not-yours = এটি এখানে অন্য কারও কাজ।
unproven = আপনার নিজের ইমেইল ঠিকানা যাচাই হলে এখানে নামের ব্যাজ তৈরি করতে পারবেন।
none-such = এমন কোনো ব্যাজ নেই।

## What they are printed on

cards-or-paper = কার্ড বা কাগজ
on-what = কীসের ওপর ছাপা হবে?
on-tray = কার্ড, প্রিন্টারের ট্রেতে
on-tray-note = একটি PDF, যেখানে প্রতিটি কার্ড ট্রেতে তার জায়গায় আছে।
on-pictures = কার্ড, অন্য কোনোভাবে
on-pictures-note = প্রতিটি পিঠের একটি ছবি, টেমপ্লেট বা নিজের কোনো প্রোগ্রামের জন্য।
on-fold = কাগজ, ভাঁজ করার
on-fold-note = দুই পিঠ পাশাপাশি, কেটে নেওয়ার জন্য।
on-sheets = কাগজ, দুই পিঠে ছাপা
on-sheets-note = এক পাতায় সামনের দিক, পরের পাতায় পেছনের দিক।
tray = ট্রে
tray-without-m = { $tray }, “Disc Tray M” ছাড়া
tray-second = { $tray }, দ্বিতীয় বিন্যাস
tray-own = আমাদের নিজেদের ট্রে
tray-unmeasured = আগে এই ট্রের মাপ দিন।
set-up-tray = এই ট্রে ঠিক করুন
size = মাপ
size-card = কার্ড, ৮৬ × ৫৪ মিমি
size-neck = গলায় ঝোলানোর, ৮৬ × ১২০ মিমি
say-since = কবে থেকে সদস্য, তা লিখুন
make-tags = ব্যাজ তৈরি করুন
making = তৈরি হচ্ছে…
no-tag-made = কোনো ব্যাজ তৈরি হয়নি।
not-possible = এঁদের এখন নামের ব্যাজ হতে পারে না:
changed-since = এঁদের এখন অন্য নাম বা অন্য ইউজারনেম:
leave-out = এঁদের বাদ দিন

## Tags that were made

made-before = আগে তৈরি
made-on = তৈরি: { DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = তৈরি করেছেন { $name }, { DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = আঁকা হচ্ছে…
not-drawn = ফাইলটি তৈরি করা যায়নি।
step-open = PDF ডাউনলোড করে PDF-এর কোনো প্রোগ্রামে খুলুন। ব্রাউজার থেকে ছাপবেন না, কারণ ব্রাউজার মাপ বদলে দিতে পারে।
setting-paper = কাগজের মাপ
setting-feed = কাগজের উৎস
setting-kind = কাগজের ধরন
setting-under = { $kind }, “{ $menu }”-এর মধ্যে
setting-scale = স্কেল
setting-pages = পাতা
one-by-one = একবারে একটি
setting-borderless = বর্ডার ছাড়া
off = বন্ধ
canon-hint = এই কাগজগুলো তালিকায় নেই? প্রিন্টারের ওয়াই-ফাই এর কারণ হতে পারে। তার দিয়ে যুক্ত করুন।
step-output-tray = প্রিন্টারের আউটপুট ট্রে ভেতরে ঠেলে দিন।
step-door-closed = ট্রের দরজা বন্ধই রাখুন।
step-open-slot = ট্রে ঢোকানোর মুখটি খুলুন।
step-wait = প্রিন্ট হেড থামা পর্যন্ত অপেক্ষা করুন।
step-wait-long = প্রিন্ট হেড পুরোপুরি থামা পর্যন্ত অপেক্ষা করুন। আধ মিনিট লাগতে পারে। নড়াচড়ার সময় ট্রে ঢুকলে হেড ভেঙে যেতে পারে।
step-insert = জোর না করে ট্রে যতদূর যায়, ততদূর ঢোকান।
step-insert-straight = ট্রে সোজা ঢোকান, যাতে দুই পাশের তির মিলে যায়।
step-when-asked = প্রিন্টার ট্রে চাইলে ঢোকান।
step-when-screen-asks = প্রিন্টারের স্ক্রিন ট্রে চাইলে জোর না করে যতদূর যায় ততদূর ঢোকান। তারপর স্ক্রিনে “OK” বেছে নিন।
step-yellow-light = হলুদ আলো জ্বলতে-নিভতে থাকলে পাওয়ার বোতামের নিচের বড় বোতামটি চাপুন।

## Printing from a page

open-print-page = ছাপার পাতা খুলুন
print-now = ছাপুন
print-by-menu = এই পাতা ছাপতে ব্রাউজারের মেনু থেকে “প্রিন্ট” বেছে নিন।
print-tray = PDF বেশি নিখুঁত: ব্রাউজার মাপ বদলাতে বা অন্য কাগজ বেছে নিতে পারে। এই পাতা ছাপলে ১০০%, মার্জিন ছাড়া, আর { $width } × { $height } কাগজ বেছে নিন।
print-signed-out = আগে এখানে সাইন ইন করুন, তারপর এই পাতা আবার খুলুন।
print-without = JavaScript ছাড়া ছাপার জন্য একটি পাতা আছে।
