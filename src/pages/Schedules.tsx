import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Trash2, 
  Wand2,
  Send,
  Users,
  AlertCircle,
  RefreshCcw,
  UserPlus,
  TrendingUp,
  CheckCircle2,
  UserCheck,
  BarChart3,
  X,
  Volume2,
  VolumeX
} from 'lucide-react';
import { scheduleStorage, employeeStorage, shiftRuleStorage } from '@/services/storage';
import { sendScheduleCard, sendSimpleScheduleNotification, sendAllEmployeeSchedules } from '@/services/feishu';
import { speechService } from '@/services/speech';
import type { Schedule, Employee, ScheduleWithEmployee, LeaveAlert } from '@/types';
import { toast } from 'sonner';

export default function Schedules() {
  const [schedules, setSchedules] = useState<ScheduleWithEmployee[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [currentWeek, setCurrentWeek] = useState(getWeekStart(new Date()));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [autoDialogOpen, setAutoDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isPushingManager, setIsPushingManager] = useState(false);
  const [isPushingEmployees, setIsPushingEmployees] = useState(false);
  const [flexWorkerDialogOpen, setFlexWorkerDialogOpen] = useState(false);
  const [workloadChangeDialogOpen, setWorkloadChangeDialogOpen] = useState(false);
  const [leaveAlertDialogOpen, setLeaveAlertDialogOpen] = useState(false);
  const [currentLeaveAlert, setCurrentLeaveAlert] = useState<LeaveAlert | null>(null);
  const [isLeaveSpeaking, setIsLeaveSpeaking] = useState(false);

  const [formData, setFormData] = useState({
    employee_id: '',
    shift_date: formatDate(new Date()),
    shift_type: '白班',
    start_time: '07:00',
    end_time: '19:00',
    position: '前台',
  });

  const [autoFormData, setAutoFormData] = useState({
    start_date: formatDate(getWeekStart(new Date())),
    days: 7,
  });

  const loadData = useCallback(() => {
    console.log('[Schedules] 开始加载数据...');
    const weekStart = currentWeek;
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const schedulesData = scheduleStorage.getByDateRange(
      formatDate(weekStart),
      formatDate(weekEnd)
    );
    console.log('[Schedules] 加载到排班记录:', schedulesData.length, '条');

    const employeesData = employeeStorage.getAll();
    const activeEmployees = employeesData.filter(e => e.status === 'active');
    console.log('[Schedules] 加载到员工:', employeesData.length, '人，活跃:', activeEmployees.length, '人');

    // 关联员工信息
    const schedulesWithEmployees: ScheduleWithEmployee[] = schedulesData.map(s => ({
      ...s,
      employee: employeesData.find(e => e.id === s.employee_id),
    }));

    setSchedules(schedulesWithEmployees);
    setEmployees(activeEmployees);
    console.log('[Schedules] 数据加载完成');
  }, [currentWeek]);

  useEffect(() => {
    // 检查是否有数据更新标记
    const updateFlag = localStorage.getItem('schedule_data_updated');
    if (updateFlag) {
      console.log('[Schedules] 检测到数据更新标记，立即刷新数据');
      
      // 检查是否有最新排班日期，自动切换到该周
      const latestDate = localStorage.getItem('latest_schedule_date');
      if (latestDate) {
        const scheduleDate = new Date(latestDate);
        const weekStart = getWeekStart(scheduleDate);
        console.log('[Schedules] 自动切换到最新排班周:', formatDate(weekStart));
        setCurrentWeek(weekStart);
        localStorage.removeItem('latest_schedule_date'); // 清除日期标记
      }
      
      localStorage.removeItem('schedule_data_updated'); // 清除标记
    }
    loadData();
  }, [loadData]);

  // 监听员工请假事件
  useEffect(() => {
    const handleLeaveAlert = (event: Event) => {
      const customEvent = event as CustomEvent<LeaveAlert>;
      const leaveAlert = customEvent.detail;
      console.log('🔔 [Schedules] 收到员工请假提醒:', leaveAlert);
      
      // 延迟一下，确保页面已经加载完成
      setTimeout(() => {
        // 重新加载数据以获取最新的排班信息
        loadData();
        
        // 再延迟一下，确保数据已加载
        setTimeout(() => {
          const currentSchedules = scheduleStorage.getByDateRange(
            formatDate(getWeekStart(new Date(leaveAlert.leaveDate))),
            formatDate(new Date(new Date(leaveAlert.leaveDate).getTime() + 6 * 24 * 60 * 60 * 1000))
          );
          
          // 查找该员工在请假日期的排班
          const affectedSchedule = currentSchedules.find(
            s => s.employee_id === leaveAlert.employeeId && s.shift_date === leaveAlert.leaveDate
          );
          
          if (affectedSchedule) {
            leaveAlert.scheduleId = affectedSchedule.id;
          }
          
          console.log('📋 [Schedules] 受影响的排班:', affectedSchedule);
          
          setCurrentLeaveAlert(leaveAlert);
          setLeaveAlertDialogOpen(true);
          
          // 切换到请假日期所在的周
          const leaveDate = new Date(leaveAlert.leaveDate);
          const weekStart = getWeekStart(leaveDate);
          setCurrentWeek(weekStart);
          
          // 显示提示
          toast.info(`${leaveAlert.employeeName}申请请假，请及时处理排班`);
          
          // 语音播报 - 使用speechService
          const leaveTypeText = leaveAlert.leaveType === 'sick' ? '病假' : 
                                leaveAlert.leaveType === 'personal' ? '事假' : '年假';
          const speechText = `员工${leaveAlert.employeeName}申请${leaveTypeText}，请假日期${leaveAlert.leaveDate}，${affectedSchedule ? '该员工当天有排班，需要调整排班安排' : '请及时处理'}`;
          
          if (speechService.isSupported()) {
            setIsLeaveSpeaking(true);
            speechService.speak(speechText, {
              rate: 1.12,
              pitch: 1.22,
              volume: 0.98
            }).then(() => {
              setIsLeaveSpeaking(false);
            }).catch((error) => {
              console.error('语音播报失败:', error);
              setIsLeaveSpeaking(false);
            });
            console.log('🔊 [Schedules] 播报请假提醒:', speechText);
          }
          
          console.log('✅ [Schedules] 已打开请假提醒对话框');
        }, 100);
      }, 100);
    };

    console.log('👂 [Schedules] 注册员工请假事件监听器');
    window.addEventListener('employeeLeave', handleLeaveAlert);
    
    return () => {
      console.log('👋 [Schedules] 移除员工请假事件监听器');
      window.removeEventListener('employeeLeave', handleLeaveAlert);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 监听数据变化，自动刷新排班数据
  useEffect(() => {
    const handleDataChange = (event: Event) => {
      console.log('[Schedules] 收到数据更新事件:', event.type);
      // 延迟一下再加载数据，确保存储已经更新
      setTimeout(() => {
        loadData();
      }, 50);
    };

    console.log('[Schedules] 注册数据更新监听器');
    // 监听storage事件（AI解析完成后会触发）
    window.addEventListener('storage', handleDataChange);
    // 监听排班成功事件
    window.addEventListener('scheduleSuccess', handleDataChange);
    
    return () => {
      console.log('[Schedules] 移除数据更新监听器');
      window.removeEventListener('storage', handleDataChange);
      window.removeEventListener('scheduleSuccess', handleDataChange);
    };
  }, [loadData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.employee_id) {
      toast.error('请选择员工');
      return;
    }

    try {
      scheduleStorage.add({
        id: '',
        ...formData,
        status: 'scheduled',
      });
      
      toast.success('排班添加成功');
      
      // 触发统计面板自动展开
      window.dispatchEvent(new CustomEvent('scheduleSuccess'));
      
      setDialogOpen(false);
      loadData();
    } catch (error) {
      console.error('添加排班失败:', error);
      toast.error('添加失败');
    }
  };

  const handleDelete = () => {
    if (!deleteId) return;

    try {
      scheduleStorage.delete(deleteId);
      toast.success('删除成功');
      setDeleteId(null);
      loadData();
    } catch (error) {
      console.error('删除失败:', error);
      toast.error('删除失败');
    }
  };

  const handleAutoSchedule = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const rules = shiftRuleStorage.getAll();
      const activeRules = rules.filter(r => r.is_active);

      if (activeRules.length === 0) {
        toast.error('没有启用的排班规则');
        return;
      }

      if (employees.length === 0) {
        toast.error('没有在职员工');
        return;
      }

      const startDate = new Date(autoFormData.start_date);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + autoFormData.days - 1);

      // 删除日期范围内的排班
      scheduleStorage.deleteByDateRange(
        formatDate(startDate),
        formatDate(endDate)
      );

      const newSchedules: Omit<Schedule, 'id' | 'created_at' | 'updated_at'>[] = [];
      const employeeWorkCount: Record<string, number> = {};
      employees.forEach(emp => {
        employeeWorkCount[emp.id] = 0;
      });

      // 生成排班
      for (let i = 0; i < autoFormData.days; i++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(currentDate.getDate() + i);
        const dateStr = formatDate(currentDate);

        for (const rule of activeRules) {
          const availableEmployees = employees.filter(
            emp => emp.position === rule.position
          );

          if (availableEmployees.length === 0) continue;

          // 按工作次数排序,让工作次数少的优先安排
          availableEmployees.sort((a, b) => 
            employeeWorkCount[a.id] - employeeWorkCount[b.id]
          );

          const selectedEmployees = availableEmployees.slice(0, rule.required_count);

          for (const emp of selectedEmployees) {
            newSchedules.push({
              employee_id: emp.id,
              shift_date: dateStr,
              shift_type: rule.shift_type,
              start_time: rule.start_time,
              end_time: rule.end_time,
              position: rule.position,
              status: 'scheduled',
            });
            employeeWorkCount[emp.id]++;
          }
        }
      }

      if (newSchedules.length > 0) {
        scheduleStorage.bulkAdd(newSchedules);
        toast.success(`成功生成 ${newSchedules.length} 条排班记录`);
        
        // 触发统计面板自动展开
        window.dispatchEvent(new CustomEvent('scheduleSuccess'));
        
        // 自动推送到飞书
        toast.info('正在推送排班结果到飞书...');
        const pushed = await sendSimpleScheduleNotification(
          newSchedules.length,
          formatDate(startDate),
          formatDate(endDate)
        );
        
        if (pushed) {
          toast.success('排班结果已推送到飞书');
        } else {
          toast.warning('推送到飞书失败，请手动推送');
        }
      } else {
        toast.warning('未生成任何排班记录');
      }

      setAutoDialogOpen(false);
      loadData();
    } catch (error) {
      console.error('自动排班失败:', error);
      toast.error('自动排班失败');
    }
  };

  const handlePushToManager = async () => {
    if (schedules.length === 0) {
      toast.error('当前周期没有排班记录');
      return;
    }

    setIsPushingManager(true);
    try {
      const weekStart = currentWeek;
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const success = await sendScheduleCard(
        schedules,
        employees,
        formatDate(weekStart),
        formatDate(weekEnd)
      );

      if (success) {
        toast.success('排班结果已成功推送到店长');
      } else {
        toast.error('推送到店长失败，请检查网络连接或稍后重试');
      }
    } catch (error) {
      console.error('推送到店长失败:', error);
      toast.error('推送失败');
    } finally {
      setIsPushingManager(false);
    }
  };

  const handlePushToEmployees = async () => {
    if (schedules.length === 0) {
      toast.error('当前周期没有排班记录');
      return;
    }

    setIsPushingEmployees(true);
    try {
      const weekStart = currentWeek;
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      toast.info('正在为每位员工推送个人排班...');
      
      const result = await sendAllEmployeeSchedules(
        schedules,
        employees,
        formatDate(weekStart),
        formatDate(weekEnd)
      );

      if (result.success > 0) {
        toast.success(`成功推送 ${result.success} 位员工的排班信息${result.failed > 0 ? `，${result.failed} 位失败` : ''}`);
      } else {
        toast.error('推送失败，请检查网络连接或稍后重试');
      }
    } catch (error) {
      console.error('推送到员工失败:', error);
      toast.error('推送失败');
    } finally {
      setIsPushingEmployees(false);
    }
  };

  // 切换请假语音播报
  const toggleLeaveSpeak = async () => {
    if (!currentLeaveAlert) return;

    if (isLeaveSpeaking) {
      speechService.stop();
      setIsLeaveSpeaking(false);
    } else {
      const leaveTypeText = currentLeaveAlert.leaveType === 'sick' ? '病假' : 
                            currentLeaveAlert.leaveType === 'personal' ? '事假' : '年假';
      const speechText = `员工${currentLeaveAlert.employeeName}申请${leaveTypeText}，请假日期${currentLeaveAlert.leaveDate}，需要调整排班安排`;
      
      setIsLeaveSpeaking(true);
      try {
        await speechService.speak(speechText, {
          rate: 1.12,
          pitch: 1.22,
          volume: 0.98
        });
        setIsLeaveSpeaking(false);
      } catch (error) {
        console.error('语音播报失败:', error);
        setIsLeaveSpeaking(false);
      }
    }
  };

  // 关闭请假弹窗并停止语音
  const closeLeaveDialog = () => {
    speechService.stop();
    setIsLeaveSpeaking(false);
    setLeaveAlertDialogOpen(false);
    setCurrentLeaveAlert(null);
  };

  // 处理员工请假 - 取消排班
  const handleCancelSchedule = () => {
    if (!currentLeaveAlert || !currentLeaveAlert.scheduleId) {
      toast.error('未找到对应的排班记录');
      closeLeaveDialog();
      return;
    }

    try {
      scheduleStorage.delete(currentLeaveAlert.scheduleId);
      loadData();
      toast.success(`已取消${currentLeaveAlert.employeeName}的排班`);
      closeLeaveDialog();
    } catch (error) {
      console.error('取消排班失败:', error);
      toast.error('取消排班失败');
    }
  };

  // 处理员工请假 - 重新排班
  const handleLeaveReschedule = () => {
    closeLeaveDialog();
    toast.info('请在排班页面中调整人员安排，或使用添加排班功能安排替班人员');
  };

  const getSchedulesForDay = (date: Date) => {
    const dateStr = formatDate(date);
    
    // 定义岗位优先级顺序
    const positionOrder: Record<string, number> = {
      '前台': 1,
      '客房': 2,
      '餐饮': 3,
      '店助': 4,
      '销售': 5,
    };
    
    // 获取当天的排班，先按岗位分组，同岗位内按开始时间排序
    return schedules
      .filter(s => s.shift_date === dateStr)
      .sort((a, b) => {
        // 将时间字符串转换为分钟数进行比较
        const timeToMinutes = (time: string) => {
          const [hours, minutes] = time.split(':').map(Number);
          return hours * 60 + minutes;
        };
        
        // 先按岗位排序
        const posA = positionOrder[a.position] || 99;
        const posB = positionOrder[b.position] || 99;
        if (posA !== posB) {
          return posA - posB;
        }
        
        // 同岗位内按开始时间排序
        return timeToMinutes(a.start_time) - timeToMinutes(b.start_time);
      });
  };

  const getShiftColor = (shiftType: string) => {
    switch (shiftType) {
      case '早班':
        return 'bg-orange-100 text-orange-800 border-orange-300'; // 早班 07:00开始
      case '白班':
        return 'bg-blue-100 text-blue-800 border-blue-300'; // 白班 07:00-19:00
      case '中班':
        return 'bg-green-100 text-green-800 border-green-300'; // 中班 12:00开始
      case '晚班':
        return 'bg-purple-100 text-purple-800 border-purple-300'; // 晚班 14:00开始
      case '夜班':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300'; // 夜班 19:00-07:00
      case '全天':
        return 'bg-amber-100 text-amber-800 border-amber-300'; // 全天（销售/店助14:00-23:00）
      case '休息':
        return 'bg-gray-100 text-gray-600 border-gray-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getPositionColor = (position: string) => {
    switch (position) {
      case '前台':
        return 'bg-orange-50 border-l-4 border-orange-400';
      case '客房':
        return 'bg-cyan-50 border-l-4 border-cyan-400';
      case '餐饮':
        return 'bg-pink-50 border-l-4 border-pink-400';
      case '店助':
        return 'bg-green-50 border-l-4 border-green-400';
      case '销售':
        return 'bg-indigo-50 border-l-4 border-indigo-400';
      default:
        return 'bg-gray-50 border-l-4 border-gray-400';
    }
  };

  // 发布灵工订单
  const handlePublishFlexWorker = () => {
    toast.success('灵工订单已发布！等待灵工接单中...');
    setFlexWorkerDialogOpen(false);
  };

  // 处理工作量变更 - 重新排班
  const handleReschedule = () => {
    setWorkloadChangeDialogOpen(false);
    setAutoDialogOpen(true);
  };

  // 处理工作量变更 - 增加灵工
  const handleAddFlexWorker = () => {
    setWorkloadChangeDialogOpen(false);
    setFlexWorkerDialogOpen(true);
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(currentWeek);
    date.setDate(date.getDate() + i);
    return date;
  });

  const weekEnd = new Date(currentWeek);
  weekEnd.setDate(weekEnd.getDate() + 6);

  // 判断是否是本周
  const isCurrentWeek = () => {
    const today = new Date();
    const todayWeekStart = getWeekStart(today);
    return formatDate(currentWeek) === formatDate(todayWeekStart);
  };

  // 获取周次描述
  const getWeekLabel = () => {
    if (isCurrentWeek()) {
      return '本周排班';
    }
    
    const today = new Date();
    const todayWeekStart = getWeekStart(today);
    const diffTime = currentWeek.getTime() - todayWeekStart.getTime();
    const diffWeeks = Math.round(diffTime / (7 * 24 * 60 * 60 * 1000));
    
    if (diffWeeks === 1) {
      return '下周排班';
    } else if (diffWeeks === -1) {
      return '上周排班';
    } else if (diffWeeks > 1) {
      return `${diffWeeks}周后`;
    } else if (diffWeeks < -1) {
      return `${Math.abs(diffWeeks)}周前`;
    }
    
    return '本周排班';
  };

  // 计算统计数据
  const calculateStatistics = () => {
    // 获取当前周的排班数据
    const weekSchedules = schedules;
    
    // 排班总人数（去重）
    const uniqueEmployees = new Set(weekSchedules.map(s => s.employee_id));
    const totalPeople = uniqueEmployees.size;
    
    // 全职和兼职人数 (基于员工名称或技能判断，示例逻辑)
    // 如果员工有多个技能或名称包含"兼职"则算兼职，否则算全职
    const partTimeEmployees = employees.filter(e => 
      e.name.includes('兼职') || (e.skills && e.skills.length > 2)
    );
    const fullTimeCount = employees.length - partTimeEmployees.length;
    const partTimeCount = partTimeEmployees.length;
    
    // 计算总工时
    let totalHours = 0;
    weekSchedules.forEach(s => {
      const start = new Date(`2000-01-01 ${s.start_time}`);
      const end = new Date(`2000-01-01 ${s.end_time}`);
      let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      if (hours < 0) hours += 24; // 跨天处理
      totalHours += hours;
    });
    
    // 月均工时
    const avgMonthlyHours = totalPeople > 0 ? (totalHours * 4.33) / totalPeople : 0;
    
    // 日均排班人数
    const dailyCounts: Record<string, Set<string>> = {};
    weekSchedules.forEach(s => {
      if (!dailyCounts[s.shift_date]) {
        dailyCounts[s.shift_date] = new Set();
      }
      dailyCounts[s.shift_date].add(s.employee_id);
    });
    const avgDailyPeople = Object.values(dailyCounts).length > 0
      ? Object.values(dailyCounts).reduce((sum, set) => sum + set.size, 0) / Object.values(dailyCounts).length
      : 0;
    
    // 峰值和谷值
    const dailySizes = Object.values(dailyCounts).map(set => set.size);
    const peakPeople = dailySizes.length > 0 ? Math.max(...dailySizes) : 0;
    const valleyPeople = dailySizes.length > 0 ? Math.min(...dailySizes) : 0;
    
    // 排班覆盖率（假设每天需要6-7人，取中间值6人）
    const expectedDailyPeople = 4;
    const coverageRate = avgDailyPeople > 0 ? (avgDailyPeople / expectedDailyPeople) * 100 : 0;
    
    // 空缺班次（基于日均人数与期望人数的差距，转换为一周的空缺班次）
    const vacantPeoplePerDay = Math.max(0, expectedDailyPeople - avgDailyPeople);
    const vacantShifts = Math.round(vacantPeoplePerDay * 7); // 一周7天的空缺班次总数
    
    // 合规性检查
    // 最长连续工作天数
    const employeeWorkDays: Record<string, string[]> = {};
    weekSchedules.forEach(s => {
      if (!employeeWorkDays[s.employee_id]) {
        employeeWorkDays[s.employee_id] = [];
      }
      if (!employeeWorkDays[s.employee_id].includes(s.shift_date)) {
        employeeWorkDays[s.employee_id].push(s.shift_date);
      }
    });
    
    let maxConsecutiveDays = 0;
    Object.values(employeeWorkDays).forEach(dates => {
      const sortedDates = dates.sort();
      let consecutive = 1;
      let maxTemp = 1;
      for (let i = 1; i < sortedDates.length; i++) {
        const prev = new Date(sortedDates[i - 1]);
        const curr = new Date(sortedDates[i]);
        const diffDays = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays === 1) {
          consecutive++;
          maxTemp = Math.max(maxTemp, consecutive);
        } else {
          consecutive = 1;
        }
      }
      maxConsecutiveDays = Math.max(maxConsecutiveDays, maxTemp);
    });
    
    // 夜班人力（晚班/夜班比例）
    const nightShifts = weekSchedules.filter(s => s.shift_type === '晚班' || s.shift_type === '夜班');
    const nightPeople = new Set(nightShifts.map(s => s.employee_id)).size;
    const nightPercentage = totalPeople > 0 ? (nightPeople / totalPeople) * 100 : 0;
    
    // 平均周工时
    const avgWeeklyHours = totalPeople > 0 ? totalHours / totalPeople : 0;
    
    return {
      totalPeople,
      fullTimeCount,
      partTimeCount,
      totalHours,
      avgMonthlyHours,
      avgDailyPeople,
      peakPeople,
      valleyPeople,
      coverageRate,
      vacantShifts,
      maxConsecutiveDays,
      nightPeople,
      nightPercentage,
      avgWeeklyHours,
      expectedDailyPeople,
    };
  };

  const stats = calculateStatistics();

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-gradient-to-br from-gray-50 to-blue-50/30">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              <Calendar className="w-8 h-8 text-blue-600" />
              排班管理
            </h1>
            <p className="text-muted-foreground mt-1">查看和管理员工排班</p>
          </div>
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2 border-amber-300 text-amber-700 hover:bg-amber-50"
            onClick={() => setWorkloadChangeDialogOpen(true)}
          >
            <TrendingUp className="h-4 w-4" />
            工作量变更
          </Button>
          
          <Button
            variant="outline"
            className="gap-2 border-purple-300 text-purple-700 hover:bg-purple-50"
            onClick={() => setFlexWorkerDialogOpen(true)}
          >
            <UserPlus className="h-4 w-4" />
            发布灵工订单
          </Button>
          
          {/* 自动排班功能暂时隐藏 */}
          <Dialog open={autoDialogOpen} onOpenChange={setAutoDialogOpen}>
            <DialogTrigger asChild className="hidden">
              <Button variant="outline">
                <Wand2 className="mr-2 h-4 w-4" />
                自动排班
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>自动排班</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAutoSchedule} className="space-y-4">
                <div>
                  <Label htmlFor="start_date">开始日期</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={autoFormData.start_date}
                    onChange={(e) => setAutoFormData({ ...autoFormData, start_date: e.target.value })}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="days">排班天数</Label>
                  <Input
                    id="days"
                    type="number"
                    min={1}
                    max={30}
                    value={autoFormData.days}
                    onChange={(e) => setAutoFormData({ ...autoFormData, days: parseInt(e.target.value) || 7 })}
                    required
                  />
                </div>
                
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setAutoDialogOpen(false)}>
                    取消
                  </Button>
                  <Button type="submit">生成排班</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                添加排班
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>添加排班</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="employee_id">员工</Label>
                  <Select
                    value={formData.employee_id}
                    onValueChange={(value) => setFormData({ ...formData, employee_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择员工" />
                    </SelectTrigger>
                    <SelectContent>
                      {employees.map(emp => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {emp.name} - {emp.position}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="shift_date">日期</Label>
                  <Input
                    id="shift_date"
                    type="date"
                    value={formData.shift_date}
                    onChange={(e) => setFormData({ ...formData, shift_date: e.target.value })}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="position">岗位</Label>
                  <Select
                    value={formData.position}
                    onValueChange={(value) => {
                      // 如果是销售或店助岗位且当前是全天班，更新时间
                      const updatedData = { ...formData, position: value };
                      if ((value === '销售' || value === '店助') && formData.shift_type === '全天') {
                        updatedData.start_time = '14:00';
                        updatedData.end_time = '23:00';
                      } else if ((formData.position === '销售' || formData.position === '店助') && 
                                 (value !== '销售' && value !== '店助') && 
                                 formData.shift_type === '全天') {
                        // 从销售/店助切换到其他岗位，恢复默认全天时间
                        updatedData.start_time = '07:00';
                        updatedData.end_time = '19:00';
                      }
                      setFormData(updatedData);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择岗位" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="前台">前台</SelectItem>
                      <SelectItem value="客房">客房</SelectItem>
                      <SelectItem value="餐饮">餐饮</SelectItem>
                      <SelectItem value="店助">店助 (14:00-23:00)</SelectItem>
                      <SelectItem value="销售">销售 (14:00-23:00)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="shift_type">班次</Label>
                  <Select
                    value={formData.shift_type}
                    onValueChange={(value) => {
                      // 根据班次类型自动设置时间 - 遵循酒店排班规则
                      let start_time = '07:00';
                      let end_time = '19:00';
                      
                      switch (value) {
                        case '早班':
                          start_time = '07:00';
                          end_time = '15:00';
                          break;
                        case '白班':
                          start_time = '07:00';
                          end_time = '19:00';
                          break;
                        case '中班':
                          start_time = '12:00';
                          end_time = '20:00';
                          break;
                        case '晚班':
                          start_time = '14:00';
                          end_time = '22:00';
                          break;
                        case '夜班':
                          start_time = '19:00';
                          end_time = '07:00';
                          break;
                        case '全天':
                          // 根据岗位确定全天班次时间
                          if (formData.position === '销售' || formData.position === '店助') {
                            start_time = '14:00';
                            end_time = '23:00';
                          } else {
                            start_time = '07:00';
                            end_time = '19:00';
                          }
                          break;
                      }
                      
                      setFormData({ ...formData, shift_type: value, start_time, end_time });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择班次" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="早班">早班 (07:00-15:00)</SelectItem>
                      <SelectItem value="白班">白班 (07:00-19:00)</SelectItem>
                      <SelectItem value="中班">中班 (12:00-20:00)</SelectItem>
                      <SelectItem value="晚班">晚班 (14:00-22:00)</SelectItem>
                      <SelectItem value="夜班">夜班 (19:00-07:00)</SelectItem>
                      <SelectItem value="全天">全天 (根据岗位)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start_time">开始时间</Label>
                    <Input
                      id="start_time"
                      type="time"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="end_time">结束时间</Label>
                    <Input
                      id="end_time"
                      type="time"
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      required
                    />
                  </div>
                </div>
                
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    取消
                  </Button>
                  <Button type="submit">添加</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* 统计信息卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 排班总人数 */}
        <Card className="overflow-hidden border-l-4 border-l-blue-500">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="w-4 h-4" />
              排班总人数
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-blue-600">{stats.totalPeople}</span>
                <span className="text-lg text-muted-foreground">人</span>
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">计划总工时</span>
                  <span className="font-semibold">{stats.totalHours.toFixed(1)}小时</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">月均工时/人</span>
                  <span className="font-semibold">{stats.avgMonthlyHours.toFixed(1)}小时</span>
                </div>
                <div className="pt-2 border-t">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-green-600">全职: {stats.fullTimeCount}人</span>
                    <span className="text-orange-600">兼职: {stats.partTimeCount}人</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 日均排班人数 */}
        <Card className="overflow-hidden border-l-4 border-l-green-500">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <UserCheck className="w-4 h-4" />
              日均排班人数
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-green-600">{Math.round(stats.avgDailyPeople)}</span>
                <span className="text-lg text-muted-foreground">人</span>
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">峰值人数</span>
                  <span className="font-semibold text-green-600">{stats.peakPeople}人</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">谷值人数</span>
                  <span className="font-semibold text-orange-600">{stats.valleyPeople}人</span>
                </div>
                <div className="pt-2 border-t">
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-green-400 to-green-600 rounded-full transition-all"
                      style={{ width: `${Math.min(100, (stats.avgDailyPeople / 6.5) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 排班覆盖率 */}
        <Card className="overflow-hidden border-l-4 border-l-purple-500">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              排班覆盖率
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-purple-600">{stats.coverageRate.toFixed(1)}</span>
                <span className="text-lg text-muted-foreground">%</span>
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">空缺班次</span>
                  <span className={`font-semibold ${stats.vacantShifts > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {stats.vacantShifts}个
                  </span>
                </div>
                <div className="pt-2 border-t">
                  <div className="relative h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        stats.coverageRate >= 90 ? 'bg-gradient-to-r from-green-400 to-green-600' :
                        stats.coverageRate >= 70 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' :
                        'bg-gradient-to-r from-red-400 to-red-600'
                      }`}
                      style={{ width: `${Math.min(100, stats.coverageRate)}%` }}
                    />
                  </div>
                  <div className="mt-1 text-xs text-center text-muted-foreground">
                    目标: {stats.expectedDailyPeople}人/天
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 合规性检查 */}
        <Card className="overflow-hidden border-l-4 border-l-amber-500">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              合规性检查
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">最长连续工作</span>
                <span className={`font-semibold ${stats.maxConsecutiveDays <= 6 ? 'text-green-600' : 'text-red-600'}`}>
                  {stats.maxConsecutiveDays > 0 ? `${stats.maxConsecutiveDays}天` : '未排班'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">夜班人力</span>
                <span className="font-semibold">
                  {stats.nightPercentage.toFixed(1)}% ({stats.nightPeople}人)
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">平均周工时</span>
                <span className={`font-semibold ${stats.avgWeeklyHours <= 40 ? 'text-green-600' : 'text-orange-600'}`}>
                  {stats.avgWeeklyHours.toFixed(1)}小时
                </span>
              </div>
              <div className="pt-2 border-t flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${
                  stats.maxConsecutiveDays <= 6 && stats.avgWeeklyHours <= 40 
                    ? 'bg-green-500' 
                    : 'bg-yellow-500'
                }`} />
                <span className="text-xs text-muted-foreground">
                  {stats.maxConsecutiveDays <= 6 && stats.avgWeeklyHours <= 40 
                    ? '符合要求' 
                    : '需要关注'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-xl shadow-sm border border-blue-200">
                <Calendar className="h-5 w-5 text-blue-600" />
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-lg bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    {formatDate(currentWeek)}
                  </span>
                  <span className="text-gray-400">-</span>
                  <span className="font-semibold text-lg bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    {formatDate(weekEnd)}
                  </span>
                </div>
              </div>
              <div className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                {getWeekLabel()}
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePushToManager}
                disabled={isPushingManager || schedules.length === 0}
                className="border-blue-300 text-blue-700 hover:bg-blue-50"
              >
                <Send className="h-4 w-4 mr-1" />
                {isPushingManager ? '推送中...' : '推送店长'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePushToEmployees}
                disabled={isPushingEmployees || schedules.length === 0}
                className="border-green-300 text-green-700 hover:bg-green-50"
              >
                <Users className="h-4 w-4 mr-1" />
                {isPushingEmployees ? '推送中...' : '推送员工'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const prev = new Date(currentWeek);
                  prev.setDate(prev.getDate() - 7);
                  setCurrentWeek(prev);
                }}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentWeek(getWeekStart(new Date()))}
              >
                本周
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const next = new Date(currentWeek);
                  next.setDate(next.getDate() + 7);
                  setCurrentWeek(next);
                }}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((day, index) => {
              const daySchedules = getSchedulesForDay(day);
              const isToday = formatDate(day) === formatDate(new Date());

              return (
                <div
                  key={index}
                  className={`min-h-[200px] border rounded-lg p-3 ${
                    isToday ? 'bg-blue-50 border-blue-300' : 'bg-white'
                  }`}
                >
                  <div className="text-center mb-3">
                    <div className={`text-sm font-medium ${isToday ? 'text-blue-600' : 'text-muted-foreground'}`}>
                      {['周日', '周一', '周二', '周三', '周四', '周五', '周六'][day.getDay()]}
                    </div>
                    <div className={`text-2xl font-bold ${isToday ? 'text-blue-600' : ''}`}>
                      {day.getDate()}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {daySchedules.map(schedule => (
                      <div
                        key={schedule.id}
                        className={`relative p-2.5 rounded-md border shadow-sm ${getPositionColor(schedule.position)}`}
                      >
                        {/* 删除按钮 - 右上角 */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute top-1 right-1 h-6 w-6 p-0 hover:bg-red-100 z-10"
                          onClick={() => setDeleteId(schedule.id)}
                        >
                          <Trash2 className="h-3 w-3 text-red-600" />
                        </Button>

                        <div className="flex flex-col gap-2 pr-8">
                          {/* 第一行：名字 + 职位 */}
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-sm text-gray-900 whitespace-nowrap flex-shrink-0">
                              {schedule.employee?.name || '未知'}
                            </span>
                            <Badge
                              variant="outline"
                              className="text-xs px-1.5 py-0 bg-white/90 border-gray-300 whitespace-nowrap flex-shrink-0"
                            >
                              {schedule.position}
                            </Badge>
                          </div>
                          
                          {/* 第二行：班次标签 */}
                          <div className="flex justify-center">
                            <Badge
                              variant="outline"
                              className={`text-xs px-2 py-0.5 whitespace-nowrap ${getShiftColor(schedule.shift_type)}`}
                            >
                              {schedule.shift_type}
                            </Badge>
                          </div>
                          
                          {/* 第三行：时间 */}
                          <div className="text-xs text-gray-600 font-medium whitespace-nowrap">
                            {schedule.start_time} - {schedule.end_time}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条排班记录吗?此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 灵工发布订单对话框 */}
      <Dialog open={flexWorkerDialogOpen} onOpenChange={setFlexWorkerDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <UserPlus className="w-6 h-6 text-purple-600" />
              发布灵工订单
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* 订单信息展示 */}
            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-lg p-4">
              <h3 className="font-semibold text-purple-900 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" />
                订单详情
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <Label className="text-gray-600">需求岗位</Label>
                  <p className="font-semibold text-gray-900">前台/客房/餐饮</p>
                </div>
                <div>
                  <Label className="text-gray-600">需求人数</Label>
                  <p className="font-semibold text-gray-900">1-3 人</p>
                </div>
                <div>
                  <Label className="text-gray-600">工作日期</Label>
                  <p className="font-semibold text-gray-900">{formatDate(new Date())}</p>
                </div>
                <div>
                  <Label className="text-gray-600">工作时段</Label>
                  <p className="font-semibold text-gray-900">08:00 - 20:00</p>
                </div>
                <div>
                  <Label className="text-gray-600">时薪标准</Label>
                  <p className="font-semibold text-green-600">¥20/小时</p>
                </div>
                <div>
                  <Label className="text-gray-600">预计费用</Label>
                  <p className="font-semibold text-green-600">¥240/天</p>
                </div>
              </div>
            </div>

            {/* 订单要求 */}
            <div className="space-y-2">
              <Label>岗位要求</Label>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm text-gray-700">
                <ul className="space-y-1 list-disc list-inside">
                  <li>具有酒店行业相关工作经验</li>
                  <li>熟悉前台接待、客房服务或餐饮服务流程</li>
                  <li>具备良好的服务意识和沟通能力</li>
                  <li>能够独立完成岗位工作任务</li>
                </ul>
              </div>
            </div>

            {/* 平台信息 */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="font-semibold text-blue-900 mb-1">发布说明</h4>
                  <p className="text-sm text-blue-800 mb-2">
                    订单将发布至灵工平台，预计1-2小时内会有灵工响应。您可以在"灵工管理"中查看应聘详情并进行筛选。
                  </p>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-gray-600">平台在线灵工: 128人</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-gray-600">附近可用: 23人</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex justify-end gap-2 pt-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setFlexWorkerDialogOpen(false)}
              >
                取消
              </Button>
              <Button 
                onClick={handlePublishFlexWorker}
                className="gap-2 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700"
              >
                <Send className="w-4 h-4" />
                确认发布订单
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 工作量变更对话框 */}
      <Dialog open={workloadChangeDialogOpen} onOpenChange={setWorkloadChangeDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <TrendingUp className="w-6 h-6 text-amber-600" />
              工作量变更提醒
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* 变更提示 */}
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-amber-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h3 className="font-semibold text-amber-900 mb-2">检测到工作量变化</h3>
                  <p className="text-sm text-amber-800 mb-3">
                    系统检测到近期客流量有明显变化，当前排班方案可能无法满足实际需求，建议您及时调整。
                  </p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-white/50 rounded-lg p-2">
                      <div className="text-gray-600 mb-1">当前预计日客流</div>
                      <div className="text-xl font-bold text-amber-600">120人</div>
                      <div className="text-xs text-green-600">↑ 较昨日+35%</div>
                    </div>
                    <div className="bg-white/50 rounded-lg p-2">
                      <div className="text-gray-600 mb-1">当前排班人数</div>
                      <div className="text-xl font-bold text-amber-600">{schedules.length}班次</div>
                      <div className="text-xs text-red-600">可能不足</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* AI 建议 */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Wand2 className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="font-semibold text-blue-900 mb-2">AI 智能建议</h4>
                  <div className="space-y-2 text-sm text-blue-800">
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <p>建议在高峰时段 (11:30-14:00, 17:30-21:00) 增加 2-3 名员工</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <p>推荐使用灵工补充人力，可节省约15%的人力成本</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <p>预计需要增加约 24 小时工时，费用约 ¥480-600</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 解决方案选项 */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">请选择解决方案:</Label>
              
              <button
                onClick={handleReschedule}
                className="w-full bg-white border-2 border-blue-300 hover:border-blue-400 hover:bg-blue-50 rounded-lg p-4 text-left transition-all group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                      <RefreshCcw className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">重新排班</h4>
                      <p className="text-sm text-gray-600">使用现有员工重新生成排班方案</p>
                    </div>
                  </div>
                  <div className="text-sm text-blue-600">推荐 →</div>
                </div>
              </button>

              <button
                onClick={handleAddFlexWorker}
                className="w-full bg-white border-2 border-purple-300 hover:border-purple-400 hover:bg-purple-50 rounded-lg p-4 text-left transition-all group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                      <UserPlus className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">增加灵工</h4>
                      <p className="text-sm text-gray-600">发布灵工订单，快速补充人力</p>
                    </div>
                  </div>
                  <div className="text-sm text-purple-600">成本优 →</div>
                </div>
              </button>
            </div>

            {/* 关闭按钮 */}
            <div className="flex justify-end pt-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setWorkloadChangeDialogOpen(false)}
              >
                稍后处理
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 员工请假提醒对话框 */}
      <AlertDialog open={leaveAlertDialogOpen} onOpenChange={(open) => {
        if (!open) {
          closeLeaveDialog();
        }
      }}>
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-2 relative">
              {/* 关闭按钮 */}
              <button
                onClick={closeLeaveDialog}
                className="absolute -top-2 -right-2 p-2 hover:bg-gray-100 rounded-full transition-colors"
                title="关闭"
              >
                <X className="w-5 h-5 text-gray-500 hover:text-gray-700" />
              </button>

              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <div className="flex-1">
                <AlertDialogTitle className="text-xl">员工请假提醒</AlertDialogTitle>
                <p className="text-sm text-gray-500 mt-1">需要您及时处理排班调整</p>
              </div>
              {/* 播报状态指示 */}
              {isLeaveSpeaking && (
                <div className="flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-full">
                  <Volume2 className="w-4 h-4 text-blue-600 animate-pulse" />
                  <span className="text-xs font-medium text-blue-600">播报中...</span>
                </div>
              )}
            </div>
          </AlertDialogHeader>

          {currentLeaveAlert && (
            <div className="space-y-4">
              {/* 请假信息 */}
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">员工姓名：</span>
                    <span className="font-semibold text-gray-900">{currentLeaveAlert.employeeName}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">请假日期：</span>
                    <span className="font-semibold text-gray-900">{currentLeaveAlert.leaveDate}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">请假类型：</span>
                    <span className="font-semibold text-gray-900">
                      {currentLeaveAlert.leaveType === 'sick' ? '病假' : 
                       currentLeaveAlert.leaveType === 'personal' ? '事假' : '年假'}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-600">请假原因：</span>
                    <p className="font-medium text-gray-900 mt-1">{currentLeaveAlert.reason}</p>
                  </div>
                </div>
              </div>

              {/* 受影响的排班 */}
              {currentLeaveAlert.scheduleId && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <div className="flex items-start gap-2 mb-2">
                    <AlertCircle className="w-5 h-5 text-orange-600 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-gray-900">受影响的排班</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        该员工在 {currentLeaveAlert.leaveDate} 有已安排的班次，需要调整
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* AI建议 */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Wand2 className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 mb-2">AI 智能建议</h4>
                    <div className="space-y-2 text-sm text-gray-700">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <p>建议立即取消该员工的排班，避免人员冲突</p>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <p>可使用自动排班功能重新安排其他员工替班</p>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <p>如人手紧张，可考虑临时调用灵工补充人力</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <AlertDialogFooter className="flex items-center justify-between gap-2 sm:gap-2">
            {/* 左侧：语音控制 */}
            <div className="flex items-center gap-2">
              {speechService.isSupported() && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleLeaveSpeak}
                  className="gap-2 border-2 hover:scale-105 transition-transform shadow-sm"
                >
                  {isLeaveSpeaking ? (
                    <>
                      <VolumeX className="w-4 h-4" />
                      停止播报
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4" />
                      语音播报
                    </>
                  )}
                </Button>
              )}
            </div>

            {/* 右侧：操作按钮 */}
            <div className="flex gap-2">
              <AlertDialogCancel onClick={closeLeaveDialog}>
                稍后处理
              </AlertDialogCancel>
              {currentLeaveAlert?.scheduleId && (
                <Button
                  variant="outline"
                  onClick={handleCancelSchedule}
                  className="border-red-300 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  取消排班
                </Button>
              )}
              <AlertDialogAction 
                onClick={handleLeaveReschedule}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <RefreshCcw className="w-4 h-4 mr-1" />
                重新排班
              </AlertDialogAction>
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>
    </div>
  );
}

// 工具函数
function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day;
  return new Date(d.setDate(diff));
}

