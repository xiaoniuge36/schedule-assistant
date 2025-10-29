@echo off
REM 智能排班助手 - Windows 快速部署脚本
REM 使用方法: deploy.bat

setlocal enabledelayedexpansion

echo ================================
echo 智能排班助手 - 部署脚本
echo ================================
echo.

REM 检查 Node.js
echo [1/6] 检查 Node.js 环境...
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [错误] 未找到 Node.js，请先安装 Node.js
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo [✓] Node.js 版本: %NODE_VERSION%

REM 检查 npm
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [错误] 未找到 npm
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo [✓] npm 版本: %NPM_VERSION%
echo.

REM 安装依赖
echo [2/6] 安装项目依赖...
if not exist "node_modules" (
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [错误] 依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo [✓] 依赖已存在，跳过安装
)
echo.

REM 清理旧的构建
echo [3/6] 清理旧的构建文件...
if exist "dist" (
    rmdir /s /q dist
    echo [✓] 已清理旧的 dist 目录
) else (
    echo [✓] 无需清理
)
echo.

REM 执行构建
echo [4/6] 构建生产版本...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [错误] 构建失败
    pause
    exit /b 1
)
echo [✓] 构建完成
echo.

REM 创建部署包
echo [5/6] 创建部署压缩包...
set TIMESTAMP=%date:~0,4%%date:~5,2%%date:~8,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set TIMESTAMP=%TIMESTAMP: =0%
set PACKAGE_NAME=schedule-assistant-%TIMESTAMP%.zip

REM 使用 PowerShell 压缩
powershell -Command "Compress-Archive -Path 'dist\*' -DestinationPath '%PACKAGE_NAME%' -Force"
if %ERRORLEVEL% EQU 0 (
    echo [✓] 已创建: %PACKAGE_NAME%
) else (
    echo [提示] 压缩失败，请手动压缩 dist 目录
)
echo.

REM 显示部署信息
echo [6/6] 部署信息汇总
echo ================================
echo 构建目录: dist\
echo 部署包: %PACKAGE_NAME%
echo 配置端口: 9001
echo 可用端口: 9001-9005
echo.
echo 下一步操作：
echo 1. 将 %PACKAGE_NAME% 上传到服务器堡垒机
echo 2. 在服务器上解压文件
echo 3. 配置 Web 服务器（Nginx/Apache）
echo 4. 开放防火墙端口 9001
echo 5. 访问 http://服务器IP:9001 验证
echo.
echo 详细部署步骤请查看: 部署指南.md
echo ================================
echo [✓] 构建完成！
echo.
pause

