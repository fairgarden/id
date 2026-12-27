## Their details

shown-preferred = سيرى الآخرون «{ $name }»، وليس اسمك القانوني.
shown-legal = سيرى الآخرون اسمك القانوني.
shown-when = ترى كل خدمة التغيير عند تسجيل دخولك إليها في المرة القادمة.
language-note = نراسلك بهذه اللغة، ويمكن للخدمات التي اخترت مشاركة ملفك الشخصي معها أن تخاطبك بها.
mailing-address = العنوان البريدي
residential-address = عنوان السكن
same-as-mailing = نفس عنواني البريدي
save-details = حفظ البيانات
check-this = يرجى مراجعة هذه المعلومة.
saved = تم الحفظ.
locked-meanwhile = قفل أحد المراجعين هنا البيان الذي غيّرته، لذلك لم يُحفظ شيء. يرجى اختيار «{ $action }» بجانبه: ما كتبته موجود هناك. ثم يمكن حفظ الباقي.
changed-meanwhile = تغيّر حسابك بعد فتح هذه الصفحة، لذلك لم يُحفظ شيء. يظهر الآن كما هو، مع ما كتبته. يرجى الاطلاع عليه ثم الحفظ من جديد.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = لا يوجد ما يمكن التحقق منه بعد
standing-waiting = بانتظار المراجعة
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = مقفل. التغيير بانتظار القبول.
standing-unsaved = لن يبقى متحققًا منه بعد الحفظ.
# Buttons.
ask-check = طلب التحقق
ask-change = طلب تغيير
see-change = عرض التغيير
cancel-request = إلغاء الطلب
see-why = عرض السبب
send-request = إرسال الطلب
# Before they ask: who will see what.
ask-note = { $which ->
    [none] سيرى من يراجع البيانات هنا هذا البيان وحده كما هو محفوظ.
    [legal] سيرى من يراجع البيانات هنا هذا البيان وحده كما هو محفوظ، واسمك القانوني «{ $name }»، لعدم وجود اسم مفضّل لديك.
   *[preferred] سيرى من يراجع البيانات هنا هذا البيان وحده كما هو محفوظ، والاسم الذي تستخدمه، «{ $name }».
} ولن يرى شيئًا آخر عنك. { $how ->
    [letter] وقد تصلك رسالة بالبريد.
   *[show] وقد يُطلب منك إظهار شيء ما.
}
ask-note-preferred = سيرى من يراجع البيانات هنا هذا الاسم، ويحدد إن كان الناس يعرفونك به.
change-note = هذا البيان مقفل ليبقى كما تمت مراجعته. تستمر الخدمات في تلقي ما هو موجود الآن حتى يقبل أحد المراجعين هنا التغيير الذي طلبته. ويمكنك التوقف عن مشاركته في أي وقت.
change-seen = { $which ->
    [none] سيرى من يراجع البيانات هنا ما هو موجود الآن وما تطلبه.
    [legal] سيرى من يراجع البيانات هنا ما هو موجود الآن وما تطلبه، واسمك القانوني «{ $name }»، لعدم وجود اسم مفضّل لديك.
   *[preferred] سيرى من يراجع البيانات هنا ما هو موجود الآن وما تطلبه، والاسم الذي تستخدمه، «{ $name }».
}
change-empty = يمكنك ترك الحقل فارغًا لطلب إزالته.
request-sent = تم إرسال الطلب.
request-canceled = تم إلغاء الطلب.
ask-stale = تغيّر هذا بعد فتح الصفحة. يظهر الآن كما هو، مع ما كتبته. يرجى الاطلاع عليه ثم إرساله من جديد.
ask-unlocked = القفل مفتوح الآن، لذا يمكنك إجراء التغيير بنفسك. يرجى إغلاق هذه النافذة: ما كتبته موجود في الصفحة وجاهز للحفظ.

## What others did to their details

done-lede = ما فعله من يراجعون البيانات هنا ببياناتك. لا أحد غيرك يرى هذه القائمة.
done-none = لم يُجرَ أي شيء على بياناتك بعد.
done-none-note = للتحقق من أحد بياناتك، يمكنك طلب ذلك بجانبه.
done-refused = لم يُقبل التغيير الذي طلبته.

## Passkeys

passkey-name = اسم مفتاح المرور
save-name = حفظ الاسم
rename = تغيير الاسم
remove = إزالة
passkey-unused = تمت الإضافة في { DATETIME($added, dateStyle: "medium") }، ولم يُستخدم بعد
passkey-used = تمت الإضافة في { DATETIME($added, dateStyle: "medium") }، وآخر استخدام في { DATETIME($used, dateStyle: "medium") }
passkey-synced = متزامن بين أجهزتك
passkey-this-device = على هذا الجهاز فقط
passkeys-none = لا توجد مفاتيح مرور بعد.
passkeys-none-note = من دون مفتاح مرور، يكون تسجيل الدخول برمز نرسله إلى بريدك الإلكتروني.
passkeys-unsupported = لا يمكن إنشاء مفاتيح مرور في هذا المتصفح.
passkeys-preview = هذه نسخة معاينة من الموقع. مفتاح المرور الذي يُضاف هنا لا يعمل إلا هنا.
passkeys-elsewhere = أُضيفت في مكان آخر
passkeys-elsewhere-note = لا تعمل هذه المفاتيح إلا في الموقع الذي أُضيفت فيه، وليس هنا. ينبغي إزالة أي مفتاح غير معروف.
remove-passkey-title = إزالة «{ $name }»؟
remove-passkey-note = لن يعود ممكنًا تسجيل الدخول به. قد يبقى ظاهرًا على جهازك، فمن الأفضل حذفه من هناك أيضًا.
remove-passkey = إزالة مفتاح المرور
removing = جارٍ الإزالة…
keep-passkey = الاحتفاظ به

## Connected services

services-declined = { $count ->
    [zero] لا يوجد شيء طلبته الخدمة ورفضت مشاركته.
    [one] رفضت مشاركة شيء واحد طلبته الخدمة.
    [two] رفضت مشاركة شيئين طلبتهما الخدمة.
    [few] رفضت مشاركة { $count } أشياء طلبتها الخدمة.
    [many] رفضت مشاركة { $count } شيئًا طلبته الخدمة.
   *[other] رفضت مشاركة { $count } شيء طلبته الخدمة.
}
remove-access = إلغاء إذن الوصول
remove-access-title = إلغاء إذن { $client } بالوصول؟
remove-access-note = لن تحصل هذه الخدمة على أي بيانات أخرى من حسابك. وعند تسجيل الدخول إليها مرة أخرى، ستطلب الإذن من جديد.
keep-access = الإبقاء على الإذن
services-note = لمشاركة شيء رفضته من قبل، يمكنك إلغاء إذن وصول الخدمة ثم تسجيل الدخول إليها مرة أخرى، أو مشاركته عندما تطلبه الخدمة من جديد. أما ما تعرضه الخدمة للآخرين فيمكن اختياره من الخدمة نفسها.

## What policy decided

decisions-none = لم تطلب أي خدمة شيئًا بعد.
decisions-none-note = القواعد هي التي تحدد ما يمكن أن تحصل عليه كل خدمة.
decisions-note = يتم تسجيل كل قرار وحفظه لأغراض المراجعة.
read-the-policy = قراءة القواعد
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = القواعد، الإصدار { $revision }
