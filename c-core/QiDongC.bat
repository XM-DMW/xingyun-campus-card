@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist campus_card.exe goto run
where gcc >nul 2>nul
if errorlevel 1 goto nogcc
gcc -std=c11 -Wall -Wextra -Werror -O2 -finput-charset=UTF-8 -fexec-charset=UTF-8 main.c -o campus_card.exe
if errorlevel 1 goto buildfail
:run
campus_card.exe
echo.
pause
goto :eof
:nogcc
echo 未找到 gcc。请先安装 MinGW 并把 gcc 所在目录加入 PATH。
pause
goto :eof
:buildfail
echo 编译失败，请检查 gcc 是否可用。
pause
goto :eof
