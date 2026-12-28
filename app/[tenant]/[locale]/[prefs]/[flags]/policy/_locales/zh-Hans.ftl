policy-none = 没有这项政策。
privacy-lede = 您的账户保存了哪些关于您的信息、谁会得到这些信息、保存多久，以及您可以怎么做。
kept = 保存了哪些关于您的信息
kept-email = 用于让您登录，以及就您的账户与您联系。
kept-profile = 您的法定姓名、首选名字（如果您提供了）、语言以及对您的称呼方式。性别和人称代词可以不填。
# Of what services have for them in the address of their page, such as “maya-o”.
kept-username = 您的用户名，以及您以前用过的用户名，使它们永远不会指向其他人。您申请加入时会获得用户名，因此这一点也会保存。您的账户不存在后，只留下一个无人能读出的标记，仅表示这些用户名已被使用。
kept-if-given = 仅在您提供时保存。
checked = 已验证的信息
kept-checks = 您申请核对的资料，这里负责核对的人每次只看到一项；以及处理情况：方式、处理人和时间。绝不保存证件号码或副本。
kept-name-tags = 您的每张名牌上写了什么、由谁制作以及制作时间。如果名牌的颜色代表您的职务或委员会，上面也会写明。这里负责制作名牌的人可以看到这些。
kept-passkeys = 用于验证的信息、每个通行密钥的名称以及上次使用的时间。您的指纹或面容绝不会离开您的设备。
sign-ins = 您在哪里登录
kept-sign-ins = 您已登录的每个浏览器，以及您从那里进入的服务。
written-to = 发送给您的内容
kept-written-to = 哪些服务向您发送过内容、发送到您的哪个地址，以及最近一次的时间。不保存内容本身。
kept-decisions = 每次规则允许或拒绝与您账户有关的操作，以及原因。
cookies = Cookie
kept-cookies = 您的浏览器中会保存少量 Cookie：用于保持登录状态，并记住您的语言和页面外观。它们都不会跟踪您到其他网站。
shared = 谁会得到这些信息
shared-note = 服务只能得到您在登录时同意提供的信息。其中任何信息有变化，或您退出登录时，该服务都会收到通知。我们会告诉您它要求什么、缺少什么就无法使用，以及规则不允许它得到什么。
services-here = 此账户可登录的服务
service-keeps = { $service } 也保存关于您的信息。其他服务只有在您同意后才能得到。
service-delivers = 其他服务要给您的内容由 { $service } 递送。因此在需要时，它会得知您的电子邮箱地址或邮寄地址，而不会事先征求您的同意。其他服务不会得知。
shared-hosts = 托管本网站和发送其电子邮件的公司也会处理这些信息。
how-long = 保存多久
how-long-account = 只要您拥有账户
how-long-shared = { $time }，或直到您停止共享
choices = 您可以怎么做
choice-details = 查看并更正您的信息
choice-sharing = 查看每项服务得到什么，并停止共享
choice-decisions = 查看与您有关的决定及其原因
choice-remove = 如需删除您的账户，请联系 { $keeper }。与其有关的决定记录会按上述期限保留。
about = 我们如何对待所了解的个人信息
cited-bylaws = 章程第 { $number } 节（供会员查阅）
cited-procedures = 政策与程序：{ $place }（供会员查阅）
rules = 背后的规则
rules-note = 政策决定谁可以在这里查看和更改哪些内容，以及每项服务可以要求您提供什么。
policy-builtin-note = 还没有机构在这里制定政策，因此由服务自带的规则决定。
policy-recorded = 关于是否允许的每项决定都会记录下来。您可以在账户中查看与您有关的决定和结果。

## When the rules are not the ones in force

refused = 此政策目前没有生效。
refused-detail = 在机构签署此政策之前，凡是需要作出决定的操作都无法进行。
unavailable = 无法读取政策。
unavailable-detail = 在能够读取之前，凡是需要作出决定的操作都无法进行。请稍后再试。
undisclosed = 规则保存在其他地方。
undisclosed-detail = 这些决定由一台政策服务器作出，它不会说明具体规则。
past-revision = 版本 { $revision }
past-revision-since = 此服务从{ DATETIME($since, dateStyle: "long") }开始使用此版本。
read-current = 查看目前生效的政策

## Where the rules came from

revision = 版本
built-from = 生成来源
built-from-commit = 提交 { $commit }
signed = 签名
signed-with = 使用密钥 { $id }
kept-at = 保存位置
download-policy = 下载（供 Open Policy Agent 使用）
withheld = 本机构有一部分政策不对外公开，例如与其他机构的协议。这部分未在此处显示。

## The rules themselves

read-source = 查看 { $path }
hide-source = 隐藏 { $path }
read-rego = 查看 Rego
hide-rego = 隐藏 Rego
layer-organization = 机构制定
layer-from = 来自 { $name }
settings = 设置
read-settings = 查看规则使用的设置
hide-settings = 隐藏设置
