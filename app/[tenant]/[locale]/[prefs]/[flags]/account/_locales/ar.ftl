## Their details

legal-name-verified = تم التحقق من اسمك القانوني. عند تغييره، يلزم التحقق منه من جديد.
shown-preferred = سيرى الآخرون «{ $name }»، وليس اسمك القانوني.
shown-legal = سيرى الآخرون اسمك القانوني.
shown-when = ترى كل خدمة التغيير عند تسجيل دخولك إليها في المرة القادمة.
language-note = نراسلك بهذه اللغة، ويمكن للخدمات التي اخترت مشاركة ملفك الشخصي معها أن تخاطبك بها.
mailing-address = العنوان البريدي
residential-address = عنوان السكن
same-as-mailing = نفس عنواني البريدي
address-verified = تم التحقق من هذا العنوان. عند تغييره، يلزم التحقق منه من جديد.
street-address = رقم المبنى واسم الشارع
locality = المدينة أو البلدة
region = الولاية أو المنطقة
postal-code = الرمز البريدي
country = البلد
save-details = حفظ البيانات
check-this = يرجى مراجعة هذه المعلومة.
saved = تم الحفظ.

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
