# Code overview

English · [简体中文](#简体中文) · [CatGamer](../README.md)

The PWA, Android APK and experimental Xiaohongshu mini-tool share one game and have separate build outputs.

## Structure

| Path | Purpose |
| --- | --- |
| [game/](../game/README.md) | Shared game, sound, settings, translations and owner hold |
| [pwa/](../pwa/README.md) | Web installation, offline cache, updates and icons |
| [android/](../android/README.md) | Android shell, native controls and APK packaging |
| [minitool/](../minitool/README.md) | Xiaohongshu container adapter and upload ZIP |
| `scripts/check.cjs` | Build web assets and run checks |
| `wrangler.jsonc` | Workers build and static asset configuration |

Build steps are in each directory's README. Web hosting settings are in the [Cloudflare guide](CLOUDFLARE.md). Git excludes build outputs in `game/dist/`, `android/build/`, `pwa-site/dist/`, `minitool/dist/` and `artifacts/`.

## Versions

Each build reads `version` from `package.json`. Increment `catgamer.androidVersionCode` for each APK update; PWA and mini-tool revisions are generated from build contents. Shared code changes need a new build for each target.

## Checks

Use Python 3.10+ and Node.js 22.12+. Run from the repository root:

```sh
node scripts/check.cjs
```

This builds the web assets and runs the existing version, language, offline, touch, native-flow, motion and audio checks. Use `node scripts/check.cjs --pwa` for PWA checks only. Check system gestures, vibration and speakers on physical tablets.

## 简体中文

PWA、安卓 APK 与小红书小工具试用包共用一套游戏代码，分别构建发布。

### 结构

| 路径 | 用途 |
| --- | --- |
| [game/](../game/README.md#简体中文) | 共用游戏、声音、设置、翻译与主人长按 |
| [pwa/](../pwa/README.md#简体中文) | 网页安装、离线缓存、更新与图标 |
| [android/](../android/README.md#简体中文) | Android 外壳、原生控制与 APK 打包 |
| [minitool/](../minitool/README.md#简体中文) | 小红书容器适配与上传 ZIP |
| `scripts/check.cjs` | 构建网页资源并运行检查 |
| `wrangler.jsonc` | Workers 构建与静态资源配置 |

构建步骤见各目录 README，网页托管配置见 [Cloudflare 指南](CLOUDFLARE.md#简体中文)。`game/dist/`、`android/build/`、`pwa-site/dist/`、`minitool/dist/` 和 `artifacts/` 中的构建产物不提交到 Git。

### 版本

各端从 `package.json` 读取 `version`。每次 APK 更新递增 `catgamer.androidVersionCode`，PWA 和小工具修订号按构建内容自动生成。共用代码修改后，各端分别重新构建。

### 检查

使用 Python 3.10+ 和 Node.js 22.12+，在仓库根目录运行：

```sh
node scripts/check.cjs
```

入口构建网页资源，运行已有的版本、语言、离线、触控、原生流程、运动与音频检查。只检查 PWA 时使用 `node scripts/check.cjs --pwa`。系统手势、震动和扬声器需在实体平板上检查。
