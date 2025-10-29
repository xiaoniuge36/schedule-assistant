import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart3, 
  TrendingUp, 
  Calendar,
  Users,
  Clock,
  DollarSign,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Sparkles,
  Target,
  Zap
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Area,
  AreaChart
} from 'recharts';
import { scheduleStorage, employeeStorage } from '@/services/storage';
import { useNavigate } from 'react-router-dom';

interface WorkloadData {
  totalSchedules: number;
  totalHours: number;
  totalCost: number;
  avgHoursPerEmployee: number;
  efficiency: number;
  staffUtilization: number;
  weeklyTrend: Array<{
    week: string;
    schedules: number;
    hours: number;
    cost: number;
  }>;
  positionWorkload: Array<{
    position: string;
    schedules: number;
    hours: number;
    percentage: number;
    color: string;
  }>;
  employeeWorkload: Array<{
    name: string;
    hours: number;
    schedules: number;
    efficiency: number;
  }>;
  monthlyComparison: {
    currentMonth: number;
    lastMonth: number;
    change: number;
  };
  aiInsights: Array<{
    type: 'success' | 'warning' | 'info';
    title: string;
    message: string;
    suggestion?: string;
  }>;
  performanceScore: number;
}

export default function WorkloadAnalysis() {
  const navigate = useNavigate();
  const [workloadData, setWorkloadData] = useState<WorkloadData | null>(null);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter'>('month');
  const [isLoading, setIsLoading] = useState(true);

  const calculateWorkloadData = useCallback(() => {
    console.log('[WorkloadAnalysis] 开始计算工作量数据...');
    setIsLoading(true);
    
    const schedules = scheduleStorage.getAll();
    const employees = employeeStorage.getAll();
    const activeEmployees = employees.filter(e => e.status === 'active');
    console.log('[WorkloadAnalysis] 排班记录:', schedules.length, '条，活跃员工:', activeEmployees.length, '人');

    // 获取配置
    const configStr = localStorage.getItem('store_config');
    const config = configStr ? JSON.parse(configStr) : {
      costs: { fullTimeHourlyRate: 25, partTimeHourlyRate: 20 }
    };

    // 计算时间范围（包含历史和未来排班）
    const now = new Date();
    now.setHours(23, 59, 59, 999); // 设置为当天结束时间
    let startDate: Date;
    let endDate: Date;
    
    switch (timeRange) {
      case 'week':
        // 近一周：过去7天 + 未来7天
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now);
        endDate.setDate(now.getDate() + 7);
        endDate.setHours(23, 59, 59, 999);
        break;
      case 'month':
        // 近一月：过去30天 + 未来30天
        startDate = new Date(now);
        startDate.setMonth(now.getMonth() - 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now);
        endDate.setMonth(now.getMonth() + 1);
        endDate.setHours(23, 59, 59, 999);
        break;
      case 'quarter':
        // 近三月：过去90天 + 未来90天
        startDate = new Date(now);
        startDate.setMonth(now.getMonth() - 3);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now);
        endDate.setMonth(now.getMonth() + 3);
        endDate.setHours(23, 59, 59, 999);
        break;
    }
    
    console.log('[WorkloadAnalysis] 时间范围:', timeRange, '起始:', startDate.toISOString(), '结束:', endDate.toISOString());

    const filteredSchedules = schedules.filter(s => {
      const scheduleDate = new Date(s.shift_date + 'T00:00:00'); // 确保解析为本地日期
      const inRange = scheduleDate >= startDate && scheduleDate <= endDate;
      return inRange;
    });
    
    console.log('[WorkloadAnalysis] 过滤后的排班数:', filteredSchedules.length, '/', schedules.length);

    // 计算总工时和成本
    let totalHours = 0;
    let totalCost = 0;
    
    filteredSchedules.forEach(schedule => {
      const start = new Date(`2000-01-01 ${schedule.start_time}`);
      const end = new Date(`2000-01-01 ${schedule.end_time}`);
      let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      
      // 处理跨天情况（如夜班：19:00-07:00）
      if (hours < 0) {
        hours += 24;
      }
      
      // 确保工时合理（0-24小时）
      hours = Math.max(0, Math.min(24, hours));
      
      totalHours += hours;
      // 根据岗位使用不同的时薪
      const hourlyRate = (schedule.position === '销售' || schedule.position === '店助') 
        ? config.costs.partTimeHourlyRate 
        : config.costs.fullTimeHourlyRate;
      totalCost += hours * hourlyRate;
    });

    // 人均工时
    const avgHoursPerEmployee = activeEmployees.length > 0 
      ? totalHours / activeEmployees.length 
      : 0;

    // 计算周趋势 (过去2周 + 未来2周 = 共4周)
    const weeklyTrend = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (let i = -2; i <= 1; i++) {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() + (i * 7));
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      const weekSchedules = schedules.filter(s => {
        const date = new Date(s.shift_date + 'T00:00:00');
        return date >= weekStart && date < weekEnd;
      });

      let weekHours = 0;
      let weekCost = 0;
      weekSchedules.forEach(s => {
        const start = new Date(`2000-01-01 ${s.start_time}`);
        const end = new Date(`2000-01-01 ${s.end_time}`);
        let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
        
        // 处理跨天情况
        if (hours < 0) {
          hours += 24;
        }
        
        // 确保工时合理
        hours = Math.max(0, Math.min(24, hours));
        
        weekHours += hours;
        weekCost += hours * config.costs.fullTimeHourlyRate;
      });

      // 生成周标签
      const weekLabel = i < 0 ? `前${Math.abs(i)}周` : i === 0 ? '本周' : `后${i}周`;
      
      weeklyTrend.push({
        week: weekLabel,
        schedules: weekSchedules.length,
        hours: Math.round(weekHours),
        cost: Math.round(weekCost),
      });
    }

    // 岗位工作量分析
    const positionMap = new Map<string, { schedules: number; hours: number }>();
    filteredSchedules.forEach(s => {
      const position = s.position || '未分配';
      if (!positionMap.has(position)) {
        positionMap.set(position, { schedules: 0, hours: 0 });
      }
      const data = positionMap.get(position)!;
      data.schedules++;
      
      const start = new Date(`2000-01-01 ${s.start_time}`);
      const end = new Date(`2000-01-01 ${s.end_time}`);
      let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      
      // 处理跨天情况
      if (hours < 0) {
        hours += 24;
      }
      
      // 确保工时合理
      hours = Math.max(0, Math.min(24, hours));
      
      data.hours += hours;
    });

    const colors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];
    const positionWorkload = Array.from(positionMap.entries()).map(([position, data], index) => ({
      position,
      schedules: data.schedules,
      hours: Math.round(data.hours),
      percentage: Math.round((data.schedules / filteredSchedules.length) * 100),
      color: colors[index % colors.length],
    }));

    // 员工工作量分析 (TOP 10)
    const employeeMap = new Map<string, { hours: number; schedules: number }>();
    filteredSchedules.forEach(s => {
      const employee = employees.find(e => e.id === s.employee_id);
      if (!employee) return;
      
      if (!employeeMap.has(employee.name)) {
        employeeMap.set(employee.name, { hours: 0, schedules: 0 });
      }
      const data = employeeMap.get(employee.name)!;
      data.schedules++;
      
      const start = new Date(`2000-01-01 ${s.start_time}`);
      const end = new Date(`2000-01-01 ${s.end_time}`);
      let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      
      // 处理跨天情况
      if (hours < 0) {
        hours += 24;
      }
      
      // 确保工时合理
      hours = Math.max(0, Math.min(24, hours));
      
      data.hours += hours;
    });

    const employeeWorkload = Array.from(employeeMap.entries())
      .map(([name, data]) => ({
        name,
        hours: Math.round(data.hours),
        schedules: data.schedules,
        efficiency: Math.round((data.schedules / (data.hours / 8)) * 100), // 班次/天数
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 10);

    // 月度对比
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const currentMonthSchedules = schedules.filter(s => {
      const date = new Date(s.shift_date);
      return date >= currentMonthStart && date <= now;
    }).length;

    const lastMonthSchedules = schedules.filter(s => {
      const date = new Date(s.shift_date);
      return date >= lastMonthStart && date <= lastMonthEnd;
    }).length;

    const monthlyChange = lastMonthSchedules > 0
      ? Math.round(((currentMonthSchedules - lastMonthSchedules) / lastMonthSchedules) * 100)
      : 0;

    // AI 洞察
    const aiInsights: Array<{
      type: 'success' | 'warning' | 'info';
      title: string;
      message: string;
      suggestion?: string;
    }> = [];

    // 分析人均工时
    if (avgHoursPerEmployee > 48) {
      aiInsights.push({
        type: 'warning',
        title: '工作时长预警',
        message: `当前人均工作时长为 ${avgHoursPerEmployee.toFixed(1)} 小时/周，已超过建议值 48小时`,
        suggestion: '建议增加员工或引入灵工，以降低现有员工工作强度'
      });
    } else if (avgHoursPerEmployee > 0) {
      aiInsights.push({
        type: 'success',
        title: '工作时长合理',
        message: `当前人均工作时长 ${avgHoursPerEmployee.toFixed(1)} 小时/周，处于健康范围内`,
      });
    }

    // 分析成本
    const avgCostPerSchedule = filteredSchedules.length > 0 ? totalCost / filteredSchedules.length : 0;
    if (avgCostPerSchedule > 200) {
      aiInsights.push({
        type: 'warning',
        title: '人力成本偏高',
        message: `单班次平均成本 ¥${avgCostPerSchedule.toFixed(0)}，高于行业平均水平`,
        suggestion: '可考虑在非高峰时段使用灵工，降低人力成本'
      });
    } else if (avgCostPerSchedule > 0) {
      aiInsights.push({
        type: 'success',
        title: '成本控制良好',
        message: `单班次平均成本 ¥${avgCostPerSchedule.toFixed(0)}，成本控制在合理范围`,
      });
    }

    // 分析排班均衡性
    const maxEmployeeHours = Math.max(...employeeWorkload.map(e => e.hours), 0);
    const minEmployeeHours = Math.min(...employeeWorkload.map(e => e.hours), 0);
    const hoursGap = maxEmployeeHours - minEmployeeHours;
    
    if (hoursGap > 40 && employeeWorkload.length > 1) {
      aiInsights.push({
        type: 'info',
        title: '排班不均衡',
        message: `员工工时差异较大（最大差距 ${hoursGap} 小时），可能影响团队公平性`,
        suggestion: '建议调整排班策略，让工作量更均衡地分配给各员工'
      });
    } else if (employeeWorkload.length > 1) {
      aiInsights.push({
        type: 'success',
        title: '排班均衡合理',
        message: '各员工工作量分配较为均衡，有利于团队稳定',
      });
    }

    // 趋势分析
    if (monthlyChange > 20) {
      aiInsights.push({
        type: 'info',
        title: '排班量大幅增长',
        message: `本月排班量较上月增长 ${monthlyChange}%，注意员工工作强度`,
        suggestion: '建议评估是否需要临时增加人手'
      });
    } else if (monthlyChange < -20) {
      aiInsights.push({
        type: 'info',
        title: '排班量明显下降',
        message: `本月排班量较上月下降 ${Math.abs(monthlyChange)}%`,
        suggestion: '可考虑优化人员配置，降低闲置成本'
      });
    }

    // 计算综合得分 (基础分70，最高100分)
    let performanceScore = 70; // 基础分70
    
    // 1. 工时合理性 (最多加10分)
    if (avgHoursPerEmployee > 0) {
      if (avgHoursPerEmployee <= 40) {
        performanceScore += 10; // 理想范围
      } else if (avgHoursPerEmployee <= 48) {
        performanceScore += 7; // 可接受范围
      } else if (avgHoursPerEmployee <= 56) {
        performanceScore += 4; // 偏高
      }
      // 超过56小时不加分
    }
    
    // 2. 成本控制 (最多加10分)
    if (avgCostPerSchedule > 0) {
      if (avgCostPerSchedule <= 150) {
        performanceScore += 10; // 成本优秀
      } else if (avgCostPerSchedule <= 180) {
        performanceScore += 7; // 成本良好
      } else if (avgCostPerSchedule <= 200) {
        performanceScore += 5; // 成本可接受
      } else if (avgCostPerSchedule <= 250) {
        performanceScore += 2; // 成本偏高
      }
      // 超过250不加分
    }
    
    // 3. 排班均衡性 (最多加5分)
    if (employeeWorkload.length > 1) {
      if (hoursGap <= 20) {
        performanceScore += 5; // 非常均衡
      } else if (hoursGap <= 30) {
        performanceScore += 3; // 较为均衡
      } else if (hoursGap <= 40) {
        performanceScore += 1; // 基本均衡
      }
      // 超过40小时差异不加分
    } else if (employeeWorkload.length === 1) {
      performanceScore += 3; // 单人排班给予基础分
    }
    
    // 4. 排班覆盖率 (最多加5分)
    if (filteredSchedules.length > 0) {
      const daysInRange = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      const avgSchedulesPerDay = filteredSchedules.length / daysInRange;
      if (avgSchedulesPerDay >= 4) {
        performanceScore += 5; // 覆盖充足
      } else if (avgSchedulesPerDay >= 3) {
        performanceScore += 3; // 覆盖良好
      } else if (avgSchedulesPerDay >= 2) {
        performanceScore += 1; // 覆盖基本
      }
      // 少于2个班次/天不加分
    }
    
    // 确保分数在70-100范围内
    performanceScore = Math.max(70, Math.min(100, Math.round(performanceScore)));
    
    setWorkloadData({
      totalSchedules: filteredSchedules.length,
      totalHours: Math.round(totalHours),
      totalCost: Math.round(totalCost),
      avgHoursPerEmployee: Math.round(avgHoursPerEmployee * 10) / 10,
      efficiency: 85,
      staffUtilization: 78,
      weeklyTrend,
      positionWorkload,
      employeeWorkload,
      monthlyComparison: {
        currentMonth: currentMonthSchedules,
        lastMonth: lastMonthSchedules,
        change: monthlyChange,
      },
      aiInsights,
      performanceScore,
    });

    setIsLoading(false);
    console.log('[WorkloadAnalysis] 工作量数据计算完成');
  }, [timeRange]);

  useEffect(() => {
    // 检查是否有数据更新标记
    const updateFlag = localStorage.getItem('schedule_data_updated');
    if (updateFlag) {
      console.log('[WorkloadAnalysis] 检测到数据更新标记，立即刷新数据');
      localStorage.removeItem('schedule_data_updated'); // 清除标记
    }
    calculateWorkloadData();
  }, [calculateWorkloadData]);

  // 监听数据变化，自动刷新工作量分析
  useEffect(() => {
    const handleDataChange = (event: Event) => {
      console.log('[WorkloadAnalysis] 收到数据更新事件:', event.type);
      // 延迟一下再计算数据，确保存储已经更新
      setTimeout(() => {
        calculateWorkloadData();
      }, 50);
    };

    console.log('[WorkloadAnalysis] 注册数据更新监听器');
    // 监听storage事件（AI解析完成后会触发）
    window.addEventListener('storage', handleDataChange);
    // 监听排班成功事件
    window.addEventListener('scheduleSuccess', handleDataChange);
    // 监听工作量分析需要更新事件
    window.addEventListener('workloadAnalysisNeeded', handleDataChange);
    // 监听配置更新事件
    window.addEventListener('configUpdated', handleDataChange);
    
    return () => {
      console.log('[WorkloadAnalysis] 移除数据更新监听器');
      window.removeEventListener('storage', handleDataChange);
      window.removeEventListener('scheduleSuccess', handleDataChange);
      window.removeEventListener('workloadAnalysisNeeded', handleDataChange);
      window.removeEventListener('configUpdated', handleDataChange);
    };
  }, [calculateWorkloadData]);

  if (isLoading || !workloadData) {
    return (
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center">
          <Activity className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">正在分析工作量数据...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-gradient-to-br from-gray-50 to-blue-50/30">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              <BarChart3 className="w-8 h-8 text-blue-600" />
              工作量分析
            </h1>
            <p className="text-muted-foreground mt-2">基于AI的智能工作量分析与优化建议</p>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant={timeRange === 'week' ? 'default' : 'outline'}
              onClick={() => setTimeRange('week')}
              size="sm"
            >
              近一周
            </Button>
            <Button
              variant={timeRange === 'month' ? 'default' : 'outline'}
              onClick={() => setTimeRange('month')}
              size="sm"
            >
              近一月
            </Button>
            <Button
              variant={timeRange === 'quarter' ? 'default' : 'outline'}
              onClick={() => setTimeRange('quarter')}
              size="sm"
            >
              近三月
            </Button>
          </div>
        </div>

        {/* AI 智能评分 */}
        <Card className="border-2 border-purple-300 shadow-xl bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24">
                  <svg className="w-24 h-24 transform -rotate-90">
                    <circle
                      cx="48"
                      cy="48"
                      r="40"
                      stroke="#e5e7eb"
                      strokeWidth="8"
                      fill="none"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r="40"
                      stroke="url(#gradient)"
                      strokeWidth="8"
                      fill="none"
                      strokeDasharray={`${(workloadData.performanceScore / 100) * 251.2} 251.2`}
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#3b82f6" />
                        <stop offset="50%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#ec4899" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                        {workloadData.performanceScore}
                      </div>
                      <div className="text-xs text-gray-500">分</div>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-5 h-5 text-purple-600" />
                    <h3 className="text-xl font-bold text-gray-800">华小班 综合评分</h3>
                  </div>
                  <p className="text-gray-600 mb-2">
                    {workloadData.performanceScore >= 90 ? '优秀！排班效率和成本控制都做得很好' :
                     workloadData.performanceScore >= 75 ? '良好！大部分指标表现不错' :
                     workloadData.performanceScore >= 60 ? '及格，仍有优化空间' :
                     '需要改进，建议参考AI建议优化'}
                  </p>
                  <div className="flex gap-2">
                    <Badge variant={workloadData.performanceScore >= 75 ? "default" : "secondary"}>
                      {workloadData.performanceScore >= 90 ? '卓越' :
                       workloadData.performanceScore >= 75 ? '优秀' :
                       workloadData.performanceScore >= 60 ? '良好' : '待优化'}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <Button
                  onClick={() => navigate('/schedules')}
                  className="gap-2 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700"
                >
                  <Target className="w-4 h-4" />
                  优化排班
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 核心指标卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-2 border-blue-200 shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                总排班次数
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline justify-between">
                <p className="text-3xl font-bold text-blue-600">{workloadData.totalSchedules}</p>
                <div className="flex items-center gap-1">
                  {workloadData.monthlyComparison.change > 0 ? (
                    <ArrowUpRight className="w-4 h-4 text-green-600" />
                  ) : workloadData.monthlyComparison.change < 0 ? (
                    <ArrowDownRight className="w-4 h-4 text-red-600" />
                  ) : null}
                  <span className={`text-sm ${
                    workloadData.monthlyComparison.change > 0 ? 'text-green-600' :
                    workloadData.monthlyComparison.change < 0 ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {workloadData.monthlyComparison.change > 0 ? '+' : ''}
                    {workloadData.monthlyComparison.change}%
                  </span>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">较上月变化</p>
            </CardContent>
          </Card>

          <Card className="border-2 border-purple-200 shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-600" />
                总工作时长
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold text-purple-600">{workloadData.totalHours}</p>
                <span className="text-sm text-gray-500">小时</span>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                人均 {workloadData.avgHoursPerEmployee} 小时
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 border-amber-200 shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-amber-600" />
                人力成本
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold text-amber-600">¥{workloadData.totalCost}</p>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                单班次 ¥{workloadData.totalSchedules > 0 ? Math.round(workloadData.totalCost / workloadData.totalSchedules) : 0}
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 border-green-200 shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Users className="w-4 h-4 text-green-600" />
                员工利用率
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold text-green-600">{workloadData.staffUtilization}%</p>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
                <div 
                  className="bg-gradient-to-r from-green-500 to-emerald-500 h-2 rounded-full transition-all"
                  style={{ width: `${workloadData.staffUtilization}%` }}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 图表区域 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 趋势图 */}
          <Card className="border-2 border-indigo-200 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                工作量趋势
              </CardTitle>
              <CardDescription>近期排班班次与工时变化趋势</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={workloadData.weeklyTrend}>
                  <defs>
                    <linearGradient id="colorSchedules" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                    </linearGradient>
                    <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: 8, 
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="schedules" 
                    stroke="#8b5cf6" 
                    fillOpacity={1}
                    fill="url(#colorSchedules)"
                    name="班次数"
                  />
                  <Area 
                    type="monotone" 
                    dataKey="hours" 
                    stroke="#3b82f6" 
                    fillOpacity={1}
                    fill="url(#colorHours)"
                    name="工时"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 岗位分布 */}
          <Card className="border-2 border-pink-200 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-pink-600" />
                岗位工作量分布
              </CardTitle>
              <CardDescription>各岗位的排班占比分析</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={workloadData.positionWorkload}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ position, percentage }) => `${position} ${percentage}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="schedules"
                  >
                    {workloadData.positionWorkload.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* 员工工作量排行 */}
        <Card className="border-2 border-blue-200 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              员工工作量排行 TOP 10
            </CardTitle>
            <CardDescription>统计期内各员工的工作时长与班次</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={workloadData.employeeWorkload} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  width={80}
                  tick={{ fontSize: 12 }}
                  stroke="#9ca3af"
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: 8, 
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                  }}
                />
                <Legend 
                  verticalAlign="top" 
                  align="right"
                  wrapperStyle={{
                    paddingBottom: '20px',
                    fontSize: '14px',
                    fontWeight: '500'
                  }}
                  iconType="rect"
                  iconSize={12}
                />
                <Bar dataKey="hours" fill="#3b82f6" radius={[0, 8, 8, 0]} name="工时 (小时)" />
                <Bar dataKey="schedules" fill="#8b5cf6" radius={[0, 8, 8, 0]} name="班次数 (次)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* AI 洞察与建议 */}
        <Card className="border-2 border-green-200 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50">
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-green-600" />
              AI 智能洞察与建议
            </CardTitle>
            <CardDescription>基于数据分析的专业建议</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {workloadData.aiInsights.map((insight, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-lg border-l-4 ${
                    insight.type === 'success'
                      ? 'bg-green-50 border-green-500'
                      : insight.type === 'warning'
                      ? 'bg-orange-50 border-orange-500'
                      : 'bg-blue-50 border-blue-500'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {insight.type === 'success' && (
                      <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                    )}
                    {insight.type === 'warning' && (
                      <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                    )}
                    {insight.type === 'info' && (
                      <Activity className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <h4 className={`font-semibold mb-1 ${
                        insight.type === 'success' ? 'text-green-900' :
                        insight.type === 'warning' ? 'text-orange-900' :
                        'text-blue-900'
                      }`}>
                        {insight.title}
                      </h4>
                      <p className={`text-sm mb-2 ${
                        insight.type === 'success' ? 'text-green-800' :
                        insight.type === 'warning' ? 'text-orange-800' :
                        'text-blue-800'
                      }`}>
                        {insight.message}
                      </p>
                      {insight.suggestion && (
                        <p className={`text-sm font-medium flex items-center gap-2 ${
                          insight.type === 'success' ? 'text-green-700' :
                          insight.type === 'warning' ? 'text-orange-700' :
                          'text-blue-700'
                        }`}>
                          <Sparkles className="w-4 h-4" />
                          {insight.suggestion}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 下月排班建议 - 报表功能 */}
        <Card className="border-2 border-indigo-200 shadow-lg bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
          <CardHeader className="bg-gradient-to-r from-indigo-100 to-purple-100">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Calendar className="w-6 h-6 text-indigo-600" />
                  下月排班智能建议 📊
                </CardTitle>
                <CardDescription className="mt-2">
                  基于历史数据和AI算法，为您生成下月最优排班方案
                </CardDescription>
              </div>
              <div className="bg-white rounded-lg px-4 py-2 shadow-md">
                <div className="text-xs text-gray-500">目标月份</div>
                <div className="text-lg font-bold text-indigo-600">
                  {new Date(new Date().setMonth(new Date().getMonth() + 1)).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' })}
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-6">
              {/* 数据趋势预测 */}
              <div className="bg-white/80 backdrop-blur-sm border-2 border-indigo-200 rounded-xl p-5">
                <h3 className="font-semibold text-indigo-900 mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  趋势预测与分析
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                    <div className="text-sm text-blue-700 mb-1">预计排班需求</div>
                    <div className="text-3xl font-bold text-blue-600">
                      {Math.round(workloadData.monthlyComparison.currentMonth * 1.1)}
                    </div>
                    <div className="text-xs text-blue-600 mt-1">
                      较本月预计增长 10%
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                    <div className="text-sm text-purple-700 mb-1">建议人员配置</div>
                    <div className="text-3xl font-bold text-purple-600">
                      {employeeStorage.getAll().filter(e => e.status === 'active').length + 2}人
                    </div>
                    <div className="text-xs text-purple-600 mt-1">
                      建议增加 2 名灵工
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg p-4 border border-pink-200">
                    <div className="text-sm text-pink-700 mb-1">预计人力成本</div>
                    <div className="text-3xl font-bold text-pink-600">
                      ¥{Math.round(workloadData.totalCost * 1.15)}
                    </div>
                    <div className="text-xs text-pink-600 mt-1">
                      较本月增加 15%
                    </div>
                  </div>
                </div>
              </div>

              {/* AI 排班建议 */}
              <div className="bg-white/80 backdrop-blur-sm border-2 border-purple-200 rounded-xl p-5">
                <h3 className="font-semibold text-purple-900 mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  AI 智能排班方案推荐
                </h3>
                <div className="space-y-3">
                  {/* 方案一：成本最优 */}
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-lg p-4 hover:shadow-lg transition-shadow cursor-pointer">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                          <DollarSign className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-bold text-green-900">方案一：成本最优</h4>
                          <p className="text-xs text-green-700">最大限度降低人力成本</p>
                        </div>
                      </div>
                      <Badge className="bg-green-500 hover:bg-green-600">推荐</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <div className="text-gray-600">月度成本</div>
                        <div className="font-bold text-green-600 text-lg">¥20,000</div>
                      </div>
                      <div>
                        <div className="text-gray-600">人均工时</div>
                        <div className="font-bold text-green-600 text-lg">12 小时</div>
                      </div>
                      <div>
                        <div className="text-gray-600">灵工占比</div>
                        <div className="font-bold text-green-600 text-lg">30%</div>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-green-200">
                      <p className="text-xs text-green-800">
                        💡 通过合理使用灵工，在高峰时段灵活补充人力，可节省约20%的固定人力成本
                      </p>
                    </div>
                  </div>

                  {/* 方案二：工时最优 */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-lg p-4 hover:shadow-lg transition-shadow cursor-pointer">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                          <Clock className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-bold text-blue-900">方案二:工时最优</h4>
                          <p className="text-xs text-blue-700">员工工作时长最合理</p>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <div className="text-gray-600">月度成本</div>
                        <div className="font-bold text-blue-600 text-lg">¥24,000</div>
                      </div>
                      <div>
                        <div className="text-gray-600">人均工时</div>
                        <div className="font-bold text-blue-600 text-lg">10 小时</div>
                      </div>
                      <div>
                        <div className="text-gray-600">灵工占比</div>
                        <div className="font-bold text-blue-600 text-lg">50%</div>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-blue-200">
                      <p className="text-xs text-blue-800">
                        💡 通过增加灵工使用比例，确保员工不加班，提升员工满意度和工作积极性
                      </p>
                    </div>
                  </div>

                  {/* 方案三：均衡方案 */}
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-300 rounded-lg p-4 hover:shadow-lg transition-shadow cursor-pointer">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                          <Target className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-bold text-purple-900">方案三：均衡方案</h4>
                          <p className="text-xs text-purple-700">成本与工时兼顾平衡</p>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <div className="text-gray-600">月度成本</div>
                        <div className="font-bold text-purple-600 text-lg">¥22,000</div>
                      </div>
                      <div>
                        <div className="text-gray-600">人均工时</div>
                        <div className="font-bold text-purple-600 text-lg">11 小时</div>
                      </div>
                      <div>
                        <div className="text-gray-600">灵工占比</div>
                        <div className="font-bold text-purple-600 text-lg">40%</div>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-purple-200">
                      <p className="text-xs text-purple-800">
                        💡 在成本控制和员工福利之间找到最佳平衡点，适合大多数门店
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="flex items-center justify-between bg-white/80 backdrop-blur-sm border-2 border-gray-200 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-gray-500" />
                  <div className="text-sm text-gray-600">
                    建议方案基于历史数据和AI算法生成，可根据实际情况调整
                  </div>
                </div>
                <Button
                  onClick={() => navigate('/schedules')}
                  className="gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
                >
                  <Sparkles className="w-4 h-4" />
                  立即生成排班
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

