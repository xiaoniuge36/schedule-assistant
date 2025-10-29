/*
 * @Author:  fengyingxiang@hworld.com
 * @Date: 2025-10-21 09:33:20
 * @LastEditors:  fengyingxiang@hworld.com
 * @LastEditTime: 2025-10-21 20:51:22
 * @FilePath: \智能排班智能体20251021\智能排班智能体20251020\智能排班智能体\智能排班智能体\schedule-assistant\src\pages\ConfigParams.tsx
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Sliders, 
  Save, 
  RefreshCw,
  Store,
  Users,
  Clock,
  DollarSign,
  Calendar,
  TrendingUp,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { sendConfigToAI } from '@/services/dashscope';
import { sessionStorage } from '@/services/storage';

interface StoreConfig {
  storeName: string;
  storeType: string;
  businessHours: {
    start: string;
    end: string;
  };
  peakHours: {
    breakfast: { start: string; end: string };
    lunch: { start: string; end: string };
    dinner: { start: string; end: string };
  };
  staffing: {
    minStaff: number;
    maxStaff: number;
    peakExtraStaff: number;
  };
  costs: {
    fullTimeHourlyRate: number;
    partTimeHourlyRate: number;
    overtimeRate: number;
  };
  workload: {
    customerPerStaff: number;
    avgServiceTime: number;
    expectedDailyCustomers: number;
  };
}

const DEFAULT_CONFIG: StoreConfig = {
  storeName: '华住20周年智慧试点店',
  storeType: '加盟店',
  businessHours: {
    start: '07:00',
    end: '23:00',
  },
  peakHours: {
    breakfast: { start: '07:00', end: '10:00' },
    lunch: { start: '11:30', end: '14:00' },
    dinner: { start: '17:30', end: '21:00' },
  },
  staffing: {
    minStaff: 3,
    maxStaff: 15,
    peakExtraStaff: 3,
  },
  costs: {
    fullTimeHourlyRate: 25,
    partTimeHourlyRate: 20,
    overtimeRate: 37.5,
  },
  workload: {
    customerPerStaff: 10,
    avgServiceTime: 30,
    expectedDailyCustomers: 80,
  },
};

export default function ConfigParams() {
  const navigate = useNavigate();
  const [config, setConfig] = useState<StoreConfig>(DEFAULT_CONFIG);
  const [hasChanges, setHasChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const savedConfig = localStorage.getItem('store_config');
    if (savedConfig) {
      try {
        setConfig(JSON.parse(savedConfig));
      } catch (error) {
        console.error('加载配置失败:', error);
      }
    }
  }, []);

  const handleSave = async () => {
    try {
      setIsSaving(true);
      
      // 1. 保存配置到本地存储
      localStorage.setItem('store_config', JSON.stringify(config));
      
      // 2. 获取当前会话ID
      const currentSessionId = sessionStorage.get();
      
      // 3. 调用AI接口，传递配置参数
      try {
        const response = await sendConfigToAI(config, currentSessionId || undefined);
        
        // 4. 更新会话ID（如果有新的）
        if (response.output?.session_id) {
          sessionStorage.set(response.output.session_id);
        }
        
        setHasChanges(false);
        toast.success('配置保存成功，已通知AI助手！');
        
        // 触发全局事件通知其他组件配置已更新
        window.dispatchEvent(new Event('configUpdated'));
        
        // 5. 成功后跳转回AI对话页面
        setTimeout(() => {
          navigate('/');
        }, 500);
        
      } catch (apiError: any) {
        console.error('调用AI接口失败:', apiError);
        // 即使AI接口失败，配置也已保存
        toast.warning('配置已保存，但AI通知失败：' + apiError.message);
        setHasChanges(false);
        window.dispatchEvent(new Event('configUpdated'));
      }
      
    } catch (error) {
      console.error('保存配置失败:', error);
      toast.error('保存失败，请重试');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('确定要重置为默认配置吗？')) {
      setConfig(DEFAULT_CONFIG);
      setHasChanges(true);
      toast.info('已重置为默认配置，请保存');
    }
  };

  const updateConfig = (path: string[], value: any) => {
    setConfig(prev => {
      const updated = { ...prev };
      let current: any = updated;
      for (let i = 0; i < path.length - 1; i++) {
        current[path[i]] = { ...current[path[i]] };
        current = current[path[i]];
      }
      current[path[path.length - 1]] = value;
      return updated;
    });
    setHasChanges(true);
  };

  // 计算推荐人数
  const calculateRecommendedStaff = () => {
    const { expectedDailyCustomers, customerPerStaff } = config.workload;
    return Math.ceil(expectedDailyCustomers / customerPerStaff);
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-gradient-to-br from-gray-50 to-blue-50/30">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              <Sliders className="w-8 h-8 text-blue-600" />
              参数配置
            </h1>
            <p className="text-muted-foreground mt-2">配置门店基础参数，AI将根据这些参数优化排班方案</p>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleReset}
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              重置
            </Button>
            <Button
              onClick={handleSave}
              disabled={!hasChanges || isSaving}
              className="gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  保存配置
                </>
              )}
            </Button>
          </div>
        </div>

        {/* 变更提示 */}
        {hasChanges && (
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-yellow-600" />
              <p className="text-sm text-yellow-800">您有未保存的更改，请记得保存配置</p>
            </div>
          </div>
        )}

        {/* 基础信息 */}
        <Card className="border-2 border-blue-200 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardTitle className="flex items-center gap-2">
              <Store className="w-5 h-5 text-blue-600" />
              门店基础信息
            </CardTitle>
            <CardDescription>设置门店的基本信息和营业时间</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="storeName">门店名称</Label>
                <Input
                  id="storeName"
                  value={config.storeName}
                  onChange={(e) => updateConfig(['storeName'], e.target.value)}
                  placeholder="请输入门店名称"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="storeType">门店类型</Label>
                <Select
                  value={config.storeType}
                  onValueChange={(value) => updateConfig(['storeType'], value)}
                >
                  <SelectTrigger id="storeType">
                    <SelectValue placeholder="请选择门店类型" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="加盟店">加盟店</SelectItem>
                    <SelectItem value="直营店">直营店</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="businessStart">营业开始时间</Label>
                <Input
                  id="businessStart"
                  type="time"
                  value={config.businessHours.start}
                  onChange={(e) => updateConfig(['businessHours', 'start'], e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="businessEnd">营业结束时间</Label>
                <Input
                  id="businessEnd"
                  type="time"
                  value={config.businessHours.end}
                  onChange={(e) => updateConfig(['businessHours', 'end'], e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 高峰时段 */}
        <Card className="border-2 border-purple-200 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-600" />
              高峰时段设置
            </CardTitle>
            <CardDescription>定义一日三餐的高峰时段，系统将据此优化人员配置</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-3 gap-4">
              {/* 早餐 */}
              <div className="space-y-3 p-4 bg-orange-50 rounded-lg border border-orange-200">
                <h4 className="font-semibold text-orange-900">早餐时段</h4>
                <div className="space-y-2">
                  <Label className="text-xs">开始</Label>
                  <Input
                    type="time"
                    value={config.peakHours.breakfast.start}
                    onChange={(e) => updateConfig(['peakHours', 'breakfast', 'start'], e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">结束</Label>
                  <Input
                    type="time"
                    value={config.peakHours.breakfast.end}
                    onChange={(e) => updateConfig(['peakHours', 'breakfast', 'end'], e.target.value)}
                  />
                </div>
              </div>

              {/* 午餐 */}
              <div className="space-y-3 p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-semibold text-green-900">午餐时段</h4>
                <div className="space-y-2">
                  <Label className="text-xs">开始</Label>
                  <Input
                    type="time"
                    value={config.peakHours.lunch.start}
                    onChange={(e) => updateConfig(['peakHours', 'lunch', 'start'], e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">结束</Label>
                  <Input
                    type="time"
                    value={config.peakHours.lunch.end}
                    onChange={(e) => updateConfig(['peakHours', 'lunch', 'end'], e.target.value)}
                  />
                </div>
              </div>

              {/* 晚餐 */}
              <div className="space-y-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-900">晚餐时段</h4>
                <div className="space-y-2">
                  <Label className="text-xs">开始</Label>
                  <Input
                    type="time"
                    value={config.peakHours.dinner.start}
                    onChange={(e) => updateConfig(['peakHours', 'dinner', 'start'], e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">结束</Label>
                  <Input
                    type="time"
                    value={config.peakHours.dinner.end}
                    onChange={(e) => updateConfig(['peakHours', 'dinner', 'end'], e.target.value)}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 人员配置 */}
        <Card className="border-2 border-green-200 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50">
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-green-600" />
              人员配置标准
            </CardTitle>
            <CardDescription>设置门店的人员配置范围和高峰期额外人员</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="minStaff">最少人员数</Label>
                <Input
                  id="minStaff"
                  type="number"
                  min="1"
                  value={config.staffing.minStaff}
                  onChange={(e) => updateConfig(['staffing', 'minStaff'], parseInt(e.target.value) || 1)}
                />
                <p className="text-xs text-gray-500">每班次最少需要的人员</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxStaff">最多人员数</Label>
                <Input
                  id="maxStaff"
                  type="number"
                  min="1"
                  value={config.staffing.maxStaff}
                  onChange={(e) => updateConfig(['staffing', 'maxStaff'], parseInt(e.target.value) || 1)}
                />
                <p className="text-xs text-gray-500">门店可容纳的最多人员</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="peakExtraStaff">高峰期额外人员</Label>
                <Input
                  id="peakExtraStaff"
                  type="number"
                  min="0"
                  value={config.staffing.peakExtraStaff}
                  onChange={(e) => updateConfig(['staffing', 'peakExtraStaff'], parseInt(e.target.value) || 0)}
                />
                <p className="text-xs text-gray-500">高峰期需增加的人员</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 成本配置 */}
        <Card className="border-2 border-amber-200 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-amber-50 to-yellow-50">
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-amber-600" />
              成本配置
            </CardTitle>
            <CardDescription>设置各类员工的时薪标准，用于成本核算</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullTimeRate">正式工时薪 (元/小时)</Label>
                <Input
                  id="fullTimeRate"
                  type="number"
                  min="0"
                  step="0.5"
                  value={config.costs.fullTimeHourlyRate}
                  onChange={(e) => updateConfig(['costs', 'fullTimeHourlyRate'], parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="partTimeRate">灵工时薪 (元/小时)</Label>
                <Input
                  id="partTimeRate"
                  type="number"
                  min="0"
                  step="0.5"
                  value={config.costs.partTimeHourlyRate}
                  onChange={(e) => updateConfig(['costs', 'partTimeHourlyRate'], parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="overtimeRate">加班时薪 (元/小时)</Label>
                <Input
                  id="overtimeRate"
                  type="number"
                  min="0"
                  step="0.5"
                  value={config.costs.overtimeRate}
                  onChange={(e) => updateConfig(['costs', 'overtimeRate'], parseFloat(e.target.value) || 0)}
                />
                <p className="text-xs text-gray-500">通常为正常时薪的1.5倍</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 工作量预估 */}
        <Card className="border-2 border-indigo-200 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-indigo-50 to-blue-50">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              工作量预估参数
            </CardTitle>
            <CardDescription>设置工作量相关参数，AI将据此预测人员需求</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="customerPerStaff">人均接待量</Label>
                <Input
                  id="customerPerStaff"
                  type="number"
                  min="1"
                  value={config.workload.customerPerStaff}
                  onChange={(e) => updateConfig(['workload', 'customerPerStaff'], parseInt(e.target.value) || 1)}
                />
                <p className="text-xs text-gray-500">每位员工可服务的客人数</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="avgServiceTime">平均服务时长 (分钟)</Label>
                <Input
                  id="avgServiceTime"
                  type="number"
                  min="1"
                  value={config.workload.avgServiceTime}
                  onChange={(e) => updateConfig(['workload', 'avgServiceTime'], parseInt(e.target.value) || 1)}
                />
                <p className="text-xs text-gray-500">服务一位客人的平均时长</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="expectedCustomers">预计日客流量</Label>
                <Input
                  id="expectedCustomers"
                  type="number"
                  min="0"
                  value={config.workload.expectedDailyCustomers}
                  onChange={(e) => updateConfig(['workload', 'expectedDailyCustomers'], parseInt(e.target.value) || 0)}
                />
                <p className="text-xs text-gray-500">预计每日接待客人数</p>
              </div>
            </div>

            {/* AI 建议 */}
            <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-blue-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-semibold text-blue-900 mb-1">AI 智能建议</h4>
                  <p className="text-sm text-blue-800">
                    根据当前配置，建议每班安排 <span className="font-bold text-lg text-blue-600">{calculateRecommendedStaff()}</span> 名员工
                  </p>
                  <p className="text-xs text-blue-600 mt-2">
                    💡 该建议基于预计日客流量 {config.workload.expectedDailyCustomers} 人 ÷ 人均接待量 {config.workload.customerPerStaff} 人计算得出
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 底部提示 */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-600">
          <p className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-gray-500" />
            提示：修改配置后请务必点击"保存配置"按钮，华小班将根据最新配置优化排班方案。
          </p>
        </div>
      </div>
    </div>
  );
}

