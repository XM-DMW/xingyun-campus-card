# Web 可视化版 · 星云校园卡

## 启动

环境要求：Python 3.10 及以上（开发与测试环境为 Python 3.12.14），不需要安装任何第三方依赖。

双击 `QiDong.bat`，或在本目录打开命令行执行：

```bat
python FuWuQi.py --DaKai
```

默认监听 `http://127.0.0.1:8765`，`--DaKai` 会在启动后自动打开默认浏览器。`QiDong.bat` 也支持直接附加参数，例如 `QiDong.bat --Duankou 8770 --JingMo`。常用参数：

| 参数 | 作用 |
| --- | --- |
| `--Dizhi 127.0.0.1` | 监听地址（默认仅本机） |
| `--Duankou 8765` | 监听端口 |
| `--ShuJuMuLu <目录>` | 指定 `data.dat` / `liushui.json` 所在目录 |
| `--ChongZhiShuJu` | 删除当前数据文件并重建演示数据后启动 |
| `--JingMo` | 不输出请求日志 |

## 演示账号（密码均为 123456）

| 角色 | 账号 | 姓名 |
| --- | --- | --- |
| 管理员 | `admin` | 系统管理员 |
| 业务员 | `yewu01` | 汪北阳 |
| 学生 | `20260101` | 林小满 |

登录页提供三个演示账号的一键进入按钮。首次启动自动生成的演示数据包含 43 个用户（1 管理员、2 业务员、40 学生）、38 张校园卡（37 正常、1 挂失）和 400 余笔交易流水；其中学生 20260139（徐星澜）、20260140（曹雨眠）尚未开卡，可用于现场演示开卡流程。业务员 `yewu02`（周雨桐）为第二名业务员，用于后台角色演示。

## 功能页面

- **学生端**：首页（渐变校园卡、余额、四个快捷入口、本月概览、最近账单）、充值弹窗、付款码与模拟商户扣款、账单页、我的页面（修改密码、退出）。
- **业务员/管理后台**：数据总览（KPI、7 日消费趋势、消费分类占比、最近交易、挂失提醒）、用户与校园卡（搜索、角色筛选、新建用户、开卡、挂失、解挂、删除）、交易流水（类型筛选、关键字搜索、分页）、系统说明。

## 目录与数据

- `FuWuQi.py`：后端与内置演示数据生成；仅使用 Python 标准库。
- `web/index.html`、`web/YangShi.css`、`web/JiaoHu.js`：学生端与运营后台页面（自适应桌面/窄屏）。
- `web/ChangJing.html`：食堂与图书馆两幅使用场景插画页面。
- `data.dat`：与 C 核心版同格式的用户/校园卡二进制数据（首次启动自动生成）。
- `liushui.json`：交易流水（账单、趋势、分类统计的数据来源；首次启动自动生成）。
- `WebJieKouCeShiJieGuo.txt`、`WebJieMianJiaoHuJieGuo.txt`、`C核心读取Web数据.txt`：接口测试、浏览器交互测试、C 与 Web 数据互通验证的实际结果。

## 接口概览

| 方法 | 路径 | 允许角色 |
| --- | --- | --- |
| POST | `/api/DengLu`、`/api/DengChu` | 任意 / 已登录 |
| GET | `/api/DangQian` | 已登录 |
| GET | `/api/ZongLan`、`/api/YongHuLieBiao` | 管理员、业务员 |
| GET | `/api/LiuShui` | 学生仅本人；管理与业务员全部 |
| POST | `/api/ChongZhi`、`/api/XiaoFei` | 学生本人 |
| POST | `/api/ShangHuShouKuan` | 管理员、业务员 |
| POST | `/api/GuaShi`、`/api/JieGua` | 学生本人 / 管理角色按卡号 |
| POST | `/api/KaiKa` | 管理员、业务员 |
| POST | `/api/ChuangJianYongHu`、`/api/ShanChuYongHu` | 管理员 |
| POST | `/api/ZhuCe`、`/api/XiuGaiMiMa` | 未登录 / 已登录 |

所有响应采用 `{"ChengGong": 布尔, "XiaoXi": 提示, "ShuJu": 数据}`；未登录返回 401、越权返回 403、业务校验失败返回 400。自定义变量、函数与 JSON 字段均为中文拼音首字母大写。

## 测试

自动化测试记录保存在本目录：

- 接口自动化测试：**64 / 64 PASS**（`WebJieKouCeShiJieGuo.txt`）。
- 浏览器真实交互测试：**10 / 10 PASS**（`WebJieMianJiaoHuJieGuo.txt`）。
- C 核心版读取 Web 数据验证：读取成功、余额一致（`C核心读取Web数据.txt`）。

测试使用独立的数据目录；不要在正式演示数据上直接做破坏性测试。

## 说明

本系统用于课程设计展示：密码按课程要求仅做文本比较；未接入真实支付渠道；默认仅监听本机回环地址；会话保存在服务进程内存中，服务重启后需重新登录。
