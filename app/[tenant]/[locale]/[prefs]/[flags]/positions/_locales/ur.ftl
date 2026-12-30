# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = ہر عہدہ کس کے پاس ہے۔ آپ کی تنظیم کی دوسری سروسز اسی فہرست پر چلتی ہیں۔
by-hand = یہ فہرست آپ خود ہاتھ سے رکھتے ہیں۔
by-hand-until = Meetings میں ایک بار انتخاب ہو جائے تو منتخب عہدے صرف وہیں بدلیں گے۔
by-meetings = منتخب عہدے اجلاس میں بدلتے ہیں۔ باقی فہرست آپ خود ہاتھ سے رکھتے ہیں۔
meetings-link = Meetings پر جائیں
may-until = آپ { DATETIME($on, dateStyle: "long") } تک عہدے بدل سکتے ہیں، جب { $person } کی مدت شروع ہوگی۔
only-give = آپ کی تنظیم کی دستاویزات اب یہ فہرست کسی اور پر چھوڑتی ہیں۔ اس کے لیے ابھی کسی کی ضرورت ہے: { $positions }۔ اب تک یہ فہرست آپ کے پاس تھی، اس لیے آپ یہ کسی اور ممبر کو دے سکتے ہیں۔ یہاں آپ صرف یہی بدل سکتے ہیں، اور وہ بھی ان کے شروع کرنے تک۔
usual = آپ کی تنظیم کی دستاویزات میں یہ نہیں لکھا کہ کون سے عہدے ہیں، اس لیے یہ عام عہدے ہیں۔
officers = عہدیدار
board = بورڈ
executive = مجلسِ عاملہ
others = دوسرے عہدے
row-give = یہ عہدہ دیں
row-change = بدلیں
row-see = دیکھیں

## About one position

vacant = یہ عہدہ ابھی کسی کے پاس نہیں۔
held = { $person }
held-from = { $person }، { DATETIME($from, dateStyle: "medium") } سے
held-until = { $person }، { DATETIME($until, dateStyle: "medium") } تک
held-from-until = { $person }، { DATETIME($from, dateStyle: "medium") } سے { DATETIME($until, dateStyle: "medium") } تک
held-begins = { $person }، { DATETIME($from, dateStyle: "medium") } سے شروع ہوگا
held-begins-until = { $person }، { DATETIME($from, dateStyle: "medium") } سے شروع ہوگا، { DATETIME($until, dateStyle: "medium") } تک
from = { DATETIME($from, dateStyle: "long") } سے
from-until = { DATETIME($from, dateStyle: "long") } سے { DATETIME($until, dateStyle: "long") } تک
until = { DATETIME($until, dateStyle: "long") } تک
begins = { DATETIME($from, dateStyle: "long") } سے شروع ہوگا
begins-until = { DATETIME($from, dateStyle: "long") } سے شروع ہوگا، { DATETIME($until, dateStyle: "long") } تک
from-unknown = یہ معلوم نہیں کہ کب سے۔
somebody = کوئی جس کا نام یہاں نہیں
waiting-count = { $count ->
    [one] { $count } شخص نے ابھی سائن اپ نہیں کیا
   *[other] { $count } لوگوں نے ابھی سائن اپ نہیں کیا
}
elected = منتخب عہدہ
gone = اب آپ کی دستاویزات میں نہیں
term = { $years ->
    [one] ایک بار میں { $years } سال
   *[other] ایک بار میں { $years } سال
}
seats = { $seats ->
    [one] { $seats } نشست
   *[other] { $seats } نشستیں
}

## One that is not listed

another = کوئی اور عہدہ
another-note = ایسے عہدے کے لیے جو فہرست میں نہیں۔ تنظیم میں کوئی بھی عہدہ ہو سکتا ہے، جیسے اوزاروں کے کمرے کا نگران۔
another-name = عہدے کا نام
another-open = جاری رکھیں

## Nothing to see

not-yours-title = عہدے کوئی اور لکھتا ہے
not-yours-note = آپ کے اپنے عہدے آپ کی معلومات میں ہیں۔ عہدے کون لکھ سکتا ہے، یہ آپ کی تنظیم کی دستاویزات طے کرتی ہیں۔
prove-first = کون سا عہدہ کس کے پاس ہے، یہ دیکھنے یا بدلنے سے پہلے آپ کے ای میل ایڈریس کی تصدیق ضروری ہے۔ آپ کو اس کی اجازت ہے یا نہیں، یہ اس کے بعد ہی معلوم ہو گا۔
none-such = ایسا کوئی عہدہ نہیں۔
unknown-title = ہم معلوم نہیں کر سکے کہ آپ کیا بدل سکتے ہیں
unknown-note = اس کے لیے درکار ایک سروس نے جواب نہیں دیا۔ کچھ دیر بعد دوبارہ کوشش کریں۔
