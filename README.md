# Primus Proxy

统一维护 **Mihomo / Clash** 与 **Loon** 个人代理配置，支持机场 / 自建 / 备用节点分流与在线生成。

**[打开在线配置生成器 →](https://primus-z-xt.github.io/Primus-Proxy/)**

## 核心特性

- **MetaCubeX 日更规则**：全量基于 `MetaCubeX/meta-rules-dat`，内置 `全球代理策略`、`日用/主力节点`、`备用节点`、`AI（固定美国）`、`Telegram`、`办公分流`、`Apple` 及可选 `Emby / Plex`。
- **按需勾选与测速**：表单选项初始全部关闭并标注**必选 / 可选**，选择状态保存在本地浏览器；支持自定义配置名称（默认 `Primus`）与每组独立可选 `url-test` / `fallback`（默认手动）。
- **防泄露与兼容**：双端内置防 DNS 泄露配置；Mihomo 自动为 REALITY VLESS 节点注入 `X25519MLKEM768` 与 `chrome` 指纹兼容参数。

## Mihomo / Clash 使用

1. 在 **Mihomo / Clash** 页签启用至少一个节点来源（`机场 / 自建 / 备用`）并填入 Clash 格式订阅（S-UI 需带 `format=clash`）。
2. 选择**日用节点**来源与地区、**AI** 来源；按需填写 **Emby / Plex**、测速开关或自定义名称。
3. 点击 **生成配置** 本地下载 YAML；需要跨设备或自动更新时，可点击 **生成订阅链接** 并一键导入 Mihomo / Clash 客户端。

## Loon 使用

1. 切换到 **Loon** 页签，选择启用的来源、日用地区与 AI 来源；按需填写 **Emby / Plex** 或 **公司 Wi-Fi 名称（SSID）**（填写后 `办公分流` 自动切换为 `ssid` 策略组，iOS 需授予 Loon 定位权限）。
2. 生成并一键导入 Loon 配置（或下载 `.lcf` 文件），也可直接使用仓库预设的公开静态配置 [Primus-Loon.lcf](./loon/Primus-Loon.lcf)（自建 + 备用、美国、手动）。
3. 在 Loon App 内手动添加对应的节点订阅资源，名称必须严格使用 **`机场` / `自建` / `备用`**（节点 URL 不写入配置文件）。

## 隐私与文档

- **隐私边界**：本地生成不上传任何链接与私有信息；生成的远程订阅 / Loon 私有链接等同密钥请勿公开分享；Emby / Plex 与公司 Wi-Fi SSID 均不写入 GitHub 或浏览器 `localStorage`。
- **延伸阅读**：[维护与架构](./docs/PRODUCTION_BASELINE.md) · [全栈部署 SOP](./docs/deployment/Primus-VPS-3XUI-Full-SOP.md) · [3x-ui REALITY 部署](./docs/deployment/Primus-VPS-3XUI-REALITY-SOP.md) · [变更记录](./docs/CHANGELOG.md) · [配置版本](./VERSION.json) · [Agent 指引](./AGENTS.md)
