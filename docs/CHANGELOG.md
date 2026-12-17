# Changelog

## 2026-12-17 · Builder 极简重构、Loon `http://` 测速兼容与 Emby 排除日本（Mihomo v24 / Loon v39）

- **Loon GUI 编辑策略组兼容修复**：将 `loon/template.lcf`、`loon/Primus-Loon.lcf` 的 `proxy-test-url` 与 `LOON_AUTO_SUFFIX` 由 `https://www.gstatic.com/generate_204` 改为 `http://www.gstatic.com/generate_204`，解决 Loon App 内编辑策略组类型时提示「不支持 https」无法保存的问题（Mihomo 仍保持 `https://`）。
- **Builder 界面重构（四步紧凑布局）**：
  - 顶部精简为配置名称 + `Mihomo / Clash | Loon` 切换；第一步整合来源多链接（`机场` / `自建` / `备用` 全部支持 `+ 添加一条`）及上移的「多台节点聚合订阅工具」（Loon 模式默认展开，Mihomo 支持一键填入自建框）。
  - 核心地区首屏精简为 5 个高频国家（港 / 台 / 新 / 日 / 美，移除首屏英国），其余 16 个国家收进「更多国家 / 地区」折叠抽屉；日用地区与 Emby 地区改为**可选**（不选默认包含全部地区）。
  - 策略组保持默认手动选择（仅展示 `url-test` / `fallback` 两个互斥开关并附带实时状态徽标）。
  - 第三步统一收拢 `Emby / Plex`、Loon `办公分流 SSID`、Mihomo `内核兼容模式` 为折叠抽屉；第四步折叠 Config Preview 并在生成后自动展开。
- **Emby 规则简化与排除日本**：移除 `BACKUP_LARGE_TRAFFIC_REGEX`（「备用大流量」）硬编码正则，所有来源统一处理；新增可选 `emby.exclude_jp`（排除日本节点，并与 `ai_isp_only` 兼容组合）。
- **版本与部署**：升级 Mihomo 至 v24、Loon 至 v39，更新 `cloudflare/primus-config.js`（`X-Primus-Worker-Revision: 2026-12-builder-v2-http-probe`）；合并 `main` 前先部署新版 Cloudflare Worker。

## 2026-12-15 · 修复 Mihomo 在内置精简 GEOSITE.dat 客户端的兼容性（Mihomo v23）

- 将 Mihomo 模板中的 MetaCubeX 细分规则（`AI`、`Telegram`、`TelegramIP`、`DouYin`、`XiaoHongShu`、`SpeedtestInternational`）由本地 `GEOSITE` / `GEOIP` 查找改为通过 jsDelivr CDN 拉取 MetaCubeX `meta` 分支 `rule-providers`（`proxy: DIRECT`），修复 FlClash 等客户端因内置精简 `GEOSITE.dat` 缺少 `douyin` 等分类导致配置加载失败的问题。
- 仅升级 Mihomo 至 v23（Loon 保持 v38 不变）；Cloudflare Worker 实时拉取 `main` 模板与版本清单，无需重新部署。

## 2026-12-15 · 全量切换 MetaCubeX 日更规则集并新增 Telegram 策略组（Mihomo v22 / Loon v38）

- **全量迁移至 MetaCubeX 日更开源规则集**：
  - Mihomo `template.yaml` 移除 `kelee.one` / `rule.kelee.one` 外部 `rule-providers`，改为原生内置 `GEOSITE`（`category-ai-!cn`、`telegram`、`douyin`、`xiaohongshu`、`ookla-speedtest`）与 `GEOIP,telegram,📲 Telegram,no-resolve`，`geox-url.asn` 同步切换至 MetaCubeX `GeoLite2-ASN.mmdb`。
  - Loon `template.lcf` 与静态快照 `Primus-Loon.lcf` 全量切换至 MetaCubeX `country.mmdb` / `GeoLite2-ASN.mmdb` 与 `geosite/classical/*.list`（含 `category-ai-!cn`、`telegram`、`xiaohongshu`、`douyin`、`ookla-speedtest`、`apple-cn`、`apple`、`microsoft@cn`、`private`、`cn`），并在 `[Rule]` 显式放置带 `no-resolve` 的 Telegram IPv4/IPv6 CIDR、LAN CIDR 及 `GEOIP,CN,DIRECT,no-resolve`，杜绝远程 IP 列表触发本地 DNS 解析。
