## Their details

shown-preferred = دوسرے لوگ ”{ $name }“ دیکھیں گے، آپ کا قانونی نام نہیں۔
shown-legal = دوسرے لوگ آپ کا قانونی نام دیکھیں گے۔
shown-when = کوئی سروس تبدیلی محفوظ ہونے کے تھوڑی دیر بعد دیکھ لیتی ہے، یا جب آپ اس میں اگلی بار سائن ان کریں۔
language-note = ہم آپ کو اسی زبان میں لکھیں گے، اور جن سروسز کے ساتھ آپ اپنی پروفائل شیئر کریں وہ بھی اسی زبان میں آپ سے بات کر سکیں گی۔
mailing-address = ڈاک کا پتہ
residential-address = رہائشی پتہ
same-as-mailing = وہی جو میرا ڈاک کا پتہ ہے
save-details = معلومات محفوظ کریں
check-this = اسے چیک کریں۔
saved = محفوظ ہو گیا۔
locked-meanwhile = یہاں جانچ کرنے والے کسی فرد نے وہ معلومات مقفل کر دی جو آپ نے بدلی تھی، اس لیے کچھ محفوظ نہیں ہوا۔ اس کے ساتھ ”{ $action }“ منتخب کریں: آپ کا لکھا ہوا وہاں ہے۔ پھر باقی محفوظ کریں۔
changed-meanwhile = یہ صفحہ کھلنے کے بعد آپ کا اکاؤنٹ بدل گیا، اس لیے کچھ محفوظ نہیں ہوا۔ یہ ابھی کی حالت میں، آپ کے لکھے ہوئے کے ساتھ دکھایا گیا ہے۔ اسے دیکھیں، پھر دوبارہ محفوظ کریں۔

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = ابھی تصدیق کے لیے کچھ نہیں
standing-waiting = جانچ کا انتظار ہے
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = مقفل۔ آپ کی تبدیلی منتظر ہے۔
standing-tag = مقفل۔ یہ آپ کے نام کے بیج پر ہے۔
standing-legal = مقفل۔ آپ کا قانونی نام استعمال ہوتا ہے۔
standing-unsaved = محفوظ کرنے پر تصدیق شدہ نہیں رہے گا۔
# Buttons.
ask-check = تصدیق کی درخواست کریں
ask-change = تبدیلی کی درخواست کریں
see-change = اپنی تبدیلی دیکھیں
cancel-request = درخواست منسوخ کریں
see-why = وجہ دیکھیں
send-request = درخواست بھیجیں
# Before they ask: who will see what.
ask-note = { $which ->
    [none] یہاں معلومات کی جانچ کرنے والے کو صرف یہی معلومات نظر آئے گی، جیسی محفوظ ہے۔
    [legal] یہاں معلومات کی جانچ کرنے والے کو صرف یہی معلومات، جیسی محفوظ ہے، اور آپ کا قانونی نام ”{ $name }“ نظر آئے گا، کیونکہ آپ کا کوئی پسندیدہ نام نہیں ہے۔
   *[preferred] یہاں معلومات کی جانچ کرنے والے کو صرف یہی معلومات، جیسی محفوظ ہے، اور وہ نام نظر آئے گا جو آپ استعمال کرتے ہیں، ”{ $name }“۔
} آپ کی اور کوئی چیز نظر نہیں آئے گی۔ { $how ->
    [letter] ممکن ہے آپ کو خط بھیجا جائے۔
   *[show] ممکن ہے آپ کو کچھ دکھانے کو کہا جائے۔
}
ask-note-preferred = یہاں معلومات کی جانچ کرنے والے کو یہ نام نظر آئے گا، اور وہاں سے بتایا جائے گا کہ لوگ آپ کو اس نام سے جانتے ہیں یا نہیں۔
change-note = یہ مقفل ہے تاکہ ویسی ہی رہے جیسی جانچی گئی تھی۔ جب تک یہاں جانچ کرنے والا کوئی فرد آپ کی تبدیلی منظور نہیں کرتا، سروسز کو وہی ملتا رہے گا جو ابھی ہے۔ آپ پھر بھی اسے شیئر کرنا بند کر سکتے ہیں۔
change-note-tag = آپ کے نام کے بیج پر جو نام ہے وہ مقفل ہے تاکہ بیج درست رہے۔ جب تک یہاں جانچ کرنے والا کوئی فرد آپ کی تبدیلی منظور نہیں کرتا، سروسز کو یہی ملتا رہے گا۔ آپ پھر بھی اسے شیئر کرنا بند کر سکتے ہیں۔
change-seen = { $which ->
    [none] یہاں معلومات کی جانچ کرنے والے کو وہ نظر آئے گا جو ابھی ہے اور جو آپ چاہتے ہیں۔
    [legal] یہاں معلومات کی جانچ کرنے والے کو وہ نظر آئے گا جو ابھی ہے، جو آپ چاہتے ہیں، اور آپ کا قانونی نام ”{ $name }“، کیونکہ آپ کا کوئی پسندیدہ نام نہیں ہے۔
   *[preferred] یہاں معلومات کی جانچ کرنے والے کو وہ نظر آئے گا جو ابھی ہے، جو آپ چاہتے ہیں، اور وہ نام جو آپ استعمال کرتے ہیں، ”{ $name }“۔
}
change-empty = اسے ہٹانے کی درخواست کے لیے خالی چھوڑ دیں۔
request-sent = درخواست بھیج دی گئی۔
request-canceled = درخواست منسوخ ہو گئی۔
ask-stale = صفحہ کھلنے کے بعد یہ بدل گیا۔ یہ ابھی کی حالت میں، آپ کے لکھے ہوئے کے ساتھ دکھایا گیا ہے۔ اسے دیکھیں، پھر دوبارہ بھیجیں۔
ask-unlocked = اب یہ مقفل نہیں، اس لیے آپ اسے خود بدل سکتے ہیں۔ اسے بند کریں: آپ کا لکھا ہوا صفحے پر موجود ہے، اسے محفوظ کر لیں۔

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = سروسز اسے آپ کے صفحے کے پتے میں اور نام کے بیج پر استعمال کر سکتی ہیں۔ یہ اس نام سے بنتا ہے جس سے آپ جانے جاتے ہیں، اور اسی کے ساتھ بدلتا ہے۔
username-unproven = اس صفحے کے اوپر اپنے ای میل ایڈریس کی تصدیق کرنے کے بعد آپ کو صارف نام مل سکتا ہے۔
username-legal = اس سے آپ کا قانونی نام ہر اس شخص کو نظر آئے گا جس کے پاس آپ کے صفحے کا پتا ہو یا جو آپ کا نام کا بیج دیکھے۔
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = اس نام سے پہلے ہی کوئی موجود ہے، اس لیے منتخب کریں کہ آپ کا نام کس چیز سے الگ ہو۔
username-too-many = آپ کے کئی صارف نام رہ چکے ہیں۔ کسی ایسے نام پر واپس جائیں جو آپ پہلے استعمال کرتے تھے، یا یہاں معلومات کی جانچ کرنے والے سے ایک مانگیں۔
username-not-made = اس نام سے صارف نام نہیں بن سکتا۔ کوئی اور نام استعمال کریں، یا یہاں معلومات کی جانچ کرنے والے سے ایک مانگیں۔
username-unavailable = آپ کا صارف نام معلوم نہیں ہو سکا۔ کچھ دیر بعد یہ صفحہ دوبارہ کھولیں۔
username-too-many-tries = آپ نے بہت سے ایسے نام آزمائے جو پہلے ہی کسی کے ہیں۔ آپ { DATETIME($at, timeStyle: "short") } پر دوبارہ کوشش کر سکتے ہیں۔
username-asked = یہاں معلومات کی جانچ کرنے والا آپ کے لیے ایک صارف نام تلاش کرے گا۔
tag-made = آپ کے لیے نام کا بیج بنایا گیا: { DATETIME($made, dateStyle: "long") }۔
# In place of a username.
username-none = ابھی کوئی نہیں
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = لیا جا چکا ہے
username-not-used = استعمال میں نہیں
username-once-saved = محفوظ کرنے پر، اگر کسی اور کا نہ ہو
username-once-verified = تصدیق کے بعد، اگر کسی اور کا نہ ہو
username-waiting = جواب کا انتظار ہے
# Buttons.
use-it = یہی استعمال کریں
use-another-name = کوئی اور نام استعمال کریں
get-username = صارف نام حاصل کریں
use-legal-name = میرا قانونی نام استعمال کریں
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = اس نام سے پہلے ہی کوئی موجود ہے، اس لیے آپ کا ابھی کوئی صارف نام نہیں۔ اس صفحے پر ”صارف نام“ دیکھیں۔
username-legal-now = اس نام سے آپ کے صارف نام میں آپ کا قانونی نام نظر آتا، اس لیے آپ کا ابھی کوئی صارف نام نہیں۔ اس صفحے پر ”صارف نام“ دیکھیں۔
username-none-now = اس نام سے آپ کا کوئی صارف نام نہیں۔ اس صفحے پر ”صارف نام“ دیکھیں۔
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = آپ کا صارف نام ”{ $username }“ ہے۔
username-changed = صفحہ کھلنے کے بعد یہ بدل گیا۔
# In the window that those buttons open.
username-would-be = آپ کا صارف نام ”{ $username }“ ہو گا۔
username-taken-by = ”{ $username }“ پہلے ہی کسی کا ہے، اس لیے منتخب کریں کہ آپ کا نام کس چیز سے الگ ہو۔
shows-legal = اس سے آپ کا قانونی نام ظاہر ہوتا ہے۔
shows-legal-note = جس کے پاس آپ کے صفحے کا پتا ہو یا جو آپ کا نام کا بیج دیکھے، وہ اسے پڑھ سکتا ہے۔ جن سروسز کے ساتھ آپ اپنا پروفائل شیئر کرتے ہیں انہیں یہ ملتا ہے، اور اسے واپس نہیں لیا جا سکتا۔
# A question, and the ways there are.
ways = آپ کا نام کس چیز سے الگ ہو؟
way-initial = درمیانی نام کا پہلا حرف
way-initial-note = آپ کے پہلے نام اور خاندانی نام کے درمیان۔
way-last = خاندانی نام کے مزید حروف
way-last-note = جتنے آپ چاہیں۔
way-other = کوئی اور نام جس سے لوگ آپ کو بلاتے ہیں
way-other-note = عرفی نام بھی ٹھیک ہے اگر لوگ اسے استعمال کرتے ہوں۔
way-ask = یہاں معلومات کی جانچ کرنے والے سے پوچھیں
way-ask-note = اسے وہ نام نظر آئے گا جس سے آپ جانے جاتے ہیں، اور وہ اس سے ملتا جلتا صارف نام تلاش کرے گا۔ آپ کو ای میل سے بتایا جائے گا۔
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = آپ ”{ $name }“ کے نام سے جانے جائیں گے، اور آپ کا صارف نام ”{ $username }“ ہو گا۔
username-locked = آپ کا پسندیدہ نام مقفل ہے، اس لیے یہاں معلومات کی جانچ کرنے والے سے پوچھیں۔
middle-initial = درمیانی نام کا پہلا حرف
last-name = خاندانی نام، یا اس کا کچھ حصہ
save-preferred-name = نام محفوظ کریں
changes-preferred = اس سے آپ کا پسندیدہ نام بدلتا ہے، جو دوسروں کو نظر آتا ہے۔
# What is wrong with what they typed there.
initial-missing = ایک حرف لکھیں۔
last-name-missing = اپنے خاندانی نام کا کچھ حصہ لکھیں۔
other-name-missing = وہ نام لکھیں جس سے لوگ آپ کو بلاتے ہیں۔
username-none-of = اس سے صارف نام نہیں بن سکتا۔ ہر لفظ ایک ہی رسم الخط میں لکھیں۔
# Variables: as above.
username-same = اس سے اب بھی ”{ $username }“ بنتا ہے۔ ایک دو حروف اور شامل کریں۔
username-taken-too = ”{ $username }“ بھی پہلے ہی کسی کا ہے۔ کچھ اور آزمائیں۔

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = آپ کے عہدے
positions-note = جو سروسز آپ کو ممبر کے طور پر جانتی ہیں، وہ انہیں بھی جانتی ہیں۔
position-from = { DATETIME($from, dateStyle: "long") } سے۔
position-from-until = { DATETIME($from, dateStyle: "long") } سے { DATETIME($until, dateStyle: "long") } تک۔
position-until = { DATETIME($until, dateStyle: "long") } تک۔
position-begins = { DATETIME($from, dateStyle: "long") } سے شروع ہوگا۔
position-begins-until = { DATETIME($from, dateStyle: "long") } سے شروع ہوگا، { DATETIME($until, dateStyle: "long") } تک۔
position-meeting = فیصلہ یہاں ہوا: { $meeting }، { DATETIME($on, dateStyle: "long") }۔
position-minutes = روداد پڑھیں
position-by-meetings = یہ اجلاس میں بدلتا ہے۔
position-by-hand = یہ تب بدلتا ہے جب آپ کی تنظیم کے عہدے لکھنے والا اسے بدلے۔

