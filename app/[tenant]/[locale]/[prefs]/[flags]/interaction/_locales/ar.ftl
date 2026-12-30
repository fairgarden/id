continue = متابعة
checking = جارٍ التحقق…
sign-in-failed = تعذّر تسجيل الدخول.
status-warning = تنبيه

## While it loads, and once it is over

signing-in = جارٍ تسجيل الدخول…
signed-in = تم تسجيل الدخول
cancelled = تم الإلغاء
returning = جارٍ إعادتك إلى { $client }…
link-failed = لم يعمل هذا الرابط.
other-browser = المتابعة في متصفحك الآخر
other-browser-lede = بدأ تسجيل الدخول هذا في متصفح آخر. يرجى العودة إلى ذلك المتصفح، ثم فتح الرابط الموجود في الرسالة أو كتابة الرمز الموجود فيها.

## Which language to go on in

prefer-language = أفضّل التواصل باللغة العربية

## Who is signing in

login-title = تسجيل الدخول إلى { $client }
login-lede = يرجى إدخال عنوان بريدك الإلكتروني لاستخدام حسابك في { $issuer }. أول مرة هنا؟ سننشئ لك حسابًا.
login-note = ستطلب خدمة { $client } إذنك قبل الاطلاع على أي شيء عنك.
use-passkey = تسجيل الدخول بمفتاح مرور
email-address = عنوان البريد الإلكتروني
    .placeholder = name@example.com
email-missing = يرجى إدخال عنوان بريدك الإلكتروني.

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = يرجى استخدام مفتاح المرور
passkey-wanted-lede = يوجد مفتاح مرور لحساب { $email }. قد يكون على هذا الجهاز، أو على هاتفك.
email-code = إرسال رمز إلى بريدي الإلكتروني بدلًا من ذلك
sending = جارٍ الإرسال…

## The code from the email

code-title = يرجى تفقّد بريدك الإلكتروني
code-lede = أرسلنا رمزًا إلى { $email }. يرجى كتابته هنا، أو فتح الرابط الموجود في الرسالة في هذا المتصفح.
code = الرمز
code-note = ستة أرقام. يعمل الرمز لمدة 15 دقيقة.
code-malformed = يرجى إدخال الأرقام الستة الموجودة في الرسالة.
code-resent = تم الإرسال. الرمز الموجود في الرسالة الجديدة يحل محل الرمز القديم.
send-again = إعادة الإرسال
send-again-in = إعادة الإرسال بعد { $seconds } ث
use-different-email = استخدام بريد إلكتروني آخر
code-missing-note = لم يصلك الرمز؟ يرجى البحث في مجلد الرسائل غير المرغوب فيها، أو إعادة الإرسال.
mock-mailbox-title = تطوير محلي.
mock-mailbox-note = لا يتم إرسال البريد الإلكتروني من هنا.
mock-mailbox-link = قراءة الرسالة في صندوق البريد التجريبي

## Somebody is signed in to it, who may not be who is asking

whose-title = لمن تسجيل الدخول هذا؟
whose-lede-typed = العنوان الذي تم إدخاله هو { $typed }، لكن تسجيل الدخول هذا خاص بالعنوان { $email }.
whose-lede = تسجيل الدخول هذا خاص بالعنوان { $email }.
whose-note = إذا لم يكن هذا عنوانك، أو كان فيه خطأ، يرجى البدء من جديد.
go-on-as = المتابعة باسم { $email }
start-again = البدء من جديد

## A new account's name and gender

profile-title = مرحبًا بك
profile-lede = يرجى إضافة بعض البيانات لإعداد حسابك.
profile-note = يمكنك تغيير هذه المعلومات في حسابك. ولا تتم مشاركتها إلا بموافقتك.

## A passkey, offered to a new account, and after signing in by email

passkey-title = تسجيل دخول أسرع في المرة القادمة
passkey-lede = بعد إضافة مفتاح مرور، يمكنك تسجيل الدخول ببصمة إصبعك أو وجهك أو قفل الشاشة، بدلًا من انتظار رسالة على بريدك الإلكتروني.
not-now = ليس الآن
passkey-own-device = يرجى إضافته على جهازك الخاص فقط، وليس على جهاز مشترك أو مستعار.
passkey-removed-title = إضافة مفتاح مرور جديد
passkey-removed-lede = بعد تأكيد عنوان بريدك الإلكتروني، أزلنا مفاتيح المرور التي أُضيفت من قبل. يمكنك إضافة مفتاح جديد لتسجيل الدخول دون انتظار رسالة.

## What the service may see

