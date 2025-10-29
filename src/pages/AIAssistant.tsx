import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Send, 
  Paperclip, 
  X, 
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  StopCircle
} from 'lucide-react';
import { callDashScopeStream } from '@/services/dashscope';
import { chatStorage, sessionStorage, employeeStorage, scheduleStorage, shiftRuleStorage } from '@/services/storage';
import type { ChatMessage, UploadedFile } from '@/types';
import { toast } from 'sonner';
import StatsPanel from '@/components/StatsPanel';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import { sendSimpleScheduleNotification } from '@/services/feishu';

export default function AIAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadedFile[]>([]);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(true); // 统计面板收缩状态
  const [thinkingProcess, setThinkingProcess] = useState<string[]>([]); // 思考过程
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isPageActiveRef = useRef(true); // 跟踪页面是否活跃（用户是否在当前页面）
  const abortControllerRef = useRef<AbortController | null>(null); // 用于中断请求

  // 加载历史消息和会话ID
  useEffect(() => {
    const storedMessages = chatStorage.getAll();
    const storedSessionId = sessionStorage.get();
    
    // 恢复加载状态
    const storedLoadingState = window.sessionStorage.getItem('ai_assistant_loading');
    if (storedLoadingState === 'true') {
      setIsLoading(true);
    }
    
    setMessages(storedMessages);
    setSessionId(storedSessionId);
  }, []);

  // 监听页面活跃状态
  useEffect(() => {
    // 组件挂载时标记为活跃
    isPageActiveRef.current = true;

    // 组件卸载时标记为不活跃
    return () => {
      isPageActiveRef.current = false;
    };
  }, []);

  // 同步加载状态到 sessionStorage
  useEffect(() => {
    if (isLoading) {
      window.sessionStorage.setItem('ai_assistant_loading', 'true');
    } else {
      window.sessionStorage.removeItem('ai_assistant_loading');
    }
  }, [isLoading]);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 中断当前请求
  const handleStopRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    // 强制重置加载状态
    setIsLoading(false);
    setThinkingProcess([]);
    window.sessionStorage.removeItem('ai_assistant_loading');
    toast.info('已停止 AI 请求');
  };

  // 发送消息
  const handleSendMessage = async () => {
    if (!inputValue.trim() && uploadingFiles.length === 0) return;
    if (isLoading) return;

    // 清理之前可能残留的请求
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      content: inputValue || '请分析上传的文件',
      timestamp: Date.now(),
      files: uploadingFiles.filter(f => f.status === 'ready'),
    };

    // 添加用户消息
    const updatedMessages = chatStorage.add(userMessage);
    setMessages(updatedMessages);
    setInputValue('');
    setIsLoading(true);
    setThinkingProcess([]);
    
    // 立即清除上传的文件（发送后就清除，无论结果如何）
    setUploadingFiles([]);

    // 创建新的 AbortController
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    // 创建一个临时的AI消息用于显示流式输出
    const aiMessageId = `${Date.now()}-assistant`;
    const aiMessage: ChatMessage = {
      id: aiMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };

    // 添加空的AI消息
    const currentMessages = chatStorage.add(aiMessage);
    setMessages(currentMessages);

    try {
      // 注：文件上传功能已暂时禁用，不传递文件ID

      let fullText = '';

      // 调用流式AI，传入 signal（不传递文件ID，避免调用失败）
      const response = await callDashScopeStream(
        {
          prompt: userMessage.content,
          session_id: sessionId || undefined,
          // 文件上传功能暂时禁用，不传递 session_file_ids
          has_thoughts: true,
        },
        (chunk: string) => {
          // 每次收到新的文本块，更新消息
          fullText += chunk;
          
          // 更新本地状态（不保存到storage，避免频繁写入）
          setMessages(prev => 
            prev.map(msg => 
              msg.id === aiMessageId 
                ? { ...msg, content: fullText }
                : msg
            )
          );
        },
        (thinking: string) => {
          // 思考过程回调
          setThinkingProcess(prev => {
            // 避免重复添加相同的思考步骤
            if (prev[prev.length - 1] !== thinking) {
              return [...prev, thinking];
            }
            return prev;
          });
        },
        abortController.signal
      );

      // 更新会话ID
      if (response.output.session_id) {
        setSessionId(response.output.session_id);
        sessionStorage.set(response.output.session_id);
      }

      // 流式输出完成后，保存完整消息到storage
      const finalMessage: ChatMessage = {
        id: aiMessageId,
        role: 'assistant',
        content: response.output.text || '抱歉,我暂时无法回答这个问题。',
        timestamp: Date.now(),
      };

      // 更新storage中的最后一条消息
      const allMessages = chatStorage.getAll();
      const otherMessages = allMessages.filter(m => m.id !== aiMessageId);
      chatStorage.clear();
      [...otherMessages, finalMessage].forEach(msg => chatStorage.add(msg));
      
      // 更新UI
      setMessages(chatStorage.getAll());

      // 解析AI回复,更新数据
      parseAndUpdateData(response.output.text);
    } catch (error: any) {
      console.error('发送消息失败:', error);
      
      // 如果是用户主动取消，不显示错误消息
      if (error.message !== '已取消请求' && error.name !== 'AbortError') {
        toast.error(error.message || '发送消息失败');
        
        const errorMessage: ChatMessage = {
          id: `${Date.now()}-error`,
          role: 'assistant',
          content: `抱歉,发生了错误: ${error.message}`,
          timestamp: Date.now(),
        };
        
        const updatedWithError = chatStorage.add(errorMessage);
        setMessages(updatedWithError);
      } else {
        // 取消请求时，移除未完成的AI消息
        const allMessages = chatStorage.getAll();
        const filteredMessages = allMessages.filter(m => m.id !== aiMessageId);
        chatStorage.clear();
        filteredMessages.forEach(msg => chatStorage.add(msg));
        setMessages(filteredMessages);
      }
    } finally {
      // 确保状态完全重置
      setIsLoading(false);
      setThinkingProcess([]);
      abortControllerRef.current = null;
      window.sessionStorage.removeItem('ai_assistant_loading');
    }
  };

  // 解析AI回复并更新数据
  const parseAndUpdateData = (aiResponse: string) => {
    let hasUpdates = false;
    
    console.log('📋 [解析AI回复] 开始解析，内容长度:', aiResponse.length);
    
    try {
      // 1. 尝试解析JSON格式的数据
      const jsonMatch = aiResponse.match(/```json\n([\s\S]*?)\n```/);
      if (jsonMatch) {
        console.log('📦 [JSON格式] 检测到JSON数据块');
        const data = JSON.parse(jsonMatch[1]);
        
        // 更新员工数据
        if (data.employees && Array.isArray(data.employees)) {
          console.log('👥 [员工数据] 解析到', data.employees.length, '名员工');
          data.employees.forEach((emp: any) => {
            employeeStorage.add({
              id: '',
              name: emp.name || emp.员工姓名,
              position: emp.position || emp.岗位,
              status: 'active',
              skills: emp.skills || [],
            });
          });
          // 只在页面不活跃时显示通知
          if (!isPageActiveRef.current) {
            toast.success(`已添加 ${data.employees.length} 名员工`);
          }
          hasUpdates = true;
        }

        // 更新排班规则
        if (data.rules && Array.isArray(data.rules)) {
          console.log('📋 [排班规则] 解析到', data.rules.length, '条规则');
          data.rules.forEach((rule: any) => {
            shiftRuleStorage.add({
              id: '',
              name: rule.name || rule.规则名称,
              position: rule.position || rule.岗位,
              shift_type: rule.shift_type || rule.班次类型,
              start_time: rule.start_time || rule.开始时间,
              end_time: rule.end_time || rule.结束时间,
              required_count: rule.required_count || rule.所需人数 || 1,
              is_active: true,
            });
          });
          // 只在页面不活跃时显示通知
          if (!isPageActiveRef.current) {
            toast.success(`已添加 ${data.rules.length} 条排班规则`);
          }
          hasUpdates = true;
        }

        // 更新排班记录
        if (data.schedules && Array.isArray(data.schedules)) {
          console.log('📅 [排班记录] 解析到', data.schedules.length, '条记录');
          data.schedules.forEach((schedule: any) => {
            scheduleStorage.add({
              id: '',
              employee_id: schedule.employee_id || '',
              shift_date: schedule.shift_date || schedule.日期,
              shift_type: schedule.shift_type || schedule.班次类型,
              start_time: schedule.start_time || schedule.开始时间,
              end_time: schedule.end_time || schedule.结束时间,
              position: schedule.position || schedule.岗位,
              status: 'scheduled',
            });
          });
          // 只在页面不活跃时显示通知
          if (!isPageActiveRef.current) {
            toast.success(`已添加 ${data.schedules.length} 条排班记录`);
          }
          hasUpdates = true;
        }
      }

      // 2. 解析Markdown表格格式的排班信息
      // 增强匹配：兼容"排班表"、"员工排班表"等各种标题
      // 匹配包含"日期"和"星期"列的表格
      const tableMatch = aiResponse.match(/\|[^\n]*日期[^\n]*\|[^\n]*星期[^\n]*\|/);
      if (tableMatch) {
        console.log('📊 [表格格式] 检测到排班表格，开始解析...');
        console.log('📊 [表格匹配] 匹配到的表头:', tableMatch[0]);
        parseScheduleTable(aiResponse);
        hasUpdates = true;
      } else {
        console.log('⚠️ [表格格式] 未检测到包含"日期"和"星期"的表格');
        // 尝试查找是否有表格结构
        const anyTable = aiResponse.match(/\|[^\n]+\|/g);
        if (anyTable && anyTable.length > 0) {
          console.log('📊 [表格检测] 发现', anyTable.length, '行表格数据，但不是排班表格式');
          console.log('📊 [表格预览] 前3行:', anyTable.slice(0, 3));
        }
      }

    } catch (error) {
      console.error('❌ [解析错误]', error);
      console.log('无需解析数据或解析失败:', error);
    }

    if (hasUpdates) {
      console.log('✅ [数据更新] 有数据更新，触发刷新事件');
      // 延迟一下再刷新，让toast显示
      setTimeout(() => {
        window.dispatchEvent(new Event('storage'));
      }, 500);
    } else {
      console.log('ℹ️ [数据更新] 没有检测到需要更新的数据');
    }
  };

  // 验证员工名字是否有效
  const isValidEmployeeName = (name: string): boolean => {
    if (!name || name === '-' || name.trim() === '') return false;
    
    // 过滤包含特殊符号的内容
    if (name.includes('+') || name.includes('**') || name.includes('📌') || name.includes('—')) return false;
    
    // 过滤包含说明性文字的内容
    const invalidPatterns = [
      /员工/, /退房/, /入住/, /全员/, /提前/, /到岗/, /支援/, /协助/,
      /周一/, /周二/, /周三/, /周四/, /周五/, /周六/, /周日/, 
      /应急/, /机制/, /建议/, /演练/, /培训/, /操作/,
      /早班/, /中班/, /晚班/, /夜班/, /机动/, /清洁/, /班次/,
      /定义/, /参考/, /标准/, /服务员/, /厨师/,
      /可/, /如/, /需/, /若/, /取消/, /安排/, /班/,
      /^\d/, // 以数字开头
      /班$/, // 以"班"结尾
      /人$/, // 以"人"结尾
    ];
    
    for (const pattern of invalidPatterns) {
      if (pattern.test(name)) return false;
    }
    
    // 有效的员工名字应该是简短的（通常2-4个字符）
    const cleanName = name.replace(/\*/g, '').trim();
    if (cleanName.length > 10 || cleanName.length < 2) return false;
    
    return true;
  };

  // 解析排班表格
  const parseScheduleTable = (content: string) => {
    try {
      console.log('🔍 [解析表格] 开始解析排班表格');
      console.log('📄 [表格内容] 内容长度:', content.length);
      
      // 提取员工信息 - 使用现有员工列表进行去重
      const existingEmployees = employeeStorage.getAll();
      const employeeMap = new Map<string, { position: string; id: string }>();
      
      // 先把现有员工加入 map
      existingEmployees.forEach(emp => {
        employeeMap.set(emp.name, { position: emp.position, id: emp.id });
      });
      console.log('👥 [现有员工] 当前系统中有', existingEmployees.length, '名员工');
      
      const schedules: any[] = [];
      const currentYear = new Date().getFullYear();

      // 尝试解析新格式表格（带日期范围的格式）
      // 格式: | 日期 | 星期 | 前台排班 | 店助排班 | 销售排班 |
      // 更灵活的正则，支持更多空格和不同的列顺序
      // 🔧 修复：使用贪婪匹配捕获所有列的数据
      const newFormatRegex = /\| *(\d{4}-\d{2}-\d{2}) *\| *星期[一二三四五六日] *\|(.*)/g;
      const newFormatMatches = [...content.matchAll(newFormatRegex)];
      console.log('🔍 [新格式匹配] 匹配到', newFormatMatches.length, '行数据');
      
      if (newFormatMatches.length > 0) {
        // 使用新格式解析
        console.log('✅ [新格式] 检测到新格式排班表（含完整日期），共', newFormatMatches.length, '行');
        
        // 提取表头，确定列的顺序
        // 🔧 修复：使用贪婪匹配捕获所有列名
        const headerMatch = content.match(/\| *日期 *\| *星期 *\|(.*)/);

        let columns: string[] = [];
        if (headerMatch) {
          // 解析表头列名
          const headerColumns = headerMatch[1].split('|').map(c => c.trim()).filter(c => c);
          columns = headerColumns;
          console.log('📋 [表头列] 检测到列:', columns);
        } else {
          // 默认列顺序（如果无法解析表头）
          columns = ['前台排班', '店助排班', '销售排班'];
          console.log('⚠️ [表头列] 使用默认列顺序:', columns);
        }
        
        newFormatMatches.forEach((match, index) => {
          const [fullMatch, dateStr, restContent] = match;
          console.log(`📅 [第${index + 1}行] 日期:`, dateStr);
          console.log(`  📝 [原始内容] 完整匹配:`, fullMatch);
          console.log(`  📝 [剩余内容] 列数据原文:`, restContent);
          
          // 解析日期 (格式: YYYY-MM-DD)
          const shiftDate = dateStr.trim();
          
          // 分割剩余的列数据
          const columnData = restContent.split('|').map(c => c.trim()).filter(c => c);
          console.log(`  📊 [列数据] 共${columnData.length}列:`, columnData);
          
          // 根据列名解析对应的数据
          columnData.forEach((data, colIndex) => {
            const columnName = columns[colIndex] || `列${colIndex + 1}`;
            console.log(`    🏷️ [${columnName}] 数据:`, data);
            
            // 识别岗位名称
            let position = '未分配';
            if (columnName.includes('前台')) position = '前台';
            else if (columnName.includes('店助') || columnName.includes('助理')) position = '店助';
            else if (columnName.includes('销售')) position = '销售';
            else if (columnName.includes('客房')) position = '客房';
            else if (columnName.includes('餐饮')) position = '餐饮';
            
            const scheduleData = parseDepartmentSchedule(data, position, shiftDate, employeeMap);
            console.log(`    ✅ [${columnName}] 解析到${scheduleData.length}条排班`);
            schedules.push(...scheduleData);
          });
        });
      } else {
        console.log('⚠️ [新格式] 未检测到新格式，尝试旧格式...');
        
        // 尝试解析旧格式表格
        const oldFormatRegex = /\| *(\d+月\d+日) *\| *(\S+) *\| *([^|]+) *\| *([^|]+) *\| *([^|]+) *\|/g;
        const oldFormatMatches = [...content.matchAll(oldFormatRegex)];
        
        if (oldFormatMatches.length === 0) {
          console.log('未检测到有效的排班表格格式');
          return;
        }
        
        console.log('检测到旧格式排班表，共', oldFormatMatches.length, '行');
        
        oldFormatMatches.forEach(match => {
          const [, dateStr, , frontDesk, sales, assistant] = match;
          
          // 解析日期
          const dateMatch = dateStr.match(/(\d+)月(\d+)日/);
          if (!dateMatch) return;
          
          const month = dateMatch[1].padStart(2, '0');
          const day = dateMatch[2].padStart(2, '0');
          const shiftDate = `${currentYear}-${month}-${day}`;

          // 解析前台员工（可能有多个）
          const frontDeskEmployees = frontDesk
            .split(/[/、+]/)
            .map(s => s.replace(/\*/g, '').trim())
            .filter(s => isValidEmployeeName(s));
            
          frontDeskEmployees.forEach(empName => {
            if (!employeeMap.has(empName)) {
              const updatedEmployees = employeeStorage.add({
                id: '',
                name: empName,
                position: '前台',
                status: 'active',
              });
              const newEmp = updatedEmployees.find(e => e.name === empName) || updatedEmployees[updatedEmployees.length - 1];
              employeeMap.set(empName, { position: '前台', id: newEmp.id });
            }
            schedules.push({
              employee_id: employeeMap.get(empName)!.id,
              employee_name: empName,
              shift_date: shiftDate,
              shift_type: '全天',
              start_time: '08:00',
              end_time: '20:00',
              position: '前台',
            });
          });

          // 解析销售岗
          const salesEmployees = sales
            .split(/[/、+]/)
            .map(s => s.replace(/\*/g, '').trim())
            .filter(s => isValidEmployeeName(s));
            
          salesEmployees.forEach(empName => {
            if (!employeeMap.has(empName)) {
              const updatedEmployees = employeeStorage.add({
                id: '',
                name: empName,
                position: '销售',
                status: 'active',
              });
              const newEmp = updatedEmployees.find(e => e.name === empName) || updatedEmployees[updatedEmployees.length - 1];
              employeeMap.set(empName, { position: '销售', id: newEmp.id });
            }
            schedules.push({
              employee_id: employeeMap.get(empName)!.id,
              employee_name: empName,
              shift_date: shiftDate,
              shift_type: '全天',
              start_time: '09:00',
              end_time: '18:00',
              position: '销售',
            });
          });

          // 解析店助岗
          const assistantEmployees = assistant
            .split(/[/、+]/)
            .map(s => s.replace(/\*/g, '').trim())
            .filter(s => isValidEmployeeName(s));
            
          assistantEmployees.forEach(empName => {
            if (!employeeMap.has(empName)) {
              const updatedEmployees = employeeStorage.add({
                id: '',
                name: empName,
                position: '店助',
                status: 'active',
              });
              const newEmp = updatedEmployees.find(e => e.name === empName) || updatedEmployees[updatedEmployees.length - 1];
              employeeMap.set(empName, { position: '店助', id: newEmp.id });
            }
            schedules.push({
              employee_id: employeeMap.get(empName)!.id,
              employee_name: empName,
              shift_date: shiftDate,
              shift_type: '全天',
              start_time: '08:00',
              end_time: '18:00',
              position: '店助',
            });
          });
        });
      }

      // 批量添加排班记录
      if (schedules.length > 0) {
        console.log('💾 [保存数据] 准备批量添加排班记录，共', schedules.length, '条');
        console.log('📋 [排班详情] 前3条:', schedules.slice(0, 3));
        
        // 保存前验证数据
        const validSchedules = schedules.filter(s => {
          const isValid = s.employee_id && s.shift_date && s.shift_type && s.position;
          if (!isValid) {
            console.warn('⚠️ [数据验证] 发现无效排班记录:', s);
          }
          return isValid;
        });
        
        console.log('✅ [数据验证] 有效排班记录:', validSchedules.length, '条');
        
        if (validSchedules.length > 0) {
          // 获取新排班的所有日期
          const newScheduleDates = new Set(validSchedules.map(s => s.shift_date));
          console.log('📅 [去重处理] 新排班涉及的日期:', Array.from(newScheduleDates));
          
          // 获取现有排班记录，删除重复日期的旧排班
          const existingSchedules = scheduleStorage.getAll();
          const schedulesToKeep = existingSchedules.filter(s => !newScheduleDates.has(s.shift_date));
          
          console.log('🔄 [去重处理] 删除', existingSchedules.length - schedulesToKeep.length, '条重复日期的旧排班');
          console.log('💾 [去重处理] 保留', schedulesToKeep.length, '条非重复日期的旧排班');
          
          // 创建新排班记录
          const newScheduleRecords = validSchedules.map(s => ({
            id: `schedule-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            employee_id: s.employee_id,
            shift_date: s.shift_date,
            shift_type: s.shift_type,
            start_time: s.start_time,
            end_time: s.end_time,
            position: s.position,
            status: 'scheduled' as const,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }));
          
          // 合并保留的旧排班和新排班，直接保存
          const allSchedules = [...schedulesToKeep, ...newScheduleRecords];
          scheduleStorage.save(allSchedules);
          
          console.log('💾 [保存成功] 排班记录已保存到存储');
          
          // 验证保存结果
          const savedSchedules = scheduleStorage.getAll();
          console.log('🔍 [验证保存] 存储中现有排班记录总数:', savedSchedules.length);
          
          // 计算新增员工数量（不包括已存在的）
          const newEmployeeCount = employeeMap.size - existingEmployees.length;
          console.log('👥 [新增员工] 新识别', newEmployeeCount, '名员工');
          
          // 只在页面不活跃时显示通知
          if (!isPageActiveRef.current) {
            if (newEmployeeCount > 0) {
              toast.success(`已识别 ${newEmployeeCount} 名新员工，添加 ${validSchedules.length} 条排班记录`);
            } else {
              toast.success(`已添加 ${validSchedules.length} 条排班记录`);
            }
          }
          
          // 设置数据更新标记，供其他页面在挂载时检查
          localStorage.setItem('schedule_data_updated', Date.now().toString());
          console.log('🏷️ [更新标记] 已设置数据更新标记，时间戳:', Date.now());
          
          // 保存新排班的日期范围，供排班页面自动切换周视图
          const scheduleDates = validSchedules.map(s => s.shift_date).sort();
          if (scheduleDates.length > 0) {
            const firstDate = scheduleDates[0];
            localStorage.setItem('latest_schedule_date', firstDate);
            console.log('📅 [保存日期] 最新排班日期:', firstDate);
          }
          
          // 触发多个事件以确保所有页面都能收到通知
          console.log('📢 [触发事件] 触发数据更新事件...');
          
          // 立即触发事件
          window.dispatchEvent(new Event('scheduleSuccess'));
          window.dispatchEvent(new Event('storage'));
          
          // 延迟再触发一次，确保所有监听器都已准备好
          setTimeout(() => {
            console.log('📢 [延迟触发] 再次触发数据更新事件...');
            window.dispatchEvent(new Event('scheduleSuccess'));
            window.dispatchEvent(new Event('storage'));
          }, 100);
          
          // 再延迟一次，确保UI完全更新
          setTimeout(() => {
            console.log('📢 [最终触发] 最后一次触发更新事件...');
            window.dispatchEvent(new Event('scheduleSuccess'));
            window.dispatchEvent(new Event('storage'));
          }, 500);
          
          // 🎯 自动推送到飞书
          console.log('📱 [飞书推送] 准备推送排班到飞书...');
          setTimeout(async () => {
            const pushed = await sendSimpleScheduleNotification(
              validSchedules.length,
              scheduleDates[0],
              scheduleDates[scheduleDates.length - 1]
            );
            
            if (pushed) {
              console.log('✅ [飞书推送] 排班结果已成功推送到飞书');
              toast.success('排班结果已推送到飞书');
            } else {
              console.warn('⚠️ [飞书推送] 推送失败');
              toast.warning('推送到飞书失败，请检查网络连接');
            }
          }, 1000);
          
          // 🎯 触发工作量分析自动计算
          console.log('📊 [工作量分析] 触发自动计算...');
          setTimeout(() => {
            // 通过触发事件，WorkloadAnalysis页面会自动重新计算
            window.dispatchEvent(new CustomEvent('workloadAnalysisNeeded'));
            console.log('✅ [工作量分析] 已触发工作量分析计算事件');
          }, 1500);
          
        } else {
          console.error('❌ [数据验证] 所有排班记录都无效，无法保存');
          toast.error('排班数据格式有误，无法保存');
        }
      } else {
        console.log('⚠️ [解析结果] 未解析到有效的排班记录');
      }

    } catch (error) {
      console.error('解析排班表格失败:', error);
      // 错误通知总是显示，因为用户需要知道
      toast.error('排班表格解析失败，请检查格式');
    }
  };

  // 解析部门排班数据（新增辅助函数）
  const parseDepartmentSchedule = (
    departmentData: string, 
    position: string, 
    shiftDate: string,
    employeeMap: Map<string, { position: string; id: string }>
  ) => {
    const schedules: any[] = [];
    
    console.log(`    🔄 [解析${position}] 原始数据:`, departmentData);
    
    // 跳过空数据或"—"
    if (!departmentData || departmentData.trim() === '—' || departmentData.trim() === '-' || departmentData.trim() === '') {
      console.log(`    ⏭️ [跳过] 空数据或占位符`);
      return schedules;
    }
    
    // 按 "/" 或 "、" 分割多个员工
    const employeeEntries = departmentData.split(/[/、]/).map(e => e.trim()).filter(e => e);
    
    console.log(`    📝 [分割结果] ${position}共${employeeEntries.length}个条目:`, employeeEntries);
    
    employeeEntries.forEach((entry, entryIndex) => {
      console.log(`      🔍 [条目${entryIndex + 1}] 处理:`, entry);
      
      // 匹配格式: 员工名（班次类型）或 员工名（班次） 或 员工名（状态）
      const match = entry.match(/(.+?)(?:（(.+?)）|\((.+?)\)|$)/);
      if (!match) {
        console.log(`      ❌ [匹配失败] 无法匹配格式:`, entry);
        return;
      }
      
      const empName = match[1].trim();
      const shiftInfo = (match[2] || match[3] || '').trim();
      
      console.log(`      👤 [员工信息] 姓名: ${empName}, 班次: ${shiftInfo}`);
      
      // 验证员工名
      if (!isValidEmployeeName(empName)) {
        console.log(`      ⚠️ [验证失败] 员工名无效:`, empName);
        return;
      }
      
      // 跳过休息状态
      if (shiftInfo === '休息' || shiftInfo.includes('休')) {
        console.log(`      ⏭️ [跳过休息] ${empName}在休息`);
        return;
      }
      
      // 确保员工存在于员工列表
      if (!employeeMap.has(empName)) {
        console.log(`      ➕ [新员工] 创建员工: ${empName}, 岗位: ${position}`);
        const updatedEmployees = employeeStorage.add({
          id: '',
          name: empName,
          position: position,
          status: 'active',
        });
        // 查找刚添加的员工（如果成功添加的话）
        const newEmp = updatedEmployees.find(e => e.name === empName);
        if (newEmp) {
          employeeMap.set(empName, { position: position, id: newEmp.id });
          console.log(`      ✅ [创建成功] 员工ID: ${newEmp.id}`);
        } else {
          console.log(`      ⚠️ [已存在] 员工 ${empName} 已在系统中，跳过创建`);
          // 从现有员工中查找
          const existing = employeeStorage.getAll().find(e => e.name === empName);
          if (existing) {
            employeeMap.set(empName, { position: existing.position, id: existing.id });
          }
        }
      } else {
        const existingEmp = employeeMap.get(empName);
        console.log(`      ℹ️ [已存在] 员工ID: ${existingEmp?.id}`);
      }
      
      // 根据班次类型确定时间 - 遵循酒店排班规则
      let shiftType = shiftInfo || '全天';
      let startTime = '08:00';
      let endTime = '20:00';
      
      // 映射班次类型 - 按照酒店排班规则设置时间
      if (shiftInfo.includes('早班')) {
        shiftType = '早班';
        startTime = '07:00';
        endTime = '15:00';
      } else if (shiftInfo.includes('白班')) {
        shiftType = '白班';
        startTime = '07:00'; // 酒店规则：白班 07:00-19:00
        endTime = '19:00';
      } else if (shiftInfo.includes('中班')) {
        shiftType = '中班';
        startTime = '12:00';
        endTime = '20:00';
      } else if (shiftInfo.includes('晚班')) {
        shiftType = '晚班';
        startTime = '14:00';
        endTime = '22:00';
      } else if (shiftInfo.includes('夜班')) {
        shiftType = '夜班';
        startTime = '19:00'; // 酒店规则：夜班 19:00-07:00（次日）
        endTime = '07:00';
      } else if (!shiftInfo) {
        // 如果没有指定班次，根据岗位使用默认时间
        shiftType = '全天';
        // 销售和店助默认 14:00-23:00
        if (position === '销售' || position === '店助') {
          startTime = '14:00';
          endTime = '23:00';
        } else {
          // 其他岗位默认白班时间
          startTime = '07:00';
          endTime = '19:00';
        }
      }
      
      // 特殊处理：销售和店助岗位如果没有明确班次，使用规定时间
      if ((position === '销售' || position === '店助') && shiftType === '全天') {
        startTime = '14:00'; // 酒店规则：销售/店助 14:00-23:00
        endTime = '23:00';
      }
      
      const employeeId = employeeMap.get(empName)?.id;
      if (!employeeId) {
        console.error(`      ❌ [错误] 无法获取员工ID:`, empName);
        return;
      }
      
      const newSchedule = {
        employee_id: employeeId,
        employee_name: empName,
        shift_date: shiftDate,
        shift_type: shiftType,
        start_time: startTime,
        end_time: endTime,
        position: position,
      };
      
      console.log(`      ✅ [创建排班] ${empName} ${shiftDate} ${shiftType} (${startTime}-${endTime})`);
      schedules.push(newSchedule);
    });
    
    console.log(`    📊 [${position}小结] 共解析 ${schedules.length} 条有效排班`);
    return schedules;
  };

  // 处理文件上传 - 暂时不调用真实接口
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    
    // 验证文件大小和类型
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      toast.error('文件大小不能超过100MB');
      return;
    }

    const uploadingFile: UploadedFile = {
      id: `${Date.now()}-${file.name}`,
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'uploading',
    };

    setUploadingFiles(prev => [...prev, uploadingFile]);
    toast.info(`文件 ${file.name} 已选择`);

    // 暂时不调用真实上传接口，直接模拟上传成功
    try {
      // 模拟上传延迟
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // 模拟上传成功，但不设置 session_file_id
      const mockUploadedFile: UploadedFile = {
        ...uploadingFile,
        status: 'ready',
        // session_file_id 留空，不调用真实接口
      };

      setUploadingFiles(prev => 
        prev.map(f => f.id === uploadingFile.id ? mockUploadedFile : f)
      );
      
      toast.success(`${file.name} 已准备`);
    } catch (error: any) {
      console.error('文件处理失败:', error);
      // 不显示错误提示，静默处理
      setUploadingFiles(prev => 
        prev.map(f => f.id === uploadingFile.id ? { ...f, status: 'ready' as const } : f)
      );
    }

    // 重置文件输入
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 移除文件
  const handleRemoveFile = (fileId: string) => {
    setUploadingFiles(prev => prev.filter(f => f.id !== fileId));
  };

  // 清空对话
  const handleClearChat = () => {
    if (window.confirm('确定要清空对话历史吗?')) {
      // 先停止所有正在进行的请求
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      
      // 清空所有状态
      chatStorage.clear();
      sessionStorage.clear();
      setMessages([]);
      setSessionId(null);
      setIsLoading(false);
      setThinkingProcess([]);
      setUploadingFiles([]);
      window.sessionStorage.removeItem('ai_assistant_loading');
      
      toast.success('对话已清空');
    }
  };

  // 处理方案选择
  const handleSchemeSelect = async (scheme: string) => {
    console.log('🎯 [方案选择] 用户选择:', scheme);
    
    if (isLoading) {
      toast.warning('请等待当前请求完成');
      return;
    }
    
    toast.success(`已选择${scheme}，正在发送...`);
    
    // 直接发送消息，不需要设置 inputValue
    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      content: scheme,
      timestamp: Date.now(),
    };

    // 添加用户消息
    const updatedMessages = chatStorage.add(userMessage);
    setMessages(updatedMessages);
    setIsLoading(true);
    setThinkingProcess([]);
    
    // 清除上传的文件（如果有的话）
    setUploadingFiles([]);

    // 创建新的 AbortController
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    // 创建一个临时的AI消息用于显示流式输出
    const aiMessageId = `${Date.now()}-assistant`;
    const aiMessage: ChatMessage = {
      id: aiMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };

    // 添加空的AI消息
    const currentMessages = chatStorage.add(aiMessage);
    setMessages(currentMessages);

    try {
      let fullText = '';

      // 调用流式AI
      const response = await callDashScopeStream(
        {
          prompt: scheme,
          session_id: sessionId || undefined,
          has_thoughts: true,
        },
        (chunk: string) => {
          // 每次收到新的文本块，更新消息
          fullText += chunk;
          
          // 更新本地状态（不保存到storage，避免频繁写入）
          setMessages(prev => 
            prev.map(msg => 
              msg.id === aiMessageId 
                ? { ...msg, content: fullText }
                : msg
            )
          );
        },
        (thinking: string) => {
          // 思考过程回调
          setThinkingProcess(prev => {
            // 避免重复添加相同的思考步骤
            if (prev[prev.length - 1] !== thinking) {
              return [...prev, thinking];
            }
            return prev;
          });
        },
        abortController.signal
      );

      // 更新会话ID
      if (response.output.session_id) {
        setSessionId(response.output.session_id);
        sessionStorage.set(response.output.session_id);
      }

      // 流式输出完成后，保存完整消息到storage
      const finalMessage: ChatMessage = {
        id: aiMessageId,
        role: 'assistant',
        content: response.output.text || '抱歉,我暂时无法回答这个问题。',
        timestamp: Date.now(),
      };

      // 更新storage中的最后一条消息
      const allMessages = chatStorage.getAll();
      const otherMessages = allMessages.filter(m => m.id !== aiMessageId);
      chatStorage.clear();
      [...otherMessages, finalMessage].forEach(msg => chatStorage.add(msg));
      
      // 更新UI
      setMessages(chatStorage.getAll());

      // 解析AI回复,更新数据
      parseAndUpdateData(response.output.text);
    } catch (error: any) {
      console.error('发送消息失败:', error);
      
      // 如果是用户主动取消，不显示错误消息
      if (error.message !== '已取消请求' && error.name !== 'AbortError') {
        toast.error(error.message || '发送消息失败');
        
        const errorMessage: ChatMessage = {
          id: `${Date.now()}-error`,
          role: 'assistant',
          content: `抱歉,发生了错误: ${error.message}`,
          timestamp: Date.now(),
        };
        
        const updatedWithError = chatStorage.add(errorMessage);
        setMessages(updatedWithError);
      } else {
        // 取消请求时，移除未完成的AI消息
        const allMessages = chatStorage.getAll();
        const filteredMessages = allMessages.filter(m => m.id !== aiMessageId);
        chatStorage.clear();
        filteredMessages.forEach(msg => chatStorage.add(msg));
        setMessages(filteredMessages);
      }
    } finally {
      // 确保状态完全重置
      setIsLoading(false);
      setThinkingProcess([]);
      abortControllerRef.current = null;
      window.sessionStorage.removeItem('ai_assistant_loading');
    }
  };

  // 快速问题
  const quickQuestions = [
    {
      icon: '📅',
      title: '酒店基础排班',
      question: '请帮我生成前台、销售、店助的基础排班',
    },
    {
      icon: '⚡',
      title: '旺季特殊排班',
      question: '节假日客流量增加,请帮我优化排班安排',
    },
    {
      icon: '💡',
      title: '技能匹配优化',
      question: '请根据员工技能和经验进行智能排班推荐',
    },
  ];

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      {/* 左侧主对话区 */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* 欢迎区域 - 全新设计 */}
        {messages.length === 0 && (
          <div className="flex-shrink-0 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 border-b px-6 py-6">
            <div className="max-w-4xl mx-auto">
              {/* 主标题区域 */}
              <div className="text-center mb-6">
                {/* AI 助手小人形象 */}
                <div className="relative inline-block mb-4">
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

                {/* 欢迎文字 */}
                <div className="space-y-2 mb-4">
                  <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent animate-gradient">
                    您好！我是华小班 ✨
                  </h1>
                  <div className="flex items-center justify-center gap-2 text-lg text-gray-700">
                    <span className="inline-block animate-wave">👋</span>
                    <p>很高兴为您服务！</p>
                  </div>
                  <p className="text-base text-gray-600 max-w-2xl mx-auto leading-relaxed">
                    我可以帮您<span className="text-blue-600 font-semibold">自动生成排班方案</span>、
                    <span className="text-purple-600 font-semibold">分析工作量</span>、
                    <span className="text-pink-600 font-semibold">优化人力成本</span>，
                    让门店管理更轻松！
                  </p>
                </div>

                {/* 情绪价值标签 */}
                <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
                  <div className="bg-white border-2 border-blue-200 rounded-full px-3 py-1.5 shadow-sm">
                    <span className="text-xs font-medium text-blue-700">💪 省时省力</span>
                  </div>
                  <div className="bg-white border-2 border-purple-200 rounded-full px-3 py-1.5 shadow-sm">
                    <span className="text-xs font-medium text-purple-700">🎯 精准高效</span>
                  </div>
                  <div className="bg-white border-2 border-pink-200 rounded-full px-3 py-1.5 shadow-sm">
                    <span className="text-xs font-medium text-pink-700">💰 降本增效</span>
                  </div>
                  <div className="bg-white border-2 border-green-200 rounded-full px-3 py-1.5 shadow-sm">
                    <span className="text-xs font-medium text-green-700">🚀 智能便捷</span>
                  </div>
                </div>
              </div>

              {/* 快速问题卡片 */}
              <div>
                <h3 className="text-center text-xs font-semibold text-gray-500 mb-3 uppercase tracking-wider">
                  💡 热门功能推荐
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {quickQuestions.map((q, index) => (
                    <button
                      key={index}
                      onClick={() => setInputValue(q.question)}
                      className="group relative bg-white hover:bg-gradient-to-br hover:from-blue-50 hover:to-indigo-50 border-2 border-blue-200 hover:border-blue-400 rounded-2xl p-4 text-left transition-all hover:shadow-2xl hover:scale-105 duration-300 overflow-hidden"
                    >
                      {/* 背景装饰 */}
                      <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-bl-full opacity-50 group-hover:opacity-100 transition-opacity"></div>
                      
                      <div className="relative z-10">
                        <div className="text-3xl mb-3 group-hover:scale-125 transition-transform duration-300">{q.icon}</div>
                        <h3 className="font-bold text-gray-900 mb-1.5 text-base">{q.title}</h3>
                        <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">{q.question}</p>
                        <div className="mt-2 text-xs text-blue-600 font-medium group-hover:text-blue-700 flex items-center gap-1">
                          <span>快速开始</span>
                          <span className="group-hover:translate-x-1 transition-transform">→</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 对话区域 - 修复滚动问题 */}
        <div className="flex-1 overflow-y-auto px-6 py-4 bg-gray-50">
          <div className="max-w-3xl mx-auto space-y-4 pb-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300 ${
                  message.role === 'user' ? 'flex-row-reverse' : ''
                }`}
              >
                {message.role === 'user' ? (
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md bg-gradient-to-br from-blue-500 to-blue-600">
                    <span className="text-white text-sm font-semibold">我</span>
                  </div>
                ) : (
                  <div className="relative w-9 h-9 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
                    <Sparkles className="w-5 h-5 text-white" />
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-blue-400 to-purple-600 opacity-40 blur-md"></div>
                  </div>
                )}

                <div
                  className={`flex-1 rounded-xl px-4 py-3 shadow-sm ${
                    message.role === 'user'
                      ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
                      : 'bg-white border border-gray-200'
                  }`}
                >
                  {message.role === 'assistant' ? (
                    <MarkdownRenderer 
                      content={message.content} 
                      onSchemeSelect={handleSchemeSelect}
                    />
                  ) : (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  )}
                  
                  {message.files && message.files.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {message.files.map((file) => (
                        <div key={file.id} className="flex items-center gap-2 text-sm opacity-90">
                          <FileText className="w-4 h-4" />
                          <span>{file.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <span className={`text-xs mt-2 block ${
                    message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                  }`}>
                    {new Date(message.timestamp).toLocaleTimeString('zh-CN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))}

            {/* 加载指示器 */}
            {isLoading && (
              <div className="flex items-start gap-3 animate-in fade-in slide-in-from-bottom-4">
                <div className="relative w-9 h-9 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
                  <Sparkles className="w-5 h-5 text-white" />
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-blue-400 to-purple-600 opacity-40 blur-md"></div>
                </div>
                <div className="flex-1 bg-white border border-gray-200 shadow-sm rounded-xl px-4 py-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Loader2 
                        className="w-4 h-4 text-purple-600" 
                        style={{ 
                          animation: 'spin 1s linear infinite',
                          WebkitAnimation: 'spin 1s linear infinite'
                        }} 
                      />
                      <span className="text-gray-600">华小班 正在思考中...</span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleStopRequest}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <StopCircle className="w-4 h-4 mr-1" />
                      停止
                    </Button>
                  </div>
                  
                  {/* 思考过程展示 */}
                  {thinkingProcess.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100 space-y-1.5">
                      <div className="text-xs font-medium text-gray-500 mb-2">💭 思考过程</div>
                      {thinkingProcess.map((step, index) => (
                        <div 
                          key={index} 
                          className="text-xs text-gray-600 pl-3 py-1 border-l-2 border-purple-200 bg-purple-50/50 rounded animate-in fade-in slide-in-from-left-2 duration-300"
                          style={{ animationDelay: `${index * 50}ms` }}
                        >
                          {step}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* 输入区域 */}
        <div className="flex-shrink-0 bg-white border-t shadow-lg px-6 py-4">
          <div className="max-w-3xl mx-auto">
            {/* 上传的文件 */}
            {uploadingFiles.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {uploadingFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center gap-2 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-lg px-3 py-2"
                  >
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span className="text-sm text-gray-700 font-medium">{file.name}</span>
                    {file.status === 'uploading' && (
                      <Loader2 
                        className="w-4 h-4 text-blue-600" 
                        style={{ 
                          animation: 'spin 1s linear infinite',
                          WebkitAnimation: 'spin 1s linear infinite'
                        }} 
                      />
                    )}
                    {file.status === 'ready' && (
                      <Badge variant="default" className="text-xs">就绪</Badge>
                    )}
                    {file.status === 'error' && (
                      <Badge variant="destructive" className="text-xs">失败</Badge>
                    )}
                    <button
                      onClick={() => handleRemoveFile(file.id)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-2">
              <div className="flex-1 relative">
                <Textarea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="请输入您的排班需求或问题... (Shift+Enter换行，Enter发送)"
                  className="resize-none pr-20 border-2 focus:border-blue-400 rounded-xl"
                  rows={2}
                />
                
                <div className="absolute right-3 bottom-3 flex items-center gap-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileSelect}
                    className="hidden"
                    accept=".doc,.docx,.ppt,.pptx,.xls,.xlsx,.md,.txt,.pdf,.png,.jpg,.jpeg,.bmp,.gif"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-8 w-8 p-0 hover:bg-blue-50"
                    title="上传文件"
                  >
                    <Paperclip className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {isLoading ? (
                <Button
                  onClick={handleStopRequest}
                  className="h-[72px] px-6 bg-gradient-to-r from-red-500 to-orange-600 hover:from-red-600 hover:to-orange-700 shadow-lg"
                  title="停止生成"
                >
                  <StopCircle className="w-5 h-5" />
                </Button>
              ) : (
                <Button
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim() && uploadingFiles.filter(f => f.status === 'ready').length === 0}
                  className="h-[72px] px-6 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 shadow-lg"
                >
                  <Send className="w-5 h-5" />
                </Button>
              )}

              {messages.length > 0 && (
                <Button
                  variant="outline"
                  onClick={handleClearChat}
                  className="h-[72px] px-4 border-2 hover:bg-red-50 hover:border-red-300"
                  title="清空对话"
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
              )}
            </div>

            {/* <div className="mt-2 text-xs text-gray-500 text-center">
              💡 可上传员工信息表格，AI 会自动解析并更新到系统中
            </div> */}
          </div>
        </div>
      </div>

      {/* 右侧统计面板 */}
      <div className={`border-l bg-gray-50 flex-shrink-0 overflow-hidden transition-all duration-300 ease-in-out ${
        isPanelCollapsed ? 'w-12' : 'w-80'
      }`}>
        <StatsPanel onCollapsedChange={setIsPanelCollapsed} />
      </div>
    </div>
  );
}

