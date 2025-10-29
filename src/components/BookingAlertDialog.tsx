import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle, 
  Calendar, 
  Users, 
  TrendingUp,
  Volume2,
  VolumeX,
  X,
  CheckCircle2,
  UserPlus
} from 'lucide-react';
import { scheduleStorage, employeeStorage } from '@/services/storage';
import { speechService } from '@/services/speech';
import type { BookingAlert } from '@/types';

interface BookingAlertDialogProps {
  open: boolean;
  onClose: () => void;
  alert: BookingAlert | null;
}

export default function BookingAlertDialog({ open, onClose, alert }: BookingAlertDialogProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [riskAnalysis, setRiskAnalysis] = useState<{
    hasRisk: boolean;
    risks: string[];
    suggestions: string[];
    currentStaffCount: number;
    requiredStaffCount: number;
  }>({
    hasRisk: false,
    risks: [],
    suggestions: [],
    currentStaffCount: 0,
    requiredStaffCount: 0,
  });

  // 生成提醒文本 - 将riskAnalysis作为参数传入，避免依赖循环
  const generateAlertText = useCallback((analysis: typeof riskAnalysis): string => {
    if (!alert) return '';

    const date = new Date(alert.date);
    const dateStr = `${date.getMonth() + 1}月${date.getDate()}日`;
    
    let text = `紧急提醒！检测到${dateStr}有新的`;
    
    if (alert.bookingType === 'team') {
      text += `团队预定，预计${alert.guestCount}人`;
    } else if (alert.bookingType === 'vip') {
      text += `VIP客户预定`;
    } else {
      text += `活动预定`;
    }

    text += `。`;

    if (analysis.hasRisk) {
      text += `当前排班可能存在风险，`;
      if (analysis.currentStaffCount === 0) {
        text += `该日期尚未安排排班，`;
      } else {
        text += `当前排班${analysis.currentStaffCount}人，预计需要${analysis.requiredStaffCount}人，`;
      }
      text += `建议尽快调整排班或引入灵活用工。`;
    } else {
      text += `当前排班基本满足需求，但建议关注实际情况。`;
    }

    return text;
  }, [alert]);

  // 自动语音播报 - 使用ref来避免依赖循环
  const handleAutoSpeak = useCallback(async (analysis: typeof riskAnalysis) => {
    if (!alert || !speechService.isSupported()) return;

    const alertText = generateAlertText(analysis);
    // 清理文本，移除emoji和特殊字符
    const cleanText = alertText
      // eslint-disable-next-line no-misleading-character-class
      .replace(/[⚠️📢😊✨📅📆💪🎯🌟🚀💼👥•]/gu, '') // 移除emoji
      .replace(/\s+/g, ' ')                           // 规范化空白字符
      .trim();                                        // 去除首尾空白
    
    if (!cleanText) return;
    
    setIsSpeaking(true);
    
    try {
      // 提醒类语音：语速稍快 + 音调更高 = 更有紧迫感和亲和力
      await speechService.speak(cleanText, { 
        rate: 1.12,    // 提醒语速稍快
        pitch: 1.22,   // 音调更高，更有提醒感
        volume: 0.98   // 音量稍高
      });
      setIsSpeaking(false);
    } catch (error) {
      console.error('语音播报失败:', error);
      setIsSpeaking(false);
    }
  }, [alert, generateAlertText]);

  // 只在open和alert变化时执行一次
  useEffect(() => {
    if (!open || !alert) {
      // 关闭时停止语音播报
      speechService.stop();
      setIsSpeaking(false);
      return;
    }

    // 分析风险
    const schedules = scheduleStorage.getAll();
    const employees = employeeStorage.getAll();
    
    const dateSchedules = schedules.filter(s => s.shift_date === alert.date);
    const currentStaffCount = dateSchedules.length;
    
    let requiredStaffCount = 0;
    if (alert.bookingType === 'team') {
      requiredStaffCount = Math.ceil(alert.guestCount / 10) * 3;
    } else if (alert.bookingType === 'vip') {
      requiredStaffCount = 5;
    } else {
      requiredStaffCount = 6;
    }

    const risks: string[] = [];
    const suggestions: string[] = [];

    if (currentStaffCount < requiredStaffCount) {
      risks.push(`人员不足：当前排班${currentStaffCount}人，预计需要${requiredStaffCount}人`);
      suggestions.push('建议调整排班或引入灵活用工');
    }

    if (currentStaffCount === 0) {
      risks.push('该日期尚未安排任何排班');
      suggestions.push('请立即安排排班');
    }

    const positions = new Set(dateSchedules.map(s => s.position));
    const requiredPositions = ['前台', '销售', '店助'];
    requiredPositions.forEach(pos => {
      if (!positions.has(pos)) {
        risks.push(`缺少${pos}岗位人员`);
      }
    });

    if (risks.length === 0) {
      risks.push('排班配置基本合理，但建议关注实际接待情况');
    }

    if (employees.length > currentStaffCount) {
      const availableEmployees = employees.filter(e => 
        e.status === 'active' && 
        !dateSchedules.some(s => s.employee_id === e.id)
      );
      if (availableEmployees.length > 0) {
        suggestions.push(`有${availableEmployees.length}名员工可以调配`);
      }
    }

    suggestions.push('可以使用华小班快速生成优化排班方案');

    const analysis = {
      hasRisk: currentStaffCount < requiredStaffCount || currentStaffCount === 0,
      risks,
      suggestions,
      currentStaffCount,
      requiredStaffCount,
    };

    setRiskAnalysis(analysis);

    // 自动播报
    const timer = setTimeout(() => {
      handleAutoSpeak(analysis);
    }, 500);

    // 清理函数
    return () => {
      clearTimeout(timer);
      speechService.stop();
      setIsSpeaking(false);
    };
  }, [open, alert, handleAutoSpeak]);

  // 手动切换播报
  const toggleSpeak = async () => {
    if (isSpeaking) {
      speechService.stop();
      setIsSpeaking(false);
    } else {
      await handleAutoSpeak(riskAnalysis);
    }
  };

  // 处理操作
  const handleAction = (action: 'adjust' | 'flexible' | 'ignore') => {
    if (action === 'adjust') {
      // 跳转到排班管理页面
      window.location.href = '/schedules';
    } else if (action === 'flexible') {
      // 可以跳转到灵活用工页面或打开对话框
      window.alert('灵活用工功能正在开发中...'); // 使用window.alert避免名称冲突
    }
    onClose();
  };

  if (!open || !alert) return null;

  const date = new Date(alert.date);
  const dateStr = date.toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });

  return (
      <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <Card className="w-full max-w-2xl max-h-[90vh] overflow-hidden bg-white rounded-3xl shadow-2xl border-2 border-gray-100 animate-in zoom-in slide-in-from-bottom-4 duration-300 flex flex-col">
          {/* 头部 - 警告风格 */}
          <div className={`relative px-6 py-8 text-white flex-shrink-0 ${
            riskAnalysis.hasRisk 
              ? 'bg-gradient-to-br from-orange-500 via-red-500 to-pink-600' 
              : 'bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600'
          }`}>
            {/* 背景装饰 */}
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iZ3JpZCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNIDQwIDAgTCAwIDAgMCA0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLW9wYWNpdHk9IjAuMSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-30"></div>
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 mb-4 relative z-10">
              <div className={`relative w-20 h-20 rounded-2xl flex items-center justify-center shadow-2xl ${
                riskAnalysis.hasRisk ? 'bg-white/20 animate-pulse' : 'bg-white/20'
              }`}>
                <AlertTriangle className="w-10 h-10" />
                {riskAnalysis.hasRisk && (
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 rounded-full animate-ping"></div>
                )}
              </div>
              <div>
                <h2 className="text-3xl font-bold mb-2 tracking-tight">
                  {riskAnalysis.hasRisk ? '⚠️ 排班风险提醒' : '📢 预定变更通知'}
                </h2>
                <p className="text-white/90 text-lg">{dateStr}</p>
              </div>
            </div>

            {/* 预定信息 */}
            <div className="relative z-10 bg-white/15 backdrop-blur-md rounded-2xl p-5 border-2 border-white/30 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm text-white/90 mb-2 font-medium">预定类型</p>
                  <div className="flex items-center gap-3">
                    <Badge className="bg-white text-blue-600 font-bold text-base px-4 py-1.5 shadow-lg">
                      {alert.bookingType === 'team' ? '🏢 团队预定' : 
                       alert.bookingType === 'vip' ? '👑 VIP客户' : '🎉 活动预定'}
                    </Badge>
                    {alert.guestCount > 0 && (
                      <div className="flex items-center gap-1.5 bg-white/20 px-3 py-1.5 rounded-lg">
                        <Users className="w-4 h-4" />
                        <span className="text-white font-bold text-base">
                          {alert.guestCount} 人
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                {isSpeaking && (
                  <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full">
                    <Volume2 className="w-5 h-5 animate-pulse" />
                    <span className="text-sm font-medium">播报中...</span>
                  </div>
                )}
              </div>
              {alert.description && (
                <div className="mt-4 pt-4 border-t border-white/20">
                  <p className="text-white/95 text-base leading-relaxed">{alert.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* 内容区域 */}
          <div className="p-6 overflow-y-auto flex-1 bg-gradient-to-br from-gray-50 to-blue-50">
            {/* 风险分析 */}
            <div className="mb-6">
              <h3 className="font-bold text-lg text-gray-900 mb-4 flex items-center gap-2">
                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-orange-600" />
                </div>
                风险分析
              </h3>
              <div className="space-y-3">
                {riskAnalysis.risks.map((risk, index) => (
                  <div 
                    key={index}
                    className={`group flex items-start gap-3 p-4 rounded-xl transition-all hover:scale-[1.02] hover:shadow-md ${
                      riskAnalysis.hasRisk 
                        ? 'bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-200 shadow-sm' 
                        : 'bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 shadow-sm'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                      riskAnalysis.hasRisk ? 'bg-red-100' : 'bg-blue-100'
                    }`}>
                      <AlertTriangle className={`w-4 h-4 ${
                        riskAnalysis.hasRisk ? 'text-red-600' : 'text-blue-600'
                      }`} />
                    </div>
                    <span className={`text-base font-medium leading-relaxed ${
                      riskAnalysis.hasRisk ? 'text-red-800' : 'text-blue-800'
                    }`}>
                      {risk}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 统计对比 */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <Card className="bg-gradient-to-br from-white to-blue-50 border-2 border-blue-100 p-5 shadow-md hover:shadow-lg transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
                    <Users className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 font-medium mb-1">当前排班</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {riskAnalysis.currentStaffCount} <span className="text-lg">人</span>
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="bg-gradient-to-br from-white to-orange-50 border-2 border-orange-100 p-5 shadow-md hover:shadow-lg transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg">
                    <TrendingUp className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 font-medium mb-1">预计需要</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {riskAnalysis.requiredStaffCount} <span className="text-lg">人</span>
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* 建议方案 */}
            <div>
              <h3 className="font-bold text-lg text-gray-900 mb-4 flex items-center gap-2">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                </div>
                建议方案
              </h3>
              <div className="space-y-3">
                {riskAnalysis.suggestions.map((suggestion, index) => (
                  <div 
                    key={index}
                    className="group flex items-start gap-3 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl shadow-sm hover:scale-[1.02] hover:shadow-md transition-all"
                  >
                    <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    </div>
                    <span className="text-base font-medium text-green-800 leading-relaxed">{suggestion}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 底部操作栏 */}
          <div className="px-6 py-5 bg-gradient-to-r from-gray-50 to-blue-50 border-t-2 border-gray-200 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              {speechService.isSupported() && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleSpeak}
                  className="gap-2 border-2 hover:scale-105 transition-transform shadow-sm"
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
              )}
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => handleAction('ignore')}
                className="border-2 hover:scale-105 transition-transform shadow-sm"
              >
                稍后处理
              </Button>

              <Button
                variant="outline"
                onClick={() => handleAction('flexible')}
                className="gap-2 border-2 border-purple-300 text-purple-600 hover:bg-purple-50 hover:scale-105 transition-transform shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                灵活用工
              </Button>

              <Button
                onClick={() => handleAction('adjust')}
                className="gap-2 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 hover:scale-105 transition-transform shadow-md"
              >
                <Calendar className="w-4 h-4" />
                调整排班
              </Button>
            </div>
          </div>
        </Card>
      </div>
  );
}

