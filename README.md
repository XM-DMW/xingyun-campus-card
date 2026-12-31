# 星云校园卡管理系统

**C11 核心版 + Python 标准库 Web 版** —— 一套可以现场运行、也能真正读写 `data.dat` 的校园卡管理系统。

> 在线体验：[真实文件工作台](https://xm-dmw.github.io/XM-DMW/projects/xingyun-file.html) · 在浏览器里直接打开 `Web界面版` 文件夹，读写自己的 `data.dat` 与 `liushui.json`。

![登录页](screenshots/login.png)

## 功能

- **三类角色**：学生、业务员、系统管理员，菜单与接口双重权限校验。
- **校园卡业务**：开卡、充值、消费、挂失/解挂、查询余额、修改密码、交易流水。
- **C11 核心版**：结构体、指针、动态数组、文件读写与 62 项独立测试，离线可运行。
- **Web 可视化版**：Python 标准库后端 + 原生 HTML/CSS/JS，自适应桌面与手机界面。
- **共享数据格式**：C 版与 Web 版共用 `data.dat`，Web 版另用 `liushui.json` 保存交易流水与统计。
- **本地优先**：默认只监听 `127.0.0.1`，无第三方依赖、无外部 CDN、无真实支付接入。
- **真实文件工作台**：本仓库的 `web/data.dat` 与 `web/liushui.json` 可以直接拿到[在线工作台](https://xm-dmw.github.io/XM-DMW/projects/xingyun-file.html)里读取、办理业务并写回。

![运营管理后台](screenshots/admin-overview.png)

## 快速开始

环境要求：Windows（批处理脚本面向 Windows）；C 核心版需要 MinGW GCC，Web 版需要 Python 3.10+。

### 1. 运行 Web 版

```bat
cd web
QiDong.bat
```

或者：

```bat
cd web
python FuWuQi.py --DaKai
```

打开 <http://127.0.0.1:8765>。演示账号（密码均为 `123456`）：

| 角色 | 账号 | 姓名 |
| --- | --- | --- |
| 学生 | `20260101` | 林小满 |
| 业务员 | `yewu01` | 汪北阳 |
| 管理员 | `admin` | 系统管理员 |

演示数据为虚构数据，包含 43 个用户、38 张校园卡和 400 余笔交易流水。重置演示数据：

```bat
python FuWuQi.py --ChongZhiShuJu --DaKai
```

### 2. 运行 C 语言核心版

```bat
cd c-core
QiDongC.bat
```

或手动编译后运行：

```bat
cd c-core
gcc -std=c11 -Wall -Wextra -Werror -O2 -finput-charset=UTF-8 -fexec-charset=UTF-8 main.c -o campus_card.exe
campus_card.exe
```

初始管理员账号为 `admin` / `123456`；若目录中没有 `data.dat`，首次运行会自动创建初始管理员。

![学生端首页](screenshots/student-home.png)

## 目录结构

```text
.
├─ c-core/                    C11 核心版
│  ├─ main.c                  完整业务与菜单
│  ├─ test.c                  独立测试程序（62 项）
│  ├─ campus_card.exe         已编译的功能程序
│  ├─ README.md               C 版说明
│  ├─ QiDongC.bat             Windows 一键启动
│  ├─ MingMingDuiZhaoBiao.json 命名映射表
│  ├─ test_results.txt        62 项测试结果
│  ├─ test_console.txt        测试输出
│  ├─ demo_input.txt          多角色演示输入
│  └─ demo_console.txt        多角色演示输出
├─ web/                       Web 可视化版
│  ├─ FuWuQi.py               Python 标准库 HTTP 服务 + 演示数据生成
│  ├─ QiDong.bat              Windows 一键启动
│  ├─ data.dat                用户 / 校园卡二进制数据
│  ├─ liushui.json            交易流水
│  ├─ WebJieKouCeShiJieGuo.txt      接口测试结果（64/64）
│  ├─ WebJieMianJiaoHuJieGuo.txt    浏览器交互测试结果（10/10）
│  ├─ C核心读取Web数据.txt          C / Web 互通验证
│  └─ web/                    学生端与运营后台页面
├─ screenshots/               运行界面截图
├─ LICENSE                    MIT License
└─ .gitignore
```

## 测试结果

| 层次 | 结果 | 记录 |
| --- | --- | --- |
| C 核心版独立测试 | **62 / 62 PASS** | `c-core/test_results.txt` |
| Web 接口自动化测试 | **64 / 64 PASS** | `web/WebJieKouCeShiJieGuo.txt` |
| 浏览器真实交互测试 | **10 / 10 PASS** | `web/WebJieMianJiaoHuJieGuo.txt` |
| C 与 Web 数据互通 | 读取成功、余额一致 | `web/C核心读取Web数据.txt` |

## 数据格式

`data.dat` 采用小端序，文件头 16 字节，之后依次是用户记录与校园卡记录：

- 文件头：`8s` 标识 `CARDDB2\0` + `int32` 用户数 + `int32` 校园卡数。
- 用户记录 104 字节：`int32` 编号、32 字节账号、32 字节密码、32 字节姓名、`int32` 角色。
- 校园卡记录 32 字节：12 字节卡号、`int32` 持卡用户编号、`double` 余额（元）、`int32` 状态、4 字节填充。
- 文件长度 = `16 + 104 × 用户数 + 32 × 校园卡数`。
- `liushui.json` 保存流水号、卡号、用户编号、类型、金额（分）、商户、分类、时间与交易后余额。

金额业务计算统一使用“分”的整数；C 版写文件时把分除以 100 存为 `double`。

## 说明与限制

- 本项目用于课程设计与单机演示，**不是生产级支付系统**。
- 按课程要求，登录密码仅做文本比较，未做加盐哈希；真实系统必须改为安全哈希与 TLS。
- Web 服务默认只监听 `127.0.0.1`；会话保存在服务进程内存中，重启后需要重新登录。
- C 版与 Web 版不要同时写入同一个数据目录；切换前先关闭另一端。
- 截图与演示数据中的人名均为虚构；本开源仓库不包含课程报告、答辩 PPT 等个人提交材料。

## License

[MIT](LICENSE) © 2026 XM-DMW
