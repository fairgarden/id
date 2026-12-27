# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = { $month }起为会员
scan-this = 扫描二维码，或打开

## Whom to make them for

lede = 为会员制作，用卡片或纸张。背面的二维码通向会员的页面。
whose = 为谁制作？
look-for = 名字的一部分
find = 查找
wanting = 没有名牌，或名牌已过时
found = { $count ->
   *[other] 找到 { $count } 人
}
found-so-far = { $count ->
   *[other] 目前找到 { $count } 人
}
found-none-yet = 目前没有找到，但还没有全部查完。
wanting-none = 现在没有人需要新的名牌。
found-none = 没有找到叫这个名字的人。
members-unknown = 我们无法得知谁是会员，因此没有列出任何人。请过一会儿再试。
not-here = 找不到要找的人？名牌是给资格良好并有用户名的会员的。
comma = { "，" }
unnamed = { $count ->
   *[other] { $count } 人的名字没有显示
}
name-checked = 名字已核对
name-unchecked = 名字未核对
name-locked = 已锁定
tag-made = 名牌制作于{ DATETIME($made, dateStyle: "medium") }
tag-outdated = 名牌已过时
color-blue = 蓝色名牌
color-green = 绿色名牌
color-yellow = 黄色名牌
color-orange = 橙色名牌
color-red = 红色名牌
color-purple = 紫色名牌
unchecked-note = 没有人核对过的名字也可以做名牌。请确定大家确实这样称呼此人。
show-more = 显示更多
picked = 已选 { $count } 人
clear-picks = 全部清除
at-most = 一次最多可以为 { $most } 人制作名牌。
pick-somebody = 请先选择一个人。

## Where there is nothing to show

unknown-title = 现在无法制作名牌。
unknown-note = 我们无法得知您是否可以在这里制作名牌。请过一会儿再试。
unknown-members = 我们无法得知谁是会员。请过一会儿再试。
unknown-color = 我们无法得知这里的名牌是什么颜色。请过一会儿再试。
not-yours = 这里由其他人负责此事。
unproven = 验证您自己的电子邮箱地址后，您就可以在这里制作名牌。
none-such = 没有这些名牌。

## What they are printed on

cards-or-paper = 卡片或纸张
on-what = 印在什么上面？
on-tray = 卡片，放在打印机的托盘里
on-tray-note = 一份 PDF，每张卡片都在托盘中的位置上。
on-pictures = 卡片，用其他方式打印
on-pictures-note = 每一面一张图片，供模板或您自己的软件使用。
on-fold = 纸张，对折
on-fold-note = 两面并排，剪下来即可。
on-sheets = 纸张，双面打印
on-sheets-note = 正面在一页，背面在下一页。
tray = 托盘
tray-without-m = { $tray }，没有“Disc Tray M”
tray-second = { $tray }，第二种布局
tray-own = 我们自己的托盘
tray-unmeasured = 请先测量这个托盘。
set-up-tray = 设置此托盘
size = 尺寸
size-card = 卡片，86 × 54 毫米
size-neck = 挂在颈上，86 × 120 毫米
say-since = 注明何时成为会员
make-tags = 制作名牌
making = 正在制作…
no-tag-made = 没有制作任何名牌。
not-possible = 这些人现在不能有名牌：
changed-since = 这些人现在用别的名字，或有别的用户名：
leave-out = 不包括这些人

## Tags that were made

made-before = 以前制作的
made-on = 制作于{ DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = 由 { $name } 制作，{ DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = 正在绘制…
not-drawn = 无法生成文件。
step-open = 下载 PDF，用 PDF 软件打开。不要从浏览器打印，浏览器可能会改变尺寸。
setting-paper = 纸张尺寸
setting-feed = 纸张来源
setting-kind = 纸张类型
setting-under = { $kind }，在“{ $menu }”中
setting-scale = 缩放
setting-pages = 页面
one-by-one = 一次一张
setting-borderless = 无边距
off = 关闭
canon-hint = 没有这些纸张可选？可能是因为打印机使用 Wi-Fi。请用数据线连接。
step-output-tray = 把打印机的出纸托盘推进去。
step-door-closed = 让托盘的小门保持关闭。
step-open-slot = 打开放托盘的插口。
step-wait = 等到打印头停下来。
step-wait-long = 等到打印头完全停下来，可能要半分钟。打印头移动时放入托盘，可能会把它弄坏。
step-insert = 把托盘推到底，不要用力。
step-insert-straight = 把托盘放正推入，让两侧的箭头对齐。
step-when-asked = 打印机要求放入托盘时，再放进去。
step-when-screen-asks = 打印机屏幕要求放入托盘时，把托盘推到底，不要用力。然后在屏幕上选择“OK”。
step-yellow-light = 黄灯闪烁时，按电源键下面的大按钮。

## Printing from a page

open-print-page = 打开打印页面
print-now = 打印
print-by-menu = 要打印此页，请在浏览器菜单中选择“打印”。
print-tray = PDF 更精确：浏览器可能会改变尺寸，或选用别的纸张。如果打印此页，请选择 100%、无页边距，以及 { $width } × { $height } 的纸张。
print-signed-out = 请先在这里登录，再重新打开此页。
print-without = 没有 JavaScript 时，有一个页面可供打印。
