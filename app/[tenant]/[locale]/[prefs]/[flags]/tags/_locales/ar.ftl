# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = في العضوية منذ { $month }
scan-this = امسح الرمز أو انتقل إلى

## Whom to make them for

lede = للأعضاء، على بطاقات أو على ورق. الرمز على ظهر البطاقة يقود إلى صفحة صاحبها.
whose = بطاقات مَن؟
look-for = جزء من الاسم
find = البحث عن أشخاص
wanting = من ليست لديهم بطاقة، أو بطاقتهم قديمة
found = { $count ->
    [zero] عدد الأشخاص: { $count }
    [one] عدد الأشخاص: { $count }
    [two] عدد الأشخاص: { $count }
    [few] عدد الأشخاص: { $count }
    [many] عدد الأشخاص: { $count }
   *[other] عدد الأشخاص: { $count }
}
found-so-far = { $count ->
    [zero] عدد الأشخاص حتى الآن: { $count }
    [one] عدد الأشخاص حتى الآن: { $count }
    [two] عدد الأشخاص حتى الآن: { $count }
    [few] عدد الأشخاص حتى الآن: { $count }
    [many] عدد الأشخاص حتى الآن: { $count }
   *[other] عدد الأشخاص حتى الآن: { $count }
}
found-none-yet = لم يُعثر على أحد حتى الآن، لكن البحث لم يشمل الجميع بعد.
wanting-none = لا يحتاج أحد إلى بطاقة اسم جديدة الآن.
found-none = لم يُعثر على أحد بهذا الاسم.
members-unknown = لا تظهر أي أسماء، لأننا لم نتمكن من معرفة الأعضاء. يرجى المحاولة بعد قليل.
not-here = هل ينقص أحد؟ بطاقة الاسم للأعضاء ذوي العضوية السليمة الذين لديهم اسم مستخدم.
comma = { "، " }
unnamed = { $count ->
    [zero] أشخاص لا تظهر أسماؤهم: { $count }
    [one] أشخاص لا تظهر أسماؤهم: { $count }
    [two] أشخاص لا تظهر أسماؤهم: { $count }
    [few] أشخاص لا تظهر أسماؤهم: { $count }
    [many] أشخاص لا تظهر أسماؤهم: { $count }
   *[other] أشخاص لا تظهر أسماؤهم: { $count }
}
name-checked = تمت مراجعة الاسم
name-unchecked = لم تتم مراجعة الاسم
name-locked = مقفل
tag-made = بطاقة بتاريخ { DATETIME($made, dateStyle: "medium") }
tag-outdated = البطاقة قديمة
color-blue = بطاقة زرقاء
color-green = بطاقة خضراء
color-yellow = بطاقة صفراء
color-orange = بطاقة برتقالية
color-red = بطاقة حمراء
color-purple = بطاقة بنفسجية
unchecked-note = يمكن إعداد بطاقة باسم لم يراجعه أحد. يرجى التأكد من أن الناس يعرفون الشخص بهذا الاسم.
show-more = عرض المزيد
picked = تم اختيار: { $count }
clear-picks = إزالة الكل
at-most = يمكن إعداد بطاقات لعدد { $most } من الأشخاص في المرة الواحدة.
pick-somebody = يرجى اختيار شخص أولًا.

## Where there is nothing to show

unknown-title = لا يمكن إعداد بطاقات الأسماء الآن.
unknown-note = لم نتمكن من معرفة ما إذا كان يحق لك إعدادها هنا. يرجى المحاولة بعد قليل.
unknown-members = لم نتمكن من معرفة الأعضاء. يرجى المحاولة بعد قليل.
unknown-color = لم نتمكن من معرفة لون بطاقات الأسماء هنا. يرجى المحاولة بعد قليل.
not-yours = هذا من مهام شخص آخر هنا.
unproven = يمكنك إعداد بطاقات الأسماء هنا بعد التحقق من عنوان بريدك الإلكتروني.
none-such = لا توجد بطاقات كهذه.

## What they are printed on

