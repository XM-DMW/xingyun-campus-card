# C 语言核心版 · 校园卡管理系统

## 运行环境

Windows + MinGW GCC 16.2.0（C11）。源码中文注释与输出均为 UTF-8，建议在 UTF-8 代码页下运行：

```bat
chcp 65001
```

## 编译与运行

```bat
gcc -std=c11 -Wall -Wextra -Werror -O2 -finput-charset=UTF-8 -fexec-charset=UTF-8 main.c -o campus_card.exe
campus_card.exe
```

也可以直接双击 `QiDongC.bat`，脚本会检测可执行文件并在需要时尝试重新编译。

初始管理员账号 `admin`，密码 `123456`。首次运行（目录中没有 `data.dat`）会自动创建初始管理员并保存。

## 角色与菜单

- **卡用户（学生）**：查询余额、充值、消费、修改本人密码；主菜单支持自助注册。
- **卡业务员**：开卡、查询卡信息、挂失、解挂、修改本人密码。
- **系统管理员**：创建用户、删除用户、查询用户、修改用户密码、修改用户余额、修改本人密码、修改用户资料。

规则要点：账号唯一；只有学生可以持卡且一人最多一张；卡号唯一；金额范围 0.01—10000.00 元、最多两位小数、余额上限 10000.00 元；挂失后禁止充值与消费；初始管理员编号 1 不可删除；卡内仍有余额时不得删除用户。

## 文件说明

- `main.c`：完整功能与菜单，所有自定义标识符为中文拼音首字母大写。
- `test.c`：独立测试程序，通过 `#define main XiaoYuanKaZhuChengXu` 后 `#include "main.c"` 直接调用业务函数。
- `QiDongC.bat`：检测可执行文件，缺失时自动调用 gcc 编译 `campus_card.exe` 并启动。
- `MingMingDuiZhaoBiao.json`：原英文标识符到拼音标识符的完整映射表。
- `test_results.txt`、`test_console.txt`：62 项测试的逐项结果与完整输出。
- `demo_input.txt`、`demo_console.txt`：多角色演示流程的输入与输出记录。

## 测试

测试程序会读写当前目录的 `data.dat`，请先复制到临时目录再编译运行，不要在主目录直接运行：

```bat
mkdir _test
copy main.c test.c _test
cd _test
gcc -std=c11 -Wall -Wextra -Werror -O2 -finput-charset=UTF-8 -fexec-charset=UTF-8 test.c -o test.exe
chcp 65001
test.exe > test_console.txt
type test_results.txt
```

结果应为：

```
TOTAL 62 PASS 62 FAIL 0
```

仓库附带的 `test_results.txt` 中 62 项覆盖测试准备（1）、用户操作（10）、删除规则（10）、校园卡操作（10）、余额操作（10）、登录与权限（9）、数组容量（2）、文件保存与校验（10）。

## 数据文件

`data.dat` 由文件头（16 B）、`YongHu` 记录（104 B/条）和 `XiaoYuanKa` 记录（32 B/条）顺序组成，文件总长度 = `16 + 104 × n + 32 × m`。Web 版与 C 版共享该格式；C 版修改数据后重新启动 Web 服务即可读取（不要在两端同时写入）。
