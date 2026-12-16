# Primus 多机 3x-ui (REALITY + Hysteria2) 全栈部署 SOP

> **面向读者**：后续接手新增 VPS、迁移节点或批量重构基础设施的 AI Agent 与运维人员。
> **设计目标**：用最精简的域名与端口模型，同时跑通 **Loon**、**Mihomo (`v1.19.29+`)** 与 **FlClash (`v0.9.6+` Concord 内核)**，并在安全隔离、抗干扰与运维可维护性之间取得最佳平衡。

---

## 0. 适用范围与安全红线

- **适用环境**：Debian 12+ / Ubuntu 22.04+ VPS + Cloudflare 托管域名 + `3x-ui` 面板 + `Primus-Proxy` 配置体系。
- **Git 隐私红线（强制）**：严禁将真实服务器 IP、真实域名、订阅 Token、面板管理路径、账号密码、UUID、私钥、Cloudflare Zone/Account/KV ID、SSH 资产 ID 写入仓库。仓库内文档与测试一律使用占位符（如 `<DOMAIN>`、`<VPS_IP>`、`<WORKER_HOST>`）。
- **变更前备份（强制）**：修改任何 `3x-ui` 面板或 Xray 模板前，必须先备份 SQLite 数据库：
  ```bash
  cp -a /etc/x-ui/x-ui.db /etc/x-ui/x-ui.db.bak.$(date +%Y%m%d%H%M%S)
  ```
- **防锁死原则（强制）**：开启或调整防火墙前，必须先确认 `22/tcp` 已放行并保留活动会话；切勿在未放行 SSH 前启用 `ufw enable`。
- **SSH 自动化规范（Windows / Termark）**：在 Windows PowerShell 中通过 `termark` 执行包含引号、管道、JSON 或 `$` 的复杂远程命令时，统一使用单引号 Here-String 通过 `--stdin` 传入：
  ```powershell
  @'
  <remote bash script>
  '@ | & "$env:LOCALAPPDATA\Termark\bin\termark.cmd" exec <ASSET_ID> --stdin
  ```

---

## 1. Cloudflare DNS 与回源规则（统一双域名架构）

每台新 VPS 仅需创建 **2 条** DNS A 记录，不再额外开设第 3 条独立的订阅域名。

| 子域名 | DNS 记录 | 代理状态 | 用途 | 级别 |
| --- | --- | --- | --- | --- |
| `<vps>-node.<DOMAIN>` | `A -> <VPS_IP>` | **仅 DNS（灰云）** | REALITY / Hy2 节点连接、ACME 证书签发、`2096` 原生订阅 | **强制** |
| `<vps>-xui.<DOMAIN>` | `A -> <VPS_IP>` | **代理（小黄云）** | `2053` 端口 `3x-ui` 网页管理后台 | **强制** |

### 关键配置与取舍

1. **为什么采用“双域名”而非“三域名（node + xui + sub）”？【强烈建议】**
   - **理由**：`2096` 订阅最终经由 Cloudflare Worker（`<WORKER_HOST>`，标准 HTTPS `443`）统一聚合分发，不再由终端设备直接跨运营商连 `:2096`；让 `2096` 直接复用 `<vps>-node.<DOMAIN>` 的灰云域名与同一张 Let's Encrypt 证书即可。
   - **优点**：减少 1 条 DNS 与 1 张证书维护成本；避免多台机器共用 `sub` 域名产生路径或证书冲突。
   - **缺点**：直连 `:2096` 时暴露真实 VPS IP（但节点本身已是该 IP，且最终客户端走 `<WORKER_HOST>:443` 聚合拉取）。