- **新增独立 Telegram 策略组**：Mihomo（`📲 Telegram`）与 Loon（`Telegram`）均可独立在日用节点（`🚀 日用节点` / `主力节点`）与备用节点（`🛟 备用节点` / `备用节点`，仅启用备用来源时显示）之间手动切换。
- **版本与部署**：升级 Mihomo 至 v22、Loon 至 v38，更新 `cloudflare/primus-config.js`（`X-Primus-Worker-Revision: 2026-12-metacubex-telegram`）与 Builder、回归测试；合并 `main` 前需先部署新版 Cloudflare Worker。

## 2026-12-15 · Loon 插件调整：新增 Siri 大模型、移除 Kelee 节点检测工具（Loon v37）

- Loon 模板与默认静态快照 `[Plugin]` 新增 `Siri 大模型` 插件（`https://raw.githubusercontent.com/githubdulong/Script/master/BabyBackup/siri-llm/Siri.LLM.lpx`）。
- 移除 Kelee 的节点检测工具插件（`Node_detection_tool.lpx`，主页 `https://hub.kelee.one`），保留另一款节点检测工具插件（`nodecheck.lpx`）。
- 仅升级 Loon 至 v37（Mihomo 保持 v21 不变）；Worker 实时拉取 `main` 模板与版本清单，无需重新部署 Cloudflare Worker。

## 2026-12-14 · Loon 支持可选公司 Wi-Fi 自动办公分流（Loon v36）

- Loon 生成器与 Worker 新增可选私有字段 `office_ssids`（「公司 Wi-Fi 名称（SSID）」），支持逗号或换行分隔多名称；填写后将 `办公分流` 自动生成为 `ssid` 策略组（`default = DIRECT, cellular = DIRECT, "<SSID>" = 全球代理策略`），留空仍为 `select` 手动选择。
- 私有 SSID 不写入 GitHub 与浏览器 `localStorage`，仅在生成远程 Loon 配置时保存至私有 KV；旧 KV 记录向后兼容。
- 仅升级 Loon 至 v36（Mihomo 保持 v21 不变），更新 `X-Primus-Worker-Revision: 2026-12-loon-office-ssid` 并补充正/反例与隐私回归测试。

## 2026-12-14 · 合并办公分流、携客云直连、内置 Emby 关键词与生成器文案更新（Mihomo v21 / Loon v35）

- 合并原有 `番茄`、`抖音`、`小红书` 策略组为单一 `🏢 办公分流` / `办公分流`（默认 `DIRECT`，连公司 Wi-Fi 时可一键切换至 `全球代理策略`），三类应用流量全部归入该组。
- 新增 `xiekeyun.com`（携客云）固定直连规则（`DOMAIN-SUFFIX,xiekeyun.com,DIRECT`）。
- 内置 Emby 服务商 4 条关键词规则：`223789`、`duckb1rd` 固定直连（`DIRECT`）；`ufvvlvbs`、`023168` 在启用 Emby 时走 `📺 Emby` / `Emby`，未启用或使用静态快照时自动走 `🌐 全球代理策略` / `全球代理策略`，并完整保留生成器新增私有 Emby/Plex 服务器功能。
- 生成器页面与 `README.md` 将 `Clash Verge Rev` 统一调整为 `Mihomo / Clash 客户端`；同步更新 Worker（`X-Primus-Worker-Revision: 2026-12-office-emby`）、Builder、模板、静态快照与回归测试。

## 2026-12-12 · 新增可切换 Apple 策略组（Mihomo v20 / Loon v34）

- Mihomo 与 Loon 两端新增 `🍎 Apple` / `Apple` 策略组（默认 `DIRECT`，可按需切换至 `全球代理策略`），覆盖 Apple ID 登录与账号切换、App Store、iCloud、Apple TV 等服务，避免仅直连 `apple-cn` 导致的账号认证半直连/半代理卡顿；`AI` 规则仍排在前面，`apple-cn` 始终直连。
- Loon `[General]` 的 `skip-proxy` 补充 `captive.apple.com,*.push.apple.com`。
- Builder、Cloudflare Worker（`X-Primus-Worker-Revision: 2026-12-apple-group`）、模板与 Loon 静态快照同步更新并补充回归测试；合并 `main` 前需先部署新版 Worker。

## 2026-12-12 · Mihomo 内置 TUN 防泄露默认参数（Mihomo v19）