## What others did to their details

done-lede = یہاں معلومات کی جانچ کرنے والوں نے آپ کی معلومات کے ساتھ کیا کیا۔ یہ فہرست صرف آپ دیکھ سکتے ہیں۔
done-none = ابھی تک کسی نے آپ کی معلومات پر کچھ نہیں کیا۔
done-none-note = کسی معلومات کی تصدیق کے لیے اسی کے ساتھ درخواست کریں۔
done-refused = آپ کی مانگی ہوئی تبدیلی منظور نہیں ہوئی۔
# Of a username they asked for and were not given.
done-no-username = کوئی صارف نام نہیں دیا گیا۔

## Passkeys

passkey-name = پاس کی کا نام
save-name = نام محفوظ کریں
rename = نام بدلیں
remove = ہٹائیں
passkey-unused = { DATETIME($added, dateStyle: "medium") } کو شامل ہوئی، ابھی تک استعمال نہیں ہوئی
passkey-used = { DATETIME($added, dateStyle: "medium") } کو شامل ہوئی، آخری بار { DATETIME($used, dateStyle: "medium") } کو استعمال ہوئی
passkey-synced = آپ کی ڈیوائسز پر سنک شدہ
passkey-this-device = صرف اس ڈیوائس پر
passkeys-none = ابھی کوئی پاس کی نہیں ہے۔
passkeys-none-note = اس کے بغیر آپ کا سائن ان ای میل پر بھیجے گئے کوڈ سے ہو گا۔
passkeys-unsupported = اس براؤزر میں پاس کی نہیں بن سکتی۔
passkey-already = اس ڈیوائس پر آپ کے اکاؤنٹ کی پاس کی پہلے سے موجود ہے۔
passkeys-preview = یہ سائٹ کا پیش منظر ہے۔ یہاں شامل کی گئی پاس کی صرف یہیں کام کرتی ہے۔
passkeys-elsewhere = کہیں اور شامل کی گئیں
passkeys-elsewhere-note = یہ صرف اسی سائٹ پر کام کرتی ہیں جہاں شامل کی گئی تھیں، یہاں نہیں۔ جو آپ کے لیے انجان ہوں انہیں ہٹا دیں۔
remove-passkey-title = ”{ $name }“ کو ہٹائیں؟
remove-passkey-note = اس سے اب سائن ان نہیں ہو سکے گا۔ یہ آپ کی ڈیوائس پر اب بھی نظر آ سکتی ہے، اس لیے اسے وہاں سے بھی ہٹا دیں۔
remove-passkey = پاس کی ہٹائیں
removing = ہٹایا جا رہا ہے…
keep-passkey = پاس کی رہنے دیں

