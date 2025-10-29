/**
 * 排班工具函数
 * 根据酒店排班规则提供统一的时间处理和计算逻辑
 */

/**
 * 班次时间配置 - 根据酒店排班规则
 */
export const SHIFT_TIMES = {
  早班: { start: '07:00', end: '15:00' },
  白班: { start: '07:00', end: '19:00' },
  中班: { start: '12:00', end: '20:00' },
  晚班: { start: '14:00', end: '22:00' },
  夜班: { start: '19:00', end: '07:00' }, // 跨天
  全天_前台: { start: '07:00', end: '19:00' },
  全天_客房: { start: '07:00', end: '19:00' },
  全天_餐饮: { start: '07:00', end: '19:00' },
  全天_销售: { start: '14:00', end: '23:00' },
  全天_店助: { start: '14:00', end: '23:00' },
} as const;

/**
 * 酒店排班时间段定义
 */
export const TIME_PERIODS = {
  早餐时段: { start: '07:00', end: '10:00' },
  入住高峰: { start: '17:00', end: '22:00' },
  入住低峰: { start: '07:00', end: '17:00' },
  离店高峰: { start: '06:00', end: '14:00' },
  离店低峰: { start: '14:00', end: '18:00' },
} as const;

/**
 * 获取班次的默认时间
 * @param shiftType 班次类型
 * @param position 岗位
 * @returns 开始和结束时间
 */
export function getShiftTime(shiftType: string, position?: string): { start: string; end: string } {
  if (shiftType === '全天' && position) {
    const key = `全天_${position}` as keyof typeof SHIFT_TIMES;
    return SHIFT_TIMES[key] || SHIFT_TIMES.全天_前台;
  }
  
  const key = shiftType as keyof typeof SHIFT_TIMES;
  return SHIFT_TIMES[key] || SHIFT_TIMES.白班;
}

/**
 * 计算班次工时（处理跨天情况）
 * @param startTime 开始时间 (HH:mm)
 * @param endTime 结束时间 (HH:mm)
 * @returns 工作小时数
 */
export function calculateWorkHours(startTime: string, endTime: string): number {
  const start = new Date(`2000-01-01 ${startTime}`);
  const end = new Date(`2000-01-01 ${endTime}`);
  let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  
  // 处理跨天情况（如夜班：19:00-07:00）
  if (hours < 0) {
    hours += 24;
  }
  
  // 确保工时合理（0-24小时）
  return Math.max(0, Math.min(24, hours));
}

/**
 * 将时间字符串转换为分钟数（用于排序）
 * @param time 时间字符串 (HH:mm)
 * @returns 分钟数
 */
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * 比较两个时间的先后顺序
 * @param time1 时间1
 * @param time2 时间2
 * @returns 排序值（负数表示time1在前）
 */
export function compareTime(time1: string, time2: string): number {
  return timeToMinutes(time1) - timeToMinutes(time2);
}

/**
 * 获取班次颜色样式
 * @param shiftType 班次类型
 * @returns Tailwind CSS类名
 */
export function getShiftColorClass(shiftType: string): string {
  const colorMap: Record<string, string> = {
    早班: 'bg-orange-100 text-orange-800 border-orange-300',
    白班: 'bg-blue-100 text-blue-800 border-blue-300',
    中班: 'bg-green-100 text-green-800 border-green-300',
    晚班: 'bg-purple-100 text-purple-800 border-purple-300',
    夜班: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    全天: 'bg-amber-100 text-amber-800 border-amber-300',
    休息: 'bg-gray-100 text-gray-600 border-gray-300',
  };
  
  return colorMap[shiftType] || 'bg-gray-100 text-gray-800 border-gray-300';
}

/**
 * 获取岗位颜色样式
 * @param position 岗位名称
 * @returns Tailwind CSS类名
 */
export function getPositionColorClass(position: string): string {
  const colorMap: Record<string, string> = {
    前台: 'bg-orange-50 border-l-4 border-orange-400',
    客房: 'bg-cyan-50 border-l-4 border-cyan-400',
    餐饮: 'bg-pink-50 border-l-4 border-pink-400',
    店助: 'bg-green-50 border-l-4 border-green-400',
    销售: 'bg-indigo-50 border-l-4 border-indigo-400',
  };
  
  return colorMap[position] || 'bg-gray-50 border-l-4 border-gray-400';
}

/**
 * 判断时间是否在某个时段内
 * @param time 时间 (HH:mm)
 * @param periodStart 时段开始 (HH:mm)
 * @param periodEnd 时段结束 (HH:mm)
 * @returns 是否在时段内
 */
export function isTimeInPeriod(time: string, periodStart: string, periodEnd: string): boolean {
  const timeMinutes = timeToMinutes(time);
  const startMinutes = timeToMinutes(periodStart);
  const endMinutes = timeToMinutes(periodEnd);
  
  // 处理跨天情况
  if (endMinutes < startMinutes) {
    return timeMinutes >= startMinutes || timeMinutes <= endMinutes;
  }
  
  return timeMinutes >= startMinutes && timeMinutes <= endMinutes;
}

/**
 * 格式化工时显示
 * @param hours 小时数
 * @returns 格式化后的字符串
 */
export function formatWorkHours(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  
  if (m === 0) {
    return `${h}小时`;
  }
  
  return `${h}小时${m}分钟`;
}

/**
 * 班次描述（显示时间）
 * @param shiftType 班次类型
 * @param position 岗位
 * @returns 带时间的班次描述
 */
export function getShiftDescription(shiftType: string, position?: string): string {
  const time = getShiftTime(shiftType, position);
  return `${shiftType} (${time.start}-${time.end})`;
}

