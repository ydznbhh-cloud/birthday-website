# 女朋友专属生日秘密档案

一份原生 HTML、CSS、JavaScript 编写的生日闯关网站。无需构建、数据库、npm 或第三方图片服务，猫咪照片和示例插画均保存在本地。

**默认口令：`0103`。生日：`2026.12.24`。** 玮珈 2005 年出生，本次生日满 21 岁。姓名、生日、年龄、问答、情书及照片已个性化；礼物仍可在 `js/config.js` 中调整。网页不展示示例、待填写或制作说明，编辑方法保留在本 README 中。

## 打开和运行

直接双击 `index.html` 即可体验。更推荐用静态服务器预览，路径与部署环境一致。在本项目文件夹的终端运行：

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

浏览器访问 `http://127.0.0.1:8080`。按 `Ctrl+C` 停止服务器。如果电脑没有 Python，可以使用 VS Code 的 Live Server 扩展，无需安装项目依赖。

手机在同一个 Wi-Fi 下预览时，改用 `python -m http.server 8080 --bind 0.0.0.0`，访问电脑的局域网 IP，例如 `http://192.168.1.10:8080`。这只用于你主动启用的局域网预览；外出分享请部署为 HTTPS 网站。

## 项目结构

```text
birthday-website/
  index.html                 页面骨架
  css/style.css              纸张档案视觉、响应式与动画
  js/config.js               全部私人定制入口（中文注释）
  js/app.js                  状态机和交互
  assets/
    images/
      captcha/               9 张验证码图
      puzzle/                拼图原图
      gifts/                 礼物图片
      memories/              首页照片、可选合照
      placeholder.svg        加载失败时的替代图
      favicon.svg            网站图标
    music/                   可选音频文件
    create-demo-assets.py    原创 SVG 示例素材生成脚本，可忽略
  tests/test_site.py          开发可选：浏览器流程测试
  tests/test_edge_cases.py    开发可选：保存、键盘、图片回退测试
  tests/test_gift_reveal.py   开发可选：现场礼物两步揭晓测试
  tests/results.json         最近一次测试结果
  previews/                  桌面和手机截图（不属于运行依赖）
  CHECKS.md                  分项检查结果与验证范围
  README.md
```

## 修改基本资料与密码

只需编辑 `js/config.js`，保留 JavaScript 引号、逗号和括号：

```js
girlfriendName: '她的名字',
girlfriendNickname: '你对她的昵称',
myNickname: '你的昵称',
birthday: '2026-12-24',
age: 21, // 2005 年出生，2026 年生日满 21 岁。
websiteTitle: '给你的生日秘密档案',
archiveNumber: 'BD-2026-1224',
password: '0103',
passwordHint: '这是一个对我们而言很特别的日子。',
```

密码必须是带引号的四位数字字符串；`'0103'` 与数字 `103` 不同。密码只是生日游戏口令，能在源代码里看到，不能用于保护私人照片或其他秘密。

## 替换照片

把你的 JPG、PNG、WebP 等照片复制到相应目录，再修改配置中的相对路径。不要使用以 `/` 开头的路径或电脑的 `C:\...` 路径。

| 用途 | 配置项 | 建议 |
| --- | --- | --- |
| 首页档案照 | `heroImage` | 竖向或接近正方形，主体居中 |
| 九宫格 | `captchaImages[].src` | 3 张她的照片，6 张猫或动物；裁成正方形最佳 |
| 拼图原图 | `puzzle.image` | 横图 3:2；建议至少 1200×800，细节清晰 |
| 实物礼物 | `gifts[].image` | 接近正方形，主体完整 |
| 情书合照 | `letter.photo` | 留空不显示，填写路径后自动展示 |

首页档案照使用你提供的新合照 `assets/images/memories/hero.jpg`，照片说明由 `heroImageAlt` 配置。滑块拼图仍使用此前的合照 `assets/images/puzzle/memory.jpg`。网页按展示区域居中显示，不修改原始图片文件。

例如：

```js
heroImage: 'assets/images/memories/her.jpg',
// 九宫格的每张图片应有唯一 id，isCorrect:true 代表要选中的照片。
{ id: 'girl-1', src: 'assets/images/captcha/her-1.jpg', alt: '她在花园里的照片', isCorrect: true },
```

