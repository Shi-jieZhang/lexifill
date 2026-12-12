# Lexifill 项目约定

- React、TypeScript 源码通过 Vite 构建到 `dist/`。保持静态资源的构建路径相对，兼容仓库子路径部署。
- 组件与页面分别放在 `src/components/` 和 `src/pages/`。数据类型与校验放在 `src/models/`，排序、出题和导出放在 `src/services/`，本地持久化放在 `src/database/`。
- 本机词表使用根目录的 `vocabulary.json`，该个人数据文件不入库。保留纯静态部署的浏览器词表和版本化 JSON 备份读入能力。离线缓存清单和版本由构建生成。
- 使用 `npm test` 运行核心测试，`npm run build` 验证类型和生产构建。开发使用 `npm run dev`，生产与离线预览使用 `npm run preview`。
