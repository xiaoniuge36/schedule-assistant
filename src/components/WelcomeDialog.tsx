import { useEffect, useState, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Sparkles, Calendar, Users, Volume2, VolumeX, X } from 'lucide-react';
import { scheduleStorage, employeeStorage } from '@/services/storage';
import { speechService } from '@/services/speech';
import type { Schedule, Employee } from '@/types';

interface WelcomeDialogProps {
  open: boolean;
  onClose: () => void;
}

function WelcomeDialog({ open, onClose }: WelcomeDialogProps) {
  const navigate = useNavigate();
  const [scheduleReport, setScheduleReport] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [todaySchedules, setTodaySchedules] = useState<Schedule[]>([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState<Schedule[]>([]);

  // 生成排班播报
  const generateScheduleReport = useCallback(() => {
    // 按岗位分组
    const groupByPosition = (schedules: Schedule[], employeeMap: Map<string, Employee>) => {
      const result: Record<string, string[]> = {};
      schedules.forEach(schedule => {
        const employee = employeeMap.get(schedule.employee_id);
        if (!employee) return;
        
        if (!result[schedule.position]) {
          result[schedule.position] = [];
        }
        result[schedule.position].push(employee.name);
      });
      return result;
    };

    // 格式化日期
    const formatDate = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    // 格式化中文日期
    const formatDateChinese = (date: Date): string => {
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      const weekday = weekdays[date.getDay()];
      return `${month}月${day}日（${weekday}）`;
    };

    const today = new Date();
    const todayStr = formatDate(today);
    
    // 获取未来7天的日期
    const next7Days: string[] = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      next7Days.push(formatDate(date));
    }

    // 获取排班数据
    const allSchedules = scheduleStorage.getAll();
    const employees = employeeStorage.getAll();
    const employeeMap = new Map(employees.map(e => [e.id, e]));

    // 今日排班
    const todaySchedule = allSchedules.filter(s => s.shift_date === todayStr);
    setTodaySchedules(todaySchedule);

    // 未来7天排班
    const upcoming = allSchedules.filter(s => 
      next7Days.includes(s.shift_date) && s.shift_date !== todayStr
    );
    setUpcomingSchedules(upcoming);

    // 生成播报文本
    const currentHour = today.getHours();
    let greeting = '';
    if (currentHour >= 5 && currentHour < 9) {
      greeting = '早上好';
    } else if (currentHour >= 9 && currentHour < 12) {
      greeting = '上午好';
    } else if (currentHour >= 12 && currentHour < 14) {
      greeting = '中午好';
    } else if (currentHour >= 14 && currentHour < 18) {
      greeting = '下午好';
    } else {
      greeting = '晚上好';
    }

    let report = `${greeting}！我是华小班，很高兴为您服务！😊\n\n`;
    report += `✨ 让我为您播报今日及未来一周的排班情况：\n\n`;

    // 今日排班
    if (todaySchedule.length > 0) {
      report += `📅 【今日排班】${formatDateChinese(today)}\n`;
      const byPosition = groupByPosition(todaySchedule, employeeMap);
      Object.keys(byPosition).forEach(position => {
        const employees = byPosition[position];
        report += `  • ${position}：${employees.join('、')} （共${employees.length}人）\n`;
      });
      report += `  共计：${todaySchedule.length}个班次\n\n`;
    } else {
      report += `📅 【今日排班】今天暂无排班安排\n\n`;
    }

    // 未来7天概况
    if (upcoming.length > 0) {
      report += `📆 【未来7天概况】\n`;
      const schedulesByDate = new Map<string, Schedule[]>();
      upcoming.forEach(s => {
        const list = schedulesByDate.get(s.shift_date) || [];
        list.push(s);
        schedulesByDate.set(s.shift_date, list);
      });

      let dayCount = 0;
      next7Days.forEach(dateStr => {
        if (dateStr === todayStr) return;
        const daySchedules = schedulesByDate.get(dateStr) || [];
        if (daySchedules.length > 0) {
          dayCount++;
          if (dayCount <= 3) { // 只显示前3天详情
            const date = new Date(dateStr);
            report += `  ${formatDateChinese(date)}：${daySchedules.length}个班次`;
            const positions = [...new Set(daySchedules.map(s => s.position))];
            if (positions.length <= 3) {
              report += `（${positions.join('、')}）`;
            }
            report += `\n`;
          }
        }
      });
      
      if (dayCount > 3) {
        report += `  ... 及后续${dayCount - 3}天的排班\n`;
      }
      
      report += `  总计：${upcoming.length}个班次\n\n`;
    } else {
      report += `📆 【未来7天】暂无排班安排\n\n`;
    }

    // 情绪价值语言
    const encouragements = [
      '💪 让我们一起高效完成今天的工作！',
      '🎯 合理的排班是成功的第一步！',
      '🌟 有我在，排班管理so easy！',
      '✨ 智能排班，让管理更轻松！',
      '🚀 用AI的力量，提升团队效率！',
    ];
    const randomEncouragement = encouragements[Math.floor(Math.random() * encouragements.length)];
    report += randomEncouragement;

    setScheduleReport(report);

    // 自动开始语音播报（可选）
    // handleSpeak(report);
  }, []); // 无外部依赖

  // 自动语音播报
  const handleAutoSpeak = useCallback(async () => {
    if (!speechService.isSupported() || !scheduleReport) return;

    setIsSpeaking(true);
    try {
      // 🎀 使用可爱的语音参数（文本预处理已在 speechService 中统一处理）
      await speechService.speak(scheduleReport, { 
        rate: 1.12,    // 稍快语速，更活泼自然
        pitch: 1.25,   // 较高音调，更可爱甜美
        volume: 0.98   // 音量稍大，更清晰
      });
      setIsSpeaking(false);
    } catch (error) {
      console.error('语音播报失败:', error);
      setIsSpeaking(false);
    }
  }, [scheduleReport]);

  useEffect(() => {
    let autoSpeakTimer: NodeJS.Timeout | null = null;
    
    if (open) {
      generateScheduleReport();
      // 延迟500ms后自动开始语音播报
      autoSpeakTimer = setTimeout(() => {
        handleAutoSpeak();
      }, 500);
    } else {
      // 关闭对话框时，立即停止语音
      console.log('🔴 对话框关闭，停止语音播报');
      speechService.stop();
      setIsSpeaking(false);
    }

    // 清理函数：组件卸载或 open 状态变化时执行
    return () => {
      if (autoSpeakTimer) {
        clearTimeout(autoSpeakTimer);
      }
      // 确保停止语音播报
      speechService.stop();
      setIsSpeaking(false);
      console.log('🧹 清理语音播报');
    };
  }, [open, generateScheduleReport, handleAutoSpeak]);

  // 语音播报
  const handleSpeak = async () => {
    if (!speechService.isSupported()) {
      alert('您的浏览器不支持语音播报功能');
      return;
    }

    if (isSpeaking) {
      speechService.stop();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      try {
        // 🎀 使用可爱的语音参数（文本预处理已在 speechService 中统一处理）
        await speechService.speak(scheduleReport, { 
          rate: 1.12,    // 稍快语速，更活泼自然
          pitch: 1.25,   // 较高音调，更可爱甜美
          volume: 0.98   // 音量稍大，更清晰
        });
        setIsSpeaking(false);
      } catch (error) {
        console.error('语音播报失败:', error);
        alert('语音播报失败，请重试');
        setIsSpeaking(false);
      }
    }
  };

  // 关闭对话框的统一处理函数 - 使用useCallback优化
  const handleClose = useCallback(() => {
    console.log('❌ 关闭对话框，停止语音播报');
    speechService.stop();
    setIsSpeaking(false);
    onClose();
  }, [onClose]);

  // 点击卡片跳转到排班页面
  const handleGoToSchedules = useCallback(() => {
    console.log('📅 跳转到排班页面，停止语音播报');
    speechService.stop();
    setIsSpeaking(false);
    onClose();
    navigate('/schedules');
  }, [navigate, onClose]);

  if (!open) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      style={{ willChange: 'opacity' }}
      onClick={(e) => {
        // 点击遮罩层关闭
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
        <Card className="w-full max-w-3xl max-h-[90vh] overflow-hidden bg-white rounded-2xl shadow-2xl animate-in fade-in zoom-in duration-300 flex flex-col" style={{ willChange: 'transform, opacity' }}>
          {/* 头部 */}
          <div className="relative bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 px-6 py-8 text-white flex-shrink-0">
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* AI助手形象 */}
            <div className="flex items-center justify-center mb-4">
              <div className="relative inline-block">
                <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-2xl animate-float">
                  {/* 小人脸部 */}
                  <div className="absolute inset-3 bg-white rounded-full flex flex-col items-center justify-center">
                    {/* 眼睛 */}
                    <div className="flex gap-3 mb-2">
                      <div className="w-3 h-3 bg-blue-600 rounded-full animate-blink"></div>
                      <div className="w-3 h-3 bg-blue-600 rounded-full animate-blink"></div>
                    </div>
                    {/* 微笑 - 与浮动图标保持一致 */}
                    <div className="w-8 h-4 border-b-2 border-blue-600 rounded-b-full"></div>
                  </div>
                  {/* 光晕效果 */}
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-blue-400 to-purple-600 opacity-30 blur-2xl animate-pulse"></div>
                  {/* 装饰星星 */}
                  <Sparkles className="absolute -top-2 -right-2 w-6 h-6 text-yellow-400 animate-spin-slow" />
                  <Sparkles className="absolute -bottom-2 -left-2 w-5 h-5 text-purple-400 animate-spin-slow" style={{ animationDelay: '1s' }} />
                </div>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-center mb-2">
              华小班为您播报
            </h2>
            <p className="text-center text-blue-100">
              {new Date().toLocaleDateString('zh-CN', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                weekday: 'long'
              })}
            </p>
          </div>

          {/* 内容区域 */}
          <div className="p-6 overflow-y-auto flex-1">
            {/* 播报内容 */}
            <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6 mb-4 border border-blue-200">
              <div className="whitespace-pre-wrap text-gray-800 leading-relaxed">
                {scheduleReport}
              </div>
            </div>

            {/* 统计卡片 - 可点击跳转 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <Card 
                className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 p-4 cursor-pointer hover:shadow-lg hover:scale-105 transition-all duration-200 group"
                onClick={handleGoToSchedules}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center group-hover:bg-blue-600 transition-colors">
                    <Calendar className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">今日班次</p>
                    <p className="text-2xl font-bold text-blue-600">{todaySchedules.length}</p>
                  </div>
                  <div className="text-xs text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    点击查看 →
                  </div>
                </div>
              </Card>

              <Card 
                className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 p-4 cursor-pointer hover:shadow-lg hover:scale-105 transition-all duration-200 group"
                onClick={handleGoToSchedules}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center group-hover:bg-purple-600 transition-colors">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">未来7天班次</p>
                    <p className="text-2xl font-bold text-purple-600">{upcomingSchedules.length}</p>
                  </div>
                  <div className="text-xs text-purple-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    点击查看 →
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* 底部操作栏 */}
          <div className="px-6 py-4 bg-gray-50 border-t flex items-center justify-between flex-shrink-0">
            <div className="text-sm text-gray-600">
              {speechService.isSupported() ? (
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  语音播报可用
                </span>
              ) : (
                <span className="text-orange-600">您的浏览器不支持语音播报</span>
              )}
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={handleSpeak}
                disabled={!speechService.isSupported()}
                className="gap-2"
              >
                {isSpeaking ? (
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

              <Button
                onClick={onClose}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
              >
                知道了
              </Button>
            </div>
          </div>
        </Card>
      </div>
  );
}

// 使用memo包装以减少不必要的重渲染
export default memo(WelcomeDialog);
