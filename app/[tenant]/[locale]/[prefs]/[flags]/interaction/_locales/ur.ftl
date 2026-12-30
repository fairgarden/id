continue = جاری رکھیں
checking = چیک ہو رہا ہے…
sign-in-failed = سائن ان نہیں ہو سکا۔
status-warning = انتباہ

## While it loads, and once it is over

signing-in = سائن ان ہو رہا ہے…
signed-in = { $gender ->
    [female] آپ سائن ان ہو گئی ہیں
    [male] آپ سائن ان ہو گئے ہیں
   *[other] آپ کا سائن ان مکمل ہو گیا ہے
}
cancelled = منسوخ ہو گیا
returning = آپ کو واپس { $client } پر لے جایا جا رہا ہے…
link-failed = اس لنک نے کام نہیں کیا۔
other-browser = اپنے دوسرے براؤزر میں جاری رکھیں
other-browser-lede = یہ سائن ان کسی اور براؤزر میں شروع کیا گیا تھا۔ ای میل والا لنک اسی براؤزر میں کھولیں، یا ای میل والا کوڈ وہاں لکھیں۔

## Which language to go on in

prefer-language = میری ترجیح اردو میں بات چیت کرنا ہے

## Who is signing in

login-title = { $client } میں سائن ان کریں
login-lede = اپنا { $issuer } اکاؤنٹ استعمال کرنے کے لیے اپنا ای میل ایڈریس لکھیں۔ یہاں پہلی بار؟ ہم آپ کے لیے اکاؤنٹ بنا دیں گے۔
login-note = { $client } کو آپ کے بارے میں کچھ بھی دکھانے سے پہلے آپ سے پوچھا جائے گا۔
use-passkey = پاس کی سے سائن ان کریں
email-address = ای میل ایڈریس
    .placeholder = name@example.com
email-missing = اپنا ای میل ایڈریس لکھیں۔

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = اپنی پاس کی استعمال کریں
passkey-wanted-lede = { $email } والے اکاؤنٹ کی پاس کی موجود ہے۔ ہو سکتا ہے وہ اس ڈیوائس پر ہو، یا آپ کے فون پر۔
email-code = اس کے بجائے مجھے کوڈ ای میل کریں
sending = بھیجا جا رہا ہے…

## The code from the email

code-title = اپنی ای میل دیکھیں
code-lede = ہم نے { $email } پر ایک کوڈ بھیجا ہے۔ اسے یہاں لکھیں، یا ای میل والا لنک اسی براؤزر میں کھولیں۔
code = کوڈ
code-note = چھ ہندسے۔ یہ 15 منٹ تک کام کرے گا۔
code-malformed = ای میل میں دیے گئے چھ ہندسے لکھیں۔
code-resent = بھیج دیا گیا۔ اب پرانے کوڈ کی جگہ نئی ای میل والا کوڈ کام کرے گا۔
send-again = دوبارہ بھیجیں
send-again-in = { $seconds } سیکنڈ بعد دوبارہ بھیجیں
use-different-email = کوئی اور ای میل استعمال کریں
code-missing-note = کوڈ نہیں ملا؟ اپنا اسپیم فولڈر دیکھیں، یا کوڈ دوبارہ بھیجیں۔
mock-mailbox-title = مقامی ڈیویلپمنٹ۔
mock-mailbox-note = یہاں سے ای میل نہیں بھیجی جاتی۔
mock-mailbox-link = اسے آزمائشی میل باکس میں پڑھیں

## Somebody is signed in to it, who may not be who is asking

whose-title = یہ سائن ان کس کا ہے؟
whose-lede-typed = آپ نے { $typed } لکھا، لیکن یہ سائن ان { $email } کے لیے ہے۔
whose-lede = یہ سائن ان { $email } کے لیے ہے۔
whose-note = اگر یہ ایڈریس آپ کا نہیں ہے، یا اس میں کوئی غلطی ہے، تو نئے سرے سے شروع کریں۔
go-on-as = بطور { $email } جاری رکھیں
start-again = نئے سرے سے شروع کریں

## A new account's name and gender

