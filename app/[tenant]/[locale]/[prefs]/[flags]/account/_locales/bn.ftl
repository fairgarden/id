## Their details

name = নাম
language-note = আমরা এই ভাষায় আপনাকে লিখি। যেসব সেবার সঙ্গে আপনি প্রোফাইল শেয়ার করেন, সেগুলোও এই ভাষায় আপনাকে সম্বোধন করতে পারে।
phone-number = ফোন নম্বর
phone-number-note = দেশের কোডসহ লিখুন, যেমন: +1 555 010 0000
mailing-address = চিঠিপত্রের ঠিকানা
residential-address = বাসার ঠিকানা
same-as-mailing = চিঠিপত্রের ঠিকানা আর বাসার ঠিকানা একই
street-address = বাড়ির নম্বর ও রাস্তা
locality = শহর
region = স্টেট বা অঞ্চল
postal-code = পোস্টাল কোড
country = দেশ
save-details = তথ্য সেভ করুন
check-this = এই ঘরটি দেখে নিন।
saved = সেভ হয়েছে।

## Passkeys

passkey-name = পাসকির নাম
save-name = নাম সেভ করুন
rename = নাম বদলান
remove = মুছে ফেলুন
passkey-unused = { DATETIME($added, dateStyle: "medium") } তারিখে যোগ করা হয়েছে, এখনো ব্যবহার করা হয়নি
passkey-used = { DATETIME($added, dateStyle: "medium") } তারিখে যোগ করা হয়েছে, শেষ ব্যবহার { DATETIME($used, dateStyle: "medium") } তারিখে
passkey-synced = সিঙ্ক করা
passkey-this-device = শুধু এই ডিভাইসে
passkeys-none = এখনো কোনো পাসকি নেই। পাসকি না থাকলে আপনার ইমেইলে পাঠানো কোড দিয়ে সাইন ইন করতে হয়।
passkeys-unsupported = এই ব্রাউজারে পাসকি তৈরি করা যায় না।

## Connected services

services-declined = { $count ->
    [one] সেবাটি যা যা চেয়েছিল, তার মধ্যে একটি আপনি শেয়ার করেননি।
   *[other] সেবাটি যা যা চেয়েছিল, তার মধ্যে { $count }টি আপনি শেয়ার করেননি।
}
remove-access = অনুমতি তুলে নিন
services-note = আগে শেয়ার করেননি এমন কিছু শেয়ার করতে চাইলে সেবাটির অনুমতি তুলে নিয়ে সেখানে আবার সাইন ইন করুন। অথবা সেবাটি আবার চাইলে তখন শেয়ার করুন।

## What policy decided

decisions-none = এখনো কোনো সেবা কিছু চায়নি। কোন সেবা কী পেতে পারে, তা নীতিমালায় ঠিক করা আছে।
decisions-note = প্রতিটি সিদ্ধান্তের রেকর্ড রাখা হয়, যাতে পরে পরীক্ষা করে দেখা যায়।
read-the-policy = নীতিমালা পড়ুন
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = নীতিমালার সংস্করণ { $revision }

## Appearance

theme = থিম
theme-system = ডিভাইসের মতো
theme-light = হালকা
theme-dark = গাঢ়