- `mihomo/template.yaml` 新增 `tun:` 默认防泄露参数（`enable: false`、`stack: mixed`、`auto-route: true`、`auto-detect-interface: true`、`strict-route: true`、`dns-hijack: ["any:53", "tcp://any:53"]`），将 TUN 开关交由各客户端控制，开启 TUN 时自动继承严格路由与双协议 53 端口劫持，无需再手动配置客户端覆写。
- 仅升级 Mihomo 配置版本至 v19，Loon 保持 v33 不变；补充 Mihomo `tun:` 回归断言。Worker 实时拉取 `main` 模板，无需重新部署。

## 2026-12-12 · 防 DNS 泄露配置加固（Mihomo v18 / Loon v33）

- Mihomo 模板开启 `respect-rules: true`，将默认 `nameserver` 切换为走代理的海外纯 IP DoH（`1.1.1.1` / `8.8.8.8`），并通过 `nameserver-policy` 与 `direct-nameserver` 将国内及直连域名分流至阿里/腾讯 DoH，同时保留 `proxy-server-nameserver` 与 `default-nameserver`，补充 NTP / STUN `fake-ip-filter`。
- Loon 模板与默认静态快照移除裸 `dns-server = system`，改为公共 DNS 引导（`223.5.5.5, 119.29.29.29`）+ 加密 `doh-server`（阿里/腾讯 DoH）+ `hijack-dns = *:53`，与既有 `Prevent_DNS_Leaks.lpx`、`Block_HTTPDNS.lpx` 协同防泄露。
- 同步升级 `VERSION.json`、模板与静态快照版本头及回归测试断言；Worker 实时拉取 `main` 模板与版本清单（`cacheTtl: 0`），无需重新部署 Cloudflare Worker。

## 2026-11-08 · 自动检查间隔60秒（Mihomo v17 / Loon v32）

- Builder与Worker的url-test、fallback健康检查统一为60秒；保持默认关闭、测速地址、超时和互斥行为不变。上游订阅更新间隔不变。
- 同步版本、模板和Loon静态快照；旧动态订阅更新配置即可生效，无需重建KV。

## 2026-11-07 · HTTPS 测速与按卡片 fallback（Mihomo v16 / Loon v31）

- 日用、备用、AI、Emby 四类卡片新增默认关闭的故障切换，支持两端本地生成、在线订阅及本机选择保存；与自动择优互斥。旧KV未设置该项时仍为手动。
- 自动组及 Loon 节点测速统一为 HTTPS gstatic 204；直连网络连通性检查地址保持原样。fallback 按原顺序使用首个可用节点，不改变来源、地区筛选或私有分流。
- 同步模板、静态 Loon 快照、版本头及回归测试；保留命名功能与 REALITY 兼容覆写。

## 2026-11-07 · 配置名称（版本保持 Mihomo v15 / Loon v30）

- 新增两端共用的配置名称，默认为 Primus，支持自定义与本机保存，留空回退默认。
- 本地下载、在线响应文件名和配置标题、Clash 一键导入及 Loon URL 文件名同步使用所选名称；中文通过 UTF-8 文件名和 Base64 标题传递。
- 旧订阅未设置名称时默认 Primus，旧 Loon URL 继续支持；修改页面名称后要求重新生成远程订阅，既有 KV 不重写。
- 名称限制文件路径/控制字符；节点、规则、配置正文和静态快照不变，故不升级配置版本。新增默认/中文名称、响应头与旧链接回归测试。

## 2026-11-07 · REALITY 兼容及按需选择（Mihomo v15 / Loon v30）

- Builder / Worker 的 Mihomo Provider（含历史 KV 渲染）对 REALITY VLESS 自动启用 X25519MLKEM768，并使用 chrome 指纹；保留其他协议与备用前缀。
- 两端生成器所有勾选项初始关闭；选择存储版本更新一次，此后仍保存主动选择，不重写已有远程 token 或 KV。
- Loon 输出与 v30 独立静态预设不变；说明其与空白表单的区别。
- 增加 REALITY、本地/远程一致性和空白输入回归；用真实 Mihomo v1.19.32 验证表达式生效。
- 新增 Debian 12 / 3x-ui 操作说明；用户选择手动添加入站，不创建面板部署 API 令牌。
- Worker 仍需独立发布，源码提交不能代替 Worker / Pages 上线验收。

## 2026-11-03 · 默认来源、Loon 快照与安全整理（不升级配置版本）

