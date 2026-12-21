# Lexifill 项目记录

## 目标

维护一款个人托福填词训练应用，也供项目作者学习前端编程。用户录入考试给出的词头、需要填写的词尾，以及可选的前文和后文，从词表生成复习题与可打印的导出文件。

## 实现与约定

- 访客统计使用 GoatCounter 私有后台。GitHub Actions 仓库变量 `GOATCOUNTER_CODE` 填账号子域名，配置后手动发布。仅正式站点启动时请求一次固定路径的计数图片，未配置时停用。账号代码会出现在公开构建中，禁止填入密码或令牌。

- V1.0 在公开站点默认展示公共词库，本机地址默认展示个人词表。公共词库由 `src/models/publicWords.json` 随应用构建，60 条自编搭配。复制到个人词表时按词头、词尾合并，个人修改不回写公共词库。仓库为 Shi-jieZhang/lexifill。
- 在本机静态子路径验证了停服后离线重载、个人词表保留和 320、390、768 像素宽度下的三个页面。移动端真机安装待验证。

- 工程名为 `lexifill`，页头品牌名为 Lexifill。React 与 TypeScript 源码由 Vite 构建成 `dist/` 静态站点。各模块职责见 [目录与数据流](docs/architecture.md)。
- 一条数据由 `id`、`head`、`tail`、`contexts` 组成。`contexts` 的每项存储 `before` 与 `after`。每个非空搭配是一道题，词尾逐格在题面输入，连字符和撇号预填。按回车或点击「检查答案」即可提交，留空任意一格计为答错，可重练。判分时将字母与分隔符合回完整词尾，忽略大小写。
- 本机开发和预览共用根目录的 `vocabulary.json`，保存配置后浏览器自动读取，网页编辑写回同一文件。个人配置由 Git 忽略。纯静态部署沿用 `tolef:v1:` 浏览器存储，继续兼容版本 1 JSON 备份。导入会合并相同词头和词尾的搭配。HTML 导出是独立的彩色阅读文件。
- `public/manifest.webmanifest` 提供安装元数据。构建通过实际产物生成离线资源清单及版本。GitHub Pages 通过相对路径部署，由手动触发的工作流发布。
- 首页图片 [`src/assets/study-desk.jpg`](src/assets/study-desk.jpg) 由内置图像生成工具生成。

<details>
<summary>首页配图的生成提示词</summary>

Photorealistic editorial still life, a wide landscape crop for the right-hand half of the homepage banner of a refined vocabulary study app. Close overhead oblique view of a small open cream grid-paper study notebook and a single fine pale wooden pencil placed diagonally across the pages. The notebook is on a dark deep forest-green matte desk, with one side of the notebook cut by the right edge of the composition. The open notebook has extremely faint paper grid lines, no letterforms or writing at all. Composition: place the notebook and pencil in the rightmost 60% of the frame, left third entirely dark forest-green negative space (#173b30). Warm natural sunlight from upper right, subtle directional shadows, tactile ivory paper. Contemporary independent stationery brand art direction, restrained teal-green and warm ivory tones, beautiful honest photograph with strong dark-to-light contrast. Wide 3:2. No typography, no logos, no hands, no additional objects.

</details>

## 复现

- 安装后运行 `npm run dev`。
- 使用 `npm test` 检查核心行为，使用 `npm run build && npm run preview` 验证生产版。
- 使用与发布步骤见 [README.md](README.md)。
