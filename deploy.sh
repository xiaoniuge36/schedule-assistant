#!/bin/bash

# 智能排班助手 - 快速部署脚本
# 使用方法: ./deploy.sh

set -e  # 遇到错误立即退出

echo "================================"
echo "智能排班助手 - 部署脚本"
echo "================================"
echo ""

# 颜色定义
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 检查 Node.js
echo -e "${BLUE}[1/6]${NC} 检查 Node.js 环境..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}错误: 未找到 Node.js，请先安装 Node.js${NC}"
    exit 1
fi
echo -e "${GREEN}✓${NC} Node.js 版本: $(node -v)"

# 检查 npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}错误: 未找到 npm${NC}"
    exit 1
fi
echo -e "${GREEN}✓${NC} npm 版本: $(npm -v)"
echo ""

# 安装依赖
echo -e "${BLUE}[2/6]${NC} 安装项目依赖..."
if [ ! -d "node_modules" ]; then
    npm install
else
    echo -e "${GREEN}✓${NC} 依赖已存在，跳过安装"
fi
echo ""

# 清理旧的构建
echo -e "${BLUE}[3/6]${NC} 清理旧的构建文件..."
if [ -d "dist" ]; then
    rm -rf dist
    echo -e "${GREEN}✓${NC} 已清理旧的 dist 目录"
else
    echo -e "${GREEN}✓${NC} 无需清理"
fi
echo ""

# 执行构建
echo -e "${BLUE}[4/6]${NC} 构建生产版本..."
npm run build
echo -e "${GREEN}✓${NC} 构建完成"
echo ""

# 创建部署包
echo -e "${BLUE}[5/6]${NC} 创建部署压缩包..."
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
PACKAGE_NAME="schedule-assistant-${TIMESTAMP}.zip"

if command -v zip &> /dev/null; then
    cd dist
    zip -r ../${PACKAGE_NAME} .
    cd ..
    echo -e "${GREEN}✓${NC} 已创建: ${PACKAGE_NAME}"
else
    echo -e "${RED}提示: 未找到 zip 命令，请手动压缩 dist 目录${NC}"
fi
echo ""

# 显示部署信息
echo -e "${BLUE}[6/6]${NC} 部署信息汇总"
echo "================================"
echo -e "构建目录: ${GREEN}dist/${NC}"
echo -e "部署包: ${GREEN}${PACKAGE_NAME}${NC}"
echo -e "配置端口: ${GREEN}9001${NC}"
echo -e "可用端口: ${GREEN}9001-9005${NC}"
echo ""
echo "下一步操作："
echo "1. 将 ${PACKAGE_NAME} 上传到服务器堡垒机"
echo "2. 在服务器上解压文件"
echo "3. 配置 Web 服务器（Nginx/Apache）"
echo "4. 开放防火墙端口 9001"
echo "5. 访问 http://服务器IP:9001 验证"
echo ""
echo "详细部署步骤请查看: 部署指南.md"
echo "================================"
echo -e "${GREEN}✓ 构建完成！${NC}"

