## Their details

legal-name-verified = আপনার আইনি নাম যাচাই করা হয়েছে। এটি বদলালে আবার যাচাই করতে হবে।
shown-preferred = অন্যরা “{ $name }” দেখবেন, আপনার আইনি নাম নয়।
shown-legal = অন্যরা আপনার আইনি নাম দেখবেন।
shown-when = কোনো সেবায় পরের বার সাইন ইন করলে সেটি পরিবর্তনটি দেখতে পাবে।
language-note = আমরা এই ভাষায় আপনাকে লিখি। যেসব সেবার সঙ্গে আপনি প্রোফাইল শেয়ার করেন, সেগুলোও এই ভাষায় আপনাকে সম্বোধন করতে পারে।
mailing-address = চিঠিপত্রের ঠিকানা
residential-address = বাসার ঠিকানা
same-as-mailing = চিঠিপত্রের ঠিকানা আর বাসার ঠিকানা একই
address-verified = এই ঠিকানা যাচাই করা হয়েছে। এটি বদলালে আবার যাচাই করতে হবে।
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
passkeys-none = এখনো কোনো পাসকি নেই।
passkeys-none-note = পাসকি না থাকলে আপনার ইমেইলে পাঠানো কোড দিয়ে সাইন ইন করতে হয়।
passkeys-unsupported = এই ব্রাউজারে পাসকি তৈরি করা যায় না।
passkeys-preview = এটি সাইটের একটি প্রিভিউ। এখানে যোগ করা পাসকি শুধু এখানেই কাজ করে।
passkeys-elsewhere = অন্য কোথাও যোগ করা
passkeys-elsewhere-note = এগুলো শুধু যে সাইটে যোগ করা হয়েছিল সেখানেই কাজ করে, এখানে নয়। কোনোটি চিনতে না পারলে মুছে ফেলুন।
remove-passkey-title = “{ $name }” মুছে ফেলবেন?
remove-passkey-note = এটি দিয়ে আর সাইন ইন করা যাবে না। আপনার ডিভাইসে এটি এখনো দেখা যেতে পারে, তাই সেখান থেকেও মুছে ফেলুন।
remove-passkey = পাসকি মুছে ফেলুন
removing = মুছে ফেলা হচ্ছে…
keep-passkey = পাসকি রেখে দিন

## Connected services

services-declined = { $count ->
    [one] সেবাটি যা যা চেয়েছিল, তার মধ্যে একটি আপনি শেয়ার করেননি।
   *[other] সেবাটি যা যা চেয়েছিল, তার মধ্যে { $count }টি আপনি শেয়ার করেননি।
}
remove-access = অনুমতি তুলে নিন
remove-access-title = { $client }-এর অনুমতি তুলে নেবেন?
remove-access-note = সেবাটি আপনার অ্যাকাউন্ট থেকে আর কিছু পাবে না। পরের বার সেখানে সাইন ইন করলে আবার অনুমতি চাইতে হবে।
keep-access = অনুমতি রাখুন
services-note = আগে শেয়ার করেননি এমন কিছু শেয়ার করতে চাইলে সেবাটির অনুমতি তুলে নিয়ে সেখানে আবার সাইন ইন করুন। অথবা সেবাটি আবার চাইলে তখন শেয়ার করুন। কোনো সেবা অন্যদের কী দেখায়, তা সেই সেবা থেকেই বেছে নেওয়া যায়।

## What policy decided

decisions-none = এখনো কোনো সেবা কিছু চায়নি।
decisions-none-note = কোন সেবা কী পেতে পারে, তা নীতিমালায় ঠিক করা আছে।
decisions-note = প্রতিটি সিদ্ধান্তের রেকর্ড রাখা হয়, যাতে পরে পরীক্ষা করে দেখা যায়।
read-the-policy = নীতিমালা পড়ুন
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = নীতিমালার সংস্করণ { $revision }
