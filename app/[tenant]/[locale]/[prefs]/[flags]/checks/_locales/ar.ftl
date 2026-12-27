# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = ما طُلبت مراجعته، والأقدم أولًا. يظهر محتوى البيان بعد فتحه.
queue-none = لا يوجد شيء بانتظار المراجعة.
queue-none-note = تظهر الطلبات الجديدة هنا.
# Variables:
#   $at (Date) - When they asked.
asked-at = تاريخ الطلب: { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = تغيير بيان مقفل
# In place of the name of somebody who has given none.
nameless = شخص بلا اسم
unknown-title = لا يمكن التحقق من ذلك الآن.
unknown-note = لم نتمكن من معرفة ما إذا كان يحق لك مراجعة البيانات هنا. يرجى المحاولة بعد قليل.
not-yours = هذا من مهام شخص آخر هنا.
gone = لا يوجد ما تمكن مراجعته هنا. ربما تم إلغاء الطلب.
show-more = عرض المزيد (المتبقي: { $count })

## One detail

request-title = مراجعة بيان
answer = ما نتيجة المراجعة؟
answer-right = البيان صحيح
# Of a change that somebody asks for.
answer-accept = التغيير صحيح
answer-wrong = البيان غير صحيح، وأعرف الصحيح
answer-none = لم أتمكن من مراجعته
# Of a preferred name, which only the person themselves chooses.
answer-known = يعرف الناس هذا الشخص بهذا الاسم
answer-other = يحتاج هذا الشخص إلى اسم آخر
how = كيف تمت المراجعة؟
how-letter = وصلته رسالة بالبريد وذكر كلمة وردت فيها
how-official-mail = وصله شيء رسمي على هذا العنوان
how-document = رخصة قيادة أو إثبات هوية آخر
how-document-address = رخصة قيادة أو إثبات هوية آخر عليه هذا العنوان
how-voided-check = شيك ملغى
how-payment = الاسم على دفعة مالية أرسلها
how-in-use = يناديه الناس هنا بهذا الاسم
how-in-person = أخبرني بذلك شخصيًا
how-other = بطريقة أخرى
how-other-said = بأي طريقة؟
how-other-note = ببضع كلمات، دون ذكر ما في الوثيقة أو رقمها. سيقرأها صاحب البيان في حسابه.
how-other-missing = يرجى كتابة طريقة المراجعة.
correction-same = هذا هو الموجود أصلًا. إذا كان صحيحًا، يرجى اختيار «{ $answer }».
correction-asked = هذا هو المطلوب في الطلب. إذا كان صحيحًا، يرجى اختيار «{ $answer }».
correction-kept = هذا هو الموجود أصلًا. لإبقائه كما هو، يرجى اختيار «{ $answer }» وكتابة السبب.
reason = السبب
reason-note = سيقرأه صاحب البيان في حسابه.
reason-missing = يرجى كتابة السبب.
lock = قفل البيان
lock-note = لن يتمكن صاحب البيان من تغييره بنفسه، بل يطلب التغيير ويقبله شخص آخر.
save-answer = حفظ النتيجة
seen-by = سيظهر لصاحب البيان اسمك، «{ $name }»، بجانب ما قمت به.
told = تم الحفظ. سيتم إبلاغ صاحب البيان بالبريد الإلكتروني.
changed = تغيّر هذا بعد فتحه، لذلك لم يُحفظ شيء. يظهر الآن كما هو. يرجى الاطلاع عليه ثم الإجابة من جديد. ما كتبته لا يزال هنا.
answered-title = تمت الإجابة عن هذا من قبل.
answered-note = لم يُحفظ ما أدخلته هنا.
came-accepted = تم قبول التغيير.
came-refused = لم يُقبل التغيير.
came-nothing = لم تتسنَّ مراجعته.
were-told = تم إبلاغ صاحب البيان بالبريد الإلكتروني. ويمكنه في حسابه قراءة هذا ومعرفة من قام به.
# Buttons.
lock-now = قفل
unlock-now = فتح القفل
make-tag = إعداد بطاقة الاسم
too-many-picked = تم اختيار { $count } بالفعل. اطبع بطاقاتهم أولًا، ثم أعدّ هذه.

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = يتكوّن من هذا الاسم «{ $username }»، وهو مأخوذ.
username-none-made = لا يمكن تكوين اسم مستخدم من هذا الاسم.
answer-username = هل يوجد اسم يمكن إعطاؤه لهذا الشخص؟
answer-given = يمكنه الحصول على هذا
given-username = اسم المستخدم
given-note = يرجى إبقاؤه قريبًا من اسم الشخص. حروف وواصلات فقط، دون أرقام.
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = سيصبح «{ $username }».
given-missing = يرجى كتابته بحروف أبجدية واحدة وواصلات، دون أرقام.
given-taken = «{ $username }» مأخوذ. يرجى تجربة اسم آخر.
given-unavailable = لا يمكن إعطاء أي شخص اسم مستخدم الآن. يرجى المحاولة بعد قليل.

## Putting something right with nobody having asked

person-lede = لمن لا يستخدمون الحاسوب. يرجى إدخال عنوان البريد الإلكتروني كاملًا.
open-record = فتح السجل
person-none = لا يوجد حساب بهذا العنوان، أو لا يوجد فيه ما يمكنك تصحيحه.
put-right = تصحيح

locked-lede = لا يغيّر الناس هذه البيانات إلا بطلب. عند فتح قفل أحدها، يستطيع صاحبه تغييره بنفسه من جديد.
locked-none = لا يوجد شيء مقفل.
locked-none-note = يظهر هنا ما يحق لك فتح قفله بعد قفله.
unlock-title = هل تريد فتح قفل هذا البيان؟
unlock-note = سيتمكن صاحب البيان من تغييره بنفسه من جديد، وسيتم إبلاغه بالبريد الإلكتروني.
unlocked-already = كان القفل مفتوحًا من قبل.
locked-again = لا يزال هذا مقفلًا: فُتح قفله ثم أُعيد بعد فتح هذه الصفحة. لفتح القفل رغم ذلك، يرجى اختيار «{ $action }» من جديد.