- 新打开的 Builder 默认选择自建和备用，机场保留兼容但默认关闭；日用地区默认美国。已有浏览器保存的选择不强制重置。
- Mihomo / Loon 的自动测速保持手动可选，修正 Emby 地区扩展覆盖本地选择保存导致的 `auto_select` 丢失；Loon 变更测速选项后需重新生成配置。
- 将 Loon 公开静态快照同步至 v30，并按 Builder 当前默认选择只引用自建和备用、美国地区，不嵌入 Emby/Plex 私有配置；动态模板仅修订过时的说明性注释。
- 公开测试中的静态订阅 token 改为虚构样例，并增加默认设置、快照与 Worker 输出一致性的回归测试；旧 token 若真实有效仍须在 Cloudflare KV/客户端迁移完成后使其失效，修改测试文件不能使 Git 历史中的标识失效。
- 增加 PR / main 的 Node 回归测试工作流，补充 README、生产维护说明。本次仓库整理不要求重新部署 Worker，也不触碰 VPS 的 HY2 / Reality 入站。


## 2026-11-02 · Mihomo v14

- 更新备用「大流量」节点识别正则：补齐 `su-or-vl/tj`、`pp-or-tj`、`bb-zen-vl` 与 `US-ZEN-GOLD-*`，此前这 9 个节点不会被 Emby 备用线路选中。
- 以实际订阅（49 个节点，其中大流量组 19 个）验证：组内命中 10/19 → 19/19，组外误伤 0。
- Builder 与 Worker 同步修改；Mihomo 配置版本 v13 → v14，Loon 不变。

## 2026-11-02 · Worker 静态订阅路由

- 新增 `GET /s/<token>`：从 KV 读取 `sub:<token>` 并原样返回（`text/yaml` + CORS），用于托管只含部分节点的上游订阅。
- 订阅内容存放在 KV，不进入仓库，避免节点 UUID 出现在公开代码里；token 长度限制 8–64 位，未命中返回 404。
- `X-Primus-Worker-Revision` 更新为 `2026-11-static-sub`。
- Mihomo / Loon 的配置输出与版本号不变。

## 2026-11-02 · Loon v30

- 生成器页面重构：备用节点独立成卡片，Mihomo 与 Loon 两个页签的每个节点组卡片各带一个「自动选择最快节点」勾选框。
- 修复 v13 引入的重复勾选框（同一 `id` 渲染两次，第二个不可用）。
- Loon 侧新增可选 `url-test` 支持：主力节点 / 备用节点 / AI / Emby 可分别开启，参数 `url = http://cp.cloudflare.com/generate_204`、`interval = 600`；未勾选时输出与 v29 一致。
- Worker 新增 `auto_select` 字段解析，`X-Primus-Worker-Revision` 更新为 `2026-11-loon-auto-select`。
- **Loon 的 url-test 写法未经真机验证**，请在 Loon 内导入后确认策略组正常。
- Mihomo 生成逻辑不变，配置版本保持 v13。

## 2026-11-02 · Mihomo v13

- 生成器新增“自动选择最快节点”开关，可分别为 日用 / 备用 / AI / Emby 四个节点组开启 `url-test`；未勾选时输出与 v12 完全一致。
- 健康检查地址使用 `https://cp.cloudflare.com/generate_204`，`interval: 300`、`tolerance: 50`、`lazy: false`。
- Builder 本地生成与 Worker 远程生成同步支持；请求体新增可选 `auto_select` 字段，旧配置和旧 KV 记录缺少该字段时按 `false` 处理，行为不变。
- 切板类分组（全球代理策略 / 番茄 / 抖音 / 小红书）保持 `select`，不参与自动测速。
- 新增 `cloudflare/primus-config.auto-select.test.mjs` 覆盖开启、关闭、部分开启、旧记录兼容与 POST 规范化；Loon 输出未改动。

## 2026-10-28 · VPS 维护基线与 SOP 精简

- 部署基线更新为 Debian 12、S-UI 1.6.6 / sing-box 1.14.4，补充系统/内核升级、公钥专用 SSH、Cloudflare 源站端口限制、日志容量与无效网卡配置修复。
- 核实 node 灰云与面板/订阅橙云分工；实际 12 份订阅升级前后及重启后逐字一致，未按数据库中间模板误改节点地址。
- 加入代理承载 SSH 时的独立维护任务、定时回滚及重启验收；UDP 调优按官方依据和错误增量评估，本次保留原参数。
- 明确服务器侧与客户端线路验收边界，以及 Plex 源站当时不可达、此次未通过的状态；本机备份保留，不新增异地备份。
- 通读重整部署与维护文档，移除重复流程、旧迁移数量和写死的旧配置版本；生成代码、Worker/KV 与 Mihomo/Loon 配置版本不变。