2. **`<vps>-xui.<DOMAIN>` 单域名 Strict HTTPS 回源【强制】**
   - **配置**：在 Cloudflare Rules → Configuration Rules 中为 `http.host eq "<vps>-xui.<DOMAIN>"` 单独设置 `SSL = strict`（勿修改全站全局 SSL 模式，以免误伤其他业务）。
   - **理由与优点**：保证 Cloudflare 边缘到 VPS `2053` 端口之间全程校验证书，防止回源降级或中间人劫持，同时不影响同域其他子域名。
   - **缺点**：VPS `2053` 端口必须绑定与 `<vps>-xui.<DOMAIN>` 完全匹配的合法证书（不可用自签名或未覆盖该域名的证书），否则返回 526 错误。
3. **严禁配置根路径 302 跳转面板【强制】**
   - **理由**：公开的 302 跳转会把随机管理路径暴露给全网扫描器与搜索引擎；访问后台应直接收藏带私密路径的完整 URL。

---

## 2. VPS 系统与网络安全加固

### 系统调优与防护清单

| 项目 | 推荐配置 | 级别 | 理由、优点与缺点 |
| --- | --- | --- | --- |
| **BBR + FQ** | `net.core.default_qdisc=fq`<br>`net.ipv4.tcp_congestion_control=bbr` | **强制** | 显著提升跨境高延迟链路吞吐并降低丢包重传退避；缺点：高丢包无线环境下偶发激进发包，但总体利远大于弊。 |
| **UDP 缓冲区** | `net.core.rmem_max=16777216`<br>`net.core.wmem_max=16777216` | **强烈建议** | 避免 Hysteria2 大带宽突发时出现 `receive buffer size` 不足导致降速；缺点：略微增加内核 socket 内存上限（16 MB 级别，可忽略）。 |
| **防火墙统一** | 统一使用 **UFW**，清理冲突的自定义 `nftables` 表 | **强制** | 避免 `ufw` 与手动 `nftables` 规则互相覆盖导致端口莫名不通；标准化后便于后续自动化审计。 |
| **Fail2ban** | 启用 SSH 防爆破；**Debian 12+ 必须安装 `python3-systemd`** 并配置 `backend = systemd` | **强烈建议** | Debian 12 默认无 `/var/log/auth.log`（仅走 journald），不装 `python3-systemd` 会导致 Fail2ban 启动失败；缺点：若误配可能短暂封禁自己 IP。 |
| **自动安全更新** | 启用 `unattended-upgrades` | **强烈建议** | 自动修补内核与 OpenSSL 高危漏洞；缺点：极少数大版本内核更新可能需要手动重启 VPS。 |

### UFW 端口放行矩阵（强制）

| 端口 / 协议 | 放行范围 | 用途 | 隔离原因与取舍 |
| --- | --- | --- | --- |
| `22/tcp` | 全网（配合 Fail2ban / 密钥登录） | SSH 运维 | 避免固定静态 IP 变更后把运维通道锁死。 |
| `80/tcp` | 全网 | Let's Encrypt HTTP-01 自动续期 | ACME 校验固定回连 `80` 端口；若改用 DNS-01 可不开放。 |
| `443/tcp` | 全网 | VLESS REALITY 入站 | 伪装标准 HTTPS 端口，穿墙兼容性最好。 |
| `8443/udp` | 全网 | Hysteria2 入站 | 与 TCP 443 分离，也可按需使用 `443/udp`，端口需与节点配置一致。 |
| `2053/tcp` | **仅限 Cloudflare 回源 IPv4 + IPv6 段** | `3x-ui` Web 管理面板 | **强制边缘隔离**：面板仅通过 `<vps>-xui.<DOMAIN>`（小黄云）访问，防扫描器直接探测 VPS IP 的 `2053` 端口；缺点：Cloudflare 极少调整回源 IP 段时需同步更新。 |
| `2096/tcp` | **全网放行** | `3x-ui` 订阅服务 | **为什么 `2053` 隔离而 `2096` 不隔离？** 若 `2096` 改成小黄云并限制仅 CF IP，手机或电脑在无代理直连测试 `:2096` 时会受策略或本地链路限制；`2096` 由双层随机路径保护，且默认由 Worker 拉取，全网放行兼顾直连排障与 Worker 访问。 |

