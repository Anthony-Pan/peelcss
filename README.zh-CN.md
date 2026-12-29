# PeelCSS

**精简 HTML 和 CSS，保留能复现的布局问题。** 指定一个出错的屏宽，还可以加一个正常的屏宽作对照。工具每次删掉一组代码，都会用浏览器重新测量布局。

[在线试用](https://anthony-pan.github.io/peelcss/?lang=zh) · [下载离线版](https://github.com/Anthony-Pan/peelcss/releases/latest/download/peelcss.html) · [English](README.md)

[![登机牌示例从 21 个元素缩到 3 个，390px 下仍溢出 42px，768px 下仍能放下](docs/demo.gif)](https://anthony-pan.github.io/peelcss/?lang=zh)

## 先试一个例子

1. 打开[登机牌示例](https://anthony-pan.github.io/peelcss/?lang=zh&example=ticket)。在 390px 宽的视口里，条形码超出容器 42px。切到 768px，条形码能完整放下。
2. 点「精简代码」。在 Chromium 中实测，示例从 21 个元素缩到 3 个，两种屏宽下的结果都保留下来。原始代码和精简结果可随时切换。
3. 看预览下方的表格。每行只去掉一条 CSS 声明，显示测量值的变化。隐藏元素也可能让溢出消失，所以还要检查改动是否符合设计。
4. 点「复制问题报告」得到可粘贴到 issue 的 Markdown，或下载带辅助标线的独立 HTML。点「编辑」可以从精简结果继续试改。

示例采用合成数据。字节数按浏览器解析后的 HTML 片段和 CSS 计算，不含独立文档外壳及辅助标线。不同浏览器的字节数可能不同。

## 只出现 5px 的问题也能保留下来

先试一下[五像素实验](https://anthony-pan.github.io/peelcss/five-pixels.html?lang=zh)。拖动滑块，再恢复一条容器查询，看看只测两端会漏掉什么。[查看独立 HTML 源码](docs/five-pixels.html)。

打开[机场接驳车示例](https://anthony-pan.github.io/peelcss/?lang=zh&example=breakpoints)。线路图在 **390–449px** 下溢出，到 450px 恢复正常，又在 **501–505px** 下溢出。只检查 390px 和 768px 的话，即使删掉中间那条媒体查询也能通过。

保持「逐像素检查」勾选，点「精简代码」。点 **501–505px** 会跳到 503px，此时原始代码和精简结果都溢出 **57px**。拖动滑块或按左右方向键可以检查相邻的宽度。

[![在 379 个宽度下复测，找出两段溢出区间](docs/breakpoints.png)](https://anthony-pan.github.io/peelcss/?lang=zh&example=breakpoints)

## 检查自己的代码

点「清空」，在两个标签页中粘贴 HTML 和 CSS。也可直接拖入含 style 标签的 HTML 文件，再补充单独的 CSS 文件。选择器需要唯一匹配。检查整页溢出时可以留空。正常宽度可不填。

| 检查项 | 出错宽度下保留的观测值 | 示例 |
| --- | --- | --- |
| 横向溢出 | 滚动宽度超出可用宽度的像素数 | [登机牌](https://anthony-pan.github.io/peelcss/?lang=zh&example=ticket) |
| 纵向溢出 | 滚动高度超出可用高度的像素数 | [文字裁切](https://anthony-pan.github.io/peelcss/?lang=zh&example=clipping) |
| 元素重叠 | 两个矩形交集的宽和高 | [按钮重叠](https://anthony-pan.github.io/peelcss/?lang=zh&example=overlap) |
| 文字换行 | 根据横排文字矩形估算的行数 | [标题换行](https://anthony-pan.github.io/peelcss/?lang=zh&example=wrap) |

如果设置正常宽度，同一目标必须可测量，并且在那个宽度下没有指定的现象。这个条件可以排除精简后所有宽度都出错的情况。

## 原理和边界

工具把 HTML 节点、属性、CSS 规则和声明分组尝试删除。如果测量结果改变，就恢复这组内容，再拆小尝试。选择器与原目标绑定，避免删掉相邻元素后误测了另一个元素。每次精简最多三轮，所有尝试合计最多 1,200 次删减试验，最后重新打开独立 HTML 复测。原先有宽高的目标不能缩成零。表格每次最多检查 60 条样式表声明，每行显示在一个取样宽度下单独移除该声明的影响。

逐像素模式会测量两端之间的全部整数宽度，含两端。两端可按任意顺序设置，最多相差 1,500px。若中间某段的测量值变了，就从这段中选取额外宽度，带着这些约束重新精简。最多尝试五次，额外选取十二个宽度，最终代码和导出文档都要通过全区间复测。遇到无法测量的宽度或仍保留不了原结果时，会提示失败。

可运行[独立对照测试](CONTRIBUTING.md#check-every-width-independently)。它用两个单独的页面打开原始输入和导出文件，在 320–640px 的每个整数宽度下比较测量值。[19 个合成样例](test/fixtures/layouts.mjs)涵盖 Flex、Grid、层叠层顺序、嵌套样式、容器查询、中文换行和只在 1px 范围内生效的媒体查询等场景。

- 仅适用可信静态片段。脚本、外部资源、SVG、自定义标签及部分属性或规则会被省略。请先核对预览。
- 网页版为单个 HTML 文件，无需账号和服务器。可点「下载离线工具」断网使用，工具下载文件不会含有你的编辑内容。
- **分享前请检查输出。** 精简后的例子仍可能含有原文、标识符和数据属性。此工具不能代替对恶意输入的安全过滤。
- 重叠按矩形计算，不检查遮挡顺序。复杂书写方向、字体和变换可能影响结果。界面默认视口高 800px。
- 两种不同的布局可能有相同的测量值。工具不会保证根因相同，也不会保证例子全局最短。

## 命令行

网页版无需安装。命令行需要 Node.js 20 或更新版本和 Playwright 浏览器。

```sh
git clone https://github.com/Anthony-Pan/peelcss.git
cd peelcss
npm ci
npx playwright install --only-shell chromium
node bin/peelcss.mjs examples/overflow.html --target .strip --width 390 --control 768 --out case.html --json
```

内置文件应得到 `"fail":22` 和 `"control":0`。如果目标文件已经存在，命令会停止，防止覆盖。可运行 `node bin/peelcss.mjs --help` 查看完整参数，或阅读[英文说明](README.md#command-line)。

逐像素检查的命令如下。

```sh
node bin/peelcss.mjs examples/breakpoints.html --target .tray --width 390 --control 768 --range --json
```

输出里的 `range.count` 为 379，`range.failures` 为 `[[390,449],[501,505]]`。每个区间都含两端。

[嵌套查询示例](examples/nested.html)用 `@layer` 指定样式优先级，并在 505px 触发一次额外的裁切。将上述命令里的文件和选择器换成 `examples/nested.html` 和 `.route`，应得到 `[[390,409],[505,505]]`。

项目使用 OpenAI Codex 开发和测试。源码采用 [MIT 许可](LICENSE)。HTML 内嵌的两款字体采用 SIL Open Font License，许可文本随文件提供。
