# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = لوگوں نے جن کی جانچ کی درخواست کی، سب سے پرانی پہلے۔ کھولنے پر آپ دیکھ سکیں گے کہ اس میں کیا لکھا ہے۔
queue-none = کچھ منتظر نہیں ہے۔
queue-none-note = نئی درخواستیں یہاں نظر آئیں گی۔
# Variables:
#   $at (Date) - When they asked.
asked-at = درخواست کی تاریخ: { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = مقفل معلومات میں تبدیلی
# In place of the name of somebody who has given none.
nameless = بغیر نام کا فرد
unknown-title = ابھی یہ معلوم نہیں کیا جا سکتا۔
unknown-note = ہم معلوم نہیں کر سکے کہ آپ یہاں معلومات کی جانچ کر سکتے ہیں یا نہیں۔ کچھ دیر بعد دوبارہ کوشش کریں۔
not-yours = یہ یہاں کسی اور کا کام ہے۔
gone = یہاں جانچ کے لیے کچھ نہیں ہے۔ شاید درخواست منسوخ کر دی گئی ہو۔
show-more = مزید دکھائیں ({ $count } باقی)

## One detail

request-title = معلومات کی جانچ کریں
answer = آپ کو کیا معلوم ہوا؟
answer-right = یہ درست ہے
# Of a change that somebody asks for.
answer-accept = تبدیلی درست ہے
answer-wrong = یہ غلط ہے، اور مجھے درست معلوم ہے
answer-none = اس کی جانچ نہیں ہو سکی
# Of a preferred name, which only the person themselves chooses.
answer-known = لوگ انہیں اس نام سے جانتے ہیں
answer-other = انہیں کوئی اور نام چاہیے
how = جانچ کیسے ہوئی؟
how-letter = انہیں خط ملا اور انہوں نے اس میں لکھا ایک لفظ بتایا
how-official-mail = اس پتے پر انہیں کوئی سرکاری چیز ملی
how-document = ڈرائیونگ لائسنس یا کوئی اور شناختی دستاویز
how-document-address = ڈرائیونگ لائسنس یا کوئی اور شناختی دستاویز جس پر یہ پتہ ہو
how-voided-check = منسوخ شدہ چیک
how-payment = ان کی بھیجی ہوئی ادائیگی پر درج نام
how-in-use = یہاں لوگ انہیں اسی نام سے بلاتے ہیں
how-in-person = انہوں نے مجھے خود بتایا
how-other = کسی اور طریقے سے
how-other-said = کس طریقے سے؟
how-other-note = چند الفاظ میں۔ وہ اسے اپنے اکاؤنٹ میں پڑھیں گے۔ دستاویز میں لکھی بات یا اس کا نمبر نہ لکھیں۔
how-other-missing = لکھیں کہ جانچ کیسے ہوئی۔
correction-same = یہ پہلے سے یہی ہے۔ اگر یہ درست ہے تو ”{ $answer }“ منتخب کریں۔
correction-asked = انہوں نے یہی مانگا ہے۔ اگر یہ درست ہے تو ”{ $answer }“ منتخب کریں۔
correction-kept = یہ پہلے سے یہی ہے۔ اسے ایسا ہی رکھنے کے لیے ”{ $answer }“ منتخب کریں اور وجہ لکھیں۔
reason = وجہ
reason-note = وہ اسے اپنے اکاؤنٹ میں پڑھیں گے۔
reason-missing = وجہ لکھیں۔
lock = اسے مقفل کریں
lock-note = وہ اسے اب خود نہیں بدل سکیں گے۔ وہ تبدیلی کی درخواست کریں گے، اور کوئی اسے منظور کرے گا۔
save-answer = جواب محفوظ کریں
seen-by = وہ آپ کے کیے ہوئے کام کے ساتھ آپ کا نام ”{ $name }“ دیکھیں گے۔
told = محفوظ ہو گیا۔ انہیں ای میل سے بتا دیا جائے گا کہ یہ ہو گیا ہے۔
changed = آپ کے کھولنے کے بعد یہ بدل گیا، اس لیے کچھ محفوظ نہیں ہوا۔ یہ ابھی کی حالت میں دکھایا گیا ہے۔ اسے دیکھیں، پھر دوبارہ جواب دیں۔ آپ کا لکھا ہوا ابھی یہاں ہے۔
answered-title = اس کا جواب پہلے ہی دیا جا چکا ہے۔
answered-note = آپ نے یہاں جو درج کیا وہ محفوظ نہیں ہوا۔
came-accepted = تبدیلی منظور ہو گئی۔
came-refused = تبدیلی منظور نہیں ہوئی۔
came-nothing = اس کی جانچ نہیں ہو سکی۔
were-told = انہیں ای میل سے بتا دیا گیا۔ وہ اپنے اکاؤنٹ میں یہ اور یہ کس نے کیا، پڑھ سکتے ہیں۔
# Buttons.
lock-now = مقفل کریں
unlock-now = قفل کھولیں
make-tag = ان کا بیج بنائیں
too-many-picked = { $count } لوگ پہلے ہی منتخب ہیں۔ پہلے ان کے بیج چھاپیں، پھر یہ بنائیں۔

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = ان کے نام سے ”{ $username }“ بنتا ہے، جو لیا جا چکا ہے۔
username-none-made = ان کے نام سے صارف نام نہیں بن سکتا۔
answer-username = کیا کوئی ایسا ہے جو انہیں دیا جا سکے؟
answer-given = انہیں یہ دیا جا سکتا ہے
given-username = صارف نام
given-note = اسے ان کے نام کے قریب رکھیں۔ صرف حروف اور ہائفن، کوئی ہندسہ نہیں۔
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = یہ ”{ $username }“ ہو گا۔
given-missing = اسے ایک ہی رسم الخط کے حروف اور ہائفن سے لکھیں، ہندسوں کے بغیر۔
given-taken = ”{ $username }“ لیا جا چکا ہے۔ کوئی اور آزمائیں۔
given-unavailable = ابھی کسی کو صارف نام نہیں دیا جا سکتا۔ کچھ دیر بعد دوبارہ کوشش کریں۔

## Putting something right with nobody having asked

person-lede = ان لوگوں کے لیے جو کمپیوٹر استعمال نہیں کرتے۔ ان کا پورا ای میل ایڈریس درج کریں۔
open-record = ریکارڈ کھولیں
person-none = اس ایڈریس کا کوئی اکاؤنٹ نہیں، یا اس میں ایسا کچھ نہیں جسے آپ درست کر سکیں۔
put-right = درست کریں

locked-lede = لوگ انہیں صرف درخواست کر کے بدل سکتے ہیں۔ کسی کا قفل کھولیں تو وہ اسے دوبارہ خود بدل سکیں گے۔
locked-none = کچھ مقفل نہیں ہے۔
locked-none-note = جس کا قفل آپ کھول سکتے ہیں، وہ مقفل ہونے پر یہاں نظر آئے گا۔
unlock-title = اس معلومات کا قفل کھولیں؟
unlock-note = وہ اسے دوبارہ خود بدل سکیں گے، اور انہیں ای میل سے بتا دیا جائے گا۔
unlocked-already = اس کا قفل پہلے ہی کھلا تھا۔
locked-again = یہ ابھی مقفل ہے: یہ صفحہ کھلنے کے بعد اس کا قفل کھولا گیا اور پھر لگا دیا گیا۔ پھر بھی قفل کھولنے کے لیے دوبارہ ”{ $action }“ منتخب کریں۔