## 2026-10-16 · 文档入口整理

- README 精简为用途、生成器入口、Clash / Loon 使用步骤和必要提醒；纠正过时的 Clash Emby 子组描述。
- 新增根目录 `AGENTS.md`，要求先检查目标分支实际代码，说明修改范围、验证与提交 / 部署的区别。
- 技术细节保留在维护说明与部署 SOP，统一 Agent 阅读入口，补齐 Pages 发布清单和 Loon 导入数据说明。
- 本次仅修改文档，配置版本和运行逻辑不变，无需部署 Worker。

## 2026-10-16 · Mihomo v12

- Clash Emby 直接选择节点，移除来源子组及独立备用大流量组。
- 保留来源、地区与备用大流量筛选，每个来源仍仅加载一次。
- Loon v29 配置及生成逻辑不变。

## 2026-10-16

### Mihomo v11 / Loon v29 — 修复私有 Plex / Emby 规则的 YAML 列表格式

- Worker 和 Builder 本地生成同时为 Mihomo 注入的私有规则补上 `- `，修复启用 Plex/Emby 后的 YAML block mapping 解析失败。
- 缩进匹配限制为空格/Tab，避免吞掉相邻空行；Loon 保持无 YAML 前缀的规则格式。
- 增加两端私有规则列表格式、Loon 不变及 Builder 实际 helper 的回归测试。历史 KV token 和数据结构无需更改。

### S-UI 上游迁移与部署 SOP（配置版本仍为 Mihomo v10 / Loon v29）

- 自建源迁移沿用原 KV token 和数据结构，仅更新对应私有上游字段；真实 URL 不进入仓库。
- Worker 成功配置响应增加 `X-Primus-Worker-Revision`，用于核对 Dashboard 实际部署；增加现代/历史 KV、两端渲染及 Plex 保留的回归测试。
- Loon 保持策略与节点资源分离，继续保留 Plex `use-in-proxy=true`；官方 resource-parser 已完成 S-UI Reality/Hysteria2 格式兼容验证，手机实机测试不在 Windows 验证范围内。
- 新增完整参数化 [VPS 部署 SOP](./deployment/Primus-VPS-SUI-SOP.md)，包含服务端 sniff + 精确域名目标 IP 覆写、正确应用端口与 Host/SNI 验证、证书续期、恢复和 AI Agent 指引。
- 未改变公开配置模板或策略行为，因此不增加 Mihomo/Loon 配置版本。

## 2026-10-05

### Mihomo v10 / Loon v29 — 精简备用大流量顶层分组

- Loon 删除可见的 `备用大流量` 策略组。
- 同时删除只为该顶层策略服务的 `备用 · 大流量` Remote Filter。
- Emby 使用的 `备用 · Emby大流量` 继续保留，仍执行“大流量节点 ∩ Emby 所选地区”的筛选。
- 普通 `备用节点`、AI、Emby、Plex 及 Mihomo 行为均不变。
- Builder 本地生成与 Cloudflare Worker 远程生成同步修改；Cloudflare 侧需要重新部署最新 Worker。

### Mihomo v10 / Loon v28 — Plex 代理内继续使用固定 Host

- Loon 的 Plex 固定源站映射改为 `域名 = 源IP,use-in-proxy=true`。
- 这样 Plex 流量进入现有 Emby 策略组并走机场 / 自建 / 备用节点后，仍继续使用本地指定的源 IP，不在代理侧重新解析 Plex 域名。
- Builder 本地生成与 Cloudflare Worker 远程生成同步修改；Mihomo 逻辑不变，仍保持 v10。
- Cloudflare 侧需要重新部署最新 `cloudflare/primus-config.js` 后，远程 Loon 配置才会生效。

### Mihomo v10 / Loon v27 — Plex 固定源站复用 Emby

- Builder 的 Emby 区域新增可选 Plex 域名与源 IP 输入。
- Plex 不新增独立策略组，规则直接指向现有 Emby 策略，因此可继续在 Emby 内手动选择机场 / 自建 / 备用节点。
- Mihomo 动态注入 `hosts` 固定解析；Loon 动态注入 `[Host]` 固定解析，避免 Plex 域名继续命中朋友的中转 IP。
- Plex 域名与源 IP 不写入 GitHub，也不写入浏览器 localStorage；生成远程配置时仅进入私有 KV。
- Worker 代码同步更新，Cloudflare 侧需手动重新部署。

## 2026-10-04

