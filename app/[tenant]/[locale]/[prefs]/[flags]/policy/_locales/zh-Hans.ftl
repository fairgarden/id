policy-none = 没有这项政策。
policy-builtin-lede = 政策决定谁可以在这里查看和更改哪些内容，以及每项服务可以要求您提供什么。
policy-lede = { $organization } 为其服务制定的规则：谁可以查看和更改哪些内容，以及每项服务可以要求您提供什么。
policy-unnamed-lede = 本机构为其服务制定的规则：谁可以查看和更改哪些内容，以及每项服务可以要求您提供什么。
policy-builtin-note = 还没有机构在这里制定政策，因此由服务自带的规则决定。
policy-recorded = 每项决定都会记录下来。您可以在账户中查看与您有关的决定和结果。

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
layer-organization = 机构制定
layer-from = 来自 { $name }
settings = 设置
read-settings = 查看规则使用的设置
hide-settings = 隐藏设置
