# 🏨 智能排班助手

> 基于阿里云百炼大模型的 AI 智能排班管理系统

一个专为酒店门店场景设计的智能化排班工具，通过 AI 对话式交互实现排班自动生成、智能识别、数据可视化等功能。

[![Built with React](https://img.shields.io/badge/React-18-61dafb?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwind-css)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite)](https://vitejs.dev/)

---

## ✨ 核心特性

### 🤖 AI 智能助手
- **自然语言交互** - 像聊天一样完成排班，无需复杂操作
- **智能表格识别** - 自动识别 AI 返回的表格，一键导入数据
- **文件智能解析** - 支持上传 Excel/Word/PDF，AI 自动提取信息
- **多轮对话支持** - 保持上下文连续性，智能理解需求

### 📊 实时数据统计
- **今日概览** - 今日排班数、在职员工数、待处理事项
- **本周统计** - 排班班次、工作时长、覆盖率（带彩色进度条）
- **系统提醒** - 智能预警机制（人员不足、覆盖率低等）
- **数据洞察** - 人均排班次数、人均工作时长

### 👥 员工管理
- **信息管理** - 员工姓名、岗位、状态、联系方式
- **搜索筛选** - 按姓名搜索、按岗位筛选
- **批量操作** - 支持批量导入、编辑、删除
- **数据持久化** - 本地存储，刷新不丢失

### 📅 排班管理
- **周视图展示** - 清晰的日历式布局
- **手动排班** - 灵活添加、编辑排班记录
- **自动排班** - 基于规则智能生成排班
- **状态管理** - 已安排、进行中、已完成等状态

### ⚙️ 规则引擎
- **灵活配置** - 岗位、班次、时间段、所需人数
- **约束校验** - 避免冲突、确保覆盖率
- **启用/禁用** - 灵活控制规则状态

---

## 🎨 界面预览

- **渐变配色** - 蓝色→紫色科技感
- **毛玻璃效果** - 增强层次感
- **流畅动画** - 淡入、滑入、缩放等过渡
- **响应式布局** - 完美适配移动端和桌面端

---

## 🚀 快速开始

### 前置要求
- Node.js >= 16
- npm >= 8 或 pnpm

### 安装依赖
```bash
npm install
# 或
pnpm install
```

### 开发模式
```bash
npm run dev
```
访问：http://localhost:5173

### 生产构建
```bash
npm run build
```

### 预览构建
```bash
npm run preview
```

---

## 🛠️ 技术栈

### 前端框架
- **React 18** - 现代化 UI 框架
- **TypeScript** - 类型安全
- **Vite** - 快速构建工具

### UI 组件
- **Tailwind CSS** - 原子化 CSS 框架
- **Shadcn UI** - 高质量组件库（基于 Radix UI）
- **Lucide React** - 现代图标库

### 路由与状态
- **React Router v6** - SPA 路由管理
- **LocalStorage** - 本地数据持久化

### AI 集成
- **阿里云百炼 API** - 大模型能力
- **流式输出** - 更好的用户体验
- **文件解析** - 多格式支持

### Markdown 渲染
- **react-markdown** - Markdown 解析
- **remark-gfm** - GitHub 风格表格支持

---

## 📖 使用指南

### 1. 基础排班流程

#### 方式一：自然语言排班
```
输入："请帮我制定下周（10月20日-26日）的排班：
      - 前台2人：张三、李四
      - 销售1人：王五
      - 店助1人：赵六"

AI 自动生成 → 系统自动识别 → 一键导入完成
```

#### 方式二：文件上传
```
上传"门店人员基础信息.xlsx"
→ AI 自动解析表格
→ 提取员工信息
→ 批量导入系统
```

#### 方式三：手动添加
```
1. 进入"员工管理" → 添加员工
2. 设置"排班规则" → 配置岗位和班次
3. 进入"排班管理" → 手动添加排班记录
```

### 2. 查看数据统计

右侧统计面板实时展示：
- 📊 今日排班情况
- 📈 本周工作统计
- 🔔 系统智能提醒
- 💡 数据分析洞察

### 3. 智能表格识别

AI 返回的排班表格会被自动识别：
```markdown
| 日期 | 星期 | 前台 | 销售 | 店助 |
|------|------|------|------|------|
| 10月20日 | 一 | 张三、李四 | 王五 | 赵六 |
```

系统自动：
- ✅ 识别员工姓名
- ✅ 创建员工档案
- ✅ 生成排班记录
- ✅ 关联岗位信息

---

## 🔧 API 配置

项目已配置阿里云百炼 API：

```typescript
// src/services/dashscope.ts
const API_CONFIG = {
  baseUrl: 'https://dashscope.aliyuncs.com/api/v1',
  appId: 'd3d0654c214c443b9d9b6ef1cf2a244a',
  apiKey: 'sk-91223bb69fdb4d909d996ad71fe15254',
};
```

支持的功能：
- 💬 多轮对话（session_id）
- 🧠 思维链推理（has_thoughts）
- 📁 文件上传（file_ids）
- 🌊 流式输出（stream）

---

## 📁 项目结构

```
schedule-assistant/
├── src/
│   ├── components/          # 可复用组件
│   │   ├── Layout.tsx       # 布局框架
│   │   ├── StatsPanel.tsx   # 统计面板
│   │   └── ui/              # UI 组件库（Shadcn）
│   ├── pages/               # 页面组件
│   │   ├── AIAssistant.tsx  # AI 助手
│   │   ├── Employees.tsx    # 员工管理
│   │   ├── Schedules.tsx    # 排班管理
│   │   └── ShiftRules.tsx   # 规则设置
│   ├── services/            # 业务逻辑
│   │   ├── dashscope.ts     # AI API
│   │   ├── feishu.ts        # 飞书推送
│   │   └── storage.ts       # 数据存储
│   └── types/               # TypeScript 类型
├── public/                  # 静态资源
├── tailwind.config.js       # Tailwind 配置
├── vite.config.ts           # Vite 配置
└── README.md                # 项目文档
```

---

## 🎯 数据格式

### 员工信息表格
AI 可以识别以下格式：

```markdown
| 员工姓名 | 岗位 | 状态 | 联系方式 | 工作时间 |
|---------|------|------|---------|---------|
| 张三    | 前台 | 在职 | 13800138000 | 全职 |
| 李四    | 客房 | 在职 | 13900139000 | 全职 |
```

### JSON 格式示例
```json
{
  "employees": [
    {
      "name": "张三",
      "position": "前台",
      "status": "active"
    }
  ],
  "schedules": [
    {
      "date": "2024-10-20",
      "employee_name": "张三",
      "position": "前台",
      "shift": "早班",
      "start_time": "08:00",
      "end_time": "16:00"
    }
  ]
}
```

---

## 🌟 核心创新点

### 1. AI 对话式交互
- ❌ **传统方式**：打开 Excel → 手工填表 → 复制粘贴
- ✅ **我们的方式**：直接对 AI 说 → 自动生成表格

### 2. 智能表格识别
- 自动识别 Markdown 表格格式
- 智能提取日期、姓名、岗位、时间
- 自动创建员工档案 + 排班记录

### 3. 实时数据看板
- 实时计算（监听 storage 事件）
- 渐变进度条动画
- 智能分类预警

### 4. 文件智能解析
- 支持格式：Excel、Word、PDF、图片
- AI 自动解析文件内容
- 一键导入员工信息

---

## 🏆 适用场景

- 🏨 **酒店门店** - 前台、客房、餐饮等多岗位排班
- 🏪 **零售门店** - 导购、收银、库管等排班管理
- 🍔 **餐饮连锁** - 服务员、厨师、管理人员排班
- 🏥 **医疗机构** - 护士、医生值班安排
- 💼 **客服中心** - 客服人员轮班管理

---

## 📱 浏览器支持

| 浏览器 | 版本要求 | 推荐 |
|--------|---------|------|
| Chrome | >= 90 | ✅ |
| Edge | >= 90 | ✅ |
| Firefox | >= 88 | ✅ |
| Safari | >= 14 | ✅ |

---

## 📚 相关文档

- [🚀 快速开始.md](./快速开始.md) - 快速启动指南
- [🎬 参赛演示指南.md](./参赛演示指南.md) - 演示流程和亮点
- [🤖 FEISHU_INTEGRATION.md](./FEISHU_INTEGRATION.md) - 飞书机器人集成说明

---

## 👥 团队成员

**队名**：斗志昂扬队

- 王振方 - 后端开发
- 张弯弯 - 后端开发
- 冯英详 - 前端开发
- 林芳丽 - 产品设计

---

## 📄 许可证

MIT License

---

## 🙏 致谢

- [阿里云百炼](https://dashscope.aliyun.com/) - 提供强大的大模型能力
- [React](https://reactjs.org/) - 现代化 UI 框架
- [Tailwind CSS](https://tailwindcss.com/) - 优秀的 CSS 框架
- [Shadcn UI](https://ui.shadcn.com/) - 高质量组件库

---

**感谢与你同行，斗志昂扬，势夺第一！** 🚀
