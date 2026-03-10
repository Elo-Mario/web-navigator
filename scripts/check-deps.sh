#!/bin/bash
#
# Unified Web Navigator - 依赖检查脚本
#

set -e

echo "==================================="
echo "Unified Web Navigator 依赖检查"
echo "==================================="
echo ""

# 颜色定义
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查函数
check_pass() {
    echo -e "${GREEN}✓${NC} $1"
}

check_fail() {
    echo -e "${RED}✗${NC} $1"
}

check_warn() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# 检查 Node.js
echo "检查 Node.js..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    check_pass "Node.js: $NODE_VERSION"
else
    check_fail "Node.js: 未安装"
    echo "  请安装 Node.js 18+"
fi

# 检查 npm
echo ""
echo "检查 npm..."
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    check_pass "npm: $NPM_VERSION"
else
    check_fail "npm: 未安装"
fi

# 检查 Chrome
echo ""
echo "检查 Chrome..."
CHROME_PATHS=(
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary"
    "/usr/bin/google-chrome"
    "/usr/bin/google-chrome-stable"
    "/usr/bin/chromium"
    "/usr/bin/chromium-browser"
    "/mnt/c/Program Files/Google/Chrome/Application/chrome.exe"
    "/mnt/c/Program Files (x86)/Google/Chrome/Application/chrome.exe"
)

CHROME_FOUND=false
for path in "${CHROME_PATHS[@]}"; do
    if [ -f "$path" ]; then
        check_pass "Chrome: $path"
        CHROME_FOUND=true
        break
    fi
done

if [ "$CHROME_FOUND" = false ]; then
    check_fail "Chrome: 未找到"
    echo "  请安装 Google Chrome"
fi

# 检查 agent-browser
echo ""
echo "检查 agent-browser..."
if command -v agent-browser &> /dev/null; then
    check_pass "agent-browser: 已安装"
else
    check_fail "agent-browser: 未安装"
    echo "  正在尝试安装..."
    npm install -g agent-browser 2>/dev/null || check_warn "安装失败，请手动运行: npm install -g agent-browser"
fi

# 检查 web-access skill
echo ""
echo "检查 web-access skill..."
if [ -d "$HOME/.claude/skills/web-access" ]; then
    check_pass "web-access skill: 已安装"
else
    check_warn "web-access skill: 未安装"
    echo "  某些功能可能受限，建议安装:"
    echo "    git clone https://github.com/eze-is/eze-skills.git"
    echo "    cp -R eze-skills/web-access ~/.claude/skills/"
fi

echo ""
echo "==================================="

# 总结
MISSING=0
if ! command -v node &> /dev/null; then
    MISSING=$((MISSING + 1))
fi
if ! command -v agent-browser &> /dev/null; then
    MISSING=$((MISSING + 1))
fi
if [ "$CHROME_FOUND" = false ]; then
    MISSING=$((MISSING + 1))
fi

if [ $MISSING -eq 0 ]; then
    echo -e "${GREEN}所有依赖已就绪！${NC}"
    echo ""
    echo "使用方法:"
    echo "  1. 自然语言: 直接描述需求"
    echo "  2. 代码: import { Web, navigator } from './index'"
    echo ""
    echo "示例:"
    echo '  Web.search("AI 发展趋势")'
    echo '  Web.xhs.user("username", 10)'
    echo '  Web.collect.prices(["url1", "url2"])'
else
    echo -e "${RED}缺少 $MISSING 个必需依赖${NC}"
    echo "请安装缺失的依赖后重试"
    exit 1
fi

echo "==================================="
