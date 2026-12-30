# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = من يشغل كل منصب. تعتمد خدمات مؤسستك الأخرى على هذه القائمة.
by-hand = تُدار هذه القائمة يدويًا من هنا.
by-hand-until = بعد إجراء أول انتخاب في Meetings، لا تتغير المناصب المنتخبة إلا هناك.
by-meetings = تتغير المناصب المنتخبة في اجتماع. أما بقية القائمة فتُدار يدويًا من هنا.
meetings-link = الانتقال إلى Meetings
may-until = لا يزال بإمكانك تغيير المناصب حتى { DATETIME($on, dateStyle: "long") }، حين تبدأ ولاية { $person }.
only-give = تترك وثائق مؤسستك هذه القائمة الآن لشخص آخر. ما زالت هناك حاجة إلى شخص لهذا: { $positions }. كانت القائمة لديك حتى الآن، لذا يمكنك إسناد ذلك إلى عضو آخر. لا يمكنك تغيير أي شيء آخر هنا، ولا يستمر ذلك إلا إلى أن يبدأ ذلك الشخص.
usual = لا تذكر وثائق مؤسستك ما هي المناصب الموجودة، لذا هذه هي المناصب المعتادة.
officers = المسؤولون
board = مجلس الإدارة
executive = اللجنة التنفيذية
others = مناصب أخرى
row-give = إسناد هذا المنصب
row-change = تغيير
row-see = عرض

## About one position

vacant = لا أحد يشغل هذا المنصب.
held = { $person }
held-from = { $person }، منذ { DATETIME($from, dateStyle: "medium") }
held-until = { $person }، حتى { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }، منذ { DATETIME($from, dateStyle: "medium") }، حتى { DATETIME($until, dateStyle: "medium") }
held-begins = { $person }، ابتداءً من { DATETIME($from, dateStyle: "medium") }
held-begins-until = { $person }، ابتداءً من { DATETIME($from, dateStyle: "medium") }، حتى { DATETIME($until, dateStyle: "medium") }
from = منذ { DATETIME($from, dateStyle: "long") }
from-until = منذ { DATETIME($from, dateStyle: "long") }، حتى { DATETIME($until, dateStyle: "long") }
until = حتى { DATETIME($until, dateStyle: "long") }
begins = ابتداءً من { DATETIME($from, dateStyle: "long") }
begins-until = ابتداءً من { DATETIME($from, dateStyle: "long") }، حتى { DATETIME($until, dateStyle: "long") }
from-unknown = لا يُعرف منذ متى.
somebody = شخص لا اسم له هنا
waiting-count = { $count ->
    [zero] أشخاص لم ينشئوا حساباتهم بعد: { $count }
    [one] أشخاص لم ينشئوا حساباتهم بعد: { $count }
    [two] أشخاص لم ينشئوا حساباتهم بعد: { $count }
    [few] أشخاص لم ينشئوا حساباتهم بعد: { $count }
    [many] أشخاص لم ينشئوا حساباتهم بعد: { $count }
   *[other] أشخاص لم ينشئوا حساباتهم بعد: { $count }
}
elected = بالانتخاب
gone = لم يعد في وثائق مؤسستك
term = { $years ->
    [zero] مدة الولاية بالسنوات: { $years }
    [one] مدة الولاية بالسنوات: { $years }
    [two] مدة الولاية بالسنوات: { $years }
    [few] مدة الولاية بالسنوات: { $years }
    [many] مدة الولاية بالسنوات: { $years }
   *[other] مدة الولاية بالسنوات: { $years }
}
seats = { $seats ->
    [zero] عدد المقاعد: { $seats }
    [one] عدد المقاعد: { $seats }
    [two] عدد المقاعد: { $seats }
    [few] عدد المقاعد: { $seats }
    [many] عدد المقاعد: { $seats }
   *[other] عدد المقاعد: { $seats }
}

## One that is not listed

another = منصب آخر
another-note = لمنصب ليس في القائمة. يمكن أن يكون لدى المؤسسة أي منصب تريده، مثل أمين مخزن الأدوات.
another-name = اسم المنصب
another-open = متابعة

## Nothing to see

not-yours-title = يتولى شخص آخر تدوين المناصب
not-yours-note = مناصبك أنت موجودة ضمن بياناتك. وتحدد وثائق مؤسستك من يحق له تدوين المناصب.
prove-first = لا يمكنك الاطلاع على من يشغل المناصب أو تغيير ذلك قبل تأكيد عنوان بريدك الإلكتروني. وبعد التأكيد يتبيّن ما إذا كان يحق لك ذلك.
none-such = لا يوجد منصب كهذا.
unknown-title = لم نتمكن من معرفة ما يحق لك تغييره
unknown-note = لم تستجب خدمة لازمة لذلك. يرجى المحاولة بعد قليل.
