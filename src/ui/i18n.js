/* QuantSync · 界面语言（默认 English；设置页可切换 简体中文）
 * 方案：不侵入业务代码的「文本翻译层」
 *   - EN     : 静态文案词典（中文界面原文 → English）
 *   - RULES  : 动态句正则规则（含变量，捕获组会递归翻译）
 *   - FRAG   : 兜底片段（可组合短句）
 * 中文模式（zh-CN）下所有函数原样返回，行为与原版完全一致。
 */
(function (global) {
  'use strict';

  var LS_KEY = 'qs.lang';
  var DEFAULT_LANG = 'en';
  var LANGS = [['en', 'English'], ['zh-CN', '简体中文']];
  var CJK = /[\u4e00-\u9fff]/;
  var lang = DEFAULT_LANG;

  /* ------------------------------ 静态词典 ------------------------------ */
  var EN = {
    /* 品牌 / 导航 / 框架 */
    "文件夹同步控制台": "Folder Sync Console",
    "新建任务": "New Task",
    "任务清单": "Task List",
    "任务列表": "Task list",
    "设备管理": "Devices",
    "传输活动": "Activity",
    "设置": "Settings",
    "总览": "Overview",
    "正在连接守护进程…": "Connecting to sync engine…",
    "正在启动同步内核…": "Starting sync engine…",
    "守护进程运行中": "Sync engine running",
    "连接中断": "Connection lost",
    "正在尝试重新连接守护进程…": "Reconnecting to sync engine…",
    "打开数据目录": "Open data folder",
    "立即重试": "Retry now",
    "同步内核": "Sync engine",
    "已运行": "Uptime",
    "在线": "Online",
    "离线": "Offline",
    "已连接": "Connected",
    "已断开": "Disconnected",
    "已暂停": "Paused",
    "空闲": "Idle",
    "同步中": "Syncing",
    "扫描中": "Scanning",
    "加载中": "Loading",
    "等待同步": "Waiting to sync",
    "等待对端": "Waiting for peer",
    "等待扫描": "Waiting for scan",
    "等待源端": "Waiting for source",
    "等待目标": "Waiting for target",
    "准备同步": "Preparing sync",
    "尚未分析": "Not analyzed",
    "尚未连接过": "Never connected",
    "未知设备": "Unknown device",
    "未知错误": "Unknown error",
    "无设备": "No device",
    "未命名任务": "Untitled task",
    "数据已刷新": "Data refreshed",
    "本地同步引擎就绪": "Local sync engine ready",
    "同步引擎就绪": "Sync engine ready",
    "完成度 —": "Completion —",
    "根目录": "Root",
    "筛选文件…": "Filter files…",
    "浏览…": "Browse…",

    /* 通用按钮 / 词 */
    "保存": "Save",
    "取消": "Cancel",
    "关闭": "Close",
    "确定": "OK",
    "删除": "Delete",
    "刷新": "Refresh",
    "分析": "Analyze",
    "同步": "Sync",
    "暂停": "Pause",
    "恢复": "Resume",
    "全部分析": "Analyze All",
    "全部同步": "Sync All",
    "刷新清单": "Refresh list",
    "立即分析": "Analyze now",
    "立即刷新": "Refresh now",
    "立即扫描": "Scan now",
    "立即重启": "Restart now",
    "任务管理": "Task actions",
    "打开任务": "Open task",
    "编辑任务": "Edit task",
    "删除任务": "Delete task",
    "暂停任务": "Pause task",
    "恢复任务": "Resume task",
    "暂停同步": "Pause sync",
    "恢复同步": "Resume sync",
    "打开源文件夹": "Open source folder",
    "打开目标文件夹": "Open target folder",
    "复制任务 ID": "Copy task ID",
    "复制 ID": "Copy ID",
    "复制本机 ID": "Copy device ID",
    "复制": "Copy",
    "在资源管理器中打开": "Open in File Explorer",
    "可在资源管理器中打开": "Can be opened in Explorer",
    "修改名称": "Rename",
    "添加设备": "Add Device",
    "添加远程设备": "Add Remote Device",
    "编辑设备": "Edit Device",
    "移除设备": "Remove Device",
    "新建同步任务": "New Sync Task",
    "创建任务": "Create Task",
    "保存修改": "Save Changes",
    "正在保存…": "Saving…",
    "打开数据目录": "Open data folder",
    "查看运行日志": "View log",
    "重启守护进程": "Restart engine",
    "退出程序": "Exit program",
    "界面语言": "Interface language",
    "显示语言": "Display language",
    "切换后立即生效；默认 English，选择会被记住。": "Takes effect immediately. Default: English. Your choice is remembered.",
    "常规": "General",
    "网络与发现": "Network & Discovery",
    "传输限速": "Rate Limits",
    "关于与维护": "About & Maintenance",

    /* 表头 / 列 / 统计 */
    "任务名称": "Task name",
    "源文件夹": "Source folder",
    "目标文件夹": "Target folder",
    "方向": "Direction",
    "状态": "Status",
    "上次分析 / 同步": "Last analyzed / synced",
    "操作": "Actions",
    "名称": "Name",
    "大小": "Size",
    "修改时间": "Modified",
    "上次分析": "Last analyzed",
    "上次扫描": "Last scan",
    "本地文件": "Local files",
    "本地大小": "Local size",
    "待同步": "Pending",
    "待同步项": "Pending items",
    "源端条目": "Source entries",
    "完成度": "Completion",
    "数据源": "Data source",
    "目标位置": "Target location",
    "目标设备": "Target device",
    "目标类型": "Target type",
    "同步方向": "Sync direction",
    "目标位置": "Target location",
    "源独有": "Source only",
    "目标独有": "Target only",
    "内容不同": "Changed",
    "类型冲突": "Type conflict",
    "已一致": "Identical",
    "已同步": "In sync",
    "已选择": "Selected",
    "差异": "Diffs",
    "冲突": "Conflicts",
    "不同": "Changed",
    "失败": "Failed",
    "跳过": "Skip",
    "较新者覆盖": "Newer wins",
    "共": "Total",
    "项": "items",
    "个任务": "tasks",
    "个文件夹": "folders",
    "台设备": "devices",
    "处变更": "changes",
    "个": " ",
    "全部": "All",
    "系统": "System",
    "连接": "Connection",
    "本机": "This PC",
    "源": "Source",
    "目标": "Target",
    "远程": "Remote",
    "已复制": "Copied",
    "已取消限速": "Rate limits cleared",
    "设备：": "Device:",
    "任务 ID：": "Task ID:",
    "上次扫描": "Last scan",

    /* 方向 */
    "单向": "One-way",
    "双向": "Two-way",
    "镜像": "Mirror",
    "单向：源 → 目标": "One-way: source → target",
    "双向：源 ↔ 目标": "Two-way: source ↔ target",
    "镜像：源 → 目标（删除多余）": "Mirror: source → target (delete extra)",
    "单向：源 → 目标（只新增/覆盖，不删除目标多余文件）": "One-way: source → target (add/overwrite only; extra target files kept)",
    "双向：源 ↔ 目标（较新者覆盖较旧者，不删除）": "Two-way: source ↔ target (newer wins; nothing deleted)",
    "镜像：源 → 目标（删除目标中源端已不存在的文件）": "Mirror: source → target (delete target files missing from source)",
    "源 → 目标": "Source → target",
    "源 ↔ 目标": "Source ↔ target",
    "源 → 目标（镜像）": "Source → target (mirror)",
    "双向同步": "Two-way sync",
    "仅发送": "Send only",
    "仅接收": "Receive only",

    /* 任务列表 / 总览 */
    "还没有同步任务": "No sync tasks yet",
    "在左侧任务清单点「新建任务」，指定「源文件夹」与「目标文件夹」。": "Click \"New Task\" in the sidebar and choose a source folder and a target folder.",
    "目标可以是本机另一个文件夹（无需网络），也可以是远端设备上的同步目录。": "The target can be another local folder (no network needed) or a folder on a remote device.",
    "共 8 组，每组 7 位字符": "8 groups × 7 characters",
    "dashboard": "",

    /* 新建 / 编辑任务弹窗 */
    "目标可以是本机另一个文件夹，也可以是远端设备。": "The target can be another local folder or a remote device.",
    "修改任务名称、源/目标文件夹与同步方向。": "Edit task name, source/target folders and sync direction.",
    "修改任务名称、源/目标文件夹、同步方向": "Edit task name, source/target folders and sync direction",
    "数据的来源": "Where files come from",
    "源文件夹需要已存在；同步时只读取这里的内容。": "The source folder must already exist; sync only reads from it.",
    "本机文件夹：不依赖网络，可在本机不同磁盘/目录之间同步。远端设备：局域网或互联网均可，按设备 ID 连接。": "Local folder: no network needed — syncs between folders or drives on this PC. Remote device: over LAN or internet, connected by device ID.",
    "本机文件夹": "Local folder",
    "远端设备": "Remote device",
    "目录不存在时会自动创建；不能与源文件夹相同或互相嵌套。": "Created automatically if missing; must not be the same as or nested inside the source folder.",
    "目标设备上的文件夹由 Syncthing 内核管理；连接不限局域网，互联网通过设备 ID 直连或中继。": "Target folders on remote devices are managed by the Syncthing engine; works over LAN or internet via device ID (direct or relay).",
    "（尚无设备，请先在「设备管理」中添加）": "(No devices yet — add one in Devices first)",
    "镜像模式会": "Mirror mode will ",
    "删除目标文件夹中源端已不存在的文件": "delete files in the target folder that no longer exist in the source",
    "，请确认目标位置选择正确。": "; please make sure the target location is correct.",
    "例如：工作文档备份": "e.g. Work Docs Backup",
    "例如：办公室电脑": "e.g. Office PC",
    "例如：家里的笔记本": "e.g. Home laptop",
    "例如 D:\\Sync\\工作文档": "e.g. D:\\Sync\\WorkDocs",
    "例如 E:\\Backup\\工作文档": "e.g. E:\\Backup\\WorkDocs",
    "例如：MFZWI3D-BONSGYC-YLTMRWG-C43ENR5-QXGZDMM-FZWI3DP-BONSGYY-LTMRWAD": "e.g. MFZWI3D-BONSGYC-YLTMRWG-C43ENR5-QXGZDMM-FZWI3DP-BONSGYY-LTMRWAD",
    "未命名任务": "Untitled task",
    "请先勾选要同步的差异项，或使用「全选差异项」": "Select the differences to sync first, or use \"Select all differences\"",
    "远端设备任务由 Syncthing 内核持续同步，将处理该任务全部差异项": "Remote-device tasks sync continuously via the Syncthing engine; all differences of this task will be processed",
    "该任务已被移除，请在左侧任务清单中选择其它任务": "This task was removed — pick another one in the task list",
    "该任务不存在或已被移除。": "This task does not exist or was removed.",
    "返回任务列表": "Back to task list",

    /* 工作台 / 文件清单 */
    "正在读取文件清单…": "Reading file list…",
    "文件夹为空": "Folder is empty",
    "此目录为空": "This folder is empty",
    "本机磁盘 · 实时读取": "Local disk · live read",
    "本机磁盘 · 可读写": "Local disk · read/write",
    "远端设备全局索引": "Remote device global index",
    "远端设备全局索引 ·": "Remote device global index ·",
    "全选/取消": "Select all / clear",
    "全选差异项": "Select all differences",
    "清除选择": "Clear selection",
    "同步所选": "Sync selected",
    "选择此项": "Select this item",
    "返回上级": "Up one level",
    "刚刚": "just now",
    "同步进度": "Sync progress",
    "→ 复制到目标": "→ Copy to target",
    "← 复制回源": "← Copy back to source",
    "→ 覆盖目标": "→ Overwrite target",
    "✕ 删除目标": "✕ Delete in target",
    "删除": "Delete",
    "暂停期间不会传输任何数据": "No data is transferred while paused",
    "源文件夹与目标文件夹一致": "Source and target folders match",

    /* 设备管理 */
    "通过设备 ID 建立加密连接，局域网与互联网均可，无需账号或中心服务器": "Encrypted connections by device ID — LAN or internet, no account or central server needed",
    "本机设备 ID": "This device's ID",
    "本机设备名称": "This device's name",
    "本机设备": "This device",
    "显示在其他已配对设备的列表中，建议改成容易辨认的名字。": "Shown in paired devices' lists — pick a name that's easy to recognize.",
    "其他设备需要填入下方设备 ID 才能与本机建立连接": "Other devices need this ID to connect to this machine",
    "这是本机自己的设备 ID，请填写对方设备的 ID。": "This is this device's own ID — enter the other device's ID instead.",
    "填入对方设备的 ID。双方互相添加后，加密连接会自动建立。": "Enter the other device's ID. Once both sides add each other, an encrypted connection is established automatically.",
    "设备 ID 由设备证书公钥生成，相当于设备的“身份证号”，不包含隐私信息，可放心通过微信、邮件等方式发给对方。": "The device ID is derived from the device certificate's public key — like an ID number. It contains no private information and is safe to share via chat or email.",
    "还没有添加其他设备": "No other devices yet",
    "在另一台电脑上也运行 QuantSync，复制它的设备 ID，然后点击下方按钮填入。双方互相添加后，连接会自动建立。": "Run QuantSync on the other computer, copy its device ID and click the button below to add it. Once both sides add each other, the connection is established automatically.",
    "已配对的其他设备": "Paired devices",
    "设备 ID": "Device ID",
    "设备名称": "Device name",
    "连接地址": "Connection address",
    "默认自动发现": "Auto-discovered by default",
    "留空 = 自动发现": "Leave empty = auto-discover",
    "同一局域网内会自动发现，无需手动填地址": "Found automatically on the same LAN — no address needed",
    "请填写对方设备的 ID。": "Enter the other device's ID.",
    "可从对方控制台「设备」页点击“复制 ID”获得。": "Get it from the other console's Devices page via \"Copy ID\".",
    "自动接受该设备共享的文件夹": "Auto-accept folders shared by this device",
    "开启后对方共享的文件夹会自动创建到本机数据目录下；建议只在信任的设备上开启": "Shared folders from this device are created automatically in the local data folder. Enable only for trusted devices.",
    "修改设备名称、连接地址或文件夹接受策略。": "Edit device name, connection address or folder acceptance policy.",
    "设备名称不能为空": "Device name cannot be empty",
    "设备信息已更新": "Device details updated",
    "该设备已在列表中，无需重复添加。": "This device is already in the list.",
    "移除此设备？": "Remove this device?",
    "本机文件不受影响；对方设备上的数据也不会被删除。": "Local files are not affected; data on the other device is not deleted either.",
    "最近一次在线时间": "Last seen",
    "累计流量": "Total traffic",
    "累计": "Total",
    "网络与发现": "Network & Discovery",

    /* 传输活动 */
    "实时记录连接、同步与索引事件，最近保留 150 条": "Live connection, sync and index events — last 150 kept",
    "连接设备、扫描或同步文件时，事件会实时出现在这里。": "Events appear here in real time as devices connect and files are scanned or synced.",
    "暂无传输动态": "No activity yet",
    "待处理的共享请求": "Pending share requests",
    "收到共享文件夹提议「": "Share offer received for \"",
    "对方正在等待你的确认": "Waiting for your confirmation",
    "来自 ": "From ",
    "提供方设备 ": "Offered by ",
    "收到新的设备连接请求": "New device connection request",
    "收到新的文件夹共享提议": "New folder share offer",
    "请求连接本机": "requests to connect to this machine",
    "可在「传输活动」顶部查看并一键添加": "Review and add it from the top of the Activity page",
    "可在「传输活动」顶部查看详情": "See details at the top of the Activity page",
    "守护进程启动完成，正在监听局域网同步请求": "Sync engine started and listening for LAN sync requests",
    "加密连接已建立": "Encrypted connection established",
    "连接已关闭，等待重连": "Connection closed — waiting to reconnect",
    "连接地址 ": "Address: ",
    "已同步": "In sync",
    "尚未连接过": "Never connected",
    "最近在线 ": "Last seen ",
    "（在线）": " (online)",
    "（离线）": " (offline)",
    "同步服务已就绪": "Sync service ready",
    "同步服务已重启": "Sync service restarted",
    "同步服务未连接": "Sync service not connected",
    "源文件夹 → 目标文件夹　·　支持本机不同文件夹，也支持局域网/互联网远端设备": "Source folder → Target folder　·　Local folders and LAN/Internet remote devices both supported",
    "同步服务运行中": "Sync service running",
    "守护进程暂未响应": "Sync engine not responding",
    "正在重启同步服务…": "Restarting sync service…",
    "正在扫描本地文件…": "Scanning local files…",
    "同步出错了": "Sync error",

    /* 设置 */
    "设备名称、网络发现、限速与维护选项": "Device name, discovery, rate limits and maintenance",
    "最大上传 / 下载速率": "Max upload / download rate",
    "单位 KB/s，0 表示不限制。局域网传输同样受此限制，可避免同步占满带宽。": "In KB/s; 0 means unlimited. Applies to LAN transfers too so sync won't saturate your bandwidth.",
    "监听地址": "Listen address",
    "Syncthing 接收其他设备连接的地址，默认同时启用 TCP 与 QUIC。": "Addresses on which Syncthing accepts connections; TCP and QUIC are enabled by default.",
    "最大上传 KB/s": "Max upload KB/s",
    "最大下载 KB/s": "Max download KB/s",
    "控制台版本": "Console version",
    "内置同步内核": "Built-in sync engine",
    "程序数据目录（便携）": "App data folder (portable)",
    "便携化改造：所有配置、证书、索引和日志都保存在程序目录的 ": "Portable setup: all settings, certificates, index and logs live in the ",
    "文件夹内，不写入系统注册表；已关闭自动升级、崩溃上报与使用统计；Web 管理接口仅监听 127.0.0.1 的随机端口并由本控制台代理访问。": " folder inside the program directory — nothing is written to the Windows registry. Auto-upgrade, crash reporting and usage stats are off; the web API listens only on a random 127.0.0.1 port and is proxied by this console.",
    "局域网发现": "LAN discovery",
    "通过组播在同一局域网内自动发现已配对设备，纯内网环境即可完成连接，无需访问外网。": "Automatically finds paired devices on the same LAN via multicast — works on a pure local network with no internet access.",
    "全局发现": "Global discovery",
    "借助公共发现服务器在互联网上定位已配对设备，适合设备处于不同网络的情况。": "Locates paired devices on the internet via public discovery servers — for devices on different networks.",
    "中继转发": "Relaying",
    "双方无法直连（如严格 NAT）时，经由加密中继转发流量。中继服务器无法解密内容，速度可能低于直连。": "Relays traffic through an encrypted relay when a direct connection isn't possible (e.g. strict NAT). The relay can't decrypt content and may be slower than a direct link.",
    "NAT 穿透": "NAT traversal",
    "尝试通过 UPnP / NAT-PMP 在路由器上自动映射端口，提高公网直连成功率。": "Tries automatic port mapping via UPnP / NAT-PMP on your router to improve direct connections.",

    /* 弹窗确认 / 提示 */
    "退出 QuantSync？": "Exit QuantSync?",
    "退出后会停止本机的同步服务，正在进行的传输将中断。下次启动会自动恢复全部同步配置。": "Exiting stops the local sync service and interrupts transfers in progress. All sync settings are restored on next launch.",
    "重启守护进程？": "Restart sync engine?",
    "重启期间同步会短暂中断（约 2–5 秒），正在进行的传输会自动续传，已建立的连接需要稍候片刻重新建立。": "Syncing pauses briefly (about 2–5 s) during restart; transfers resume automatically; connections are re-established shortly after.",
    "删除同步任务？": "Delete sync task?",
    "将从任务清单中移除": "This removes",
    "源文件夹（": "The source folder (",
    "）与目标位置的文件": ") and files in the target location",
    "都不会被删除": "will not be deleted",
    "，仅停止该任务的同步。": "; only this task's syncing stops.",
    "：": ": ",
    "与同步内核的连接中断，正在自动重连… 如果长时间无法恢复，可在「设置」中重启守护进程或查看日志。": "Connection to the sync engine was lost — reconnecting… If it doesn't recover, restart the engine or check the log in Settings.",
    "请先勾选要同步的差异项，或使用「全选差异项」": "Select the differences to sync first, or use \"Select all differences\"",
    "分析：只比较差异": "Analyze: compare differences only",
    "同步：把差异项从源同步到目标": "Sync: copy differences from source to target",
    "重新比较源文件夹与目标文件夹的差异": "Re-compare the source and target folders",
    "停止同步，磁盘文件不会被删除": "Stop syncing; files on disk are not deleted",
    "任务设置已更新": "Task updated",
    "复制失败，请手动选择文本复制": "Copy failed — select the text and copy manually",
    "无法打开文件夹选择框：": "Cannot open the folder picker: ",
    "保存失败：": "Save failed: ",
    "重启失败：": "Restart failed: ",
    "删除失败": "Delete failed",
    "（由 Syncthing 内核持续传输）": " (streamed by the Syncthing engine)",
    "无法读取文件夹": "Cannot read folder",
    "本地目录尚未创建或不可访问": "Local folder not created yet or not accessible",
    "选择要同步的文件夹": "Select a folder to sync",
    "同步任务": "Sync Tasks",
    "不同": "Changed",
    "便携化改造：所有配置、证书、索引和日志都保存在程序目录的": "Portable setup: all settings, certificates, index and logs live in the ",
    "源文件夹 → 目标文件夹　·　目标可为本机任意文件夹，或局域网/互联网上的远端设备　·　同步服务运行中": "Source folder → Target folder　·　Target can be any local folder, or a remote device on LAN / Internet　·　Sync service running",
    "源文件夹 → 目标文件夹　·　目标可为本机任意文件夹，或局域网/互联网上的远端设备　·　同步服务未连接": "Source folder → Target folder　·　Target can be any local folder, or a remote device on LAN / Internet　·　Sync service not connected",
    "同步服务运行中": "Sync service running",
    "同步服务未连接": "Sync service not connected",
    "源文件夹 → 目标文件夹　·　支持本机不同文件夹，也支持局域网/互联网远端设备": "Source folder → Target folder　·　Local folders and LAN/Internet remote devices both supported",
    "未设置目标文件夹": "No target folder set",
    "本机与全局索引一致": "Local and global index match",
    "由发现服务解析": "Resolved by discovery",
    "仅本机使用": "This PC only",
    "任务 ID": "Task ID",
    "编辑设置": "Edit settings",
    "设置已保存": "Settings saved",
    "该分类下暂无事件": "No events in this category",
    "同步出现错误": "Sync error",
    "出错": "Error",
    "错误": "Error",
    "需手动处理": "Action needed",
    "设备 ID 长度不正确：应为 56 位字符（8 组 × 7 位）。": "Invalid device ID length — expected 56 characters (8 groups × 7).",
    "正在获取本机局域网地址…": "Getting local LAN address…",
    "添加为任务": "Add as task",
    "添加为设备": "Add as device",
    "将不再与设备": "This will stop syncing folders with",
    "同步任何文件夹，并断开当前连接。": "and close the current connection.",
    "收到共享文件夹提议「": "Folder share offer for \"",
    "（由 Syncthing 内核持续传输）": " (streamed by the Syncthing engine)"
  };

  /* 词典键统一去首尾空白（保留译文自带的空格） */
  var EN_KEYS = {};
  Object.keys(EN).forEach(function (k) { var v = EN[k]; if (v !== '' && v != null) EN_KEYS[k.trim()] = v; });

  /* ------------------------------ 动态句规则 ------------------------------ */
  /* [pattern, flags, replacement]：$1..$9 捕获组会先递归翻译再填入 */
  var RULES = [
    ["^共\\s*(\\d+)\\s*个任务$", "", "Total $1 tasks"],
    ["^共\\s*(\\d+)\\s*组，每组\\s*(\\d+)\\s*位字符$", "", "$1 groups × $2 characters"],
    ["^待同步\\s*(\\d+)\\s*项$", "", "$1 pending"],
    ["^已同步\\s*(\\d+)\\s*项$", "", "$1 in sync"],
    ["^已选择\\s*(\\d+)\\s*项$", "", "$1 selected"],
    ["^源独有\\s*(\\d+)$", "", "Source only $1"],
    ["^目标独有\\s*(\\d+)$", "", "Target only $1"],
    ["^已一致\\s*(\\d+)$", "", "Identical $1"],
    ["^待同步\\s*(\\d+)$", "", "Pending $1"],
    ["^正在同步\\s*(\\d+)\\s*个任务\\s*·\\s*(.+)$", "", "Syncing $1 tasks · $2"],
    ["^正在同步\\s*(\\d+)/(\\d+)$", "", "Syncing $1/$2"],
    ["^正在处理\\s*(\\d+)/(\\d+)\\s*项$", "", "Processing $1/$2 items"],
    ["^同步进度（还有\\s*(\\d+)\\s*项待同步）$", "", "Sync progress ($1 items pending)"],
    ["^存在\\s*(\\d+)\\s*项差异$", "", "$1 differences found"],
    ["^已运行\\s*(.+)$", "", "Uptime $1"],
    ["^上次分析\\s*(.+)$", "", "Last analyzed $1"],
    ["^分析\\s*(\\d{1,2}:\\d{2}(?::\\d{2})?)$", "", "Analyzed $1"],
    ["^同步\\s*(\\d{1,2}:\\d{2}(?::\\d{2})?)$", "", "Synced $1"],
    ["^设备：(.+)$", "", "Device: $1"],
    ["^任务 ID：(.+)$", "", "Task ID: $1"],
    ["^已输入\\s*(\\d+)\\s*/\\s*56\\s*位字符，粘贴完整 ID 后会自动校验$", "", "$1 / 56 characters entered — the full ID is validated automatically"],
    ["^格式正确：(.+)$", "", "Format OK: $1"],
    ["^已复制(.*)到剪贴板$", "", "Copied $1 to clipboard"],
    ["^同步内核\\s+(v.+)$", "", "Sync engine $1"],
    ["^已开始同步「(.+)」（由 Syncthing 内核持续传输）$", "", "Started syncing \"$1\" (streamed by the Syncthing engine)"],
    ["^已开始同步「(.+)」：\\s*(\\d+)\\s*项差异$", "", "Started syncing \"$1\": $2 differences"],
    ["^已开始同步勾选的\\s*(\\d+)\\s*项差异$", "", "Started syncing $1 selected differences"],
    ["^同步完成：复制\\s*(\\d+)\\s*项，删除\\s*(\\d+)\\s*项$", "", "Sync complete: $1 copied, $2 deleted"],
    ["^同步完成，但有\\s*(\\d+)\\s*项出错：(.+)$", "", "Sync finished with $1 error(s): $2"],
    ["^全部分析完成：共\\s*(\\d+)\\s*个任务$", "", "All tasks analyzed: $1 tasks"],
    ["^已触发全部\\s*(\\d+)\\s*个任务的同步$", "", "Sync triggered for all $1 tasks"],
    ["^分析完成：发现\\s*(\\d+)\\s*项差异$", "", "Analysis complete: $1 differences found"],
    ["^分析完成：已重新扫描远端索引$", "", "Analysis complete: remote index rescanned"],
    ["^文件(同步|删除|上传|下载)：(.*)$", "", "File $1d: $2"],
    ["^删除任务「(.+)」$", "", "Deleted task \"$1\""],
    ["^已删除任务「(.+)」$", "", "Deleted task \"$1\""],
    ["^已添加设备「(.+)」，正在尝试连接…$", "", "Added device \"$1\", connecting…"],
    ["^已添加设备「(.+)」$", "", "Added device \"$1\""],
    ["^已移除设备「(.+)」$", "", "Removed device \"$1\""],
    ["^已暂停「(.+)」$", "", "Paused \"$1\""],
    ["^已恢复「(.+)」$", "", "Resumed \"$1\""],
    ["^已暂停与「(.+)」的连接$", "", "Paused connection to \"$1\""],
    ["^已恢复与「(.+)」的连接$", "", "Resumed connection to \"$1\""],
    ["^设备名称已更新为「(.+)」$", "", "Device renamed to \"$1\""],
    ["^限速已生效：上传\\s*(\\d+)\\s*KB/s，下载\\s*(\\d+)\\s*KB/s$", "", "Rate limits applied: upload $1 KB/s, download $2 KB/s"],
    ["^(.+)\\s*已连接$", "", "$1 connected"],
    ["^(.+)\\s*已断开$", "", "$1 disconnected"],
    ["^「(.+)」同步进度\\s*(\\d+)%$", "", "\"$1\" sync progress $2%"],
    ["^「(.+)」本地索引已更新$", "", "Local index updated for \"$1\""],
    ["^「(.+)」状态变更$", "", "\"$1\" state changed"],
    ["^文件夹「(.+)」状态变更$", "", "Folder \"$1\" state changed"],
    ["^「(.+)」同步出错$", "", "\"$1\" sync error"],
    ["^收到\\s*(.+)\\s*的索引更新$", "", "Index update from $1"],
    ["^来自\\s*(.+)\\s*的完成度统计$", "", "Completion stats from $1"],
    ["^来自\\s*(.+)$", "", "From $1"],
    ["^检测到\\s*(\\d+)\\s*处变更$", "", "$1 changes detected"],
    ["^文件夹「(.+)」·\\s*(\\d+)\\s*项$", "", "Folder \"$1\" · $2 items"],
    ["^(.+)\\s*·\\s*(.+)\\s*·\\s*上次分析\\s*(.+)$", "", "$1 · $2 · last analyzed $3"],
    ["^收到共享文件夹提议「(.+)」$", "", "Folder share offer for \"$1\""],
    ["^(.+)\\s*的索引更新$", "", "Index update from $1"],
    ["^该设备完成度\\s*(.+)$", "", "Device completion $1"],
    ["^已同步 · (.+)$", "", "In sync · $1"],
    ["^(.+?)\\s*→\\s*(.+)$", "", "$1 → $2"],
    ["^任务「(.+)」已创建$", "", "Task \"$1\" created"],
    ["^(.+)」已创建$", "", "\"$1\" created"],
    ["^同步出错$", "", "Sync error"],

    /* 后端校验 / 运行错误（src/jobs.py、src/app.py） */
    ["^路径超出文件夹根目录$", "", "Path is outside the folder root"],
    ["^路径超出任务根目录$", "", "Path is outside the task root"],
    ["^请填写任务名称$", "", "Task name is required"],
    ["^请选择源文件夹$", "", "Source folder is required"],
    ["^源文件夹不存在或不可访问：(.+)$", "", "Source folder does not exist or is not accessible: $1"],
    ["^源文件夹与目标文件夹不能相同$", "", "Source and target folders must be different"],
    ["^源文件夹与目标文件夹不能互相嵌套，否则会无限递归复制$", "", "Source and target folders must not be nested inside each other"],
    ["^同步方向不合法$", "", "Invalid sync direction"],
    ["^请选择目标文件夹$", "", "Target folder is required"],
    ["^请选择目标设备（可先在「设备管理」中添加）$", "", "Select a target device (add one in Devices first)"],
    ["^目标设备不在设备列表中，请先在「设备管理」中添加$", "", "Target device is not in the list — add it in Devices first"],
    ["^目标类型不合法$", "", "Invalid target type"],
    ["^任务不存在：(.+)$", "", "Task not found: $1"],
    ["^无法创建目标文件夹：(.+)$", "", "Cannot create target folder: $1"],
    ["^任务不存在$", "", "Task not found"],
    ["^创建远端设备同步配置失败：(.+)$", "", "Failed to create remote sync config: $1"],
    ["^读取远端索引失败：(.+)$", "", "Failed to read remote index: $1"],
    ["^触发远端同步失败：(.+)$", "", "Failed to start remote sync: $1"],
    ["^删除失败\\s*(.+?)：(.+)$", "", "Delete failed for $1: $2"],
    ["^类型冲突，已跳过：(.+)$", "", "Type conflict, skipped: $1"],
    ["^缺少路径$", "", "Missing path"],
    ["^路径不存在：(.+)$", "", "Path not found: $1"],
    ["^文件不存在$", "", "File not found"],
    ["^远端设备全局索引$", "", "Remote device global index"],
    ["^未找到 Microsoft Edge 或 Google Chrome。.*$", "", "Microsoft Edge or Google Chrome was not found. QuantSync uses the system browser in app mode to host its window — install Edge and try again."],
    ["^无法读取文件夹$", "", "Cannot read folder"],
    ["^原因为?：?$", "", "Reason: "],
    ["^源文件夹\\s*([→↔⇢])\\s*(目标文件夹|目标设备)\\s*·\\s*(.+)$", "", "Source folder $1 $2 · $3"],
    ["^(单向：源 → 目标|双向：源 ↔ 目标|镜像：源 → 目标（删除多余）)\\s*·\\s*(.+)$", "", "$1 · $2"],
    ["^(.+?)\\s*·\\s*(单向：源 → 目标|双向：源 ↔ 目标|镜像：源 → 目标（删除多余）)\\s*·\\s*(本机文件夹|远端设备)$", "", "$1 · $2 · $3"],
    ["^(.+?)\\s*·\\s*(单向|双向|镜像)\\s*·\\s*(本机文件夹|远端设备)$", "", "$1 · $2 · $3"],
    ["^源独有\\s*(\\d+)\\s*·\\s*目标独有\\s*(\\d+)\\s*·\\s*不同\\s*(\\d+)\\s*·\\s*冲突\\s*(\\d+)$", "", "Source only $1 · Target only $2 · Changed $3 · Conflicts $4"],
    ["^源独有\\s*(\\d+)\\s*·\\s*目标独有\\s*(\\d+)\\s*·\\s*不同\\s*(\\d+)$", "", "Source only $1 · Target only $2 · Changed $3"],
    ["^不同\\s*(\\d+)$", "", "Changed $1"],
    ["^冲突\\s*(\\d+)$", "", "Conflicts $1"],
    ["^失败：(.+)$", "", "Failed: $1"],
    ["^(\\d+(?:\\.\\d+)?\\s*(?:KB|MB|GB|TB|B))\\s+项$", "", "$1 items"],
    ["^保存失败：(.+)$", "", "Save failed: $1"],
    ["^重启失败：(.+)$", "", "Restart failed: $1"],
    ["^无法打开文件夹选择框：(.+)$", "", "Cannot open the folder picker: $1"],
    ["^最近在线\\s*(.+)$", "", "Last seen $1"],
    ["^源文件夹（(.+)）与目标位置的文件$", "", "Files in the source folder ($1) and the target location"],
    ["^(\\d+)\\s*项\\s*·\\s*(\\d+)\\s*个文件夹\\s*·\\s*(.+)$", "", "$1 items · $2 folders · $3"],
    ["^(\\d+)\\s*项\\s*·\\s*(\\d+)\\s*个文件夹$", "", "$1 items · $2 folders"],
    ["^(\\d+)\\s*项$", "", "$1 items"],
    ["^(.+?)\\s*项差异$", "", "$1 differences"],
    ["^该分类下暂无事件$", "", "No events in this category"],
    ["^已选择\\s*(\\d+)\\s*项\\s*·\\s*(.+)$", "", "$1 selected · $2"]
  ];

  /* ------------------------------ 兜底片段（可组合，仅安全短语） ------------------------------ */
  var FRAG = {
    "个任务": "tasks",
    "个文件夹": "folders",
    "台设备": "devices",
    "处变更": "changes",
    "源独有": "Source only",
    "目标独有": "Target only",
    "内容不同": "Changed",
    "类型冲突": "Type conflict",
    "同步进度": "Sync progress",
    "上次扫描": "Last scan",
    "上次分析": "Last analyzed",
    "同步内核": "Sync engine",
    "连接地址": "Address",
    "待同步": "Pending",
    "已选择": "Selected",
    "已一致": "Identical",
    "已同步": "In sync",
    "已暂停": "Paused",
    "正在同步": "Syncing",
    "完成度": "Completion",
    "累计": "Total",
    "差异": "differences",
    "失败": "failed",
    "冲突": "conflicts"
  };
  var FRAG_KEYS = Object.keys(FRAG).sort(function (a, b) { return b.length - a.length; });

  /* ------------------------------ 引擎 ------------------------------ */
  function has(obj, k) { return Object.prototype.hasOwnProperty.call(obj, k); }

  function tr(str, depth) {
    if (lang !== 'en' || typeof str !== 'string' || !CJK.test(str)) return str;
    depth = depth || 0;
    if (depth > 4) return str;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(str);
    if (!m) return str;
    var lead = m[1], core = m[2], trail = m[3];
    var out = null;
    if (has(EN_KEYS, core)) out = EN_KEYS[core];
    if (out == null) {
      for (var i = 0; i < RULES.length; i++) {
        var mm;
        try { mm = new RegExp(RULES[i][0], RULES[i][1]).exec(core); } catch (e) { continue; }
        if (mm) {
          out = RULES[i][2].replace(/\$(\d)/g, function (_, d) { return tr(mm[+d] || '', depth + 1); });
          break;
        }
      }
    }
    if (out == null) {
      /* 兜底：片段替换（仅处理仍然含中文的文本） */
      var t = core;
      for (var fi = 0; fi < FRAG_KEYS.length; fi++) {
        var fk = FRAG_KEYS[fi];
        if (t.indexOf(fk) >= 0) t = t.split(fk).join(FRAG[fk]);
      }
      out = t;
    }
    if (CJK.test(out) && depth === 0) {
      (global.__i18nMissing = global.__i18nMissing || []).push(core);
    }
    return lead + out + trail;
  }

  function text(str) { return tr(str, 0); }

  /* 只翻译整段（不做片段兜底，用于 title/placeholder 等属性，避免误改路径） */
  function strict(str, depth) {
    if (lang !== 'en' || typeof str !== 'string' || !CJK.test(str)) return str;
    depth = depth || 0;
    if (depth > 4) return str;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(str);
    if (!m) return str;
    var core = m[2], out = null;
    if (has(EN_KEYS, core)) out = EN_KEYS[core];
    if (out == null) {
      for (var i = 0; i < RULES.length; i++) {
        var mm;
        try { mm = new RegExp(RULES[i][0], RULES[i][1]).exec(core); } catch (e) { continue; }
        if (mm) {
          out = RULES[i][2].replace(/\$(\d)/g, function (_, d) { return tr(mm[+d] || '', depth + 1); });
          break;
        }
      }
    }
    if (out == null) return str;
    return m[1] + out + m[3];
  }

  var ATTRS = ['title', 'placeholder', 'aria-label'];

  function apply(root) {
    if (lang !== 'en' || !root) return;
    try {
      if (root.nodeType === 1 || root.nodeType === 9 || root.nodeType === 11) {
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var n;
        while ((n = walker.nextNode())) {
          var v = n.nodeValue;
          if (v && CJK.test(v)) {
            var t = tr(v, 0);
            if (t !== v) n.nodeValue = t;
          }
        }
        var list = [];
        if (root.nodeType === 1) {
          if (root.matches && root.matches('[title],[placeholder],[aria-label]')) list.push(root);
        }
        var found = root.querySelectorAll ? root.querySelectorAll('[title],[placeholder],[aria-label]') : [];
        for (var i = 0; i < found.length; i++) list.push(found[i]);
        for (var j = 0; j < list.length; j++) {
          for (var a = 0; a < ATTRS.length; a++) {
            var val = list[j].getAttribute(ATTRS[a]);
            if (val && CJK.test(val)) {
              var nv = strict(val, 0);
              if (nv !== val) list[j].setAttribute(ATTRS[a], nv);
            }
          }
        }
      }
    } catch (e) { /* 忽略遍历异常，避免影响界面 */ }
  }

  function init() {
    var saved = null;
    try { saved = global.localStorage.getItem(LS_KEY); } catch (e) { /* ignore */ }
    lang = DEFAULT_LANG;
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === saved) lang = saved;
    try { document.documentElement.lang = (lang === 'zh-CN' ? 'zh-CN' : 'en'); } catch (e) { /* ignore */ }
    return lang;
  }

  function setLang(l) {
    for (var i = 0; i < LANGS.length; i++) {
      if (LANGS[i][0] === l) {
        lang = l;
        try { global.localStorage.setItem(LS_KEY, l); } catch (e) { /* ignore */ }
        try { document.documentElement.lang = (l === 'zh-CN' ? 'zh-CN' : 'en'); } catch (e) { /* ignore */ }
        return true;
      }
    }
    return false;
  }

  global.QSI18n = {
    init: init,
    setLang: setLang,
    text: text,
    strict: strict,
    apply: apply,
    isEn: function () { return lang === 'en'; },
    get lang() { return lang; },
    LANGS: LANGS,
    DEFAULT_LANG: DEFAULT_LANG
  };
})(window);