profile-title = خوش آمدید
profile-lede = اپنا اکاؤنٹ ترتیب دینے کے لیے کچھ معلومات شامل کریں۔
profile-note = یہ معلومات آپ کے اکاؤنٹ میں بدلی جا سکتی ہیں۔ یہ صرف آپ کی اجازت سے شیئر ہوتی ہیں۔

## A passkey, offered to a new account, and after signing in by email

passkey-title = اگلی بار جلدی سائن ان کریں
passkey-lede = پاس کی شامل کریں، تاکہ آپ ای میل کا انتظار کرنے کے بجائے اپنے فنگر پرنٹ، چہرے یا اسکرین لاک سے سائن ان کر سکیں۔
not-now = ابھی نہیں
passkey-own-device = پاس کی صرف اپنے ڈیوائس پر شامل کریں، مشترکہ یا کسی اور کے ڈیوائس پر نہیں۔
passkey-removed-title = نئی پاس کی شامل کریں
passkey-removed-lede = آپ کے ای میل ایڈریس کی تصدیق ہو گئی ہے، اس لیے ہم نے پہلے سے شامل پاس کیز ہٹا دی ہیں۔ ای میل کا انتظار کیے بغیر سائن ان کرنے کے لیے نئی پاس کی شامل کریں۔

## What the service may see

consent-title = { $client } کے ساتھ شیئر کریں؟
consent-lede = چنیں کہ { $client } کو کیا دکھایا جائے۔ یہ بعد میں آپ کے اکاؤنٹ میں بدلا جا سکتا ہے۔
consent-failed = یہ محفوظ نہیں ہو سکا۔
allow = اجازت دیں
consent-policy = { $client } کو کیا مل سکتا ہے، یہ پالیسی سے طے ہوتا ہے۔
read-the-policy = پالیسی پڑھیں
signed-in-as = آپ بطور { $email } سائن ان ہیں۔
scope-name-stays = اسے شیئر کرنا بند کرنے کے بعد بھی، وہاں آپ نے جو کچھ کیا اس پر آپ کا نام رہے گا۔
scope-empty = ابھی کچھ شامل نہیں کیا گیا۔
member = ممبر
member-since = ممبرشپ کا آغاز: { DATETIME($day, dateStyle: "long") }
member-advisor = مشیر، ممبر نہیں
member-advisor-since = مشیر، ممبر نہیں۔ آغاز: { DATETIME($day, dateStyle: "long") }
member-probationary = آزمائشی ممبر
member-lapsed = ممبرشپ ختم
member-suspended = ممبرشپ معطل
member-organizer = تنظیم کا سیٹ اپ جاری
member-joined = شمولیت کی تاریخ: { DATETIME($day, dateStyle: "long") }
member-holds = عہدے اور کمیٹیاں:
member-comma = ،{ " " }
member-holds-none = کوئی عہدہ یا کمیٹی نہیں
member-as-officer = سیٹ اپ مکمل ہونے تک عہدیدار شمار
gender-is = جنس:
language-is = زبان:
pronouns-are = انگریزی ضمائر:
not-shared = شیئر نہیں ہو گا:
not-shared-unsaid = اس کا کچھ حصہ شیئر نہیں ہو گا، اور { $source } نے وجہ نہیں بتائی۔
supplied-none = کچھ نہیں
supplied-more = اور { $count } مزید
supplied-all = { $source } سے سب کچھ دکھائیں
supplied-less = { $source } سے کم دکھائیں
supplied-cut = اور بھی ہے، جس کی اس صفحے پر گنجائش نہیں۔
supplied-unanswered = { $source } نے جواب نہیں دیا، اس لیے یہ صفحہ نہیں دکھا سکتا کہ وہاں آپ کے بارے میں کیا ہے۔ اگر آپ اجازت دیں تو وہ پھر بھی شیئر ہو گا۔
ask-again = { $source } سے دوبارہ پوچھیں
still-unanswered = { $source } سے اب بھی جواب نہیں آیا۔ کچھ دیر بعد دوبارہ کوشش کریں۔
scope-unverified = جب تک آپ { $email } پر بھیجا گیا لنک نہ کھولیں، یہ شیئر نہیں ہو گا۔
scope-required = ہمیشہ شیئر ہوتا ہے
scope-verified = تصدیق شدہ
scope-sensitive = حساس معلومات
scope-source = { $source } سے
scope-unavailable = { $client } کے لیے دستیاب نہیں
scope-unexplained = تنظیم کی پالیسی اس کی اجازت نہیں دیتی۔
legal-name-shown = یہ آپ کا قانونی نام ہے۔ اس کی جگہ پسندیدہ نام شیئر کیا جا سکتا ہے۔
legal-name-locked = یہ آپ کا قانونی نام ہے اور یہ مقفل ہے۔ کوئی اور نام استعمال کرنے کے لیے اپنے اکاؤنٹ سے تبدیلی کی درخواست کریں۔
preferred-name-everywhere = یہ آپ کے اکاؤنٹ میں محفوظ رہے گا۔ جن سروسز کے ساتھ آپ اپنی پروفائل شیئر کریں، وہ اسے تھوڑی دیر بعد یا آپ کے اگلے سائن ان پر دیکھ لیں گی۔
preferred-name-missing = اپنا پسندیدہ نام لکھیں۔
use-name = یہ نام استعمال کریں
legal-name-kept = آپ کا قانونی نام شیئر نہیں ہوتا۔
legal-name-choice = آپ کا قانونی نام صرف تب شیئر ہوگا جب آپ اسے منتخب کریں۔
legal-name-needed = { $client } کو آپ کے قانونی نام کی ضرورت ہے اور وہ اسے ملے گا۔ پسندیدہ نام شامل کرنے پر دوسرے لوگ وہی دیکھتے ہیں۔
legal-name-allowed = { $client } کو آپ کا قانونی نام حاصل کرنے کی اجازت پہلے سے ہے۔

