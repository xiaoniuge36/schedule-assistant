@echo off
chcp 65001 >nul
echo ========================================
echo    智能排班助手 - 语音服务一键配置
echo ========================================
echo.

:: 检查是否在正确的目录
if not exist "package.json" (
    echo ❌ 错误：请在项目根目录运行此脚本！
    echo.
    echo 当前目录：%CD%
    echo 应该在：schedule-assistant 目录
    pause
    exit /b 1
)

echo 请选择语音服务：
echo.
echo [1] 浏览器原生语音（推荐新手，零配置）
echo [2] 微软 Azure 专业语音（推荐企业，需注册）
echo [3] 百度语音服务（国内服务，需注册）
echo [4] 查看当前配置
echo [5] 删除配置（恢复默认）
echo.

set /p choice=请输入选项 (1-5): 

if "%choice%"=="1" goto browser
if "%choice%"=="2" goto azure
if "%choice%"=="3" goto baidu
if "%choice%"=="4" goto view
if "%choice%"=="5" goto delete
echo ❌ 无效选项！
pause
exit /b 1

:browser
echo.
echo ✅ 配置浏览器原生语音...
echo VITE_TTS_PROVIDER=browser > .env.local
echo.
echo ✅ 配置完成！
echo.
echo 📝 已使用浏览器原生语音
echo 🎤 音质：⭐⭐⭐ (可接受)
echo 💰 费用：完全免费
echo ⚡ 延迟：极低 (小于0.5秒)
echo.
goto finish

:azure
echo.
echo 配置 Azure 语音服务
echo ========================================
echo.
echo 📋 需要以下信息（参考：快速开始-Azure语音服务.md）
echo.
echo 1. Azure 密钥 (KEY)
echo 2. Azure 区域 (REGION，如：eastasia)
echo 3. 音色名称 (可选，默认：zh-CN-XiaoxiaoNeural)
echo.

set /p azure_key=请输入 Azure 密钥: 
if "%azure_key%"=="" (
    echo ❌ 密钥不能为空！
    pause
    exit /b 1
)

set /p azure_region=请输入 Azure 区域 (默认 eastasia): 
if "%azure_region%"=="" set azure_region=eastasia

set /p azure_voice=请输入音色名称 (直接回车使用默认): 
if "%azure_voice%"=="" set azure_voice=zh-CN-XiaoxiaoNeural

echo.
echo ✅ 正在生成配置文件...
(
echo # Azure 语音服务配置
echo VITE_TTS_PROVIDER=azure
echo VITE_AZURE_TTS_KEY=%azure_key%
echo VITE_AZURE_TTS_REGION=%azure_region%
echo VITE_AZURE_TTS_VOICE=%azure_voice%
) > .env.local

echo.
echo ✅ 配置完成！
echo.
echo 📝 已使用 Azure 语音服务
echo 🎤 音质：⭐⭐⭐⭐⭐ (专业级)
echo 💰 费用：免费额度 500万字符/月
echo ⚡ 延迟：1-2秒
echo 🎵 音色：%azure_voice%
echo.
goto finish

:baidu
echo.
echo 配置百度语音服务
echo ========================================
echo.
echo 📋 需要以下信息：
echo.
echo 1. API Key
echo 2. Secret Key
echo 3. 音色代码 (可选，默认：5118)
echo.

set /p baidu_api=请输入 API Key: 
if "%baidu_api%"=="" (
    echo ❌ API Key 不能为空！
    pause
    exit /b 1
)

set /p baidu_secret=请输入 Secret Key: 
if "%baidu_secret%"=="" (
    echo ❌ Secret Key 不能为空！
    pause
    exit /b 1
)

set /p baidu_voice=请输入音色代码 (直接回车使用默认): 
if "%baidu_voice%"=="" set baidu_voice=5118

echo.
echo ✅ 正在生成配置文件...
(
echo # 百度语音服务配置
echo VITE_TTS_PROVIDER=baidu
echo VITE_BAIDU_TTS_API_KEY=%baidu_api%
echo VITE_BAIDU_TTS_SECRET_KEY=%baidu_secret%
echo VITE_BAIDU_TTS_VOICE=%baidu_voice%
) > .env.local

echo.
echo ✅ 配置完成！
echo.
echo 📝 已使用百度语音服务
echo 🎤 音质：⭐⭐⭐⭐ (高质量)
echo 💰 费用：免费额度 5万次/日
echo ⚡ 延迟：1-3秒
echo 🎵 音色：%baidu_voice%
echo.
goto finish

:view
echo.
echo 当前配置内容：
echo ========================================
if exist ".env.local" (
    type .env.local
) else (
    echo ⚠️ 配置文件不存在！
    echo.
    echo 系统将使用默认的浏览器原生语音。
)
echo ========================================
echo.
pause
exit /b 0

:delete
echo.
echo ⚠️  确定要删除配置吗？
echo.
echo 删除后将使用浏览器原生语音。
echo.
set /p confirm=确认删除？(Y/N): 
if /i not "%confirm%"=="Y" (
    echo ❌ 已取消
    pause
    exit /b 0
)

if exist ".env.local" (
    del .env.local
    echo ✅ 配置已删除
) else (
    echo ⚠️  配置文件不存在
)
echo.
pause
exit /b 0

:finish
echo ========================================
echo.
echo 🎯 接下来的步骤：
echo.
echo 1️⃣  重启开发服务器（重要！）
echo    - 按 Ctrl+C 停止当前服务
echo    - 运行: npm run dev
echo.
echo 2️⃣  打开浏览器测试
echo    - 访问: http://localhost:5173
echo    - 等待欢迎弹窗自动播报
echo.
echo 3️⃣  如有问题，查看：
echo    - 诊断语音问题.md
echo    - 配置第三方语音-必读.md
echo.
echo ========================================
echo.

set /p restart=是否现在重启开发服务器？(Y/N): 
if /i "%restart%"=="Y" (
    echo.
    echo 🚀 正在启动开发服务器...
    echo.
    start cmd /k "npm run dev"
    echo.
    echo ✅ 已在新窗口启动开发服务器
    echo.
    echo 💡 提示：如果已有服务在运行，请先在原窗口按 Ctrl+C 停止
    echo.
)

pause

