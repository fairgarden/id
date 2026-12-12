your-account = حسابك

## Until they prove their email address

status-warning = تنبيه
verify-title = يرجى تأكيد عنوان بريدك الإلكتروني.
verify-note = يرجى فتح الرابط الذي أرسلناه إلى { $email }. إلى أن يتم التأكيد، لن نعطي عنوان بريدك للخدمات، وقد يطلب منك بعضها تأكيده أولًا.
verify-again = إعادة إرسال الرابط
verify-sent = تم الإرسال إلى { $email }.
verify-failed = تعذّر الإرسال.
verify-change = استخدام بريد إلكتروني آخر
email-address = عنوان البريد الإلكتروني
send-link = إرسال رابط إلى بريدي الإلكتروني

## While they have no passkey

passkey-missing-title = إضافة مفتاح مرور.
passkey-missing-note = يمكنك تسجيل الدخول ببصمة إصبعك أو وجهك أو قفل الشاشة، بدلًا من انتظار رسالة في كل مرة.

## Their details

your-details = بياناتك
name = الاسم
language-note = نراسلك بهذه اللغة، ويمكن للخدمات التي اخترت مشاركة ملفك الشخصي معها أن تخاطبك بها.
phone-number = رقم الهاتف
phone-number-note = مع رمز البلد، مثل { "+1 555 010 0000" }.
mailing-address = العنوان البريدي
residential-address = عنوان السكن
same-as-mailing = نفس عنواني البريدي
street-address = رقم المبنى واسم الشارع
locality = المدينة أو البلدة
region = الولاية أو المنطقة
postal-code = الرمز البريدي
country = البلد
save-details = حفظ البيانات
check-this = يرجى مراجعة هذه المعلومة.
saved = تم الحفظ.

## Passkeys

passkeys = مفاتيح المرور
passkey-name = اسم مفتاح المرور
save-name = حفظ الاسم
rename = تغيير الاسم
remove = إزالة
passkey-unused = تمت الإضافة في { DATETIME($added, dateStyle: "medium") }، ولم يُستخدم بعد
passkey-used = تمت الإضافة في { DATETIME($added, dateStyle: "medium") }، وآخر استخدام في { DATETIME($used, dateStyle: "medium") }
passkey-synced = متزامن بين أجهزتك
passkey-this-device = على هذا الجهاز فقط
passkeys-none = لا توجد مفاتيح مرور بعد. من دون مفتاح مرور، يكون تسجيل الدخول برمز نرسله إلى بريدك الإلكتروني.
passkeys-unsupported = لا يمكن إنشاء مفاتيح مرور في هذا المتصفح.

## Connected services

connected-services = الخدمات المرتبطة بحسابك
services-none = لم يتم تسجيل الدخول إلى أي خدمة بعد.
services-declined = { $count ->
    [zero] لا يوجد شيء طلبته الخدمة ورفضت مشاركته.
    [one] رفضت مشاركة شيء واحد طلبته الخدمة.
    [two] رفضت مشاركة شيئين طلبتهما الخدمة.
    [few] رفضت مشاركة { $count } أشياء طلبتها الخدمة.
    [many] رفضت مشاركة { $count } شيئًا طلبته الخدمة.
   *[other] رفضت مشاركة { $count } شيء طلبته الخدمة.
}
remove-access = إلغاء إذن الوصول
services-note = لمشاركة شيء رفضته من قبل، يمكنك إلغاء إذن وصول الخدمة ثم تسجيل الدخول إليها مرة أخرى، أو مشاركته عندما تطلبه الخدمة من جديد.

## What policy decided

decisions = القرارات بحسب القواعد
decisions-none = لم تطلب أي خدمة شيئًا بعد. القواعد هي التي تحدد ما يمكن أن تحصل عليه كل خدمة.
decisions-note = يتم تسجيل كل قرار وحفظه لأغراض المراجعة.
read-the-policy = قراءة القواعد
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = القواعد، الإصدار { $revision }

## Appearance

appearance = المظهر
theme = نمط العرض
theme-system = مثل إعداد هذا الجهاز
theme-light = فاتح
theme-dark = داكن
