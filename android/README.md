# Android APK

English · [简体中文](#简体中文) · [Code overview](../docs/ARCHITECTURE.md)

An Android 8.0+ WebView shell that bundles the shared game for offline play.

## Files

| File | Purpose |
| --- | --- |
| `app/src/main/java/com/catgamer/play/MainActivity.java` | WebView, screen pinning and vibration interfaces |
| `app/src/main/AndroidManifest.xml`, `app/src/main/res/` | Manifest template, native strings and app resources |
| `native.js`, `native.css` | Connect the shared page to Android controls |
| `prepare-assets.py` | Prepare local web assets and versioned manifest |
| `build.py` | Compile, package and sign the APK |

## Build

Install Android SDK Platform 35, Build Tools 35.0.0 and JDK 21. Set their paths and run from the repository root:

```sh
export CATGAMER_ANDROID_SDK=/path/to/android-sdk
export CATGAMER_JAVA_HOME=/path/to/jdk-21
python3 android/build.py
```

The build prepares web assets automatically. It writes `artifacts/CatGamer-<version>.apk` and a sharing folder at `artifacts/CatGamer-Android/` containing the APK and bilingual `readme.txt`. Upload those two files to your download host.

Builds use the local test key at `android/signing/test.jks`; retain the same key for updates to existing installations. Store releases need a separate release-signing setup.

Installation and play instructions are in the [main README](../README.md#android-tablets). Check commands are in the [code overview](../docs/ARCHITECTURE.md#checks).

## 简体中文

适用于 Android 8.0+ 的 WebView 外壳，将共用游戏随包提供，安装后离线运行。

### 文件

| 文件 | 用途 |
| --- | --- |
| `app/src/main/java/com/catgamer/play/MainActivity.java` | WebView、固定屏幕与震动接口 |
| `app/src/main/AndroidManifest.xml`、`app/src/main/res/` | 清单模板、原生文案与应用资源 |
| `native.js`、`native.css` | 将共用页面连接到 Android 控制接口 |
| `prepare-assets.py` | 准备本地网页资源与带版本的清单 |
| `build.py` | 编译、打包并签名 APK |

### 构建

安装 Android SDK Platform 35、Build Tools 35.0.0 和 JDK 21。设置路径后，在仓库根目录运行：

```sh
export CATGAMER_ANDROID_SDK=/path/to/android-sdk
export CATGAMER_JAVA_HOME=/path/to/jdk-21
python3 android/build.py
```

构建会自动准备网页资源，生成 `artifacts/CatGamer-<version>.apk`，并在 `artifacts/CatGamer-Android/` 中放好 APK 和中英双语 `readme.txt`。将这两个文件上传下载网盘即可。

当前构建使用本地测试密钥 `android/signing/test.jks`；覆盖更新已有安装时需保留同一密钥。上架商店需要另行配置正式发布签名。

安装与玩法见 [首页说明](../README.zh-CN.md#安卓平板)，检查命令见 [代码总览](../docs/ARCHITECTURE.md#检查)。
