# Cloudflare deployment

English · [简体中文](#简体中文) · [PWA build](../pwa/README.md)

Connect this repository's `main` branch to Pages or Workers. Leave Root directory blank to use the repository root. Builds need Python 3.10+; Workers also needs Node.js 22.12+ for Wrangler.

## Pages

In Workers & Pages, choose Create application → Continue to Pages and import the GitHub repository. Set:

| Field | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `python3 pwa/build.py` |
| Build output directory | `pwa-site/dist` |

Save and deploy. Use the production `*.pages.dev` address from the dashboard.

## Workers

Connect the GitHub repository in Workers & Pages and set:

| Field | Value |
| --- | --- |
| Worker name | `catgamer`, matching `wrangler.jsonc` |
| Production branch | `main` |
| Build command | Leave blank |
| Deploy command | `npx wrangler deploy` |

Wrangler runs the build configured in `wrangler.jsonc` and publishes `pwa-site/dist/`. Use the `*.workers.dev` address from the dashboard.

For either service, later pushes to `main` deploy automatically. Publish the complete output directory, including `icons/`.

## Verify

Open the production HTTPS address on iPad, add it to the home screen and launch that icon online until offline content is ready. Disconnect and reopen to check play, sound and hold-to-pause. See the [installation steps](../README.md#ipad).

Official references: [Pages static sites](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/) · [Workers build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

## 简体中文

将本仓库的 `main` 分支连接到 Pages 或 Workers，Root directory 留空，使用仓库根目录。构建需要 Python 3.10+；Workers 还需要 Node.js 22.12+ 运行 Wrangler。

### Pages

在 Workers & Pages 中选择 Create application → Continue to Pages，导入 GitHub 仓库，设置：

| 字段 | 填写 |
| --- | --- |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `python3 pwa/build.py` |
| Build output directory | `pwa-site/dist` |

保存并部署，使用控制台给出的 `*.pages.dev` 正式地址。

### Workers

在 Workers & Pages 中连接 GitHub 仓库，设置：

| 字段 | 填写 |
| --- | --- |
| Worker name | `catgamer`，与 `wrangler.jsonc` 一致 |
| Production branch | `main` |
| Build command | 留空 |
| Deploy command | `npx wrangler deploy` |

Wrangler 会执行 `wrangler.jsonc` 中配置的构建，发布 `pwa-site/dist/`。部署地址使用控制台给出的 `*.workers.dev` 地址。

两种服务连接好后，后续推送到 `main` 都会自动部署。每次发布包含 `icons/` 在内的完整输出目录。

### 验证

在 iPad 上打开正式 HTTPS 地址，添加到主屏幕，再从新图标联网打开，等离线内容就绪后断网重开，检查游戏、声音和长按暂停。详见 [安装步骤](../README.zh-CN.md#ipad)。

官方参考：[Pages 静态站点](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/) · [Workers 构建配置](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)。