---

## 3. 3x-ui 面板、证书与订阅服务

1. **安装与基础加固【强制】**
   - 安装最新稳定版 `3x-ui`（配套最新 Xray 内核，以支持新版 REALITY 与 MLKEM 特性）。
   - 面板监听端口设为 `2053`，配置随机强密码、非默认用户名与高熵随机根路径（`/<PANEL_PATH>/`）。
2. **双证书独立签发与自动续期【强制】**
   - 使用 `acme.sh`（Let's Encrypt EC-384，HTTP-01）分别为 **`<vps>-xui.<DOMAIN>`** 与 **`<vps>-node.<DOMAIN>`** 签发独立证书，并配置 `--reloadcmd "systemctl restart x-ui"`。
   - **绑定分工**：
     - `3x-ui` 面板绑定 `<vps>-xui.<DOMAIN>` 证书；
     - `2096` 订阅服务与 **Hysteria2** 节点统一绑定 `<vps>-node.<DOMAIN>` 证书。
   - **理由**：两套域名各有独立职责，证书 CN/SAN 必须与客户端/CF 校验域名严格一致，否则会导致 526 或 TLS 握手失败。
3. **订阅服务（`2096` 端口）【强制】**
   - 开启订阅监听在 `2096`，使用双层随机路径（`/<SUB_PATH>/<CLIENT_KEY>`），多台 VPS 的订阅间隔、显示设置尽量对齐。
   - 若多台机器均已纳入 Cloudflare Worker 聚合订阅，直接将各机 **通用订阅地址** 交给 Worker 聚合即可。

---

## 4. 代理节点部署（VLESS REALITY + Hysteria2）

### 节点命名规范（强制）

严格采用如下格式（仅保留国旗与国家代码即可，无需附加城市或地区后缀，因为 `Primus-Proxy` 按国旗与国家代码正则匹配）：

```text
<国旗Emoji> <国家代码> | <机房或厂商标识>-<协议>
示例：🇺🇸 US | Node1-Reality / 🇺🇸 US | Node1-Hy2
```

### 节点参数与取舍

| 节点 | 核心参数 | 级别 | 理由、优点与缺点 |
| --- | --- | --- | --- |
| **VLESS REALITY**<br>(`443/tcp`) | `flow: xtls-rprx-vision` | **强制** | 消除 TLS-in-TLS 特征，抗主动探测能力强。 |
| ^ | **目标站 (`dest` / `sni`)**：使用 `RealiTLScanner` 在**同网段**扫描筛出的大站（TLS 1.3 + H2 + 非 CDN + 低延迟），`dest` 与 `serverNames` 严格配对 | **强制** | 目标站越像本机真实业务、握手越干净，越不易被防火墙特征识别；切勿使用被广泛滥用的公共小站或同网段未开放 443 的域名。 |
| ^ | `fingerprint: chrome` | **强制** | 模拟主流浏览器 TLS 指纹，配合 Mihomo `support-x25519mlkem768: true` 适配新版 Xray。 |
| ^ | `minClientVer: "1.0.0"`（**不要**填 `"1.8.0"` 或乱填高版本） | **强烈建议** | 强制要求客户端支持 REALITY 基础能力（兼容各家客户端最小版本号差异）；**不会**增加主动探测风险（REALITY 鉴权失败仍回落伪装站）。 |
| ^ | `mldsa65`（抗量子签名） | **可选（当前建议关闭）** | 目前部分主流手机/桌面客户端内核尚未全面支持或存在握手兼容 Bug；开启后可能导致部分客户端直接连不上。 |
| **Hysteria2**<br>(`8443/udp`) | 强随机密码 + 绑定 `<vps>-node.<DOMAIN>` 真实 LE 证书（`insecure = false`） | **强制** | 基于 QUIC/UDP 暴力拥塞控制，在跨国晚高峰高丢包时吞吐远高于 TCP；缺点：部分移动/校园网会针对大流量 UDP 限速或阻断，因此必须与 REALITY 双协议并存互补。 |

