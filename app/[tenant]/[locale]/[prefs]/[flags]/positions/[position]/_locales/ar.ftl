# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = أنت

## The page of one position

trail = موضع هذه الصفحة
trail-more = مستويات أخرى
holders = من يشغله
elected-elsewhere = هذا منصب منتخب، لذا يتغير في اجتماع وليس هنا.
gone = لم يعد هذا المنصب في وثائق مؤسستك.
gone-end = إذا كان أحد ما زال يشغله، فيمكنك إنهاء ذلك هنا.
not-yours = يتولى شخص آخر تدوين من يشغل هذا المنصب.
at-meeting = { $meeting }، { DATETIME($on, dateStyle: "long") }.
minutes = قراءة المحضر
decided-since = انتُخب شخص لهذا المنصب أيضًا: { $meeting }، { DATETIME($on, dateStyle: "long") }.
end = إنهاء…
waits = يُسند المنصب إلى صاحب هذا العنوان عند إنشاء حسابه به.
stop-waiting = سحب المنصب…

## Giving it to somebody

give = إسناد هذا المنصب
give-more = إسناده إلى شخص آخر
seats-taken = { $seats ->
    [zero] كل المقاعد مشغولة (عددها { $seats })، لذا يحل من تختاره محل أحد شاغليها الآن.
    [one] كل المقاعد مشغولة (عددها { $seats })، لذا يحل من تختاره محل أحد شاغليها الآن.
    [two] كل المقاعد مشغولة (عددها { $seats })، لذا يحل من تختاره محل أحد شاغليها الآن.
    [few] كل المقاعد مشغولة (عددها { $seats })، لذا يحل من تختاره محل أحد شاغليها الآن.
    [many] كل المقاعد مشغولة (عددها { $seats })، لذا يحل من تختاره محل أحد شاغليها الآن.
   *[other] كل المقاعد مشغولة (عددها { $seats })، لذا يحل من تختاره محل أحد شاغليها الآن.
}
member = عضو
member-note = جزء من الاسم الذي يُعرف به الشخص، أو اسم المستخدم.
find = البحث عن أعضاء
find-again = البحث عن شخص آخر
found = { $count ->
    [zero] عدد الأشخاص: { $count }
    [one] عدد الأشخاص: { $count }
    [two] عدد الأشخاص: { $count }
    [few] عدد الأشخاص: { $count }
    [many] عدد الأشخاص: { $count }
   *[other] عدد الأشخاص: { $count }
}
found-more = هناك المزيد. يمكنك كتابة جزء أطول من الاسم للعثور عليهم.
found-none = لم يُعثر على أحد بهذا الاسم. لا يُسند المنصب إلا إلى عضو ذي عضوية سليمة.
choose = اختيار
give-to = { $position }: { $person }
place = من يشغله الآن
in-place = بدلًا من { $person }، بعد انتهاء الولاية
in-place-to-come = بدلًا من { $person }، قبل بدء الولاية
as-well = إلى جانب { $person }
as-well-all = إلى جانب كل من يشغله الآن
first-day = اليوم الأول
first-day-note = يُترك فارغًا إذا كان اليوم.
first-day-note-place = عند الحلول محل شخص، يبقى المنصب له حتى ذلك اليوم.
term-ends = نهاية الولاية
term-ends-note = يُترك فارغًا إذا لم يكن هناك يوم محدد. ويستمر المنصب بعد ذلك اليوم إلى أن يُنهى هنا.
term-said = { $years ->
    [zero] المدة بالسنوات بحسب وثائقكم: { $years }
    [one] المدة بالسنوات بحسب وثائقكم: { $years }
    [two] المدة بالسنوات بحسب وثائقكم: { $years }
    [few] المدة بالسنوات بحسب وثائقكم: { $years }
    [many] المدة بالسنوات بحسب وثائقكم: { $years }
   *[other] المدة بالسنوات بحسب وثائقكم: { $years }
}
give-now = إسناد المنصب

## The question before something ends

