# Shared game code

English · [简体中文](#简体中文) · [Code overview](../docs/ARCHITECTURE.md)

The PWA, Android APK and experimental Xiaohongshu mini-tool use the game in this directory.

## Files

| File | Purpose |
| --- | --- |
| `source.html` | Game UI, prey movement, sound, settings and usage notes |
| `shell.html` | Page template |
| `tablet.css`, `tablet.js` | Tablet layout and touch interactions |
| `i18n.js` | Chinese/English translations and language selection |
| `state-bridge.js` | State interface with the platform shell |
| `owner-lock.js` | Hold-to-pause detection |
| `build.py`, `serve.py` | Build and serve the shared preview |

## Preview

Run from the repository root with Python 3.10+:

```sh
python3 game/build.py
python3 game/serve.py
```

Open `http://127.0.0.1:8765/`. For a tablet on the same Wi-Fi, start the server with `python3 game/serve.py --bind 0.0.0.0` and open `http://<computer-LAN-IP>:8765/`.

After shared code changes, rebuild each target. See the [code overview](../docs/ARCHITECTURE.md#checks) for checks.

## 简体中文

本目录存放 PWA、安卓 APK 和小红书小工具试用包共用的游戏代码。

### 文件

| 文件 | 用途 |
| --- | --- |
| `source.html` | 游戏界面、猎物运动、声音、设置与使用提示 |
| `shell.html` | 页面模板 |
| `tablet.css`、`tablet.js` | 平板布局与触控交互 |
| `i18n.js` | 中英文翻译与语言选择 |
| `state-bridge.js` | 与平台外壳之间的状态接口 |
| `owner-lock.js` | 长按暂停判定 |
| `build.py`、`serve.py` | 构建并运行共用预览页 |

### 预览

使用 Python 3.10+，在仓库根目录运行：

```sh
python3 game/build.py
python3 game/serve.py
```

本机打开 `http://127.0.0.1:8765/`。平板与电脑连接同一个 Wi-Fi 时，改用 `python3 game/serve.py --bind 0.0.0.0` 启动，再打开 `http://<computer-LAN-IP>:8765/`。

共用代码修改后，各端分别重新构建。检查命令见 [代码总览](../docs/ARCHITECTURE.md#检查)。
