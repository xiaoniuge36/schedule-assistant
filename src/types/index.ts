// 员工信息
export interface Employee {
  id: string;
  name: string;
  position: string;
  status: 'active' | 'inactive';
  skills?: string[];
  staff_id?: string; // 员工编号
  store_code?: string; // 门店编号
  store_name?: string; // 门店名称
  preferences?: string | null; // 偏好设置
  created_at?: string;
  updated_at?: string;
}

// 排班规则
export interface ShiftRule {
  id: string;
  name: string;
  position: string;
  shift_type: string;
  start_time: string;
  end_time: string;
  required_count: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

// 排班记录
export interface Schedule {
  id: string;
  employee_id: string;
  shift_date: string;
  shift_type: string;
  start_time: string;
  end_time: string;
  position: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  created_at?: string;
  updated_at?: string;
}

// 带员工信息的排班记录
export interface ScheduleWithEmployee extends Schedule {
  employee?: Employee;
}

// 聊天消息
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  files?: UploadedFile[];
}

// 上传文件
export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
  session_file_id?: string;
  status: 'uploading' | 'ready' | 'error';
}

// 百炼API响应
export interface DashScopeResponse {
  output: {
    text: string;
    finish_reason: string;
    session_id?: string;
    thoughts?: any;
    doc_references?: any;
  };
  usage?: {
    models?: Array<{
      input_tokens: number;
      output_tokens: number;
    }>;
  };
  request_id: string;
}

// 百炼API请求参数
export interface DashScopeRequest {
  prompt: string;
  session_id?: string;
  session_file_ids?: string[];
  has_thoughts?: boolean;
}

// 预定提醒
export interface BookingAlert {
  id: string;
  date: string;
  bookingType: 'team' | 'vip' | 'event';
  guestCount: number;
  description: string;
  timestamp: number;
}

// 请假提醒
export interface LeaveAlert {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveDate: string;
  leaveType: 'sick' | 'personal' | 'annual';
  reason: string;
  timestamp: number;
  scheduleId?: string; // 关联的排班ID
}