九宫格保持 9 张图片与唯一的 `id`，`isCorrect` 决定正确集合；默认随机打乱。当前应选三张用户提供的人像照片，六张猫咪摄影照片都是干扰项。选中后再点一次可取消。只有全部正确且没有多选时才通过。九宫格照片均保存在 `assets/images/captcha/`，运行时不访问图片来源网站；猫咪照片的摄影作者、原图页面及授权链接见 `assets/photo-sources.md`。

建议将照片压缩到 300KB～1MB，并用导出工具移除照片定位等不必要的元数据。网站本身不会上传任何文件；部署时，照片会与网站文件一起发送给你选的托管平台，请自行决定是否适合公开分享。

图片加载失败时显示“照片暂未归档”，不会破坏布局。拼图使用同一原图的 SVG 裁切，不依赖 Canvas 或第三方跨域图片，直接打开静态文件也能运行。

## 编辑情侣问答

`questions` 中每项是一题，可设置 3～5 题（程序支持任意正整数题）。当前三题已替换为用户提供的回忆问答，正确答案依次为 B、C、B。每题保留 A～D 四个选项：

```js
{
  question: '我们第一次约会去了哪里？',
  options: ['你来填写 A', '你来填写 B', '你来填写 C', '你来填写 D'],
  correctIndex: 1, // 0=A，1=B，2=C，3=D
  explanation: '这里写你的解析，或一个只有你们懂的小玩笑。'
},
```

每题第一次作答后锁定，不能重复计分；错误选项变红，正确答案变绿，同时显示解析。答错可继续，不影响生日礼物。总分为正确题数 / 总题数 × 100 并四舍五入。`scoreComments` 按 `min` 设置不同分数的评价。

## 拼图与长按

`puzzle.image` 控制原图，`puzzle.tolerance` 控制误差容许范围，默认 12（600 宽内部画布的约 2%）。缺口随机位于照片中部，拖到最右侧不会通过。手柄移动时，真实裁切的拼图片同步移动；松手比较位置误差，失败后平滑复位。

兼容鼠标和触摸 Pointer Events，也支持滑块聚焦后用左右方向键微调、Shift 加方向键快速移动、回车或空格验证。

`holdDuration: 2000` 表示长按两秒。松手、手指移出按钮、浏览器切到后台或窗口失焦都会取消并归零。桌面也可聚焦按钮后长按空格或回车。礼物卡片只有完成验证和长按后才会通过正常操作显示。

## 修改礼物与兑换券

编辑 `gifts` 数组，一项就是一张礼物卡和独立兑换券，可添加或删除；情书卡片会自动加在末尾。每项的 `id` 必须唯一，建议使用英文字母、数字和短横线，不能用保留名称 `letter`。

| 字段 | 内容 |
| --- | --- |
| `label` | 卡片标题，例如“神秘礼物 A” |
| `name` | 礼物名称 |
| `image` / `imageAlt` | 实物照片相对路径 / 图片说明 |
| `description` | 礼物介绍 |
| `reason` | 为什么选择送它 |
| `voucherNumber` | 独立兑换券编号 |
| `stamp` | 朱红色专属印章文字 |
| `redeemText` | “请凭此券向你的男朋友兑换礼品”等文案 |
| `voucherTitle` / `reasonTitle` | 可选，覆盖该张券的顶部标题和理由标题 |

`voucherTitle` 控制所有兑换券的顶部标题。已拆礼物会变成鼠尾草绿，并可反复查看；无需填写真实价格或交易信息。

礼物 A 已设置为现场两步揭晓。先显示钥匙纸袋与“先抬头，看着我”，你现场递出钥匙，让她按下实体钥匙；她点“我听见啦，揭晓礼物”后，网页才显示电动车与完整心意。网页不会播放车响，也不连接或控制实车。

第一步的图片、标题和文案位于 `gifts[0]`；第二步位于 `gifts[0].reveal`，支持 `buttonText`、`voucherTitle`、`name`、`image`、`imageAlt`、`redeemText`、`description`、`reasonTitle`、`reason`、`stamp`。当前图片为本地 SVG 插画，正式实车照只需放进 `assets/images/gifts/` 并修改 `reveal.image`，同时更新 `reveal.imageAlt`。不要改第一步图片为实车照片，以保留现场揭晓。

