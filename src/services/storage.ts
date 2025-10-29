import type { Employee, ShiftRule, Schedule, ChatMessage } from '@/types';

// LocalStorage键名
const STORAGE_KEYS = {
  EMPLOYEES: 'schedule_assistant_employees',
  SHIFT_RULES: 'schedule_assistant_shift_rules',
  SCHEDULES: 'schedule_assistant_schedules',
  CHAT_MESSAGES: 'schedule_assistant_chat_messages',
  SESSION_ID: 'schedule_assistant_session_id',
};

// 通用存储方法
const setItem = <T>(key: string, data: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error('保存数据失败:', error);
  }
};

const getItem = <T>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('读取数据失败:', error);
    return defaultValue;
  }
};

// 员工管理
export const employeeStorage = {
  getAll: (): Employee[] => getItem(STORAGE_KEYS.EMPLOYEES, []),
  
  save: (employees: Employee[]): void => setItem(STORAGE_KEYS.EMPLOYEES, employees),
  
  add: (employee: Employee): Employee[] => {
    const employees = employeeStorage.getAll();
    
    // 去重：检查是否已存在同名员工
    const existingEmployee = employees.find(e => e.name === employee.name);
    if (existingEmployee) {
      console.log('👥 [去重] 员工已存在，跳过添加:', employee.name);
      return employees; // 返回现有列表，不添加重复员工
    }
    
    const newEmployee = {
      ...employee,
      id: generateId(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const updated = [...employees, newEmployee];
    employeeStorage.save(updated);
    console.log('👥 [新增] 添加新员工:', employee.name);
    return updated;
  },
  
  update: (id: string, data: Partial<Employee>): Employee[] => {
    const employees = employeeStorage.getAll();
    const updated = employees.map(emp =>
      emp.id === id ? { ...emp, ...data, updated_at: new Date().toISOString() } : emp
    );
    employeeStorage.save(updated);
    return updated;
  },
  
  delete: (id: string): Employee[] => {
    const employees = employeeStorage.getAll();
    const updated = employees.filter(emp => emp.id !== id);
    employeeStorage.save(updated);
    return updated;
  },
};

// 排班规则管理
export const shiftRuleStorage = {
  getAll: (): ShiftRule[] => getItem(STORAGE_KEYS.SHIFT_RULES, []),
  
  save: (rules: ShiftRule[]): void => setItem(STORAGE_KEYS.SHIFT_RULES, rules),
  
  add: (rule: ShiftRule): ShiftRule[] => {
    const rules = shiftRuleStorage.getAll();
    const newRule = {
      ...rule,
      id: generateId(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const updated = [...rules, newRule];
    shiftRuleStorage.save(updated);
    return updated;
  },
  
  update: (id: string, data: Partial<ShiftRule>): ShiftRule[] => {
    const rules = shiftRuleStorage.getAll();
    const updated = rules.map(rule =>
      rule.id === id ? { ...rule, ...data, updated_at: new Date().toISOString() } : rule
    );
    shiftRuleStorage.save(updated);
    return updated;
  },
  
  delete: (id: string): ShiftRule[] => {
    const rules = shiftRuleStorage.getAll();
    const updated = rules.filter(rule => rule.id !== id);
    shiftRuleStorage.save(updated);
    return updated;
  },
};

// 排班管理
export const scheduleStorage = {
  getAll: (): Schedule[] => getItem(STORAGE_KEYS.SCHEDULES, []),
  
  save: (schedules: Schedule[]): void => setItem(STORAGE_KEYS.SCHEDULES, schedules),
  
  getByDateRange: (startDate: string, endDate: string): Schedule[] => {
    const schedules = scheduleStorage.getAll();
    return schedules.filter(s => s.shift_date >= startDate && s.shift_date <= endDate);
  },
  
  add: (schedule: Schedule): Schedule[] => {
    const schedules = scheduleStorage.getAll();
    const newSchedule = {
      ...schedule,
      id: generateId(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const updated = [...schedules, newSchedule];
    scheduleStorage.save(updated);
    return updated;
  },
  
  bulkAdd: (newSchedules: Omit<Schedule, 'id' | 'created_at' | 'updated_at'>[]): Schedule[] => {
    const schedules = scheduleStorage.getAll();
    
    // 去重逻辑：检查是否已存在相同的排班记录（基于员工ID、日期、班次类型）
    const existingKeys = new Set(
      schedules.map(s => `${s.employee_id}_${s.shift_date}_${s.shift_type}`)
    );
    
    // 过滤掉重复的排班记录
    const uniqueNewSchedules = newSchedules.filter(s => {
      const key = `${s.employee_id}_${s.shift_date}_${s.shift_type}`;
      return !existingKeys.has(key);
    });
    
    console.log('📊 [去重] 新排班总数:', newSchedules.length, '去重后:', uniqueNewSchedules.length, '重复:', newSchedules.length - uniqueNewSchedules.length);
    
    const created = uniqueNewSchedules.map(s => ({
      ...s,
      id: generateId(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));
    const updated = [...schedules, ...created];
    scheduleStorage.save(updated);
    return updated;
  },
  
  delete: (id: string): Schedule[] => {
    const schedules = scheduleStorage.getAll();
    const updated = schedules.filter(s => s.id !== id);
    scheduleStorage.save(updated);
    return updated;
  },
  
  deleteByDateRange: (startDate: string, endDate: string): Schedule[] => {
    const schedules = scheduleStorage.getAll();
    const updated = schedules.filter(s => s.shift_date < startDate || s.shift_date > endDate);
    scheduleStorage.save(updated);
    return updated;
  },
};

// 聊天消息管理
export const chatStorage = {
  getAll: (): ChatMessage[] => getItem(STORAGE_KEYS.CHAT_MESSAGES, []),
  
  save: (messages: ChatMessage[]): void => setItem(STORAGE_KEYS.CHAT_MESSAGES, messages),
  
  add: (message: ChatMessage): ChatMessage[] => {
    const messages = chatStorage.getAll();
    const updated = [...messages, message];
    chatStorage.save(updated);
    return updated;
  },
  
  clear: (): void => {
    chatStorage.save([]);
  },
};

// 会话ID管理
export const sessionStorage = {
  get: (): string | null => localStorage.getItem(STORAGE_KEYS.SESSION_ID),
  
  set: (sessionId: string): void => {
    localStorage.setItem(STORAGE_KEYS.SESSION_ID, sessionId);
  },
  
  clear: (): void => {
    localStorage.removeItem(STORAGE_KEYS.SESSION_ID);
  },
};

// 生成唯一ID
const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

