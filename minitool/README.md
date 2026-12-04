# Xiaohongshu mini-tool

English · [简体中文](#简体中文) · [Code overview](../docs/ARCHITECTURE.md)

An experimental upload target using the shared game. It keeps prey, colors, sounds, timers and hold-to-pause controls. Settings use Xiaohongshu Storage; supported clients also provide capture vibration, window information and screen-on control during play.

## Build and check

Use the repository's Node.js version and Python 3.10+. From the repository root:

```sh
npm ci
python3 minitool/build.py
node minitool/test-platform.cjs
```

The build uses the existing esbuild dependency, targets ES2017 / Chrome 61, and checks the directory and ZIP. Output: `artifacts/CatGamer-Xiaohongshu-<version>.zip`. Upload this ZIP directly to Xiaohongshu's mini-tool creator platform.

`platform.js` handles the host APIs, `runtime.js` connects them to the game, and `layout.css` handles safe areas and older CSS. `build.py` adapts and packages shared source; `validate.py` checks the delivery files.

Check each release against the [current container documentation](https://miniapp-sandbox.xiaohongshu.com/minitool/doc) and the skill supplied by the upload page. Complete the creator-platform simulator, Android QR-code and iOS QR-code tests with the same ZIP. Check sound, vibration, gestures, storage, resizing and background recovery. Chrome 61 CSS compatibility and performance still need device testing; an ordinary browser preview does not verify the container.

## 简体中文

本目录是共用游戏的小红书小工具试用包，保留猎物、配色、声音、时长和长按暂停。设置通过小红书本地缓存保存；支持的客户端还可提供抓住震动、窗口信息和游戏时屏幕常亮。

### 构建与检查

使用仓库要求的 Node.js 版本和 Python 3.10+，在仓库根目录运行：

```sh
npm ci
python3 minitool/build.py
node minitool/test-platform.cjs
```

构建使用已有的 esbuild 依赖，目标为 ES2017 / Chrome 61，并检查产物目录与 ZIP。输出为 `artifacts/CatGamer-Xiaohongshu-<版本>.zip`，直接把这个 ZIP 上传至小红书小工具创作平台。

`platform.js` 对接宿主接口，`runtime.js` 连接游戏，`layout.css` 处理安全区和旧版 CSS。`build.py` 适配并打包共用源码，`validate.py` 检查交付文件。

每次发布前，对照[当前容器文档](https://miniapp-sandbox.xiaohongshu.com/minitool/doc)和上传页提供的 skill 检查。使用同一个 ZIP，完成创作平台模拟器、Android 真机扫码和 iOS 真机扫码测试，重点查看声音、震动、手势、设置保存、尺寸变化和后台恢复。Chrome 61 CSS 兼容性与性能仍需设备实测，普通浏览器预览不能代替容器验证。