第二步图片与文案在确认后才加入页面，不提前加载电动车图片。打开卡片后再次查看会保留当前阶段；开启 `persistProgress` 后，刷新也会记住是否已揭晓。默认刷新仍从口令重新开始。普通礼物不设置 `reveal` 字段即可。

## 填写生日情书

编辑 `letter`。`paragraphs` 是段落数组，每一项是一整段文字，换段只需添加下一个字符串；不需要写 HTML。

```js
letter: {
  title: '写给我最喜欢的玮珈',
  date: '2026.12.24',
  salutation: '亲爱的某某：',
  paragraphs: [
    '这里是第一段。',
    '这里写一段你们真实的回忆。',
    '这里写你想认真告诉她的话。'
  ],
  signature: '你的落款',
  finalWish: '你们专属的生日祝福。',
  photo: 'assets/images/memories/us.jpg',
  photoAlt: '我们的合照'
},
```

网站已使用你填写的生日信，上方代码仅说明配置格式，不会显示到网页。`myNickname` 是资料配置，信里的称呼、落款由 `letter.salutation`、`letter.signature` 独立控制。

## 背景音乐（可选）

把有权使用的音频复制到 `assets/music/`，设置：

```js
music: { src: 'assets/music/birthday.mp3', volume: 0.35 }
```

空路径时没有音乐开关；配置后在主页面右上角出现音符按钮，寿星点击后才播放。不会自动播放或打断第一屏，适合 Safari 和微信内置浏览器的媒体限制。播放失败时会有提示。

## 刷新与本地保存

默认 `persistProgress:false`，刷新后重新输入口令。若设置 `true`，会在当前浏览器的 localStorage 保存答题、验证和拆礼物状态，不向服务器发送。更换设备或清理浏览器数据后不会保留。修改问题、密码、礼物或信件后旧记录会自动失效，避免错配。

开发时可临时设置 `debug:true`，右下角出现跳至拼图、长按和重置按钮；默认关闭，正式送出前务必关闭。该开关不接受 URL 参数，不能通过普通页面交互开启。

## 部署到静态网站服务

无需构建，部署目录就是包含 `index.html` 的 `birthday-website` 文件夹。所有资源使用相对路径，支持 GitHub Pages 子目录。

### GitHub Pages

1. 新建仓库，把 `birthday-website` 内的 `index.html`、`css`、`js`、`assets` 上传到仓库根目录。
2. 仓库 Settings → Pages → Deploy from a branch，选择 `main` 分支和 `/ (root)`。
3. 等待 GitHub 发布完成，打开提供的 HTTPS 链接，在手机浏览器和微信中自行试玩一遍。

也可以把整个文件夹提交到仓库，再用 `https://用户名.github.io/仓库名/birthday-website/` 访问。请勿把图片配置改成站点根路径。

### Netlify

在 Netlify 的手动部署入口拖入 `birthday-website` 文件夹即可。若从 Git 连接，Build command 留空，Publish directory 选择包含 `index.html` 的目录（位于仓库根时填 `.`）。不需要 Node 构建环境。

### 其他静态托管

直接上传 `index.html`、`css`、`js`、`assets`。不要只上传 HTML。上线前可不上传 `tests`、预览 PNG、`assets/create-demo-assets.py` 和文档，它们不是运行依赖。

部署会把前端文件提供给访问者。网站的生日口令只制造惊喜，不是隐私访问控制；不要把真正需要保密的内容放进公开静态站点。本项目不会替你自动上传或发布。

## 验证范围与开发测试

分项结果见 `CHECKS.md`。本机 Edge 浏览器进行了完整流程、触摸模拟和 320～1440px 布局测试；iPhone Safari、微信和 Android 真机尚需你上线后验证，不能把浏览器模拟当作真机测试。

若想复测，先启动上述 8080 静态服务器，再在另一个终端运行：

```powershell
python -m pip install playwright
python -X utf8 tests/test_site.py
python -X utf8 tests/test_edge_cases.py
python -X utf8 tests/test_gift_reveal.py
```

测试使用已安装的 Microsoft Edge，无需下载额外浏览器。此依赖只属于开发测试，网站运行完全不需要 Python 或 Playwright。测试以默认示例配置运行；更改个人资料后需对应修改测试数据。

送出前最后确认：保持 `debug:false`，核对照片、题目、礼物和情书；用实际手机完整走一遍，并检查分享链接的收件人和可访问范围。
