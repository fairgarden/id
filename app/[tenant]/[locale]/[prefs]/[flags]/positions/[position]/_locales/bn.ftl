# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = আপনি

## The page of one position

trail = এই পৃষ্ঠাটি কোথায়
trail-more = আরও স্তর
holders = কে এই পদে আছেন
elected-elsewhere = এটি নির্বাচিত পদ, তাই এটি সভায় বদলায়, এখানে নয়।
gone = আপনার সংগঠনের নথিতে এই পদ আর নেই।
gone-end = কেউ এখনও এই পদে থাকলে আপনি এখানে তা শেষ করতে পারেন।
not-yours = এই পদে কে আছেন, তা অন্য কেউ লিখে রাখেন।
at-meeting = { $meeting }, { DATETIME($on, dateStyle: "long") }।
minutes = কার্যবিবরণী পড়ুন
decided-since = এই পদে কেউ নির্বাচিতও হয়েছেন: { $meeting }, { DATETIME($on, dateStyle: "long") }।
end = শেষ করুন…
waits = এই ঠিকানা দিয়ে সাইন আপ করলে তিনি এই পদ পাবেন।
stop-waiting = ফিরিয়ে নিন…

## Giving it to somebody

give = এই পদ দিন
give-more = অন্য কাউকে দিন
seats-taken = { $seats ->
    [one] আসন একটিই, তাই যাঁকে দেবেন তিনি এখন যিনি আছেন তাঁর জায়গা নেবেন।
   *[other] { $seats }টি আসনই পূর্ণ, তাই যাঁকে দেবেন তিনি এখন যাঁরা আছেন তাঁদের একজনের জায়গা নেবেন।
}
member = সদস্য
member-note = যে নামে তিনি পরিচিত তার অংশ, অথবা তাঁর ইউজারনেম।
find = সদস্য খুঁজুন
find-again = অন্য কাউকে খুঁজুন
found = { $count ->
    [one] { $count } জনকে পাওয়া গেছে
   *[other] { $count } জনকে পাওয়া গেছে
}
found-more = আরও আছেন। তাঁদের খুঁজে পেতে নামের আরও অংশ লিখুন।
found-none = এই নামে কাউকে পাওয়া যায়নি। শুধু নিয়মিত সদস্যকে পদ দেওয়া যায়।
choose = বেছে নিন
give-to = { $position }: { $person }
place = এখন কে আছেন
in-place = { $person }-এর জায়গায়, যাঁর মেয়াদ শেষ
in-place-to-come = { $person }-এর জায়গায়, যাঁর মেয়াদ এখনও শুরু হয়নি
as-well = { $person }-এর সঙ্গে
as-well-all = এখন যাঁরা আছেন তাঁদের সবার সঙ্গে
first-day = প্রথম দিন
first-day-note = আজ হলে ফাঁকা রাখুন।
first-day-note-place = কারও জায়গা নিলে, তার আগ পর্যন্ত পদটি তাঁরই থাকে।
term-ends = মেয়াদ শেষের দিন
term-ends-note = নির্দিষ্ট দিন না থাকলে ফাঁকা রাখুন। ওই দিনের পরেও এখানে শেষ না করা পর্যন্ত পদটি চলতে থাকে।
term-said = { $years ->
    [one] আপনাদের নথিতে এক বছর লেখা আছে।
   *[other] আপনাদের নথিতে { $years } বছর লেখা আছে।
}
give-now = পদ দিন

## The question before something ends