### Mihomo v9 / Loon v26 — Emby 备用大流量叠加地区筛选

- Emby 选择备用来源时，改为“大流量节点 ∩ Emby 所选地区”。
- 普通 `备用大流量` 分组保持不变，仍显示全部大流量节点。
- Mihomo 新增独立 `📺 Emby · 备用大流量` 子组；Loon 新增 `备用 · Emby大流量` 过滤器。
- 机场/自建的 Emby 地区筛选逻辑保持不变。
- Worker 代码同步更新，Cloudflare 侧仍需手动重新部署。

### Mihomo v8 / Loon v25 — 备用大流量分组

- 根据备用订阅现有“大流量组”节点命名特征新增独立 `备用大流量` 分组。
- 普通 `备用节点` 仍显示备用订阅全部有效节点，不受影响。
- Emby 选择备用来源时，不再使用 `备用 · 全部` 或 Emby 地区筛选，改为直接使用 `备用大流量`。
- Emby 的机场/自建来源仍继续使用 Builder 中独立选择的 Emby 地区。
- Loon 与 Mihomo 同步实现；Worker 需手动重新部署。

### Mihomo v7 / Loon v24 — Emby 修复与来源排序

- 修复 Builder 本地生成时 Emby 地区筛选未完整写入的问题。
- 自建来源在日用、AI、Emby 等混合来源策略中优先排列。
- Loon Emby 策略组补充图标。

本文件只记录会影响生产架构、配置行为或维护方式的重要变化。UI 微调不要求逐条记录。

## 2026-09-28

### Mihomo v6 / Loon v23 — Emby 地区筛选

- Emby 新增独立“地区 · 可多选”筛选，不复用日用节点地区。
- Mihomo：Emby 来源子策略组增加地区正则过滤。
- Loon：Emby 来源 Remote Filter 增加地区正则过滤。
- Emby 播放线路仍保持私有，不写入 GitHub 或浏览器 localStorage。
- 版本号更新为 Mihomo v6 / Loon v23。

### Mihomo v5 / Loon v22 — 私有 Emby 分流

- 新增独立 Emby 分类。
- Builder 可输入私有 Emby 播放地址，并选择 `机场 / 自建 / 备用` 作为可切换来源。
- Mihomo 新增 `📺 Emby` 顶层策略组和按来源拆分的手动子策略组。
- Loon 新增 `Emby` 策略组及来源全节点过滤器。
- Emby 播放地址不写入 GitHub，也不写入浏览器 localStorage。
- 本地生成时，私有地址只进入本地配置；生成远程配置时才保存到私有 KV。
- 模板使用注释型私有规则注入点，保证旧 Worker 拉取新模板时仍保持有效。
- Worker 源码升级以支持 Emby 私有目标和来源选择；Cloudflare 侧需要手动重新部署 Worker。
- `VERSION.json` 更新为 Mihomo v5 / Loon v22。



## 2026-09-27

### 版本管理与生产基线

- 新增 `VERSION.json`，作为 Mihomo / Loon 唯一版本来源。
- Builder 改为动态读取版本文件显示版本，并把版本信息写入本地生成配置。
- Worker 源码加入版本文件读取能力；部署新版 Worker 后，远程动态配置也会跟随 `VERSION.json`。
- 新增半自动 `Bump Config Version` 工作流：只在配置行为变化时人工触发版本 +1，并自动写入北京时间。
- GitHub `main` 正式作为唯一生产真源。
- 旧项目 TXT / SOP 降级为历史资料。

### Mihomo v4

- 每个来源仅加载一个 Provider。
- 地区筛选迁移到 Proxy Group `filter`。
- Provider 缓存路径加入上游 URL 哈希。
- 解决重复地区 Provider 导致的同名节点 `ambiguous`。
- 保留手动 select、AI 固定美国、备用独立选择等生产原则。

### Loon v21

- 保持机场 / 自建 / 备用三类资源结构。
- 加入 `nodecheck.lpx`。
- 已按当前 Loon 兼容性复核，旧配置语法继续可用。

### Builder UI

- 重做桌面和移动端响应式布局。
- 地区卡片不再因少量选项横向拉伸。
- Windows / 手机统一使用 SVG 国旗资源。
- 修复台湾地区国旗在移动端不显示。
- 统一圆角矩形复选框和居中圆润对勾。
- 移除卡片左上角紫色装饰线。

> 上述 UI 修改不改变 Mihomo / Loon 配置行为，因此不单独升级配置版本。