consent-title = مشاركة معلوماتك مع { $client }؟
consent-lede = يمكنك اختيار ما تراه خدمة { $client }. ويمكنك تغيير ذلك لاحقًا من حسابك.
consent-failed = تعذّر حفظ اختيارك.
allow = السماح
consent-policy = القواعد هي التي تحدد ما يمكن أن تحصل عليه خدمة { $client }.
read-the-policy = قراءة القواعد
signed-in-as = تم تسجيل الدخول باسم { $email }.
scope-name-stays = حتى إذا أوقفت مشاركة ذلك، سيبقى اسمك على ما قمت به هناك.
scope-empty = لم تتم إضافة شيء بعد.
member = عضوية سارية
member-since = عضوية منذ { DATETIME($day, dateStyle: "long") }
member-advisor = دور استشاري، من دون عضوية
member-advisor-since = دور استشاري منذ { DATETIME($day, dateStyle: "long") }، من دون عضوية
member-probationary = عضوية تحت التجربة
member-lapsed = عضوية منتهية
member-suspended = عضوية معلّقة
member-organizer = إعداد المؤسسة
member-joined = تاريخ الانضمام: { DATETIME($day, dateStyle: "long") }
member-holds = المناصب واللجان:
member-comma = ،{ " " }
member-holds-none = لا مناصب ولا لجان
member-as-officer = ضمن المسؤولين إلى أن يكتمل الإعداد
gender-is = الجنس:
language-is = اللغة:
pronouns-are = الضمائر بالإنجليزية:
not-shared = لن تتم مشاركته:
not-shared-unsaid = لن تتم مشاركة جزء من ذلك، ولم توضح خدمة { $source } السبب.
supplied-none = لا شيء
supplied-more = وغير ذلك: { $count }
supplied-all = عرض كل ما يأتي من { $source }
supplied-less = عرض أقل مما يأتي من { $source }
supplied-cut = هناك المزيد، ولا تتسع له هذه الصفحة.
supplied-unanswered = لم تستجب خدمة { $source }، لذلك لا يمكن لهذه الصفحة عرض ما لديها عنك. ومع ذلك ستتم مشاركته إذا سمحت بذلك.
ask-again = إعادة الطلب من { $source }
still-unanswered = ما زالت خدمة { $source } لا تستجيب. يرجى المحاولة بعد قليل.
scope-unverified = لن تتم المشاركة قبل فتح الرابط الذي أرسلناه إلى { $email }.
scope-required = مشاركة دائمة
scope-verified = تم التحقق منه
scope-sensitive = معلومات حساسة
scope-source = من { $source }
scope-unavailable = غير متاح لخدمة { $client }
scope-unexplained = سياسة المؤسسة لا تسمح بذلك.
legal-name-shown = هذا اسمك القانوني. يمكنك مشاركة اسمك المفضّل بدلًا منه.
legal-name-locked = هذا اسمك القانوني، وهو مقفل. لاستخدام اسم آخر، يمكنك طلب تغيير من حسابك.
preferred-name-everywhere = سيُحفظ في حسابك. وستراه كل خدمة تمت مشاركة ملفك الشخصي معها بعد وقت قصير، أو عند تسجيل دخولك إليها في المرة القادمة.
preferred-name-missing = يرجى إدخال اسمك المفضّل.
use-name = استخدام هذا الاسم
legal-name-kept = لا تتم مشاركة اسمك القانوني.
legal-name-choice = لا تتم مشاركة اسمك القانوني إلا إذا اخترت ذلك.
legal-name-needed = تحتاج خدمة { $client } إلى اسمك القانوني وستحصل عليه. أما الآخرون فيرون اسمك المفضّل متى أضفته.
legal-name-allowed = لدى خدمة { $client } إذن منك بالحصول على اسمك القانوني.

## Asked by itself: what the service may show the other people who use it

show-title = ما يمكن للآخرين رؤيته في خدمة { $client }
show-lede = سيرى الأشخاص الآخرون الذين يستخدمون خدمة { $client } ما يتم اختياره هنا. ويمكنك تغيير ذلك لاحقًا من خدمة { $client }.
save-choices = حفظ الاختيارات
phone-number-kept = سيُحفظ في حسابك.
add-number = إضافة هذا الرقم
phone-number-wrong = يرجى إدخال رقم هاتف مع رمز البلد، مثل { "+1 555 010 0000" }.

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = يرجى إدخال عنوان بريدك الإلكتروني لاستخدام حسابك في { $issuer }.
setup-key = مفتاح الإعداد
setup-key-note = لا يملك أحد حسابًا هنا بعد. من ينشئ الحساب الأول يتولى إعداد هذا الموقع، بالمفتاح الذي حصل عليه لهذا الغرض.
setup-key-again = فقط إن كنت من فتح هذا الموقع ولم تعد تستطيع الدخول إلى حسابك: يرجى إدخال مفتاحه وعنوان بريد يمكنك قراءته.
setup-key-missing = يرجى إدخال مفتاح الإعداد.
setup-key-wrong = هذا ليس مفتاح هذا الموقع.
setup-none-title = هذا الموقع ليس جاهزًا بعد
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = لا يمكن لأحد أن يملك حسابًا هنا حتى يحدد من نشر هذا الموقع مفتاح إعداد له ({ $variable }).
setup-opening = ما زال إعداد هذا الموقع جاريًا. يمكن إنشاء حسابات جديدة عند دعوة أعضائه.
setup-refused = لا يوجد حساب بهذا العنوان، ويمكن إنشاء حسابات جديدة عند اكتمال إعداد هذا الموقع.