## Asked by itself: what the service may show the other people who use it

show-title = { $client } میں دوسرے لوگ کیا دیکھ سکتے ہیں
show-lede = { $client } استعمال کرنے والے دوسرے لوگ وہ دیکھیں گے جو آپ منتخب کریں۔ یہ بعد میں { $client } سے بدلا جا سکتا ہے۔
save-choices = انتخاب محفوظ کریں
phone-number-kept = یہ آپ کے اکاؤنٹ میں محفوظ رہے گا۔
add-number = یہ نمبر شامل کریں
phone-number-wrong = ملک کے کوڈ کے ساتھ فون نمبر لکھیں، جیسے { "+1 555 010 0000" }۔

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = اپنا { $issuer } اکاؤنٹ استعمال کرنے کے لیے اپنا ای میل ایڈریس لکھیں۔
setup-key = سیٹ اپ کی کلید
setup-key-note = یہاں ابھی کسی کا اکاؤنٹ نہیں ہے۔ جو پہلا اکاؤنٹ بنائے گا وہی اس سائٹ کو سیٹ اپ کرے گا، اس کلید سے جو اسے اس کام کے لیے دی گئی ہے۔
setup-key-again = صرف اس صورت میں کہ یہ سائٹ آپ نے کھولی ہو اور آپ اپنے اکاؤنٹ میں واپس نہ جا سکیں: اس کی کلید اور ایسا پتہ لکھیں جس کی ای میل آپ پڑھ سکیں۔
setup-key-missing = سیٹ اپ کی کلید لکھیں۔
setup-key-wrong = یہ اس سائٹ کی کلید نہیں ہے۔
setup-none-title = یہ سائٹ ابھی تیار نہیں
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = یہاں کوئی اکاؤنٹ نہیں بنا سکتا جب تک اس سائٹ کو آن لائن لانے والا اس کے لیے سیٹ اپ کی کلید مقرر نہ کرے ({ $variable })۔
setup-opening = یہ سائٹ ابھی سیٹ اپ ہو رہی ہے۔ جب اس کے ارکان کو دعوت دی جائے گی تو نئے اکاؤنٹ بن سکیں گے۔
setup-refused = اس ایڈریس کا کوئی اکاؤنٹ نہیں ہے، اور نئے اکاؤنٹ تب بن سکیں گے جب یہ سائٹ سیٹ اپ ہو جائے گی۔
