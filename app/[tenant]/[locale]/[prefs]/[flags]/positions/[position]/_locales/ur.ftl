# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = آپ

## The page of one position

trail = یہ صفحہ کہاں ہے
trail-more = مزید درجے
holders = یہ کس کے پاس ہے
elected-elsewhere = یہ منتخب عہدہ ہے، اس لیے یہ اجلاس میں بدلتا ہے، یہاں نہیں۔
gone = آپ کی تنظیم کی دستاویزات میں اب یہ عہدہ نہیں ہے۔
gone-end = اگر یہ اب بھی کسی کے پاس ہے تو آپ اسے یہاں ختم کر سکتے ہیں۔
not-yours = یہ عہدہ کس کے پاس ہے، یہ کوئی اور لکھتا ہے۔
at-meeting = { $meeting }، { DATETIME($on, dateStyle: "long") }۔
minutes = روداد پڑھیں
decided-since = اس عہدے کے لیے کسی کا انتخاب بھی ہوا: { $meeting }، { DATETIME($on, dateStyle: "long") }۔
end = ختم کریں…
waits = اس پتے سے سائن اپ کرنے پر یہ عہدہ مل جائے گا۔
stop-waiting = واپس لیں…

## Giving it to somebody

give = یہ عہدہ دیں
give-more = کسی اور کو دیں
seats-taken = { $seats ->
    [one] نشست ایک ہی ہے، اس لیے جسے آپ یہ دیں گے وہ اُس کی جگہ لے گا جس کے پاس یہ ابھی ہے۔
   *[other] تمام { $seats } نشستیں بھری ہوئی ہیں، اس لیے جسے آپ یہ دیں گے وہ اُن میں سے کسی کی جگہ لے گا جن کے پاس یہ ابھی ہے۔
}
member = ممبر
member-note = جس نام سے لوگ انہیں جانتے ہیں اس کا کچھ حصہ، یا ان کا یوزر نیم۔
find = ممبر تلاش کریں
find-again = کسی اور کو تلاش کریں
found = { $count ->
    [one] { $count } شخص ملا
   *[other] { $count } لوگ ملے
}
found-more = اور بھی ہیں۔ انہیں تلاش کرنے کے لیے نام کا زیادہ حصہ لکھیں۔
found-none = اس نام کا کوئی نہیں ملا۔ عہدہ صرف درست رکنیت والے ممبر کو دیا جا سکتا ہے۔
choose = چنیں
give-to = { $position }: { $person }
place = یہ ابھی کس کے پاس ہے
in-place = { $person } کی جگہ، جن کی مدت ختم ہو چکی
in-place-to-come = { $person } کی جگہ، جن کی مدت ابھی شروع نہیں ہوئی
as-well = { $person } کے ساتھ
as-well-all = ان سب کے ساتھ جن کے پاس یہ ابھی ہے
first-day = پہلا دن
first-day-note = آج کے لیے خالی چھوڑ دیں۔
first-day-note-place = اگر کسی کی جگہ لی جائے تو تب تک عہدہ اُسی کے پاس رہتا ہے۔
term-ends = مدت کا آخری دن
term-ends-note = اگر کوئی دن مقرر نہیں تو خالی چھوڑ دیں۔ اس دن کے بعد بھی عہدہ جاری رہتا ہے، جب تک اسے یہاں ختم نہ کیا جائے۔
term-said = { $years ->
    [one] آپ کی دستاویزات میں ایک سال لکھا ہے۔
   *[other] آپ کی دستاویزات میں { $years } سال لکھے ہیں۔
}
give-now = عہدہ دیں

## The question before something ends