cards-or-paper = بطاقات أو ورق
on-what = على ماذا تُطبع؟
on-tray = بطاقات، في صينية الطابعة
on-tray-note = ملف PDF فيه كل بطاقة في مكانها من الصينية.
on-pictures = بطاقات، بطريقة أخرى
on-pictures-note = صورة لكل وجه، لقالب أو لبرنامج آخر.
on-fold = ورق، للطي
on-fold-note = الوجهان متجاوران، للقص.
on-sheets = ورق، مطبوع على الوجهين
on-sheets-note = الوجوه الأمامية في صفحة، والخلفية في الصفحة التالية.
tray = الصينية
tray-without-m = { $tray }، دون «Disc Tray M»
tray-second = { $tray }، التوزيع الثاني
tray-own = صينية خاصة بنا
tray-unmeasured = يرجى إدخال قياسات هذه الصينية أولًا.
set-up-tray = إعداد هذه الصينية
size = الحجم
size-card = بطاقة، 86 × 54 مم
size-neck = تُعلَّق حول العنق، 86 × 120 مم
say-since = ذكر تاريخ بدء العضوية
make-tags = إعداد البطاقات
making = جارٍ الإعداد…
no-tag-made = لم يتم إعداد أي بطاقة.
not-possible = لا يمكن أن تكون لهؤلاء بطاقة الآن:
changed-since = لهؤلاء الآن اسم آخر أو اسم مستخدم آخر:
leave-out = استبعادهم

## Tags that were made

made-before = أُعدّت سابقًا
made-on = تاريخ الإعداد: { DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = إعداد { $name }، { DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = جارٍ الرسم…
not-drawn = تعذّر إنشاء الملف.
step-open = نزّل ملف PDF وافتحه في برنامج لملفات PDF. لا تطبعه من المتصفح، فقد يغيّر حجمه.
setting-paper = حجم الورق
setting-feed = مصدر الورق
setting-kind = نوع الورق
setting-under = { $kind }، ضمن «{ $menu }»
setting-scale = المقياس
setting-pages = الصفحات
one-by-one = واحدة في كل مرة
setting-borderless = بلا حدود
off = إيقاف
canon-hint = هذا الورق غير معروض؟ قد يكون السبب اتصال الطابعة عبر Wi-Fi. وصّلها بكابل.
step-output-tray = ادفع درج خروج الورق في الطابعة إلى الداخل.
step-door-closed = اترك باب الصينية مغلقًا.
step-open-slot = افتح فتحة الصينية.
step-wait = انتظر حتى يتوقف رأس الطباعة عن الحركة.
step-wait-long = انتظر حتى يتوقف رأس الطباعة عن الحركة تمامًا. قد يستغرق ذلك نصف دقيقة، وإدخال الصينية أثناء حركته قد يكسره.
step-insert = أدخل الصينية إلى آخر ما تصل إليه دون ضغط.
step-insert-straight = أدخل الصينية مستقيمة، مع محاذاة السهمين على الجانبين.
step-when-asked = عندما تطلب الطابعة الصينية، أدخلها.
step-when-screen-asks = عندما تطلب شاشة الطابعة الصينية، أدخلها إلى آخر ما تصل إليه دون ضغط. ثم اختر «OK» على الشاشة.
step-yellow-light = عندما يومض الضوء الأصفر، اضغط الزر الكبير أسفل زر التشغيل.

## Printing from a page

open-print-page = فتح صفحة الطباعة
print-now = طباعة
print-by-menu = لطباعة هذه الصفحة، اختر «طباعة» من قائمة المتصفح.
print-tray = ملف PDF أدق: قد يغيّر المتصفح الحجم أو يختار ورقًا آخر. عند طباعة هذه الصفحة، اختر 100%، دون هوامش، وورقًا بقياس { $width } × { $height }.
print-signed-out = يرجى تسجيل الدخول هنا أولًا، ثم فتح هذه الصفحة من جديد.
print-without = دون JavaScript، توجد صفحة للطباعة.