end-trail = إنهاء
end-title = هل ترك { $person } هذا المنصب: { $position }؟
end-lede = ينتهي اليوم. ويبقى مدوّنًا من شغل المنصب وحتى متى.
end-own = هذا منصبك أنت. قد لا يمكنك بعد ذلك تدوين من يشغل أي منصب.
end-how = كيف انتهى؟
end-term-over = انتهت الولاية
end-resigned = بالاستقالة
end-removed = بالإقالة
keep = الرجوع دون إنهاء
stop-title = { $position }: هل تريد سحب المنصب من { $email }؟
stop-lede = لن يُسند المنصب إلى من ينشئ حسابًا بهذا العنوان.
stop-now = سحب المنصب
stop-keep = الرجوع دون سحب المنصب
withdraw-title = { $position }: هل تريد سحب المنصب من { $person }؟
withdraw-lede = كان من المقرر أن تبدأ الولاية في { DATETIME($from, dateStyle: "long") }، ولن تبدأ. ويبقى مدوّنًا أن المنصب أُسند.

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = السجل
history-none = لم يُدوَّن شيء بعد.
was-elected = انتخاب { $person }
was-filled = إسناد المنصب في اجتماع إلى { $person }
was-given = إسناد المنصب إلى { $person }
was-founding = كان المنصب عند بدء هذا السجل لدى { $person }
was-over = انتهاء ولاية { $person }
was-resigned = استقالة { $person }
was-removed = إقالة { $person }
was-never = لم تبدأ ولاية { $person }
taken-back = لم يحدث هذا: تم تصحيح المحضر.
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = منذ ما قبل بدء هذا السجل
written-by = دوّنه { $name }، { DATETIME($at, dateStyle: "medium") }
written = تاريخ التدوين: { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = تم إسناد المنصب.
told-given-later = تم التدوين. يبدأ شغل المنصب من اليوم الأول.
told-handed = تم تسليم المنصب، والولايتان مدوّنتان.
told-handed-later = تم التدوين. يُسلَّم المنصب في ذلك اليوم الأول، ولا يتغير شيء قبله.
told-ended = انتهى المنصب، وتم تدوين ذلك.
told-withdrawn = تم سحب المنصب، ولن تبدأ الولاية.
told-stopped = تم سحب المنصب. لم يعد إنشاء حساب بذلك العنوان يسنده إلى أحد.
nothing-changed = لم يتغير شيء.
why-changed = غيّر شخص آخر هذا بينما كانت الصفحة مفتوحة لديك. وهذا هو الوضع الآن.
why-elected = هذا منصب منتخب، لذا يتغير في اجتماع.
why-holds = يشغل هذا الشخص المنصب بالفعل. لولاية جديدة، يُسند إليه بدلًا من ولايته الحالية.
why-seats = كل المقاعد مشغولة في ذلك اليوم.
why-not-member = لا يُسند المنصب إلا إلى عضو ذي عضوية سليمة، وهذا الشخص ليس كذلك الآن.
why-not-themselves = لا يمكنك إسناد هذا المنصب إلى نفسك: من يشغله يدير هذه القائمة من ذلك الحين. يُرجى اختيار عضو آخر.
why-over = كان قد انتهى بالفعل.
why-last = لن يتمكن أحد بعد ذلك من تدوين من يشغل أي منصب. يجب أولًا إسناد منصب يتيح ذلك إلى شخص آخر.
why-until = نهاية الولاية تسبق اليوم الأول.
why-before = اليوم الأول يسبق اليوم الأول لمن يشغل المنصب حتى ذلك الحين.
why-too-long = اسم المنصب طويل جدًا. الحد الأقصى لعدد الحروف: { $most }.
why-another = هناك منصب آخر بهذا الاسم.
why-several = هناك أكثر من منصب بهذا الاسم. يُرجى اختياره من قائمة المناصب.
all-positions = كل المناصب
why-missing = بقي شيء فارغًا، أو ليس تاريخًا. يرجى المحاولة مرة أخرى.
why-refused = يتولى شخص آخر تدوين هذا.
why-documents = لم تصل وثائق مؤسستك بعد من الخدمة التي تحتفظ بها. يرجى المحاولة بعد قليل.
why-signed-out = كان قد تم تسجيل خروجك. يرجى تسجيل الدخول ثم المحاولة مرة أخرى.
