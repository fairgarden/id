your-account = آپ کا اکاؤنٹ

## Until they prove their email address

status-warning = انتباہ
verify-title = اپنے ای میل ایڈریس کی تصدیق کریں۔
verify-note = ہم نے { $email } پر جو لنک بھیجا ہے، اسے کھولیں۔ تصدیق ہونے تک سروسز کو آپ کا ای میل ایڈریس نہیں بتایا جائے گا، اور ہو سکتا ہے کہ کچھ سروسز پہلے اس کی تصدیق کرنے کو کہیں۔
verify-again = لنک دوبارہ بھیجیں
verify-sent = { $email } پر بھیج دیا گیا۔
verify-failed = بھیجا نہیں جا سکا۔
verify-change = کوئی اور ای میل استعمال کریں
email-address = ای میل ایڈریس
send-link = مجھے لنک بھیجیں

## While they have no passkey

passkey-missing-title = پاس کی شامل کریں۔
passkey-missing-note = ہر بار ای میل کا انتظار کرنے کے بجائے اپنے فنگر پرنٹ، چہرے یا اسکرین لاک سے سائن ان کریں۔

## Their details

your-details = آپ کی معلومات
name = نام
language-note = ہم آپ کو اسی زبان میں لکھیں گے، اور جن سروسز کے ساتھ آپ اپنی پروفائل شیئر کریں وہ بھی اسی زبان میں آپ سے بات کر سکیں گی۔
phone-number = فون نمبر
phone-number-note = ملک کے کوڈ کے ساتھ، جیسے { "+1 555 010 0000" }۔
mailing-address = ڈاک کا پتہ
residential-address = رہائشی پتہ
same-as-mailing = وہی جو میرا ڈاک کا پتہ ہے
street-address = مکان نمبر اور سڑک کا نام
locality = شہر یا قصبہ
region = ریاست یا علاقہ
postal-code = زپ یا پوسٹل کوڈ
country = ملک
save-details = معلومات محفوظ کریں
check-this = اسے چیک کریں۔
saved = محفوظ ہو گیا۔

## Passkeys

passkeys = پاس کیز
passkey-name = پاس کی کا نام
save-name = نام محفوظ کریں
rename = نام بدلیں
remove = ہٹائیں
passkey-unused = { DATETIME($added, dateStyle: "medium") } کو شامل ہوئی، ابھی تک استعمال نہیں ہوئی
passkey-used = { DATETIME($added, dateStyle: "medium") } کو شامل ہوئی، آخری بار { DATETIME($used, dateStyle: "medium") } کو استعمال ہوئی
passkey-synced = آپ کی ڈیوائسز پر سنک شدہ
passkey-this-device = صرف اس ڈیوائس پر
passkeys-none = ابھی کوئی پاس کی نہیں ہے۔ اس کے بغیر آپ کا سائن ان ای میل پر بھیجے گئے کوڈ سے ہو گا۔
passkeys-unsupported = اس براؤزر میں پاس کی نہیں بن سکتی۔

## Connected services

connected-services = منسلک سروسز
services-none = آپ نے ابھی تک کسی سروس میں سائن ان نہیں کیا۔
services-declined = { $count ->
    [one] آپ نے اس کی مانگی ہوئی ایک چیز شیئر کرنے سے انکار کیا۔
   *[other] آپ نے اس کی مانگی ہوئی { $count } چیزیں شیئر کرنے سے انکار کیا۔
}
remove-access = رسائی ختم کریں
services-note = جس چیز سے آپ نے انکار کیا تھا اسے شیئر کرنے کے لیے، سروس کی رسائی ختم کریں اور اس میں دوبارہ سائن ان کریں، یا جب سروس دوبارہ مانگے تب شیئر کر دیں۔

## What policy decided

decisions = پالیسی کے فیصلے
decisions-none = ابھی تک کسی سروس نے کچھ نہیں مانگا۔ کس سروس کو کیا مل سکتا ہے، یہ پالیسی سے طے ہوتا ہے۔
decisions-note = ہر فیصلہ ریکارڈ کیا جاتا ہے، اور جانچ پڑتال کے لیے محفوظ رکھا جاتا ہے۔
read-the-policy = پالیسی پڑھیں
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = پالیسی، ورژن { $revision }

## Appearance

appearance = ظاہری شکل
theme = تھیم
theme-system = اس ڈیوائس کے مطابق
theme-light = ہلکے رنگ
theme-dark = گہرے رنگ