---

## 5. 3x-ui 服务端 Xray 出站与路由优化

在 `3x-ui` 的 `xrayTemplateConfig` 中建议配置以下出站与路由：

| 配置项 | 具体设置 | 级别 | 理由、优点与缺点 |
| --- | --- | --- | --- |
| **IPv4 优先出口** | `direct`（`freedom`）出站加 `"domainStrategy": "UseIPv4v6"` | **双栈 VPS 强烈建议** | 双栈 VPS 默认 `AsIs` 会导致 Linux 优先走 IPv6；机房 IPv6 段常被 Google/AI/流媒体更严格风控（弹验证码或解锁漂移）。`UseIPv4v6` 让双栈站优先走干净的 IPv4，纯 IPv6 站仍可自动回退；纯 IPv4 VPS 可省略。 |
| **管理端口直出** | 路由规则将出站目的端口 `22, 2053` 强制指向 `direct` | **强烈建议** | 防止后续面板接入链式落地代理（如住宅 SOCKS5）时，意外将管理流量或面板自身访问兜进外部代理。 |
| **私有媒体直出** | 按需新增专属 `freedom` 出站 + 指定源站 IP 路由（如 `<PLEX_ORIGIN_IP>`） | **可选** | 仅作用于经过该 VPS 的可识别请求；**不能替代客户端分流规则**，多机协同仍以客户端规则为准。 |

> **运维提示**：若当前操作端（你的电脑/手机）正通过该 VPS 代理连接外网，执行 `systemctl restart x-ui` 会导致 SSH/代理连接瞬间中断；等待 2–3 秒后重新连接检查 `systemctl is-active x-ui` 与 `/usr/local/x-ui/bin/config.json` 即可。

---

## 6. 接入 Primus-Proxy（多自建聚合与双内核兼容）

1. **为什么不要让终端直连 `:2096`？【强烈建议走聚合】**
   - **实测问题**：部分国内运营商（尤其移动宽带）或本地 TUN 环境下，直连非标端口 `:2096` 的 TLS 握手容易被拦截/重置（`failed to receive handshake`）。
   - **解法**：使用 `Primus-Proxy` Worker 的 **`POST /api/self` → `GET /self/<TOKEN>`**（走 Cloudflare 边缘标准 HTTPS `443`）：
     - 在 Builder 的 Loon 面板「自建节点聚合订阅」卡片中填入所有自建 VPS 的 `:2096` **通用订阅地址**，生成一条 `https://<WORKER_HOST>/self/<TOKEN>`。
     - Worker 并发拉取各上游、兼容明文 URI 与 UTF-8 Base64、合并去重并输出 `profile-title: 自建`。
     - **优点**：Loon 只需保留唯一资源名 `自建` 即可汇总多台 VPS；Mihomo / FlClash 的 `自建` 输入框也可以只填这一条 `:443` 聚合链接，彻底绕开 `:2096` 拦截，或按需填写多条 Clash 订阅（自动生成 `自建-1`、`自建-2`……）。
2. **FlClash (`v0.9.6+` Concord 内核) 与 Mihomo 双内核兼容**
   - **背景**：FlClash 自 `v0.9.6` 起弃用 Go 版 Mihomo，切换为自研 Rust 内核 **Concord**，**不支持** `proxy-providers` 下的 `override.override-expr`（遇到即报错并判空整个 Provider）。
   - **真实请求头坑点**：FlClash `v0.9.6` 实际发送的 `User-Agent` 为 `clash/v0.9.6 clash-verge Platform/<os>`（而非 `FlClash/`）。
   - **Primus 现行机制**：Worker `GET /mihomo/<TOKEN>` 会按「`?core=` 参数 > KV `core_mode` > `User-Agent` 自动识别」决定输出模式——命中 FlClash/Concord 时自动省略 `override-expr`（仍保留 `备用` 的 `additional-prefix: "🛟 "`），命中原生 Mihomo/Clash Verge Rev 时保留完整 `override-expr` 注入。