end-trail = خاتمہ
end-title = کیا یہ عہدہ اب { $person } کے پاس نہیں رہا: { $position }؟
end-lede = یہ آج ختم ہو جائے گا۔ یہ لکھا رہے گا کہ عہدہ ان کے پاس تھا اور کب تک۔
end-own = یہ آپ کا اپنا عہدہ ہے۔ اس کے بعد شاید آپ یہ نہ لکھ سکیں کہ کون سا عہدہ کس کے پاس ہے۔
end-how = یہ کیسے ختم ہوا؟
end-term-over = مدت ختم ہو گئی
end-resigned = استعفے سے
end-removed = برطرفی سے
keep = ختم کیے بغیر واپس جائیں
stop-title = { $position }: کیا یہ عہدہ { $email } سے واپس لینا ہے؟
stop-lede = اس پتے سے سائن اپ کرنے پر یہ عہدہ نہیں ملے گا۔
stop-now = واپس لیں
stop-keep = واپس لیے بغیر واپس جائیں
withdraw-title = { $position }: کیا یہ عہدہ { $person } سے واپس لینا ہے؟
withdraw-lede = یہ عہدہ { DATETIME($from, dateStyle: "long") } سے ان کے پاس ہونا تھا، اور اب کبھی نہیں ہوگا۔ یہ لکھا رہے گا کہ عہدہ انہیں دیا گیا تھا۔

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = تاریخ
history-none = ابھی کچھ نہیں لکھا گیا۔
was-elected = { $person } کا انتخاب ہوا
was-filled = اجلاس نے یہ عہدہ { $person } کو دیا
was-given = یہ عہدہ { $person } کو دیا گیا
was-founding = یہ ریکارڈ شروع ہوتے وقت عہدہ { $person } کے پاس تھا
was-over = { $person } کی مدت ختم ہوئی
was-resigned = { $person } کا استعفیٰ
was-removed = { $person } کی برطرفی
was-never = { $person } کی مدت کبھی شروع نہیں ہوئی
taken-back = ایسا کبھی نہیں ہوا: روداد درست کر دی گئی۔
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = یہ ریکارڈ شروع ہونے سے پہلے سے
written-by = { $name } نے لکھا، { DATETIME($at, dateStyle: "medium") }
written = { DATETIME($at, dateStyle: "medium") } کو لکھا گیا

## What became of it

told-given = عہدہ دے دیا گیا۔
told-given-later = یہ لکھ لیا گیا۔ عہدہ پہلے دن سے ان کے پاس ہوگا۔
told-handed = عہدہ سونپ دیا گیا، اور دونوں مدتیں لکھی ہوئی ہیں۔
told-handed-later = یہ لکھ لیا گیا۔ عہدہ اُسی پہلے دن سونپا جائے گا، اور تب تک کچھ نہیں بدلے گا۔
told-ended = یہ ختم ہو گیا، اور یہ لکھا ہوا ہے۔
told-withdrawn = یہ واپس لے لیا گیا۔ ان کی مدت شروع نہیں ہوگی۔
told-stopped = یہ واپس لے لیا گیا۔ اس پتے سے سائن اپ کرنے پر اب یہ کسی کو نہیں ملے گا۔
nothing-changed = کچھ نہیں بدلا۔
why-changed = جب یہ صفحہ آپ کے پاس کھلا تھا، کسی اور نے اسے بدل دیا۔ اب صورتِ حال یہ ہے۔
why-elected = یہ منتخب عہدہ ہے، اس لیے یہ اجلاس میں بدلتا ہے۔
why-holds = یہ عہدہ ان کے پاس پہلے سے ہے۔ نئی مدت کے لیے اسے موجودہ مدت کی جگہ دیں۔
why-seats = اس دن تمام نشستیں بھری ہوئی ہیں۔
why-not-member = عہدہ صرف درست رکنیت والے ممبر کو دیا جا سکتا ہے، اور یہ ابھی ایسے ممبر نہیں۔
why-not-themselves = آپ یہ عہدہ خود کو نہیں دے سکتے: جس کے پاس یہ ہو، اس کے بعد یہ فہرست وہی رکھتا ہے۔ کوئی اور ممبر منتخب کریں۔
why-over = یہ پہلے ہی ختم ہو چکا تھا۔
why-last = اس کے بعد کوئی یہ نہیں لکھ سکے گا کہ کون سا عہدہ کس کے پاس ہے۔ پہلے کسی اور کو ایسا عہدہ دیں جس سے وہ یہ کر سکے۔
why-until = مدت کا آخری دن پہلے دن سے پہلے ہے۔
why-before = پہلا دن اُس شخص کے پہلے دن سے پہلے ہے جس کے پاس تب تک یہ عہدہ ہے۔
why-too-long = عہدے کا نام بہت لمبا ہے۔ اس میں زیادہ سے زیادہ { $most } حروف ہو سکتے ہیں۔
why-another = ایک اور عہدے کا نام پہلے سے یہی ہے۔
why-several = ایک سے زیادہ عہدوں کا یہی نام ہے۔ اسے عہدوں کی فہرست سے منتخب کریں۔
all-positions = تمام عہدے
why-missing = کچھ خالی رہ گیا، یا وہ تاریخ نہیں۔ دوبارہ کوشش کریں۔
why-refused = یہ کوئی اور لکھتا ہے۔
why-documents = آپ کی تنظیم کی دستاویزات ابھی اس سروس سے نہیں آئیں جو انہیں رکھتی ہے۔ کچھ دیر بعد دوبارہ کوشش کریں۔
why-signed-out = آپ کا سائن آؤٹ ہو چکا تھا۔ سائن ان کریں، پھر دوبارہ کوشش کریں۔
