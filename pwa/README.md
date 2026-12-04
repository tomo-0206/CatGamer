# PWA

English · [简体中文](#简体中文) · [Code overview](../docs/ARCHITECTURE.md)

This directory adds iPad home screen installation and offline support to the shared `game/` code.

## Files

| File | Purpose |
| --- | --- |
| `pwa.js`, `pwa.css` | Installation, update controls and web layout |
| `sw.js` | Offline caching and version checks |
| `icons/` | Home screen icons |
| `make-icons.py` | Redraw icons; requires Pillow |
| `build.py`, `serve.py` | Build and preview the website |

## Build and preview

Run from the repository root with Python 3.10+:

```sh
python3 pwa/build.py
python3 pwa/serve.py
```

Open `http://127.0.0.1:8766/`. For a tablet on the same Wi-Fi, use `python3 pwa/serve.py --bind 0.0.0.0` and open `http://<computer-LAN-IP>:8766/`. Tablet offline installation requires HTTPS.

The build writes `pwa-site/dist/` and `artifacts/CatGamer-PWA-<version>.zip`.

## Deploy

Publish the complete `pwa-site/dist/` directory to an HTTPS host. Use the [Cloudflare guide](../docs/CLOUDFLARE.md) for Pages or Workers. Installation and play instructions are in the [main README](../README.md#ipad).

## 简体中文

本目录将共用的 `game/` 代码打包为可添加到 iPad 主屏幕、离线游玩的 PWA。

### 文件

| 文件 | 用途 |
| --- | --- |
| `pwa.js`、`pwa.css` | 安装、更新入口与网页布局 |
| `sw.js` | 离线缓存与版本校验 |
| `icons/` | 主屏幕图标 |
| `make-icons.py` | 重绘图标，需要 Pillow |
| `build.py`、`serve.py` | 构建与预览站点 |

### 构建与预览

使用 Python 3.10+，在仓库根目录运行：

```sh
python3 pwa/build.py
python3 pwa/serve.py
```

本机打开 `http://127.0.0.1:8766/`。平板与电脑连接同一个 Wi-Fi 时，使用 `python3 pwa/serve.py --bind 0.0.0.0`，再打开 `http://<computer-LAN-IP>:8766/`。平板离线安装需要 HTTPS。

构建产物为 `pwa-site/dist/` 和 `artifacts/CatGamer-PWA-<version>.zip`。

### 部署

将完整的 `pwa-site/dist/` 发布到 HTTPS 托管。Pages 或 Workers 配置见 [Cloudflare 指南](../docs/CLOUDFLARE.md#简体中文)，安装与玩法见 [首页说明](../README.zh-CN.md#ipad)。