3. **代理死锁排障提示**
   - 当客户端当前激活的配置文件没有任何可用节点，却仍开着「系统代理 / TUN」时，刷新订阅本身会被空代理截断导致 TLS 失败或 HTTP 502。**必须先关闭代理/TUN 再更新订阅**，或切到已有可用节点的配置后再刷新。

---

## 7. 端到端验收、回程抽测与交付归档

### 上线前必查 Checklist（强制）

- [ ] **系统与防火墙**：`ufw status` 仅放行预期端口，`2053/tcp` 仅对 Cloudflare 回源段开放；`sysctl net.ipv4.tcp_congestion_control` 为 `bbr`；`fail2ban` 运行正常。
- [ ] **证书与面板**：`<vps>-xui.<DOMAIN>:2053/<PANEL_PATH>/` 通过小黄云打开正常（Strict HTTPS 无 526）；`<vps>-node.<DOMAIN>:2096/<SUB_PATH>/<CLIENT_KEY>` 从 Worker 可正常拉取。
- [ ] **节点真机连通**：VLESS REALITY 与 Hysteria2 均能在客户端实测连通。
- [ ] **出口 IPv4 校验**：代理切到新 VPS 后，访问 `https://api64.ipify.org` 应返回该 VPS 的 IPv4（`<VPS_IP>`），而非 IPv6。
- [ ] **聚合订阅校验**：重新调用 `/api/self` 把新 VPS 纳入聚合后，`GET https://<WORKER_HOST>/self/<TOKEN>` 返回 `HTTP 200` 且 `X-Primus-Self-Upstreams` 为 `N/N`。
- [ ] **双内核校验**：用 `clash/v0.9.6 clash-verge Platform/windows` 与 `Mihomo/1.19.32` 两种 UA 分别请求 `GET /mihomo/<TOKEN>`，确认 `X-Primus-Core-Mode` 分别为 `concord` 与 `mihomo`。

### 三网回程快速抽测范式（推荐）

新机交付建议顺手抽测北京/上海/广州 × 电信/联通/移动回程路由（ICMP `traceroute` 并行 + Team Cymru 批量 ASN 查询，约 2 秒完成）：

```bash
TMPD=$(mktemp -d)
for pair in \
  "北京电信:219.141.136.12" "上海电信:202.96.209.133" "广州电信:58.60.188.222" \
  "北京联通:202.106.50.1"   "上海联通:210.22.97.1"    "广州联通:210.21.196.6" \
  "北京移动:221.179.155.161" "上海移动:211.136.112.200" "广州移动:120.196.165.24"; do
  name="${pair%%:*}"; ip="${pair##*:}"
  (echo "=== $name ($ip) ==="; traceroute -4 -n -I -q 1 -w 1 -m 14 "$ip" 2>/dev/null || true) > "$TMPD/$name" &
done
wait
cat "$TMPD"/* > "$TMPD/all.txt"
# 判别速查：59.43.* = 电信 CN2 GIA | AS9929 (218.105.*) = 联通 CUII/9929 | AS58807 (223.120.*) = 移动 CMIN2
```

### 交付归档（强制）

- 将所有真实面板地址、账号密码、节点信息、`:2096` 原生订阅与 `/self/<TOKEN>` 聚合订阅归档到**本地仓库外文档**（例如桌面运维记录），**严禁提交到 Git**。
- 若涉及替换旧域名或旧节点，先保留旧 DNS 记录过渡，待客户端全部迁移验证无误后再清理 Cloudflare 旧记录。
