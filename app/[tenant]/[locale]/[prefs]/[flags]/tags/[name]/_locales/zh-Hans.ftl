# The page of name tags that were made at once: printing them, and writing their chips.
# What all pages of the tags say is one folder up.

## Tags that were made

all-tags = 所有名牌
outdated-title = 其中有些已过时。
outdated-note = 名牌上的名字或网址与现在不同，因此这里没有：
outdated-color = 名牌上的颜色或职务已不正确，因此这里没有：
make-again = 重新制作
make-this-again = 重新制作这一张
impossible-title = 其中有些现在不能打印。
impossible-note = 这里没有：
nothing-made-yet = 尚未生成任何内容。
changed-meanwhile = 您打开此页面后，有些内容已发生变化。
print = 打印
the-tags = 名牌
name-unlocked = 未锁定
front-of = { $name }的正面
back-of = { $name }的背面
front = 正面
back = 背面

## Printing cards in a tray

download-pdf = 下载 PDF
download-all = 全部下载
download = 下载
step-settings = 在打印机设置中选择以下各项。
check-first = 请先检查位置。
check-first-note = 托盘的每个位置都需要一张卡片。
check-position = 检查位置
step-fill = 托盘的每个位置都要放一张卡片，只做一个名牌也一样。
step-print-fronts = 只打印第 { $page } 页。
step-dry = 等墨水干了再碰。
step-turn = 在原位把每张卡片翻过来，上边缘仍在同一侧。
step-dry-wipe = 等墨水干了，把托盘翻过来取出卡片，再把托盘擦干净：墨水会超出卡片边缘。
step-turn-back = 把每张卡片翻面放回原位，否则会印上别人的背面。上边缘仍在同一侧。第 { $page } 页显示每个人的卡片放在哪里。
step-backs = 用同样的方法只打印第 { $page } 页，再等墨水变干。
step-backs-wipe = 用同样的方法只打印第 { $page } 页。等墨水干了，取出卡片，再把托盘擦干净。检查每张卡片：正面的姓名和背面的地址属于同一个人。
step-next = 对接下来的卡片也这样做：第 { $front } 页和第 { $back } 页。
step-next-ones = 对接下来的卡片也这样做：第 { $front } 页和第 { $back } 页，依此类推。
which-pages = 各页上是谁的卡片
pages-of = 第 { $front } 页和第 { $back } 页
pictures-note = 每张图片为 85.7 × 54 毫米，每英寸 600 点，没有出血。请按这个尺寸打印。
pictures-note-color = 每张图片为 88.9 × 57.2 毫米，每英寸 600 点：卡片加每边 1.6 毫米的出血。请按这个尺寸打印，使其超出卡片边缘。
pictures-note-both = 彩色名牌的图片为 88.9 × 57.2 毫米，含出血。白色名牌的图片为 85.7 × 54 毫米，没有出血。都是每英寸 600 点。请按各自的尺寸打印。

## Printing on paper

paper-note = 名牌从单独的页面打印，大小与实物相同。
print-fold = 请按实际大小 100% 打印。沿外侧的线剪下，再沿虚线对折。
print-sheets = 请双面打印，沿长边翻转，按实际大小 100%。这样每个背面都在其正面的后面。
marks-fold = 彩色名牌周围有标记，没有线。从标记到标记穿过颜色剪下，再从一个虚线标记到另一个对折。
marks-sheets = 有颜色的页面边上有标记，没有线。从标记到标记穿过颜色剪下。

## Locking the names

lock-title = 锁定名字
lock-note = 名牌上的名字应当保持不变。锁定后，本人需要提出申请，由这里的人接受。
lock-own = 您自己的名字由这里的其他人锁定。
lock-names = 锁定这些名字
all-locked = 这些名字都已锁定。
lock-changed = 没有全部锁定：有些人现在用别的名字，因此这里没有他们的名牌。
lock-refused = 未锁定，因为这里由其他人负责：

## Chips

chips = 写入芯片
chips-note = 手机靠近卡片里的芯片，会打开与二维码相同的页面。请一张一张地写入。
next-card = 下一张卡片
write-to-chip = 写入芯片
chip-hold = 请把卡片贴在手机背面。
chip-written = 网址已写入芯片。请拿开这张卡片。
chip-taken = 这个芯片上已经有内容。如果是上一张卡片，请拿开后重新写入。
write-over = 覆盖写入
chip-refused = 请在浏览器中允许此网站使用 NFC，然后重新写入。
chip-off = 请在手机设置中打开 NFC，然后重新写入。
chip-unfit = 请在手机设置中打开 NFC。如果已经打开，那么这张卡片没有可以写入的芯片。
chip-failed = 没有写入。请把卡片贴在手机上不要动，再写一次。
chip-elsewhere = 此浏览器不能写入芯片。请在 Android 手机上用 Chrome 打开此页，或把这个网址作为链接交给能写 NFC 标签的应用。不要让它锁定芯片，因为锁定后无法撤销。
chip-too-long = 这个网址太长，这种卡片的芯片放不下。卡片上的二维码通向同一个页面。
copy-address = 复制网址
address-copied = 网址已复制。
address-not-copied = 请选中网址自行复制。此浏览器不允许这样做。
mark-written = 标记为已写入
mark-unwritten = 其实没有写入
skip-card = 跳过这张卡片
chip-written-at = 写入于{ DATETIME($at, dateStyle: "medium", timeStyle: "short") }
chip-unwritten = 未写入
chips-done = 所有芯片都已写入。
go-to-next = 前往下一张
