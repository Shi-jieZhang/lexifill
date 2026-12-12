# Lexifill · 托福填词练习

Lexifill 是一个可以离线使用的填词训练应用，界面名称为 **Tolef**。把考试给出的字母记为**词头**，把需要补全的字母记为**词尾**，再保存单词在题目中出现的前文或后文。

例如，词头为 `environ`，词尾为 `ment`，前文为 `protect the`。复习时会看到 `protect the environ____`，只需输入 `ment`。

## V1.0 快速开始

[打开 Lexifill](https://shi-jiezhang.github.io/lexifill/) 即可练习，无需注册。选择「公共词库 → 开始复习」，在横线上逐格补全词尾。按回车或点「检查答案」会立即判分，缺字计错。每轮结束可重练错题。

- **公共词库**包含 60 个带搭配的学术词汇，均为自编练习，未使用官方试题。点击「加入」即可复制到个人词表，已收录的词会合并搭配。
- **我的词表**可增删改查。选中的词库用于复习和导出。切换词库会重新开始一轮。公开站点只在当前浏览器保存个人词表，换设备或清理网站数据前请下载 JSON 备份。
- **手机安装**可在首页展开「安装到手机」查看方法与离线状态。首次使用请保持联网直到显示「已支持离线练习」。

维护公共词库时，编辑 [publicWords.json](src/models/publicWords.json)，每行依次为词头、词尾、前文和后文。发布新版后，用户已复制到个人词表的内容保持独立。请勿把私人词表放进公共词库或 `public/`。

## 本地运行

安装 Node.js 22.18 或更新版本，然后在项目根目录运行下面的命令。

```sh
npm ci
npm run dev
```

打开终端显示的本机地址。要验证离线功能，先构建应用，再启动预览。

```sh
npm test
npm run build
npm run preview
```

生产预览在 [127.0.0.1:8765](http://127.0.0.1:8765/) 打开。开发和生产预览共用项目根目录的词表文件。关闭服务器按 `Ctrl+C`。

## 编辑本机词表文件

在项目根目录编辑 `vocabulary.json` 的 `words` 数组。保存后，打开本机 Tolef 的浏览器会自动更新，通常约一秒。网页里添加、编辑、删除、导入词条或改颜色，也会写回同一个文件。请保留文件的 `format` 和 `version` 字段。

例如，可以往 `words` 数组追加下面的词条。`contexts` 可以留空，或填多组搭配。

```json
{
  "head": "environ",
  "tail": "ment",
  "contexts": [{ "before": "protect the", "after": "" }]
}
```

本机服务首次启动时会在文件缺失的情况下生成示例词表。`vocabulary.json` 是个人数据，已列入 `.gitignore`。服务暂时不可用时，已打开过的浏览器可以用上次读取的缓存复习，连接恢复后继续保存。

## 使用

- **词表**｜添加、搜索、编辑和删除词条。每个词可以添加多组搭配，每组填写前文、后文或两者。初次打开有六个示例，可一次移除。
- **填词复习**｜每组搭配生成一道题，题目随机排序。直接在题面逐格填写词尾，输入一个字母后自动跳到下一格。题目上方标出待填字母数，判分忽略大小写。复习结束后可重练答错或跳过的题目。
- **导出**｜按词头 A–Z 排序，词头相同时按词尾排序。分别选色后可以下载独立的 HTML 文件，或通过浏览器打印对话框保存 PDF。
- **备份**｜导入按词头和词尾合并搭配，保留已有词条。GitHub Pages 等纯静态站点使用浏览器存储，可用 JSON 备份在不同设备之间迁移。

部署后，在手机或电脑浏览器中打开同一个 HTTPS 链接即可使用。在支持安装的浏览器中，还可以通过菜单安装应用或添加到主屏幕。首次联网打开后，离线缓存准备就绪时可以断网使用。[^pwa]

## 从代码学起

先录入一条自己的单词。然后从 [WordEditor.tsx](src/components/WordEditor.tsx) 的 `save` 读起，找到 [App.tsx](src/App.tsx) 的 `saveWord`，再进入 [db.ts](src/database/db.ts) 看数据如何保存。回到页面时，[WordCard.tsx](src/components/WordCard.tsx) 会使用更新后的数据渲染表格。

想了解词表、复习和导出各自使用哪些模块，见[目录与数据流](docs/architecture.md)。

## 发布到 GitHub Pages

1. 将源码提交并推送至 GitHub 仓库的 `main` 分支。
2. 在仓库的 **Settings → Pages** 把 **Source** 设为 **GitHub Actions**。
3. 在 **Actions → Check and publish Lexifill** 选择 `main` 并点击 **Run workflow**。它会执行测试，构建并发布 `dist/`。
4. 打开工作流给出的 Pages HTTPS 地址。若之前在另一个地址保存过词表，可用 JSON 备份迁移。[^pages]

首次提交与推送可以按以下顺序操作。将 `YOUR-USER` 和仓库名替换成实际值。

```sh
git status --short
git add -- .
git diff --cached --stat
git commit -m "Build the Lexifill word completion app"
git remote add origin https://github.com/YOUR-USER/lexifill.git
git push -u origin main
```

项目采用 [MIT License](LICENSE)。

[^pwa]: [MDN 关于在各平台安装网页应用的说明](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing)
[^pages]: [Vite 的 GitHub Pages 部署说明](https://vite.dev/guide/static-deploy.html#github-pages)