end-trail = শেষ
end-title = { $person } কি আর এই পদে নেই: { $position }?
end-lede = এটি আজ শেষ হবে। তিনি পদে ছিলেন এবং কবে পর্যন্ত ছিলেন, তা লেখা থাকবে।
end-own = এটি আপনার নিজের পদ। এর পরে কোন পদে কে আছেন তা আপনি হয়তো আর লিখতে পারবেন না।
end-how = কীভাবে শেষ হলো?
end-term-over = মেয়াদ শেষ হয়েছে
end-resigned = তিনি পদত্যাগ করেছেন
end-removed = তাঁকে অপসারণ করা হয়েছে
keep = শেষ না করে ফিরে যান
stop-title = { $email } থেকে এই পদ ফিরিয়ে নেবেন: { $position }?
stop-lede = এই ঠিকানা দিয়ে সাইন আপ করলে তিনি পদটি পাবেন না।
stop-now = ফিরিয়ে নিন
stop-keep = ফিরিয়ে না নিয়ে ফিরে যান
withdraw-title = { $person } থেকে এই পদ ফিরিয়ে নেবেন: { $position }?
withdraw-lede = পদটি { DATETIME($from, dateStyle: "long") } থেকে তাঁর হওয়ার কথা ছিল, আর হবে না। তাঁকে যে এটি দেওয়া হয়েছিল, তা লেখা থাকবে।

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = ইতিহাস
history-none = এখনও কিছু লেখা হয়নি।
was-elected = { $person } নির্বাচিত হয়েছেন
was-filled = সভা { $person }-কে পদটি দিয়েছে
was-given = { $person }-কে পদটি দেওয়া হয়েছে
was-founding = এই নথি শুরুর সময় { $person } পদে ছিলেন
was-over = { $person }-এর মেয়াদ শেষ হয়েছে
was-resigned = { $person } পদত্যাগ করেছেন
was-removed = { $person }-কে অপসারণ করা হয়েছে
was-never = { $person }-এর মেয়াদ কখনও শুরু হয়নি
taken-back = এটি কখনও হয়নি: কার্যবিবরণী সংশোধন করা হয়েছে।
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = এই নথি শুরুর আগে থেকে
written-by = লিখেছেন { $name }, { DATETIME($at, dateStyle: "medium") }
written = লেখা হয়েছে { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = পদটি দেওয়া হয়েছে।
told-given-later = এটি লেখা হয়েছে। প্রথম দিন থেকে পদটি তাঁর।
told-handed = পদটি হস্তান্তর হয়েছে, আর দুটি মেয়াদই লেখা আছে।
told-handed-later = এটি লেখা হয়েছে। ওই প্রথম দিনেই পদটি হস্তান্তর হবে, আর তার আগে কিছুই বদলাবে না।
told-ended = এটি শেষ হয়েছে, আর তা লেখা আছে।
told-withdrawn = এটি ফিরিয়ে নেওয়া হয়েছে। তাঁর মেয়াদ শুরু হবে না।
told-stopped = এটি ফিরিয়ে নেওয়া হয়েছে। ওই ঠিকানা দিয়ে সাইন আপ করলে আর কেউ এটি পাবেন না।
nothing-changed = কিছুই বদলানো হয়নি।
why-changed = আপনি পৃষ্ঠাটি খোলা রাখার সময় অন্য কেউ এটি বদলেছেন। এখন এটি এমন আছে।
why-elected = এটি নির্বাচিত পদ, তাই এটি সভায় বদলায়।
why-holds = তিনি আগে থেকেই এই পদে আছেন। নতুন মেয়াদের জন্য এখনকারটির জায়গায় পদটি দিন।
why-seats = ওই দিন সব আসন পূর্ণ।
why-not-member = শুধু নিয়মিত সদস্যকে পদ দেওয়া যায়, আর তিনি এখন তা নন।
why-not-themselves = আপনি এই পদ নিজেকে দিতে পারেন না: যাঁর এই পদ থাকে, তখন থেকে তিনিই এই তালিকা রাখেন। অন্য কোনো সদস্য বেছে নিন।
why-over = এটি আগেই শেষ হয়ে গিয়েছিল।
why-last = এর পরে কোন পদে কে আছেন তা লেখার কেউ থাকবেন না। আগে অন্য কাউকে এমন একটি পদ দিন, যাতে তিনি তা পারেন।
why-until = মেয়াদ শেষের দিন প্রথম দিনের আগে।
why-before = তত দিন পর্যন্ত যিনি পদে আছেন, প্রথম দিনটি তাঁর প্রথম দিনের আগে।
why-too-long = পদের নামটি খুব লম্বা। এতে সর্বোচ্চ { $most }টি অক্ষর থাকতে পারে।
why-another = অন্য একটি পদের নাম আগে থেকেই এটি।
why-several = একাধিক পদের নাম এটি। পদের তালিকা থেকে সেটি বেছে নিন।
all-positions = সব পদ
why-missing = কিছু ফাঁকা রয়ে গেছে, বা তা তারিখ নয়। আবার চেষ্টা করুন।
why-refused = এটি অন্য কেউ লিখে রাখেন।
why-documents = আপনার সংগঠনের নথি যে সেবা রাখে, সেখান থেকে নথিগুলো এখনো আসেনি। কিছুক্ষণ পর আবার চেষ্টা করুন।
why-signed-out = আপনি সাইন আউট হয়ে গিয়েছিলেন। সাইন ইন করে আবার চেষ্টা করুন।
