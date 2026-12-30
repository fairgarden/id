## Their details

shown-preferred = سيرى الآخرون «{ $name }»، وليس اسمك القانوني.
shown-legal = سيرى الآخرون اسمك القانوني.
shown-when = ترى كل خدمة التغيير بعد وقت قصير من حفظه، أو عند تسجيل دخولك إليها في المرة القادمة.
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
standing-tag = مقفل. هو على بطاقة اسمك.
standing-legal = مقفل. يُستخدم اسمك القانوني.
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
change-note-tag = الاسم الذي على بطاقة اسمك مقفل لتبقى البطاقة صحيحة. تستمر الخدمات في تلقيه حتى يقبل أحد المراجعين هنا التغيير الذي طلبته. ويمكنك التوقف عن مشاركته في أي وقت.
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

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = يمكن للخدمات استخدامه في عنوان صفحتك وعلى بطاقة الاسم. يتكوّن من الاسم الذي تُعرف به، ويتغيّر معه.
username-unproven = يمكنك الحصول على اسم مستخدم بعد التحقق من عنوان بريدك الإلكتروني في أعلى هذه الصفحة.
username-legal = سيُظهر هذا اسمك القانوني لكل من لديه عنوان صفحتك أو يرى بطاقة اسمك.
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = هناك من يُعرف بهذا الاسم بالفعل، لذلك يرجى اختيار ما يميّز اسمك.
username-too-many = كانت لديك أسماء مستخدم كثيرة. يرجى العودة إلى اسم استخدمته من قبل، أو طلب اسم ممن يراجع البيانات هنا.
username-not-made = لا يمكن تكوين اسم مستخدم من هذا الاسم. يرجى استخدام اسم آخر، أو طلب اسم ممن يراجع البيانات هنا.
username-unavailable = تعذّرت معرفة اسم المستخدم الخاص بك. يرجى فتح هذه الصفحة مرة أخرى بعد قليل.
username-too-many-tries = جرّبت أسماء كثيرة يُعرف بها آخرون بالفعل. يمكنك المحاولة من جديد عند { DATETIME($at, timeStyle: "short") }.
username-asked = سيجد من يراجع البيانات هنا اسم مستخدم لك.
tag-made = أُعدّت لك بطاقة اسم بتاريخ { DATETIME($made, dateStyle: "long") }.
# In place of a username.
username-none = لا يوجد بعد
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = مأخوذ
username-not-used = غير مستخدم
username-once-saved = بعد الحفظ، إن لم يكن لأحد
username-once-verified = بعد التحقق، إن لم يكن لأحد
username-waiting = في انتظار الرد
# Buttons.
use-it = استخدام هذا الاسم
use-another-name = استخدام اسم آخر
get-username = الحصول على اسم مستخدم
use-legal-name = استخدام اسمي القانوني
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = هناك من يُعرف بهذا الاسم بالفعل، لذلك ليس لديك اسم مستخدم بعد. يرجى الاطلاع على «اسم المستخدم» في هذه الصفحة.
username-legal-now = بهذا الاسم سيُظهر اسم المستخدم اسمك القانوني، لذلك ليس لديك اسم مستخدم بعد. يرجى الاطلاع على «اسم المستخدم» في هذه الصفحة.
username-none-now = ليس لديك اسم مستخدم بهذا الاسم. يرجى الاطلاع على «اسم المستخدم» في هذه الصفحة.
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = اسم المستخدم الخاص بك هو «{ $username }».
username-changed = تغيّر هذا بعد فتح الصفحة.
# In the window that those buttons open.
username-would-be = سيكون اسم المستخدم الخاص بك «{ $username }».
username-taken-by = هناك من يُعرف باسم «{ $username }» بالفعل، لذلك يرجى اختيار ما يميّز اسمك.
shows-legal = هذا يُظهر اسمك القانوني.
shows-legal-note = يستطيع قراءته كل من لديه عنوان صفحتك أو يرى بطاقة اسمك. وتتلقاه الخدمات التي تشارك معها ملفك الشخصي، ولا يمكن التراجع عن ذلك.
# A question, and the ways there are.
ways = ما الذي يميّز اسمك؟
way-initial = الحرف الأول من اسم أوسط
way-initial-note = بين اسمك الأول واسم عائلتك.
way-last = المزيد من اسم عائلتك
way-last-note = بالقدر الذي تريده.
way-other = اسم آخر يناديك به الناس
way-other-note = لا بأس بلقب إذا كان الناس يستخدمونه.
way-ask = سؤال من يراجع البيانات هنا
way-ask-note = سيرى الاسم الذي تُعرف به، ويجد اسم مستخدم قريبًا منه. وستصلك رسالة بالبريد الإلكتروني.
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = ستُعرف باسم «{ $name }»، ويكون اسم المستخدم الخاص بك «{ $username }».
username-locked = اسمك المفضّل مقفل، لذلك يرجى سؤال من يراجع البيانات هنا.
middle-initial = الحرف الأول من الاسم الأوسط
last-name = اسم العائلة أو جزء منه
save-preferred-name = حفظ الاسم
changes-preferred = يغيّر هذا اسمك المفضّل الذي يراه الآخرون.
# What is wrong with what they typed there.
initial-missing = يرجى إدخال حرف واحد.
last-name-missing = يرجى إدخال جزء من اسم عائلتك.
other-name-missing = يرجى إدخال اسم يناديك به الناس.
username-none-of = لا يمكن تكوين اسم مستخدم من هذا. يرجى كتابة كل كلمة بأبجدية واحدة.
# Variables: as above.
username-same = ما زال هذا يعطي «{ $username }». يرجى إضافة حرف أو حرفين.
username-taken-too = هناك أيضًا من يُعرف باسم «{ $username }». يرجى تجربة شيء آخر.

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = مناصبك
positions-note = الخدمات التي تعرف أنك عضو تعرف هذه المناصب أيضًا.
position-from = منذ { DATETIME($from, dateStyle: "long") }.
position-from-until = منذ { DATETIME($from, dateStyle: "long") }، حتى { DATETIME($until, dateStyle: "long") }.
position-until = حتى { DATETIME($until, dateStyle: "long") }.
position-begins = ابتداءً من { DATETIME($from, dateStyle: "long") }.
position-begins-until = ابتداءً من { DATETIME($from, dateStyle: "long") }، حتى { DATETIME($until, dateStyle: "long") }.
position-meeting = تقرر ذلك في: { $meeting }، { DATETIME($on, dateStyle: "long") }.
position-minutes = قراءة المحضر
position-by-meetings = يتغير في اجتماع.
position-by-hand = يتغير عندما يغيّره من يدوّن مناصب مؤسستك.

