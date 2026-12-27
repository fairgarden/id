# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = লোকে যা পরীক্ষা করতে অনুরোধ করেছেন, সবচেয়ে পুরোনোটি আগে। খুললে তথ্যে কী আছে দেখতে পাবেন।
queue-none = কিছু অপেক্ষায় নেই।
queue-none-note = নতুন অনুরোধ এখানে দেখা যাবে।
# Variables:
#   $at (Date) - When they asked.
asked-at = অনুরোধের সময়: { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = লক করা তথ্যের পরিবর্তন
# In place of the name of somebody who has given none.
nameless = নাম নেই এমন একজন
unknown-title = এখন এটি জানা যাচ্ছে না।
unknown-note = আপনি এখানে তথ্য পরীক্ষা করতে পারেন কি না, আমরা জানতে পারিনি। কিছুক্ষণ পর আবার চেষ্টা করুন।
not-yours = এটি এখানে অন্য কারও কাজ।
gone = এখানে পরীক্ষা করার কিছু নেই। অনুরোধটি হয়তো বাতিল করা হয়েছে।
show-more = আরও দেখুন (আরও { $count }টি)

## One detail

request-title = একটি তথ্য পরীক্ষা করুন
answer = আপনি কী পেলেন?
answer-right = এটি ঠিক আছে
# Of a change that somebody asks for.
answer-accept = পরিবর্তনটি ঠিক আছে
answer-wrong = এটি ভুল, এবং ঠিকটি আমি জানি
answer-none = আমি এটি পরীক্ষা করতে পারিনি
# Of a preferred name, which only the person themselves chooses.
answer-known = লোকে তাঁকে এই নামে চেনে
answer-other = তাঁর অন্য একটি নাম দরকার
how = কীভাবে পরীক্ষা করলেন?
how-letter = তাঁর কাছে চিঠি পৌঁছেছে, আর তিনি তাতে থাকা একটি শব্দ বলেছেন
how-official-mail = ওই ঠিকানায় তাঁর কাছে সরকারি কিছু এসেছে
how-document = ড্রাইভিং লাইসেন্স বা অন্য পরিচয়পত্র
how-document-address = এই ঠিকানা লেখা ড্রাইভিং লাইসেন্স বা অন্য পরিচয়পত্র
how-voided-check = বাতিল করা চেক
how-payment = তাঁর পাঠানো পেমেন্টে থাকা নাম
how-in-use = এখানকার লোকে তাঁকে এই নামে ডাকেন
how-in-person = তিনি আমাকে সামনাসামনি বলেছেন
how-other = অন্যভাবে
how-other-said = কোন উপায়ে?
how-other-note = অল্প কথায়। তিনি এটি নিজের অ্যাকাউন্টে পড়বেন। কাগজপত্রে কী লেখা আছে বা তার নম্বর লিখবেন না।
how-other-missing = কীভাবে পরীক্ষা করলেন তা লিখুন।
correction-same = এখানে আগে থেকেই এটি আছে। ঠিক থাকলে “{ $answer }” বেছে নিন।
correction-asked = তিনি এটিই চেয়েছেন। ঠিক থাকলে “{ $answer }” বেছে নিন।
correction-kept = এখানে আগে থেকেই এটি আছে। এমনই রাখতে চাইলে “{ $answer }” বেছে নিয়ে কারণটি লিখুন।
reason = কারণ
reason-note = তিনি এটি নিজের অ্যাকাউন্টে পড়বেন।
reason-missing = কারণটি লিখুন।
lock = এটি লক করুন
lock-note = তিনি আর নিজে এটি বদলাতে পারবেন না। তিনি পরিবর্তনের অনুরোধ করবেন, আর কেউ তা গ্রহণ করবেন।
save-answer = উত্তর সেভ করুন
seen-by = আপনি যা করেছেন তার পাশে তিনি আপনার নাম, “{ $name }”, দেখবেন।
told = সেভ হয়েছে। এটি করা হয়েছে বলে তাঁকে ইমেইলে জানানো হবে।
changed = আপনি খোলার পর এটি বদলেছে, তাই কিছু সেভ হয়নি। এখন যেমন আছে তেমনই দেখানো হচ্ছে। দেখে নিয়ে আবার উত্তর দিন। আপনার লেখা এখনও এখানে আছে।
answered-title = এর উত্তর আগেই দেওয়া হয়েছে।
answered-note = আপনি এখানে যা দিয়েছেন তা সেভ হয়নি।
came-accepted = পরিবর্তনটি গ্রহণ করা হয়েছে।
came-refused = পরিবর্তনটি গ্রহণ করা হয়নি।
came-nothing = এটি পরীক্ষা করা যায়নি।
were-told = তাঁকে ইমেইলে জানানো হয়েছে। নিজের অ্যাকাউন্টে তিনি এটি আর কে করেছেন তা পড়তে পারেন।
# Buttons.
lock-now = লক করুন
unlock-now = লক খুলুন
make-tag = নামের ব্যাজ তৈরি করুন
too-many-picked = আগেই { $count } জনকে বাছাই করা হয়েছে। আগে তাঁদের ব্যাজ ছাপুন, তারপর এটি তৈরি করুন।

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = তাঁর নাম থেকে “{ $username }” হয়, যা অন্য কারও।
username-none-made = তাঁর নাম থেকে ব্যবহারকারীর নাম তৈরি করা যায় না।
answer-username = তাঁকে দেওয়া যায় এমন কোনোটি আছে কি?
answer-given = তাঁকে এটি দেওয়া যায়
given-username = ব্যবহারকারীর নাম
given-note = তাঁর নামের কাছাকাছি রাখুন। শুধু অক্ষর ও হাইফেন, কোনো সংখ্যা নয়।
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = এটি হবে “{ $username }”।
given-missing = এটি একটিমাত্র বর্ণমালার অক্ষর ও হাইফেন দিয়ে লিখুন, সংখ্যা ছাড়া।
given-taken = “{ $username }” অন্য কারও। আরেকটি চেষ্টা করুন।
given-unavailable = এখন কাউকে ব্যবহারকারীর নাম দেওয়া যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।

## Putting something right with nobody having asked

person-lede = যাঁরা কম্পিউটার ব্যবহার করেন না, তাঁদের জন্য। তাঁর পুরো ইমেইল ঠিকানা লিখুন।
open-record = রেকর্ড খুলুন
person-none = এই ঠিকানায় কোনও অ্যাকাউন্ট নেই, বা তাতে আপনার ঠিক করার মতো কিছু নেই।
put-right = ঠিক করুন

locked-lede = এগুলো কেবল অনুরোধ করেই বদলানো যায়। কোনও একটির লক খুললে তিনি আবার নিজেই বদলাতে পারবেন।
locked-none = কিছুই লক করা নেই।
locked-none-note = আপনি যেগুলোর লক খুলতে পারেন, লক হলে সেগুলো এখানে দেখা যাবে।
unlock-title = এই তথ্যের লক খুলবেন?
unlock-note = তিনি আবার নিজেই এটি বদলাতে পারবেন, আর তাঁকে ইমেইলে জানানো হবে।
unlocked-already = এটির লক আগেই খোলা ছিল।
locked-again = এটি এখনও লক করা: এই পেজ খোলার পর লক খুলে আবার লক করা হয়েছে। তবুও লক খুলতে চাইলে আবার “{ $action }” বেছে নিন।
