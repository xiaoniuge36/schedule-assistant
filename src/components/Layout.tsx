import { useState, useCallback, memo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  MessageSquare, 
  Calendar, 
  Menu,
  X,
  Sparkles,
  Bell,
  ChevronRight,
  Activity,
  Zap,
  Network,
  Users,
  FileText,
  Sliders,
  GitCompare,
  CheckCircle2,
  Image as ImageIcon,
  ChevronDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import ImagePreview from './ImagePreview';
import type { BookingAlert, LeaveAlert } from '@/types';
import { employeeStorage } from '@/services/storage';
import { toast } from 'sonner';

const navigation = [
  { name: '华小班', href: '/', icon: MessageSquare },
  { name: '员工管理', href: '/employees', icon: Users },
  { name: '排班管理', href: '/schedules', icon: Calendar },
  { name: '工作量分析', href: '/workload', icon: Activity },
  { name: '排班规则', href: '/rules', icon: FileText },
  { name: '参数配置', href: '/config', icon: Sliders },
];

function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showDemoMenu, setShowDemoMenu] = useState(false);
  const [showDiagramMenu, setShowDiagramMenu] = useState(false);
  const [showArchitecture, setShowArchitecture] = useState(false);
  const [showAIModel, setShowAIModel] = useState(false);
  const [showScenario, setShowScenario] = useState(false);
  const [showPanorama, setShowPanorama] = useState(false);
  const [showComparison, setShowComparison] = useState(false);

  // 格式化日期辅助函数
  const formatDate = useCallback((date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  // 模拟团队预定变更 - 使用useCallback优化
  const triggerBookingAlert = useCallback((type: 'team' | 'vip' | 'event' = 'team') => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = formatDate(tomorrow);

    const alerts: Record<string, BookingAlert> = {
      team: {
        id: `alert-${Date.now()}`,
        date: tomorrowStr,
        bookingType: 'team',
        guestCount: 30,
        description: '某公司团建活动，预计30人参加，需要提供全天接待服务',
        timestamp: Date.now(),
      },
      vip: {
        id: `alert-${Date.now()}`,
        date: tomorrowStr,
        bookingType: 'vip',
        guestCount: 5,
        description: '重要VIP客户到访，需要安排专人接待',
        timestamp: Date.now(),
      },
      event: {
        id: `alert-${Date.now()}`,
        date: tomorrowStr,
        bookingType: 'event',
        guestCount: 50,
        description: '大型活动预定，预计50人参加',
        timestamp: Date.now(),
      },
    };

    const event = new CustomEvent('bookingChange', { 
      detail: alerts[type] 
    });
    window.dispatchEvent(event);
    setShowDemoMenu(false);
  }, [formatDate]);

  // 触发欢迎播报 - 使用useCallback优化
  const triggerWelcome = useCallback(() => {
    // 清除上次访问记录，触发欢迎对话框
    localStorage.removeItem('last_visit_date');
    window.location.reload();
  }, []);

  // 触发员工请假提醒 - 使用useCallback优化
  const triggerLeaveAlert = useCallback(() => {
    // 获取第一个活跃员工
    const employees = employeeStorage.getAll();
    const activeEmployee = employees.find(e => e.status === 'active');
    
    if (!activeEmployee) {
      console.warn('❌ 没有活跃员工，无法触发请假演示');
      toast.error('没有活跃员工，无法触发请假演示');
      return;
    }

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = formatDate(tomorrow);

    const leaveAlert: LeaveAlert = {
      id: `leave-${Date.now()}`,
      employeeId: activeEmployee.id,
      employeeName: activeEmployee.name,
      leaveDate: tomorrowStr,
      leaveType: 'sick',
      reason: '突发身体不适，需要请假休息',
      timestamp: Date.now(),
    };

    console.log('📢 [Layout] 触发员工请假事件:', leaveAlert);
    
    // 先跳转到排班管理页面
    navigate('/schedules');
    
    // 延迟触发事件，确保页面已经加载
    setTimeout(() => {
      const event = new CustomEvent('employeeLeave', { 
        detail: leaveAlert 
      });
      window.dispatchEvent(event);
      console.log('✅ [Layout] 已触发请假事件');
    }, 300);
    
    setShowDemoMenu(false);
  }, [navigate, formatDate]);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-gray-50 to-blue-50/30">
      {/* 顶部导航栏 - 全面美化 */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-gray-200 sticky top-0 z-50 shadow-sm w-full">
        <div className="grid grid-cols-3 items-center px-4 md:px-6 py-3 gap-4">
          {/* 左侧：Logo 和标题 */}
          <div className="flex items-center gap-4 justify-start">
            {/* 移动端菜单按钮 */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                <Sparkles className="w-5 h-5 text-white" />
                <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-blue-400 to-purple-600 opacity-40 blur-md"></div>
              </div>
              <div className="hidden lg:block">
                <div className="flex items-center gap-3">
                  <h1 className="text-lg md:text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    华小班
                  </h1>
                  <div className="h-6 w-px bg-gradient-to-b from-transparent via-gray-300 to-transparent"></div>
                  <h2 className="text-base md:text-lg font-bold bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 bg-clip-text text-transparent">
                    华住20周年智慧试点店
                  </h2>
                </div>
                <p className="text-xs text-gray-500 hidden xl:block">AI-Powered Scheduling</p>
              </div>
            </div>
          </div>

          {/* 中间：情绪价值文案 */}
          <div className="hidden lg:flex items-center justify-center">
            <div className="flex items-center gap-2.5 px-6 py-2.5 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 rounded-full border border-blue-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:scale-105">
              <span className="text-xl">✨</span>
              <span className="text-sm font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              华小班  ·  让天下没有难排的班
              </span>
            </div>
          </div>

          {/* 右侧：功能按钮 */}
          <div className="flex items-center gap-2 justify-end">
            {/* 架构图下拉菜单 */}
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDiagramMenu(!showDiagramMenu)}
                className="gap-1.5 border-2 border-blue-300 text-blue-600 hover:bg-blue-50 hover:border-blue-400 px-2.5"
                title="查看系统图谱"
              >
                <ImageIcon className="w-4 h-4" />
                <span className="hidden lg:inline text-xs">系统图谱</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${showDiagramMenu ? 'rotate-180' : ''}`} />
              </Button>

              {showDiagramMenu && (
                <>
                  {/* 遮罩层 */}
                  <div 
                    className="fixed inset-0 z-30"
                    onClick={() => setShowDiagramMenu(false)}
                  />
                  
                  {/* 下拉菜单 */}
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-2xl border-2 border-blue-100 overflow-hidden z-40 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="bg-gradient-to-r from-blue-500 to-indigo-500 px-4 py-3">
                      <h3 className="text-white font-semibold flex items-center gap-2">
                        <ImageIcon className="w-5 h-5" />
                        系统图谱
                      </h3>
                      <p className="text-white/80 text-xs mt-1">模型·场景·架构</p>
                    </div>
                    
                    <div className="p-2 space-y-1">
                      <button
                        onClick={() => {
                          setShowAIModel(true);
                          setShowDiagramMenu(false);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-green-50 rounded-lg transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center group-hover:bg-green-200 transition-colors">
                            <Sparkles className="w-4 h-4 text-green-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">AI模型图</p>
                            <p className="text-xs text-gray-500">查看AI算法模型</p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setShowScenario(true);
                          setShowDiagramMenu(false);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-purple-50 rounded-lg transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                            <Activity className="w-4 h-4 text-purple-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">场景图</p>
                            <p className="text-xs text-gray-500">查看业务场景流程</p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setShowPanorama(true);
                          setShowDiagramMenu(false);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-orange-50 rounded-lg transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center group-hover:bg-orange-200 transition-colors">
                            <ImageIcon className="w-4 h-4 text-orange-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">华小班全景图</p>
                            <p className="text-xs text-gray-500">查看系统全景概览</p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setShowArchitecture(true);
                          setShowDiagramMenu(false);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-blue-50 rounded-lg transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                            <Network className="w-4 h-4 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">系统架构图</p>
                            <p className="text-xs text-gray-500">查看整体架构设计</p>
                          </div>
                        </div>
                      </button>
                    </div>

                    <div className="px-4 py-2 bg-gray-50 border-t">
                      <p className="text-xs text-gray-500 text-center">
                        💡 点击查看详细架构
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
            
            {/* 演示功能按钮 */}
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDemoMenu(!showDemoMenu)}
                className="gap-1.5 border-2 border-purple-300 text-purple-600 hover:bg-purple-50 hover:border-purple-400 px-2.5"
                title="演示功能"
              >
                <Zap className="w-4 h-4" />
                <span className="hidden lg:inline text-xs">演示</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${showDemoMenu ? 'rotate-180' : ''}`} />
              </Button>

              {/* 演示菜单 */}
              {showDemoMenu && (
                <>
                  {/* 遮罩层 */}
                  <div 
                    className="fixed inset-0 z-40"
                    onClick={() => setShowDemoMenu(false)}
                  />
                  
                  <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-2xl border-2 border-purple-200 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="bg-gradient-to-r from-purple-500 to-pink-500 px-4 py-3">
                      <h3 className="text-white font-semibold flex items-center gap-2">
                        <Zap className="w-5 h-5" />
                        演示功能菜单
                      </h3>
                      <p className="text-white/80 text-xs mt-1">用于展示系统功能</p>
                    </div>
                    
                    <div className="p-2 space-y-1">
                      <button
                        onClick={triggerWelcome}
                        className="w-full text-left px-4 py-3 hover:bg-blue-50 rounded-lg transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                            <Sparkles className="w-4 h-4 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">欢迎播报</p>
                            <p className="text-xs text-gray-500">模拟员工进入系统</p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => triggerBookingAlert('team')}
                        className="w-full text-left px-4 py-3 hover:bg-orange-50 rounded-lg transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center group-hover:bg-orange-200 transition-colors">
                            <Bell className="w-4 h-4 text-orange-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">团队预定提醒</p>
                            <p className="text-xs text-gray-500">模拟团队预定变更</p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => triggerBookingAlert('vip')}
                        className="w-full text-left px-4 py-3 hover:bg-purple-50 rounded-lg transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                            <Bell className="w-4 h-4 text-purple-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">VIP预定提醒</p>
                            <p className="text-xs text-gray-500">模拟VIP客户预定</p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => triggerBookingAlert('event')}
                        className="w-full text-left px-4 py-3 hover:bg-pink-50 rounded-lg transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-pink-100 rounded-lg flex items-center justify-center group-hover:bg-pink-200 transition-colors">
                            <Bell className="w-4 h-4 text-pink-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">活动预定提醒</p>
                            <p className="text-xs text-gray-500">模拟大型活动预定</p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={triggerLeaveAlert}
                        className="w-full text-left px-4 py-3 hover:bg-red-50 rounded-lg transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center group-hover:bg-red-200 transition-colors">
                            <Users className="w-4 h-4 text-red-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">员工请假提醒</p>
                            <p className="text-xs text-gray-500">模拟员工临时请假</p>
                          </div>
                        </div>
                      </button>
                    </div>

                    <div className="px-4 py-2 bg-gray-50 border-t">
                      <p className="text-xs text-gray-500 text-center">
                        💡 点击即可触发相应演示
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
            
            {/* 效果对比按钮 */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowComparison(true)}
              className="gap-1.5 border-2 border-orange-300 text-orange-600 hover:bg-orange-50 hover:border-orange-400 px-2.5"
              title="查看效果对比"
            >
              <GitCompare className="w-4 h-4" />
              <span className="hidden lg:inline text-xs">效果对比</span>
            </Button>
            
            {/* 通知按钮 */}
            {/* <button className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors shrink-0">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button> */}
            
            {/* 用户头像 */}
            <div className="flex items-center gap-2 px-2.5 py-1.5 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200 hover:border-blue-300 transition-colors cursor-pointer shrink-0">
              <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shrink-0">
                <span className="text-xs font-semibold text-white">店</span>
              </div>
              <span className="text-xs font-medium text-gray-700 whitespace-nowrap hidden lg:block">店长</span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex w-full overflow-x-hidden h-[calc(100vh-4rem)]">
        {/* 侧边栏 - 全面美化 - 固定在左侧 */}
        <aside
          className={`${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } md:translate-x-0 fixed md:relative left-0 z-40 w-64 h-[calc(100vh-4rem)] bg-white/90 backdrop-blur-lg border-r border-gray-200 transition-transform duration-300 ease-in-out shadow-xl md:shadow-none flex-shrink-0`}
        >
          <nav className="flex flex-col h-full px-4 py-6 space-y-1">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              const Icon = item.icon;
              
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`group flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold shadow-lg scale-105'
                      : 'text-gray-600 hover:text-gray-800 hover:bg-gradient-to-r hover:from-gray-50 hover:to-blue-50 hover:scale-102'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-1.5 rounded-lg ${
                      isActive 
                        ? 'bg-white/20' 
                        : 'bg-gray-100 group-hover:bg-blue-100'
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-medium">{item.name}</span>
                  </div>
                  {isActive && (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </Link>
              );
            })}

            {/* 底部信息 */}
            <div className="flex-1" />
            
            {/* 系统状态卡片 */}
            <div className="border-t border-gray-200 pt-4 space-y-3">
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-sm font-semibold text-green-800">系统运行正常</span>
                </div>
                <p className="text-xs text-green-600">AI 引擎在线</p>
              </div>
              
              {/* 快速统计 - 暂时隐藏 */}
              {/* <div 
                className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl px-4 py-3 cursor-pointer hover:shadow-md transition-all"
                onClick={() => navigate('/schedules')}
              >
                <p className="text-xs text-gray-600 mb-2">快速统计</p>
                <div className="flex justify-between items-center text-xs gap-2">
                  <span className="text-gray-600">今日排班</span>
                  <Badge variant="default" className="text-xs hover:bg-blue-600 cursor-pointer">查看</Badge>
                </div>
              </div> */}
            </div>
          </nav>
        </aside>

        {/* 移动端遮罩层 */}
        {sidebarOpen && (
          <div
            className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-30 top-16 transition-opacity"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* 主内容区域 - 独立滚动 */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto h-full">
          <div className="w-full max-w-full h-full">
            {children}
          </div>
        </main>
      </div>

      {/* 华小班全景图预览 */}
      <ImagePreview
        open={showPanorama}
        onClose={() => setShowPanorama(false)}
        imageSrc="/华小班全景.jpg"
        title="华小班全景图"
        description="System Panorama"
      />

      {/* 系统架构图预览 */}
      <ImagePreview
        open={showArchitecture}
        onClose={() => setShowArchitecture(false)}
        imageSrc="/系统架构图.jpg"
        title="系统架构图"
        description="System Architecture Diagram"
      />

      {/* AI模型图预览 */}
      <ImagePreview
        open={showAIModel}
        onClose={() => setShowAIModel(false)}
        imageSrc="/AI模型图.jpg"
        title="AI模型图"
        description="AI Model Diagram"
      />

      {/* 场景图弹窗 */}
      {showScenario && (
        <>
          {/* 遮罩层 */}
          <div 
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 animate-in fade-in duration-300"
            onClick={() => setShowScenario(false)}
          />
          
          {/* 场景图弹窗 */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <div 
              className="bg-gradient-to-br from-white via-purple-50/30 to-blue-50/30 rounded-3xl shadow-[0_20px_80px_rgba(0,0,0,0.3)] max-w-5xl w-full max-h-[94vh] overflow-hidden pointer-events-auto animate-in zoom-in-95 duration-300 ring-2 ring-purple-200/50"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 头部 */}
              <div className="relative bg-gradient-to-r from-purple-600 via-indigo-500 to-blue-600 px-6 py-4 overflow-hidden">
                {/* 背景装饰 */}
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-0 left-1/4 w-32 h-32 bg-white rounded-full blur-3xl"></div>
                  <div className="absolute bottom-0 right-1/4 w-40 h-40 bg-blue-300 rounded-full blur-3xl"></div>
                </div>
                
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/25 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-2xl ring-2 ring-white/30">
                      <Activity className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-white drop-shadow-lg">
                        业务场景流程图
                      </h2>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowScenario(false)}
                    className="w-9 h-9 bg-white/20 hover:bg-white/35 rounded-xl flex items-center justify-center transition-all hover:scale-110 hover:rotate-90 duration-300 ring-2 ring-white/20 hover:ring-white/40"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>
              </div>

              {/* 内容区域 - S形场景流程 */}
              <div className="overflow-hidden max-h-[calc(94vh-100px)] bg-gradient-to-b from-gray-50 to-white p-2">
                <div className="max-w-4xl mx-auto">
                  {/* S形流程线 - 包含背景/痛点和所有场景 */}
                  <div className="relative" style={{ height: 'calc(94vh - 160px)', minHeight: '550px', maxHeight: '720px' }}>
                    {/* 连接线 - 从背景/痛点开始的S形曲线 */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
                      <defs>
                        <linearGradient id="scenarioGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" style={{ stopColor: '#f59e0b', stopOpacity: 0.9 }} />
                          <stop offset="15%" style={{ stopColor: '#a855f7', stopOpacity: 0.9 }} />
                          <stop offset="35%" style={{ stopColor: '#3b82f6', stopOpacity: 0.9 }} />
                          <stop offset="55%" style={{ stopColor: '#10b981', stopOpacity: 0.9 }} />
                          <stop offset="75%" style={{ stopColor: '#ef4444', stopOpacity: 0.9 }} />
                          <stop offset="100%" style={{ stopColor: '#f97316', stopOpacity: 0.9 }} />
                        </linearGradient>
                      </defs>
                      {/* S形曲线路径 - 从背景/痛点开始连接所有场景（动态适配高度） */}
                      <path
                        d="M 150 10 C 150 10, 500 22, 500 70 S 150 118, 150 165 S 500 213, 500 260 S 150 308, 150 355 S 500 403, 500 450"
                        fill="none"
                        stroke="url(#scenarioGradient)"
                        strokeWidth="3"
                        strokeDasharray="8,4"
                        opacity="0.6"
                      />
                    </svg>

                    {/* 背景/痛点 - 放在第一个线的开头 */}
                    <div className="flex justify-start mb-1.5" style={{ position: 'relative', zIndex: 1 }}>
                      <div className="relative bg-gradient-to-br from-yellow-100 to-orange-100 rounded-xl p-2 shadow-lg border-2 border-yellow-300 max-w-md w-full hover:scale-105 transition-transform">
                        <div className="flex items-center gap-2 mb-0.5">
                          <Bell className="w-4 h-4 text-orange-600" />
                          <h4 className="text-sm font-black text-gray-800">背景/痛点</h4>
                        </div>
                        <div className="bg-white/90 rounded-lg p-1.5 backdrop-blur-sm">
                          <p className="text-xs text-gray-700 leading-tight">
                            传统人工排班效率低、成本高、易出错，难以应对突发情况，员工满意度低。急需智能化解决方案提升运营效率。
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 场景一：店长每日播报 - 右侧 */}
                    <div className="flex justify-end mb-1.5" style={{ position: 'relative', zIndex: 1 }}>
                      <div className="relative bg-gradient-to-br from-purple-100 to-indigo-100 rounded-xl p-2 shadow-lg border-2 border-purple-300 max-w-md w-full hover:scale-105 transition-transform">
                        <div className="flex items-center gap-2 mb-0.5">
                          <Sparkles className="w-4 h-4 text-purple-600" />
                          <h4 className="text-sm font-black text-gray-800">场景一：店长每日播报</h4>
                        </div>
                        <div className="bg-white/90 rounded-lg p-1.5 backdrop-blur-sm">
                          <p className="text-xs text-gray-700 leading-tight">
                            每日系统自动生成当日排班概况、员工出勤状态、重点事项提醒，通过语音播报或消息推送到店长。
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 场景二：店长每周智能排班及推送 - 左侧 */}
                    <div className="flex justify-start mb-1.5" style={{ position: 'relative', zIndex: 1 }}>
                      <div className="relative bg-gradient-to-br from-blue-100 to-cyan-100 rounded-xl p-2 shadow-lg border-2 border-blue-300 max-w-md w-full hover:scale-105 transition-transform">
                        <div className="flex items-center gap-2 mb-0.5">
                          <Calendar className="w-4 h-4 text-blue-600" />
                          <h4 className="text-sm font-black text-gray-800">场景二：店长每周智能排班及推送</h4>
                        </div>
                        <div className="bg-white/90 rounded-lg p-1.5 backdrop-blur-sm">
                          <p className="text-xs text-gray-700 leading-tight">
                            AI根据历史数据、员工偏好、业务需求自动生成周排班表，一键优化调整，自动推送到华通微信。
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 场景三：店长/店助/员工每日个人排班考勤 - 右侧 */}
                    <div className="flex justify-end mb-1.5" style={{ position: 'relative', zIndex: 1 }}>
                      <div className="relative bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl p-2 shadow-lg border-2 border-green-300 max-w-md w-full hover:scale-105 transition-transform">
                        <div className="flex items-center gap-2 mb-0.5">
                          <Users className="w-4 h-4 text-green-600" />
                          <h4 className="text-sm font-black text-gray-800">场景三：店长/店助/员工每日个人排班考勤</h4>
                        </div>
                        <div className="bg-white/90 rounded-lg p-1.5 backdrop-blur-sm">
                          <p className="text-xs text-gray-700 leading-tight">
                            所有角色可查看自己的排班安排、打卡记录、工时统计，员工可提交调班申请，实时同步更新。
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 场景四：店长每次突发事件预警 - 左侧 */}
                    <div className="flex justify-start mb-1.5" style={{ position: 'relative', zIndex: 1 }}>
                      <div className="relative bg-gradient-to-br from-red-100 to-pink-100 rounded-xl p-2 shadow-lg border-2 border-red-300 max-w-md w-full hover:scale-105 transition-transform">
                        <div className="flex items-center gap-2 mb-0.5">
                          <Bell className="w-4 h-4 text-red-600 animate-pulse" />
                          <h4 className="text-sm font-black text-gray-800">场景四：店长每次突发事件预警</h4>
                        </div>
                        <div className="bg-white/90 rounded-lg p-1.5 backdrop-blur-sm">
                          <p className="text-xs text-gray-700 leading-tight">
                            <span className="font-semibold text-red-600">接团预警：</span>检测到大型团队预定，自动建议增加人手安排。
                            <span className="font-semibold text-red-600 ml-2">请假预警：</span>员工临时请假时，AI实时推荐替补方案并通知店长。
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 场景五：店长每月工作量分析 - 右侧 */}
                    <div className="flex justify-end" style={{ position: 'relative', zIndex: 1 }}>
                      <div className="relative bg-gradient-to-br from-orange-100 to-yellow-100 rounded-xl p-2 shadow-lg border-2 border-orange-300 max-w-md w-full hover:scale-105 transition-transform">
                        <div className="flex items-center gap-2 mb-0.5">
                          <Activity className="w-4 h-4 text-orange-600" />
                          <h4 className="text-sm font-black text-gray-800">场景五：店长每月工作量分析</h4>
                        </div>
                        <div className="bg-white/90 rounded-lg p-1.5 backdrop-blur-sm">
                          <p className="text-xs text-gray-700 leading-tight">
                            月末自动生成工作量报告，包括人效分析、成本统计、排班优化建议，支持导出分享和历史对比。
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 底部提示 */}
              <div className="bg-gradient-to-r from-purple-50 to-blue-50 px-4 py-3 border-t border-purple-100">
                <p className="text-center text-xs text-gray-600">
                  <span className="font-semibold text-purple-600">💡 提示：</span>
                  五大场景全方位覆盖日常排班管理的所有环节，让华小班成为您的智能排班助手
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 效果对比弹窗 */}
      {showComparison && (
        <>
          {/* 遮罩层 */}
          <div 
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 animate-in fade-in duration-300"
            onClick={() => setShowComparison(false)}
          />
          
          {/* 对比弹窗 */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <div 
              className="bg-gradient-to-br from-white via-orange-50/30 to-pink-50/30 rounded-3xl shadow-[0_20px_80px_rgba(0,0,0,0.3)] max-w-4xl w-full max-h-[94vh] overflow-hidden pointer-events-auto animate-in zoom-in-95 duration-300 ring-2 ring-orange-200/50"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 头部 - 增强版 */}
              <div className="relative bg-gradient-to-r from-orange-600 via-red-500 to-pink-600 px-8 py-6 overflow-hidden">
                {/* 背景装饰 */}
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-0 left-1/4 w-32 h-32 bg-white rounded-full blur-3xl"></div>
                  <div className="absolute bottom-0 right-1/4 w-40 h-40 bg-yellow-300 rounded-full blur-3xl"></div>
                </div>
                
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-white/25 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-2xl ring-2 ring-white/30 group-hover:scale-110 transition-transform">
                      <GitCompare className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black text-white drop-shadow-lg flex items-center gap-3">
                        人工排班
                        <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm text-2xl font-black animate-pulse shadow-xl">
                          VS
                        </span>
                        华小班
                      </h2>
                      <p className="text-white/95 text-sm mt-1 font-semibold drop-shadow">全方位效果对比分析 · 数据驱动决策</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowComparison(false)}
                    className="w-10 h-10 bg-white/20 hover:bg-white/35 rounded-xl flex items-center justify-center transition-all hover:scale-110 hover:rotate-90 duration-300 ring-2 ring-white/20 hover:ring-white/40"
                  >
                    <X className="w-6 h-6 text-white" />
                  </button>
                </div>
              </div>

              {/* 内容区域 - 增强对比布局 */}
              <div className="overflow-y-auto max-h-[calc(94vh-130px)] bg-gradient-to-b from-gray-50 to-white relative">
                {/* 表头 - 两列对比 */}
                <div className="grid grid-cols-2 sticky top-0 z-10 shadow-lg bg-gradient-to-b from-gray-50 to-white">
                  {/* 中间VS分隔线 */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-16 h-16 bg-gradient-to-br from-orange-500 to-pink-500 rounded-full flex items-center justify-center shadow-2xl ring-4 ring-white">
                    <span className="text-white font-black text-lg drop-shadow-lg">VS</span>
                  </div>
                  
                  {/* 左列标题 - 传统方案 */}
                  <div className="relative bg-gradient-to-br from-gray-300 via-gray-200 to-gray-300 px-6 py-5 border-b-4 border-gray-400 shadow-xl">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/5 to-transparent"></div>
                    <div className="text-center relative">
                      <div className="flex items-center justify-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-gray-500/30 rounded-full flex items-center justify-center">
                          <span className="text-xl">❌</span>
                        </div>
                        <h3 className="text-xl font-black text-gray-700">传统人工排班</h3>
                      </div>
                      <p className="text-xs text-gray-600 font-semibold uppercase tracking-wide">Manual Scheduling</p>
                      <div className="mt-2 inline-block bg-gray-500/20 px-3 py-1 rounded-full">
                        <p className="text-xs text-gray-700 font-bold">😓 传统低效方案</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* 右列标题 - AI智能方案 */}
                  <div className="relative bg-gradient-to-br from-orange-500 via-red-500 to-pink-600 px-6 py-5 border-b-4 border-orange-700 shadow-2xl overflow-hidden">
                    {/* 背景动效 */}
                    <div className="absolute inset-0 bg-gradient-to-t from-white/10 to-transparent"></div>
                    <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-300/20 rounded-full blur-3xl animate-pulse"></div>
                    
                    <div className="text-center relative">
                      <div className="flex items-center justify-center gap-3 mb-2">
                        <Sparkles className="w-6 h-6 text-yellow-300 animate-pulse drop-shadow-lg" />
                        <h3 className="text-xl font-black text-white drop-shadow-lg">华小班 AI</h3>
                        <Sparkles className="w-6 h-6 text-yellow-300 animate-pulse drop-shadow-lg" />
                      </div>
                      <p className="text-xs text-white/95 font-semibold uppercase tracking-wide drop-shadow">AI-Powered Smart Scheduling</p>
                      <div className="mt-2 inline-block bg-white/30 backdrop-blur-sm px-4 py-1.5 rounded-full border-2 border-white/40 shadow-lg">
                        <p className="text-xs text-white font-black drop-shadow">✨ 当前使用方案 · AI赋能</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 对比内容 - 每一行横向对齐 */}
                <div className="relative">
                  {/* 贯穿整个内容区的中间竖线 */}
                  <div className="absolute left-1/2 top-0 bottom-0 w-1 bg-gradient-to-b from-orange-300 via-red-400 to-pink-400 -translate-x-1/2 z-[5] shadow-md pointer-events-none"></div>
                  
                  <div className="space-y-0">
                  {/* 第1行：排班效率 */}
                  <div className="grid grid-cols-2 relative group">
                    {/* 中间小VS图标 */}
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-gradient-to-br from-orange-400 to-pink-500 rounded-full flex items-center justify-center shadow-xl ring-2 ring-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white text-xs font-black">VS</span>
                    </div>
                    
                    {/* 左侧 - 传统方案 */}
                    <div className="relative bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 p-3 border-r border-b border-gray-300 overflow-hidden">
                      {/* 暗淡背景 */}
                      <div className="absolute inset-0 bg-gradient-to-br from-gray-200/40 to-transparent pointer-events-none"></div>
                      
                      <div className="relative bg-white/70 backdrop-blur-sm rounded-xl p-3 shadow-md border-2 border-gray-300 hover:shadow-lg transition-all h-full flex flex-col">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-gray-400 to-gray-500 rounded-lg flex items-center justify-center shadow">
                            <Sparkles className="w-3.5 h-3.5 text-white opacity-70" />
                          </div>
                          <h4 className="font-bold text-gray-700 text-sm">排班效率</h4>
                          <span className="ml-auto text-red-500 text-lg">😓</span>
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl opacity-60">⏱️</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-600 leading-relaxed">
                              耗时<span className="font-black text-red-600 text-sm px-1">长</span>
                            </p>
                            <p className="text-xs text-gray-500 mt-1">沟通成本高，流程繁琐</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* 右侧 - AI方案 */}
                    <div className="relative bg-gradient-to-br from-orange-100 via-pink-50 to-purple-100 p-3 border-l border-b border-orange-200 overflow-hidden">
                      {/* 发光背景 */}
                      <div className="absolute inset-0 bg-gradient-to-br from-orange-200/30 via-pink-200/20 to-transparent pointer-events-none"></div>
                      <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-300/20 rounded-full blur-2xl"></div>
                      
                      <div className="relative bg-white rounded-xl p-3 shadow-xl border-2 border-orange-300 hover:shadow-2xl hover:scale-[1.02] hover:-translate-y-0.5 transition-all h-full flex flex-col ring-2 ring-orange-100">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-orange-500 to-pink-600 rounded-lg flex items-center justify-center shadow-lg">
                            <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
                          </div>
                          <h4 className="font-bold text-gray-800 text-sm">排班效率</h4>
                          <CheckCircle2 className="w-4 h-4 text-green-600 ml-auto drop-shadow" />
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl">⚡</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-800 leading-relaxed font-semibold">
                              <span className="font-black text-orange-600 text-sm">快速</span>一键生成排班表
                            </p>
                            <div className="mt-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 text-white text-[10px] rounded-full font-black shadow-lg">
                                <span className="animate-pulse">🚀</span>
                                效率大幅提升
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 第2行：人力成本 */}
                  <div className="grid grid-cols-2 relative group">
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full flex items-center justify-center shadow-xl ring-2 ring-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white text-xs font-black">VS</span>
                    </div>
                    
                    <div className="relative bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 p-3 border-r border-b border-gray-300 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-gray-200/40 to-transparent pointer-events-none"></div>
                      
                      <div className="relative bg-white/70 backdrop-blur-sm rounded-xl p-3 shadow-md border-2 border-gray-300 hover:shadow-lg transition-all h-full flex flex-col">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-gray-400 to-gray-500 rounded-lg flex items-center justify-center shadow">
                            <Activity className="w-3.5 h-3.5 text-white opacity-70" />
                          </div>
                          <h4 className="font-bold text-gray-700 text-sm">人力成本</h4>
                          <span className="ml-auto text-red-500 text-lg">💸</span>
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl opacity-60">📊</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-600 leading-relaxed">
                              成本<span className="font-black text-red-600 text-sm px-1">虚高</span>
                            </p>
                            <p className="text-xs text-gray-500 mt-1">存在隐性浪费，难以精准控制</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="relative bg-gradient-to-br from-purple-100 via-pink-50 to-purple-100 p-3 border-l border-b border-purple-200 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-purple-200/30 via-pink-200/20 to-transparent pointer-events-none"></div>
                      <div className="absolute top-0 right-0 w-24 h-24 bg-purple-300/20 rounded-full blur-2xl"></div>
                      
                      <div className="relative bg-white rounded-xl p-3 shadow-xl border-2 border-purple-300 hover:shadow-2xl hover:scale-[1.02] hover:-translate-y-0.5 transition-all h-full flex flex-col ring-2 ring-purple-100">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center shadow-lg">
                            <Activity className="w-3.5 h-3.5 text-white animate-pulse" />
                          </div>
                          <h4 className="font-bold text-gray-800 text-sm">人力成本</h4>
                          <CheckCircle2 className="w-4 h-4 text-green-600 ml-auto drop-shadow" />
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl">💰</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-800 leading-relaxed font-semibold">
                              精准匹配人力与需求
                            </p>
                            <div className="mt-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-purple-500 via-pink-500 to-purple-600 text-white text-[10px] rounded-full font-black shadow-lg">
                                <span className="animate-pulse">📈</span>
                                成本有效降低
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 第3行：加班费控制 */}
                  <div className="grid grid-cols-2 relative group">
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-gradient-to-br from-orange-400 to-red-500 rounded-full flex items-center justify-center shadow-xl ring-2 ring-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white text-xs font-black">VS</span>
                    </div>
                    
                    <div className="relative bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 p-3 border-r border-b border-gray-300 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-gray-200/40 to-transparent pointer-events-none"></div>
                      
                      <div className="relative bg-white/70 backdrop-blur-sm rounded-xl p-3 shadow-md border-2 border-gray-300 hover:shadow-lg transition-all h-full flex flex-col">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-gray-400 to-gray-500 rounded-lg flex items-center justify-center shadow">
                            <Zap className="w-3.5 h-3.5 text-white opacity-70" />
                          </div>
                          <h4 className="font-bold text-gray-700 text-sm">加班费控制</h4>
                          <span className="ml-auto text-red-500 text-lg">😰</span>
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl opacity-60">📊</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-600 leading-relaxed">
                              依赖经验，易超标
                            </p>
                            <p className="text-xs text-gray-500 mt-1">案例<span className="font-black text-red-600 text-sm px-1">常有超支</span></p>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="relative bg-gradient-to-br from-orange-100 via-red-50 to-pink-100 p-3 border-l border-b border-orange-200 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-orange-200/30 via-red-200/20 to-transparent pointer-events-none"></div>
                      <div className="absolute top-0 right-0 w-24 h-24 bg-orange-300/20 rounded-full blur-2xl"></div>
                      
                      <div className="relative bg-white rounded-xl p-3 shadow-xl border-2 border-orange-300 hover:shadow-2xl hover:scale-[1.02] hover:-translate-y-0.5 transition-all h-full flex flex-col ring-2 ring-orange-100">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center shadow-lg">
                            <Zap className="w-3.5 h-3.5 text-white animate-pulse" />
                          </div>
                          <h4 className="font-bold text-gray-800 text-sm">加班费控制</h4>
                          <CheckCircle2 className="w-4 h-4 text-green-600 ml-auto drop-shadow" />
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl">🎯</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-800 leading-relaxed font-semibold">
                              算法优化，内置合规检查
                            </p>
                            <div className="mt-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 text-white text-[10px] rounded-full font-black shadow-lg">
                                <span className="animate-pulse">✨</span>
                                有效降低
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 第4行：人力利用率 */}
                  <div className="grid grid-cols-2 relative group">
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-gradient-to-br from-green-400 to-teal-500 rounded-full flex items-center justify-center shadow-xl ring-2 ring-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white text-xs font-black">VS</span>
                    </div>
                    
                    <div className="relative bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 p-3 border-r border-b border-gray-300 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-gray-200/40 to-transparent pointer-events-none"></div>
                      
                      <div className="relative bg-white/70 backdrop-blur-sm rounded-xl p-3 shadow-md border-2 border-gray-300 hover:shadow-lg transition-all h-full flex flex-col">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-gray-400 to-gray-500 rounded-lg flex items-center justify-center shadow">
                            <Network className="w-3.5 h-3.5 text-white opacity-70" />
                          </div>
                          <h4 className="font-bold text-gray-700 text-sm">人力利用率</h4>
                          <span className="ml-auto text-red-500 text-lg">😔</span>
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl opacity-60">📉</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-600 leading-relaxed">
                              利用率<span className="font-black text-red-600 text-sm px-1">较低</span>
                            </p>
                            <p className="text-xs text-gray-500 mt-1">资源浪费严重</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="relative bg-gradient-to-br from-green-100 via-emerald-50 to-teal-100 p-3 border-l border-b border-green-200 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-green-200/30 via-emerald-200/20 to-transparent pointer-events-none"></div>
                      <div className="absolute top-0 right-0 w-24 h-24 bg-green-300/20 rounded-full blur-2xl"></div>
                      
                      <div className="relative bg-white rounded-xl p-3 shadow-xl border-2 border-green-300 hover:shadow-2xl hover:scale-[1.02] hover:-translate-y-0.5 transition-all h-full flex flex-col ring-2 ring-green-100">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-green-500 to-teal-600 rounded-lg flex items-center justify-center shadow-lg">
                            <Network className="w-3.5 h-3.5 text-white animate-pulse" />
                          </div>
                          <h4 className="font-bold text-gray-800 text-sm">人力利用率</h4>
                          <CheckCircle2 className="w-4 h-4 text-green-600 ml-auto drop-shadow" />
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl">📈</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-800 leading-relaxed font-semibold">
                              最大化人力价值
                            </p>
                            <div className="mt-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 text-white text-[10px] rounded-full font-black shadow-lg">
                                <span className="animate-pulse">🎉</span>
                                显著提升
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 第5行：应对突发能力 */}
                  <div className="grid grid-cols-2 relative group">
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-gradient-to-br from-red-400 to-pink-500 rounded-full flex items-center justify-center shadow-xl ring-2 ring-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white text-xs font-black">VS</span>
                    </div>
                    
                    <div className="relative bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 p-3 border-r border-b border-gray-300 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-gray-200/40 to-transparent pointer-events-none"></div>
                      
                      <div className="relative bg-white/70 backdrop-blur-sm rounded-xl p-3 shadow-md border-2 border-gray-300 hover:shadow-lg transition-all h-full flex flex-col">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-gray-400 to-gray-500 rounded-lg flex items-center justify-center shadow">
                            <Bell className="w-3.5 h-3.5 text-white opacity-70" />
                          </div>
                          <h4 className="font-bold text-gray-700 text-sm">应对突发能力</h4>
                          <span className="ml-auto text-red-500 text-lg">🐌</span>
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl opacity-60">⏰</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-600 leading-relaxed">
                              响应<span className="font-black text-red-600 text-sm px-1">滞后</span>
                            </p>
                            <p className="text-xs text-gray-500 mt-1">处理<span className="font-black text-red-600">耗时长</span></p>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="relative bg-gradient-to-br from-red-100 via-pink-50 to-rose-100 p-3 border-l border-b border-red-200 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-red-200/30 via-pink-200/20 to-transparent pointer-events-none"></div>
                      <div className="absolute top-0 right-0 w-24 h-24 bg-red-300/20 rounded-full blur-2xl"></div>
                      
                      <div className="relative bg-white rounded-xl p-3 shadow-xl border-2 border-red-300 hover:shadow-2xl hover:scale-[1.02] hover:-translate-y-0.5 transition-all h-full flex flex-col ring-2 ring-red-100">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-red-500 to-pink-600 rounded-lg flex items-center justify-center shadow-lg">
                            <Bell className="w-3.5 h-3.5 text-white animate-pulse" />
                          </div>
                          <h4 className="font-bold text-gray-800 text-sm">应对突发能力</h4>
                          <CheckCircle2 className="w-4 h-4 text-green-600 ml-auto drop-shadow" />
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl">⚡</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-800 leading-relaxed font-semibold">
                              确保运营稳定
                            </p>
                            <div className="mt-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-red-500 via-pink-500 to-rose-500 text-white text-[10px] rounded-full font-black shadow-lg">
                                <span className="animate-pulse">🔥</span>
                                即时响应
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 第6行：员工满意度 */}
                  <div className="grid grid-cols-2 relative group">
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-full flex items-center justify-center shadow-xl ring-2 ring-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white text-xs font-black">VS</span>
                    </div>
                    
                    <div className="relative bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 p-3 border-r border-b border-gray-300 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-gray-200/40 to-transparent pointer-events-none"></div>
                      
                      <div className="relative bg-white/70 backdrop-blur-sm rounded-xl p-3 shadow-md border-2 border-gray-300 hover:shadow-lg transition-all h-full flex flex-col">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-gray-400 to-gray-500 rounded-lg flex items-center justify-center shadow">
                            <Users className="w-3.5 h-3.5 text-white opacity-70" />
                          </div>
                          <h4 className="font-bold text-gray-700 text-sm">员工满意度</h4>
                          <span className="ml-auto text-red-500 text-lg">😞</span>
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl opacity-60">😟</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-600 leading-relaxed">
                              排班<span className="font-black text-red-600 text-sm px-1">不公平</span>
                            </p>
                            <p className="text-xs text-gray-500 mt-1">员工抱怨多，流失率高</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="relative bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100 p-3 border-l border-b border-indigo-200 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-indigo-200/30 via-purple-200/20 to-transparent pointer-events-none"></div>
                      <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-300/20 rounded-full blur-2xl"></div>
                      
                      <div className="relative bg-white rounded-xl p-3 shadow-xl border-2 border-indigo-300 hover:shadow-2xl hover:scale-[1.02] hover:-translate-y-0.5 transition-all h-full flex flex-col ring-2 ring-indigo-100">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
                            <Users className="w-3.5 h-3.5 text-white animate-pulse" />
                          </div>
                          <h4 className="font-bold text-gray-800 text-sm">员工满意度</h4>
                          <CheckCircle2 className="w-4 h-4 text-green-600 ml-auto drop-shadow" />
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <span className="text-2xl">😊</span>
                          <div className="flex-1">
                            <p className="text-xs text-gray-800 leading-relaxed font-semibold">
                              公平透明，员工认可
                            </p>
                            <div className="mt-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white text-[10px] rounded-full font-black shadow-lg">
                                <span className="animate-pulse">💖</span>
                                满意度提升
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// 使用memo包装以减少不必要的重渲染
export default memo(Layout);
