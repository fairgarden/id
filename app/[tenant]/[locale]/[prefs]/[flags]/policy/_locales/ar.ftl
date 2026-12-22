policy-none = هذه القواعد غير موجودة.
policy-builtin-lede = تحدد هذه القواعد من يمكنه رؤية المعلومات هنا وتغييرها، وما يمكن أن تطلبه منك كل خدمة.
policy-lede = القواعد التي تعتمدها منظمة { $organization } لخدماتها: من يمكنه رؤية المعلومات وتغييرها، وما يمكن أن تطلبه منك كل خدمة.
policy-unnamed-lede = القواعد التي تعتمدها المنظمة لخدماتها: من يمكنه رؤية المعلومات وتغييرها، وما يمكن أن تطلبه منك كل خدمة.
policy-builtin-note = لم تضع أي منظمة قواعد هنا، لذلك تُطبَّق قواعد الخدمة نفسها.
policy-recorded = يتم تسجيل كل قرار. القرارات الخاصة بك موجودة في حسابك، مع نتيجة كل منها.

## When the rules are not the ones in force

refused = هذه القواعد غير سارية.
refused-detail = إلى أن توقّعها المنظمة، لا يمكن تنفيذ أي شيء يحتاج إلى قرار.
unavailable = تعذّرت قراءة القواعد.
unavailable-detail = إلى أن تصبح متاحة، لا يمكن تنفيذ أي شيء يحتاج إلى قرار. يرجى المحاولة مرة أخرى بعد قليل.
undisclosed = القواعد محفوظة في مكان آخر.
undisclosed-detail = يتخذ هذه القرارات خادم خاص بالقواعد، وهو لا يوضح ما هي قواعده.
past-revision = الإصدار { $revision }
past-revision-since = بدأت هذه الخدمة العمل به في { DATETIME($since, dateStyle: "long") }.
read-current = قراءة القواعد السارية الآن

## Where the rules came from

revision = الإصدار
built-from = أُنشئ من
built-from-commit = الإيداع { $commit }
signed = التوقيع
signed-with = بالمفتاح { $id }
kept-at = محفوظ في
download-policy = تنزيل لبرنامج Open Policy Agent
withheld = تحتفظ المنظمة بجزء من قواعدها لنفسها، مثل اتفاقياتها مع منظمات أخرى. هذا الجزء غير معروض هنا.

## The rules themselves

read-source = عرض { $path }
hide-source = إخفاء { $path }
layer-organization = من المنظمة
layer-from = من { $name }
settings = الإعدادات
read-settings = عرض الإعدادات التي تستخدمها القواعد
hide-settings = إخفاء الإعدادات