## What others did to their details

done-lede = ما فعله من يراجعون البيانات هنا ببياناتك. لا أحد غيرك يرى هذه القائمة.
done-none = لم يُجرَ أي شيء على بياناتك بعد.
done-none-note = للتحقق من أحد بياناتك، يمكنك طلب ذلك بجانبه.
done-refused = لم يُقبل التغيير الذي طلبته.
# Of a username they asked for and were not given.
done-no-username = لم يُعطَ أي اسم مستخدم.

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
passkey-already = لدى هذا الجهاز مفتاح مرور لحسابك بالفعل.
passkeys-preview = هذه نسخة معاينة من الموقع. مفتاح المرور الذي يُضاف هنا لا يعمل إلا هنا.
passkeys-elsewhere = أُضيفت في مكان آخر
passkeys-elsewhere-note = لا تعمل هذه المفاتيح إلا في الموقع الذي أُضيفت فيه، وليس هنا. ينبغي إزالة أي مفتاح غير معروف.
remove-passkey-title = إزالة «{ $name }»؟
remove-passkey-note = لن يعود ممكنًا تسجيل الدخول به. قد يبقى ظاهرًا على جهازك، فمن الأفضل حذفه من هناك أيضًا.
remove-passkey = إزالة مفتاح المرور
removing = جارٍ الإزالة…
keep-passkey = الاحتفاظ به

## Signing out everywhere, under the passkeys

sign-out-everywhere = تسجيل الخروج من كل مكان
sign-out-everywhere-note = سيتم تسجيل خروجك من هذا الحساب على جميع الأجهزة. ويُطلب من كل خدمة تسجيل خروجك منها. ويبقى ما تشاركه مع كل خدمة كما هو.
sign-out-everywhere-title = تسجيل الخروج من كل مكان؟
sign-out-everywhere-after = بعد ذلك، يجب تسجيل الدخول من جديد على كل جهاز وفي كل خدمة.
sign-out-everywhere-stay = البقاء في هذا الحساب على هذا الجهاز
signing-out = جارٍ تسجيل الخروج…
signed-out-elsewhere = تم تسجيل خروجك من كل مكان آخر. ويُطلب من كل خدمة تسجيل خروجك منها.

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
remove-access-note-name = لن تحصل هذه الخدمة على أي بيانات أخرى من حسابك. وعند تسجيل الدخول إليها مرة أخرى، ستطلب الإذن من جديد. سيبقى اسمك على ما قمت به هناك.
keep-access = الإبقاء على الإذن
services-note = لمشاركة شيء رفضته من قبل، يمكنك إلغاء إذن وصول الخدمة ثم تسجيل الدخول إليها مرة أخرى، أو مشاركته عندما تطلبه الخدمة من جديد. أما ما تعرضه الخدمة للآخرين فيمكن اختياره من الخدمة نفسها.
written-to = ما أُرسل إليك
written-note = يمكن للخدمة أن ترسل إليك شيئًا. ولا تعرف الخدمة نفسها عنوانك، بل تعرفه فقط الخدمة التي توصله.
written-email = بالبريد الإلكتروني، آخر مرة في { DATETIME($at, dateStyle: "long") }
written-mail = إلى عنوانك البريدي، آخر مرة في { DATETIME($at, dateStyle: "long") }
written-in-person = إلى عنوان سكنك، آخر مرة في { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = لم تطلب أي خدمة شيئًا بعد.
decisions-none-note = القواعد هي التي تحدد ما يمكن أن تحصل عليه كل خدمة.
decisions-note = يتم تسجيل كل قرار بشأن ما هو مسموح به وحفظه لأغراض المراجعة.
read-the-policy = قراءة القواعد
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = القواعد، الإصدار { $revision }
