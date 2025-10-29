import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Calendar, 
  Users, 
  Clock, 
  AlertCircle, 
  TrendingUp,
  CheckCircle2,
  UserCheck,
  AlertTriangle,
  BarChart3,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  ChevronRight
} from 'lucide-react';
import { employeeStorage, scheduleStorage } from '@/services/storage';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip
} from 'recharts';

interface Stats {
  todaySchedules: number;
  totalEmployees: number;
  activeEmployees: number;
  pendingTasks: number;
  weeklySchedules: number;
  weeklyHours: number;
  coverageRate: number;
  alerts: Array<{
    id: string;
    type: 'warning' | 'info' | 'success';
    message: string;
    actionText?: string;
    action?: () => void;
  }>;
  weeklyTrend: Array<{
    day: string;
    schedules: number;
    hours: number;
  }>;
  positionDistribution: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  todayChange: number;
  weeklyChange: number;
}

interface StatsPanelProps {
  onCollapsedChange?: (collapsed: boolean) => void;
}

export default function StatsPanel({ onCollapsedChange }: StatsPanelProps = {}) {
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(true); // 默认收缩状态
  const [stats, setStats] = useState<Stats>({
    todaySchedules: 0,
    totalEmployees: 0,
    activeEmployees: 0,
    pendingTasks: 0,
    weeklySchedules: 0,
    weeklyHours: 0,
    coverageRate: 0,
    alerts: [],
    weeklyTrend: [],
    positionDistribution: [],
    todayChange: 0,
    weeklyChange: 0,
  });

  // 监听排班成功事件，自动展开面板
  useEffect(() => {
    const handleScheduleSuccess = () => {
      setIsCollapsed(false);
    };

    // 监听自定义事件
    window.addEventListener('scheduleSuccess', handleScheduleSuccess);
    
    return () => {
      window.removeEventListener('scheduleSuccess', handleScheduleSuccess);
    };
  }, []);

  // 通知父组件收缩状态变化
  useEffect(() => {
    onCollapsedChange?.(isCollapsed);
  }, [isCollapsed, onCollapsedChange]);

  useEffect(() => {
    const updateStats = () => {
      const employees = employeeStorage.getAll();
      const schedules = scheduleStorage.getAll();
      
      // 今日日期
      const today = new Date().toISOString().split('T')[0];
      
      // 本周开始和结束日期
      const now = new Date();
      const dayOfWeek = now.getDay();
      const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() + diff);
      weekStart.setHours(0, 0, 0, 0);
      
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);

      // 今日排班数
      const todaySchedules = schedules.filter(s => s.shift_date === today).length;
      
      // 昨日排班数（用于计算变化）
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      const yesterdaySchedules = schedules.filter(s => s.shift_date === yesterdayStr).length;
      const todayChange = yesterdaySchedules > 0 
        ? Math.round(((todaySchedules - yesterdaySchedules) / yesterdaySchedules) * 100)
        : 0;
      
      // 本周排班数
      const weeklySchedules = schedules.filter(s => {
        const scheduleDate = new Date(s.shift_date);
        return scheduleDate >= weekStart && scheduleDate <= weekEnd;
      }).length;

      // 上周排班数（用于计算变化）
      const lastWeekStart = new Date(weekStart);
      lastWeekStart.setDate(lastWeekStart.getDate() - 7);
      const lastWeekEnd = new Date(weekEnd);
      lastWeekEnd.setDate(lastWeekEnd.getDate() - 7);
      const lastWeekSchedules = schedules.filter(s => {
        const scheduleDate = new Date(s.shift_date);
        return scheduleDate >= lastWeekStart && scheduleDate <= lastWeekEnd;
      }).length;
      const weeklyChange = lastWeekSchedules > 0
        ? Math.round(((weeklySchedules - lastWeekSchedules) / lastWeekSchedules) * 100)
        : 0;

      // 计算本周工作小时数
      const weeklyHours = schedules
        .filter(s => {
          const scheduleDate = new Date(s.shift_date);
          return scheduleDate >= weekStart && scheduleDate <= weekEnd;
        })
        .reduce((total, s) => {
          const start = new Date(`2000-01-01 ${s.start_time}`);
          const end = new Date(`2000-01-01 ${s.end_time}`);
          let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
          // 处理跨天情况（如夜班：19:00-07:00）
          if (hours < 0) {
            hours += 24;
          }
          // 确保小时数在合理范围
          return total + Math.max(0, Math.min(24, hours));
        }, 0);

      // 员工统计
      const activeEmployees = employees.filter(e => e.status === 'active').length;
      
      // 覆盖率计算（本周7天，每天至少1个班次）
      const weekDays = 7;
      const scheduledDays = new Set(
        schedules
          .filter(s => {
            const scheduleDate = new Date(s.shift_date);
            return scheduleDate >= weekStart && scheduleDate <= weekEnd;
          })
          .map(s => s.shift_date)
      ).size;
      const coverageRate = Math.round((scheduledDays / weekDays) * 100);

      // 计算本周每日趋势
      const weeklyTrend = [];
      const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      for (let i = 0; i < 7; i++) {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        const daySchedules = schedules.filter(s => s.shift_date === dateStr);
        const dayHours = daySchedules.reduce((total, s) => {
          const start = new Date(`2000-01-01 ${s.start_time}`);
          const end = new Date(`2000-01-01 ${s.end_time}`);
          let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
          // 处理跨天情况（如夜班：19:00-07:00）
          if (hours < 0) {
            hours += 24;
          }
          // 确保小时数在合理范围
          return total + Math.max(0, Math.min(24, hours));
        }, 0);
        
        weeklyTrend.push({
          day: dayNames[date.getDay()],
          schedules: daySchedules.length,
          hours: Math.max(0, Math.round(dayHours)),
        });
      }

      // 计算岗位分布
      const positionMap = new Map<string, number>();
      const weekSchedules = schedules.filter(s => {
        const scheduleDate = new Date(s.shift_date);
        return scheduleDate >= weekStart && scheduleDate <= weekEnd;
      });
      
      weekSchedules.forEach(s => {
        const position = s.position || '未分配';
        positionMap.set(position, (positionMap.get(position) || 0) + 1);
      });

      const colors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];
      const positionDistribution = Array.from(positionMap.entries())
        .map(([name, value], index) => ({
          name,
          value,
          color: colors[index % colors.length],
        }))
        .sort((a, b) => b.value - a.value);

      // 生成警报
      const alerts: Array<{
        id: string;
        type: 'warning' | 'info' | 'success';
        message: string;
        actionText?: string;
        action?: () => void;
      }> = [];
      
      if (todaySchedules === 0) {
        alerts.push({
          id: '1',
          type: 'warning' as const,
          message: '今日暂无排班记录',
          actionText: '去排班',
          action: () => navigate('/schedules'),
        });
      } else if (todaySchedules < 3) {
        alerts.push({
          id: '2',
          type: 'info' as const,
          message: `今日仅有${todaySchedules}个班次，建议检查人员安排`,
          actionText: '查看详情',
          action: () => navigate('/schedules'),
        });
      } else {
        alerts.push({
          id: '3',
          type: 'success' as const,
          message: '今日排班安排正常',
        });
      }

      if (coverageRate < 80) {
        alerts.push({
          id: '4',
          type: 'warning' as const,
          message: '本周排班覆盖率偏低，建议补充排班',
          actionText: '补充排班',
          action: () => navigate('/schedules'),
        });
      }

      if (activeEmployees === 0) {
        alerts.push({
          id: '5',
          type: 'warning' as const,
          message: '暂无在职员工，请添加员工信息',
          actionText: '添加员工',
          action: () => navigate('/employees'),
        });
      }

      // 检查是否有员工工作时长过长
      if (activeEmployees > 0 && weeklyHours > 0) {
        const avgHoursPerEmployee = weeklyHours / activeEmployees;
        if (avgHoursPerEmployee > 48) {
          alerts.push({
            id: '6',
            type: 'warning' as const,
            message: '员工人均周工作时长超过48小时，建议增加人手',
            actionText: '查看员工',
            action: () => navigate('/employees'),
          });
        }
      }

      // 检查未来3天的排班情况
      const futureDays = 3;
      const futureScheduleCount = schedules.filter(s => {
        const scheduleDate = new Date(s.shift_date);
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + futureDays);
        return scheduleDate > now && scheduleDate <= futureDate;
      }).length;

      if (futureScheduleCount === 0 && activeEmployees > 0) {
        alerts.push({
          id: '7',
          type: 'info' as const,
          message: '未来3天暂无排班，建议提前安排',
          actionText: '去安排',
          action: () => navigate('/schedules'),
        });
      }

      // 待处理事项数量
      const pendingTasks = alerts.filter(a => a.type === 'warning').length;

      setStats({
        todaySchedules,
        totalEmployees: employees.length,
        activeEmployees,
        pendingTasks,
        weeklySchedules,
        weeklyHours: Math.max(0, Math.round(weeklyHours)),
        coverageRate,
        alerts,
        weeklyTrend,
        positionDistribution,
        todayChange,
        weeklyChange,
      });
    };

    updateStats();
    
    // 监听数据变化
    const handleStorageChange = (event: Event) => {
      console.log('[StatsPanel] 收到数据更新事件:', event.type);
      updateStats();
    };
    
    console.log('[StatsPanel] 注册数据更新监听器');
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('scheduleSuccess', handleStorageChange);
    
    return () => {
      console.log('[StatsPanel] 移除数据更新监听器');
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('scheduleSuccess', handleStorageChange);
    };
  }, [navigate]);

  return (
    <div className="relative h-full w-full">
      {/* 收缩状态下的简化视图 - 整个区域可点击 */}
      {isCollapsed ? (
        <div 
          className="h-full flex flex-col items-center justify-center space-y-4 p-2 cursor-pointer hover:bg-gray-50/50 transition-colors"
          onClick={() => setIsCollapsed(false)}
          title="点击展开面板"
        >
          <div className="text-center">
            <Calendar className="w-6 h-6 text-blue-600 mx-auto mb-1" />
            <p className="text-xs text-gray-600">数据概览</p>
          </div>
          <div className="text-center">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mb-1">
              <Clock className="w-4 h-4 text-white" />
            </div>
            <p className="text-lg font-bold text-gray-800">{stats.todaySchedules}</p>
            <p className="text-xs text-gray-500">今日排班</p>
          </div>
          <div className="text-center">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center mb-1">
              <UserCheck className="w-4 h-4 text-white" />
            </div>
            <p className="text-lg font-bold text-gray-800">{stats.activeEmployees}</p>
            <p className="text-xs text-gray-500">在职员工</p>
          </div>
          {stats.pendingTasks > 0 && (
            <div className="text-center">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center mb-1">
                <AlertTriangle className="w-4 h-4 text-white" />
              </div>
              <p className="text-lg font-bold text-gray-800">{stats.pendingTasks}</p>
              <p className="text-xs text-gray-500">待处理</p>
            </div>
          )}
        </div>
      ) : (
        <div className="relative h-full flex flex-col">
          {/* 收缩按钮 - 固定在顶部 */}
          <div className="flex-shrink-0 flex justify-end p-2 border-b">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 hover:bg-blue-50 rounded-full"
              onClick={() => setIsCollapsed(true)}
              title="点击收缩面板"
            >
              <ChevronRight className="w-4 h-4 text-blue-600" />
            </Button>
          </div>
          
          {/* 滚动内容区域 */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">

      {/* 今日概览 - 重新设计 */}
      <Card className="border border-blue-200 shadow-md bg-gradient-to-br from-white to-blue-50/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>今日概览</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs hover:bg-blue-100"
              onClick={() => navigate('/schedules')}
            >
              <Eye className="w-3 h-3 mr-1" />
              详情
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {/* 今日排班数 - 紧凑版 */}
          <div className="bg-white rounded-lg p-2.5 border border-blue-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                  <Clock className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">今日排班</p>
                  <div className="flex items-baseline gap-1">
                    <p className="text-xl font-bold text-gray-800">{stats.todaySchedules}</p>
                    <span className="text-xs text-gray-400">班次</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Badge 
                  variant={stats.todaySchedules > 0 ? "default" : "secondary"}
                  className="text-xs h-5"
                >
                  {stats.todaySchedules > 0 ? '正常' : '无排班'}
                </Badge>
                {stats.todayChange !== 0 && (
                  <div className={`flex items-center gap-0.5 text-xs ${
                    stats.todayChange > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {stats.todayChange > 0 ? (
                      <ArrowUpRight className="w-3 h-3" />
                    ) : (
                      <ArrowDownRight className="w-3 h-3" />
                    )}
                    <span>{Math.abs(stats.todayChange)}%</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 在职员工数 - 紧凑版 */}
          <div className="bg-white rounded-lg p-2.5 border border-green-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
                  <UserCheck className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">在职员工</p>
                  <div className="flex items-baseline gap-1">
                    <p className="text-xl font-bold text-gray-800">{stats.activeEmployees}</p>
                    <span className="text-xs text-gray-400">/{stats.totalEmployees}人</span>
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => navigate('/employees')}
              >
                管理
              </Button>
            </div>
          </div>

          {/* 待处理事项 - 紧凑版 */}
          <div className="bg-white rounded-lg p-2.5 border border-orange-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">待处理</p>
                  <div className="flex items-baseline gap-1">
                    <p className="text-xl font-bold text-gray-800">{stats.pendingTasks}</p>
                    <span className="text-xs text-gray-400">事项</span>
                  </div>
                </div>
              </div>
              {stats.pendingTasks > 0 && (
                <Badge variant="destructive" className="text-xs h-5">
                  <Activity className="w-3 h-3 mr-0.5" />
                  需处理
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 本周统计 - 带图表 */}
      <Card className="border border-purple-200 shadow-md bg-gradient-to-br from-white to-purple-50/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-purple-600" />
            <span>本周统计</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* 核心指标卡片 */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white rounded-lg p-2 border border-purple-100">
              <p className="text-xs text-gray-500 mb-0.5">排班班次</p>
              <div className="flex items-baseline gap-1">
                <p className="text-lg font-bold text-purple-600">{stats.weeklySchedules}</p>
                {stats.weeklyChange !== 0 && (
                  <span className={`text-xs ${stats.weeklyChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {stats.weeklyChange > 0 ? '+' : ''}{stats.weeklyChange}%
                  </span>
                )}
              </div>
            </div>
            <div className="bg-white rounded-lg p-2 border border-blue-100">
              <p className="text-xs text-gray-500 mb-0.5">工作时长</p>
              <div className="flex items-baseline gap-1">
                <p className="text-lg font-bold text-blue-600">{stats.weeklyHours}</p>
                <span className="text-xs text-gray-400">小时</span>
              </div>
            </div>
          </div>

          {/* 覆盖率进度条 */}
          <div className="bg-white rounded-lg p-2.5 border border-gray-100">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs text-gray-600">排班覆盖率</span>
              <span className={`text-sm font-bold ${
                stats.coverageRate >= 80 ? 'text-green-600' : 'text-orange-600'
              }`}>
                {stats.coverageRate}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all duration-500 ${
                  stats.coverageRate >= 80 
                    ? 'bg-gradient-to-r from-green-500 to-emerald-500' 
                    : 'bg-gradient-to-r from-orange-500 to-red-500'
                }`}
                style={{ width: `${stats.coverageRate}%` }}
              />
            </div>
          </div>

          {/* 每日趋势图 */}
          {stats.weeklyTrend.length > 0 && (
            <div className="bg-white rounded-lg p-2 border border-gray-100">
              <p className="text-xs text-gray-600 mb-2">本周每日趋势</p>
              <ResponsiveContainer width="100%" height={120}>
                <LineChart data={stats.weeklyTrend}>
                  <XAxis 
                    dataKey="day" 
                    tick={{ fontSize: 10 }}
                    stroke="#9ca3af"
                  />
                  <YAxis 
                    tick={{ fontSize: 10 }}
                    stroke="#9ca3af"
                    width={25}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      fontSize: 11, 
                      borderRadius: 8,
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="schedules" 
                    stroke="#8b5cf6" 
                    strokeWidth={2}
                    dot={{ fill: '#8b5cf6', r: 3 }}
                    name="班次数"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 系统提醒 - 动态待处理事项 */}
      <Card className="border border-amber-200 shadow-md bg-gradient-to-br from-white to-amber-50/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>系统提醒</span>
            </div>
            <Badge variant="outline" className="text-xs">
              {stats.alerts.length}条
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {stats.alerts.length === 0 ? (
              <div className="text-center py-6">
                <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-2" />
                <p className="text-xs text-gray-500">暂无提醒事项</p>
              </div>
            ) : (
              stats.alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`flex items-start gap-2 p-2 rounded-lg border transition-all hover:shadow-sm ${
                    alert.type === 'warning'
                      ? 'bg-orange-50/80 border-orange-200 hover:bg-orange-50'
                      : alert.type === 'success'
                      ? 'bg-green-50/80 border-green-200 hover:bg-green-50'
                      : 'bg-blue-50/80 border-blue-200 hover:bg-blue-50'
                  }`}
                >
                  {alert.type === 'warning' && (
                    <AlertTriangle className="w-3.5 h-3.5 text-orange-600 mt-0.5 flex-shrink-0" />
                  )}
                  {alert.type === 'success' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                  )}
                  {alert.type === 'info' && (
                    <AlertCircle className="w-3.5 h-3.5 text-blue-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs leading-relaxed ${
                      alert.type === 'warning'
                        ? 'text-orange-800'
                        : alert.type === 'success'
                        ? 'text-green-800'
                        : 'text-blue-800'
                    }`}>
                      {alert.message}
                    </p>
                  </div>
                  {alert.actionText && alert.action && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`h-6 px-2 text-xs flex-shrink-0 ${
                        alert.type === 'warning'
                          ? 'hover:bg-orange-100 text-orange-700'
                          : alert.type === 'info'
                          ? 'hover:bg-blue-100 text-blue-700'
                          : 'hover:bg-green-100 text-green-700'
                      }`}
                      onClick={alert.action}
                    >
                      {alert.actionText}
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* 岗位分布 - 饼图 */}
      {stats.positionDistribution.length > 0 && (
        <Card className="border border-indigo-200 shadow-md bg-gradient-to-br from-white to-indigo-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              <span>岗位分布</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie
                      data={stats.positionDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={55}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {stats.positionDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        fontSize: 11, 
                        borderRadius: 8,
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-1.5">
                {stats.positionDistribution.map((item, index) => (
                  <div key={index} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <div 
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0" 
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-gray-700 truncate">{item.name}</span>
                    </div>
                    <span className="font-semibold text-gray-800 ml-2">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 数据洞察 */}
      <Card className="border border-green-200 shadow-md bg-gradient-to-br from-white to-green-50/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-green-600" />
            <span>数据洞察</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats.activeEmployees > 0 && (stats.weeklySchedules > 0 || stats.weeklyHours > 0) ? (
            <div className="space-y-2">
              {stats.weeklySchedules > 0 && (
                <div className="bg-white rounded-lg p-2.5 border border-indigo-100">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-600">人均周排班</p>
                    <div className="text-right">
                      <p className="text-lg font-bold text-indigo-600">
                        {(stats.weeklySchedules / stats.activeEmployees).toFixed(1)}
                      </p>
                      <p className="text-xs text-gray-500">次/周</p>
                    </div>
                  </div>
                </div>
              )}
              
              {stats.weeklyHours > 0 && (
                <div className="bg-white rounded-lg p-2.5 border border-blue-100">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-600">人均工作时长</p>
                    <div className="text-right">
                      <p className="text-lg font-bold text-blue-600">
                        {(stats.weeklyHours / stats.activeEmployees).toFixed(1)}
                      </p>
                      <p className="text-xs text-gray-500">小时/周</p>
                    </div>
                  </div>
                </div>
              )}

              {stats.weeklySchedules > 0 && (
                <div className="bg-white rounded-lg p-2.5 border border-purple-100">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-600">日均排班</p>
                    <div className="text-right">
                      <p className="text-lg font-bold text-purple-600">
                        {Math.round(stats.weeklySchedules / 7)}
                      </p>
                      <p className="text-xs text-gray-500">班次/天</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-6">
              <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-xs text-gray-500 mb-2">暂无数据</p>
              <Button
                size="sm"
                variant="outline"
                className="text-xs h-7"
                onClick={() => navigate('/employees')}
              >
                添加员工和排班
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
          </div>
        </div>
      )}
    </div>
  );
}

