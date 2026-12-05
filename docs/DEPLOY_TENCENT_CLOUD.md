# 乾坤星穹 · 腾讯云静态托管上线手册

本项目为 **100% 纯前端静态单页应用（SPA）**，所有天文星历、八字、紫微、玄空与五脉合参运算均在用户手机/电脑浏览器本地完成，**无需任何后端服务器、数据库或云函数**。

---

## 一、构建命令与发布产物

在项目根目录 `/Users/yinfeng/orca/projects/乾坤星穹` 执行：

```bash
npm ci
npm run check:task
```

- **构建命令**：`npm run build`（底层为 `vite build`，Node 18+）
- **发布产物目录**：`dist/`
  - `dist/index.html` — 入口 HTML（含 PWA 与微信分享元标签）
  - `dist/manifest.webmanifest` — PWA 清单（支持手机「添加到主屏幕」全屏打开）
  - `dist/sw.js` — 轻量离线缓存脚本（HTML 采用 Network-First，更新即刻生效）
  - `dist/icons/` — `favicon.svg`、`apple-touch-icon.png`（180×180）、`icon-192.png`、`icon-512.png`
  - `dist/assets/` — 内容哈希命名的 JS/CSS（含懒加载 Three.js chunk，gzip 总计约 580 KB）

---

## 二、腾讯云推荐接入方案（已有已备案域名）

### 方案 A（最省事 · 推荐）：腾讯云 EdgeOne Pages

1. 进入腾讯云 **EdgeOne Pages** 控制台，新建项目：
   - **直接上传**：将本地 `dist/` 文件夹整体拖拽/上传发布；或
   - **Git 持续部署**：关联仓库，构建命令填 `npm run build`，输出目录填 `dist`。
2. 在「域名管理」中绑定已有已备案域名（建议使用独立二级域名，如 `cosmos.你的域名.com`）。
3. 按控制台提示在 DNSPod / 域名解析添加一条 **CNAME** 记录，并开启免费自动 **HTTPS（SSL）证书** + 强制 HTTPS 跳转。

### 方案 B（传统稳健）：腾讯云 COS 静态网站托管 + CDN

1. 在腾讯云 COS 新建存储桶（公有读私有写），在「基础配置 → 静态网站」中开启：
   - **索引文档**：`index.html`
   - **错误文档**：`index.html`（SPA 路由回退）
2. 将 `dist/` 内全部文件上传至存储桶根目录（控制台上传或 `coscmd upload -rs dist/ /`）。
3. 在「域名与传输管理 → 自定义 CDN 加速域名」绑定已备案域名，开启免费 SSL 证书、**HTTP/2**、**Gzip/Brotli 压缩**与**强制 HTTPS**。

---

## 三、CDN / 缓存头建议配置（避免用户卡旧版本）

| 路径规则 | `Cache-Control` 建议 | 说明 |
| :--- | :--- | :--- |
| `/index.html`、`/` | `no-cache, must-revalidate`（或 CDN `max-age=0`） | 每次发新版本时用户刷新立刻拿到新版 |
| `/sw.js`、`/manifest.webmanifest` | `no-cache, must-revalidate` | 确保 Service Worker 与 PWA 配置即时更新 |
| `/assets/*` | `public, max-age=31536000, immutable` | Vite 已带文件哈希，可长期强缓存实现秒开 |
| `/icons/*` | `public, max-age=86400` | 图标静态资源常规缓存 |

---

## 四、上线验收清单（含微信内置浏览器）

1. **HTTPS 访问**：打开 `https://<你的域名>/`，确认证书有效、页面首屏 3D 太阳系与三幕内容加载正常，控制台无报错。
2. **微信内测验证**：将链接发到微信文件传输助手，在 iOS / Android 微信内置浏览器直接点开，验证：
   - 出生时空选择器（含「新加坡」与「我的档案」本地保存）流畅无缩放；
   - 点击「复制图谱摘要」可成功复制到剪贴板并粘贴发送；
   - 第三幕「时空流转」五脉核心共识、适宜/注意/总结及 3×3 洛书九宫微图在手机宽度下无横向溢出。
3. **PWA 桌面图标验证**：在 iOS Safari 点底部「分享 → 添加到主屏幕」，确认应用图标显示「乾坤星穹」浑天星仪图标且打开为全屏无地址栏模式。