## Signing out everywhere, under the passkeys

sign-out-everywhere = ہر جگہ سے سائن آؤٹ کریں
sign-out-everywhere-note = آپ کو ہر ڈیوائس پر اس اکاؤنٹ سے سائن آؤٹ کر دیا جائے گا۔ ہر سروس سے بھی کہا جاتا ہے کہ وہ آپ کو سائن آؤٹ کر دے۔ ہر سروس کے ساتھ شیئر کی گئی معلومات ویسی ہی رہیں گی۔
sign-out-everywhere-title = ہر جگہ سے سائن آؤٹ کرنا ہے؟
sign-out-everywhere-after = اس کے بعد ہر ڈیوائس اور ہر سروس میں دوبارہ سائن ان کرنا ہو گا۔
sign-out-everywhere-stay = اس ڈیوائس پر اس اکاؤنٹ میں سائن ان رہیں
signing-out = سائن آؤٹ کیا جا رہا ہے…
signed-out-elsewhere = باقی ہر جگہ سے آپ کا سائن آؤٹ مکمل ہو گیا ہے۔ ہر سروس سے بھی کہا جاتا ہے کہ وہ آپ کو سائن آؤٹ کر دے۔

## Connected services

services-declined = { $count ->
    [one] آپ نے اس کی مانگی ہوئی ایک چیز شیئر کرنے سے انکار کیا۔
   *[other] آپ نے اس کی مانگی ہوئی { $count } چیزیں شیئر کرنے سے انکار کیا۔
}
remove-access = رسائی ختم کریں
remove-access-title = { $client } کی رسائی ختم کریں؟
remove-access-note = اس سروس کو آپ کے اکاؤنٹ سے مزید کچھ نہیں ملے گا۔ اگلی بار سائن ان پر اسے دوبارہ پوچھنا ہو گا۔
remove-access-note-name = اس سروس کو آپ کے اکاؤنٹ سے مزید کچھ نہیں ملے گا۔ اگلی بار سائن ان پر اسے دوبارہ پوچھنا ہو گا۔ وہاں آپ نے جو کچھ کیا، اس پر آپ کا نام رہے گا۔
keep-access = رسائی رہنے دیں
services-note = جس چیز سے آپ نے انکار کیا تھا اسے شیئر کرنے کے لیے، سروس کی رسائی ختم کریں اور اس میں دوبارہ سائن ان کریں، یا جب سروس دوبارہ مانگے تب شیئر کر دیں۔ کوئی سروس دوسروں کو کیا دکھاتی ہے، یہ اسی سروس سے چنا جاتا ہے۔
written-to = آپ کو کیا بھیجا گیا
written-note = کوئی سروس آپ کو کچھ بھجوا سکتی ہے۔ اس سروس کو آپ کا پتہ نہیں بتایا جاتا، صرف اسے بتایا جاتا ہے جو اسے پہنچاتی ہے۔
written-email = ای میل سے، آخری بار { DATETIME($at, dateStyle: "long") }
written-mail = آپ کے ڈاک کے پتے پر، آخری بار { DATETIME($at, dateStyle: "long") }
written-in-person = آپ کے رہائشی پتے پر، آخری بار { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = ابھی تک کسی سروس نے کچھ نہیں مانگا۔
decisions-none-note = کس سروس کو کیا مل سکتا ہے، یہ پالیسی سے طے ہوتا ہے۔
decisions-note = کس چیز کی اجازت ہے، اس کا ہر فیصلہ ریکارڈ کیا جاتا ہے، اور جانچ پڑتال کے لیے محفوظ رکھا جاتا ہے۔
read-the-policy = پالیسی پڑھیں
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = پالیسی، ورژن { $revision }
