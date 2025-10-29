#!/bin/bash

echo "========================================"
echo "   智能排班助手 - 语音服务一键配置"
echo "========================================"
echo ""

# 检查是否在正确的目录
if [ ! -f "package.json" ]; then
    echo "❌ 错误：请在项目根目录运行此脚本！"
    echo ""
    echo "当前目录：$(pwd)"
    echo "应该在：schedule-assistant 目录"
    exit 1
fi

echo "请选择语音服务："
echo ""
echo "[1] 浏览器原生语音（推荐新手，零配置）"
echo "[2] 微软 Azure 专业语音（推荐企业，需注册）"
echo "[3] 百度语音服务（国内服务，需注册）"
echo "[4] 查看当前配置"
echo "[5] 删除配置（恢复默认）"
echo ""

read -p "请输入选项 (1-5): " choice

case $choice in
    1)
        echo ""
        echo "✅ 配置浏览器原生语音..."
        echo "VITE_TTS_PROVIDER=browser" > .env.local
        echo ""
        echo "✅ 配置完成！"
        echo ""
        echo "📝 已使用浏览器原生语音"
        echo "🎤 音质：⭐⭐⭐ (可接受)"
        echo "💰 费用：完全免费"
        echo "⚡ 延迟：极低 (小于0.5秒)"
        echo ""
        ;;
    
    2)
        echo ""
        echo "配置 Azure 语音服务"
        echo "========================================"
        echo ""
        echo "📋 需要以下信息（参考：快速开始-Azure语音服务.md）"
        echo ""
        echo "1. Azure 密钥 (KEY)"
        echo "2. Azure 区域 (REGION，如：eastasia)"
        echo "3. 音色名称 (可选，默认：zh-CN-XiaoxiaoNeural)"
        echo ""
        
        read -p "请输入 Azure 密钥: " azure_key
        if [ -z "$azure_key" ]; then
            echo "❌ 密钥不能为空！"
            exit 1
        fi
        
        read -p "请输入 Azure 区域 (默认 eastasia): " azure_region
        azure_region=${azure_region:-eastasia}
        
        read -p "请输入音色名称 (直接回车使用默认): " azure_voice
        azure_voice=${azure_voice:-zh-CN-XiaoxiaoNeural}
        
        echo ""
        echo "✅ 正在生成配置文件..."
        cat > .env.local << EOF
# Azure 语音服务配置
VITE_TTS_PROVIDER=azure
VITE_AZURE_TTS_KEY=$azure_key
VITE_AZURE_TTS_REGION=$azure_region
VITE_AZURE_TTS_VOICE=$azure_voice
EOF
        
        echo ""
        echo "✅ 配置完成！"
        echo ""
        echo "📝 已使用 Azure 语音服务"
        echo "🎤 音质：⭐⭐⭐⭐⭐ (专业级)"
        echo "💰 费用：免费额度 500万字符/月"
        echo "⚡ 延迟：1-2秒"
        echo "🎵 音色：$azure_voice"
        echo ""
        ;;
    
    3)
        echo ""
        echo "配置百度语音服务"
        echo "========================================"
        echo ""
        echo "📋 需要以下信息："
        echo ""
        echo "1. API Key"
        echo "2. Secret Key"
        echo "3. 音色代码 (可选，默认：5118)"
        echo ""
        
        read -p "请输入 API Key: " baidu_api
        if [ -z "$baidu_api" ]; then
            echo "❌ API Key 不能为空！"
            exit 1
        fi
        
        read -p "请输入 Secret Key: " baidu_secret
        if [ -z "$baidu_secret" ]; then
            echo "❌ Secret Key 不能为空！"
            exit 1
        fi
        
        read -p "请输入音色代码 (直接回车使用默认): " baidu_voice
        baidu_voice=${baidu_voice:-5118}
        
        echo ""
        echo "✅ 正在生成配置文件..."
        cat > .env.local << EOF
# 百度语音服务配置
VITE_TTS_PROVIDER=baidu
VITE_BAIDU_TTS_API_KEY=$baidu_api
VITE_BAIDU_TTS_SECRET_KEY=$baidu_secret
VITE_BAIDU_TTS_VOICE=$baidu_voice
EOF
        
        echo ""
        echo "✅ 配置完成！"
        echo ""
        echo "📝 已使用百度语音服务"
        echo "🎤 音质：⭐⭐⭐⭐ (高质量)"
        echo "💰 费用：免费额度 5万次/日"
        echo "⚡ 延迟：1-3秒"
        echo "🎵 音色：$baidu_voice"
        echo ""
        ;;
    
    4)
        echo ""
        echo "当前配置内容："
        echo "========================================"
        if [ -f ".env.local" ]; then
            cat .env.local
        else
            echo "⚠️ 配置文件不存在！"
            echo ""
            echo "系统将使用默认的浏览器原生语音。"
        fi
        echo "========================================"
        echo ""
        exit 0
        ;;
    
    5)
        echo ""
        echo "⚠️  确定要删除配置吗？"
        echo ""
        echo "删除后将使用浏览器原生语音。"
        echo ""
        read -p "确认删除？(Y/N): " confirm
        if [ "$confirm" != "Y" ] && [ "$confirm" != "y" ]; then
            echo "❌ 已取消"
            exit 0
        fi
        
        if [ -f ".env.local" ]; then
            rm .env.local
            echo "✅ 配置已删除"
        else
            echo "⚠️  配置文件不存在"
        fi
        echo ""
        exit 0
        ;;
    
    *)
        echo "❌ 无效选项！"
        exit 1
        ;;
esac

echo "========================================"
echo ""
echo "🎯 接下来的步骤："
echo ""
echo "1️⃣  重启开发服务器（重要！）"
echo "   - 按 Ctrl+C 停止当前服务"
echo "   - 运行: npm run dev"
echo ""
echo "2️⃣  打开浏览器测试"
echo "   - 访问: http://localhost:5173"
echo "   - 等待欢迎弹窗自动播报"
echo ""
echo "3️⃣  如有问题，查看："
echo "   - 诊断语音问题.md"
echo "   - 配置第三方语音-必读.md"
echo ""
echo "========================================"
echo ""

read -p "是否现在重启开发服务器？(Y/N): " restart
if [ "$restart" = "Y" ] || [ "$restart" = "y" ]; then
    echo ""
    echo "🚀 正在启动开发服务器..."
    echo ""
    echo "💡 提示：如果已有服务在运行，请先按 Ctrl+C 停止"
    echo ""
    npm run dev
fi

