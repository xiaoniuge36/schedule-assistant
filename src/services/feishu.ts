import axios from 'axios';
import type { Schedule, Employee } from '@/types';

// 飞书机器人 Webhook 地址
const FEISHU_WEBHOOK_URL = 'https://open.feishu.cn/open-apis/bot/v2/hook/xxxxxxxxxxxxxxxxx';

/**
 * 发送文本消息到飞书
 */
export const sendTextMessage = async (text: string): Promise<boolean> => {
  try {
    const response = await axios.post(FEISHU_WEBHOOK_URL, {
      msg_type: 'text',
      content: {
        text: text,
      },
    });

    return response.data.code === 0;
  } catch (error) {
    console.error('发送飞书消息失败:', error);
    return false;
  }
};

/**
 * 发送富文本消息到飞书
 */
export const sendRichTextMessage = async (title: string, content: string): Promise<boolean> => {
  try {
    const response = await axios.post(FEISHU_WEBHOOK_URL, {
      msg_type: 'post',
      content: {
        post: {
          zh_cn: {
            title: title,
            content: [
              [
                {
                  tag: 'text',
                  text: content,
                },
              ],
            ],
          },
        },
      },
    });

    return response.data.code === 0;
  } catch (error) {
    console.error('发送飞书富文本消息失败:', error);
    return false;
  }
};

/**
 * 发送排班结果卡片到飞书
 */
export const sendScheduleCard = async (
  schedules: Schedule[],
  employees: Employee[],
  startDate: string,
  endDate: string
): Promise<boolean> => {
  try {
    // 按日期分组排班
    const schedulesByDate = schedules.reduce((acc, schedule) => {
      if (!acc[schedule.shift_date]) {
        acc[schedule.shift_date] = [];
      }
      acc[schedule.shift_date].push(schedule);
      return acc;
    }, {} as Record<string, Schedule[]>);

    // 统计数据
    const totalDays = Object.keys(schedulesByDate).length;
    const totalShifts = schedules.length;
    const totalEmployees = new Set(schedules.map(s => s.employee_id)).size;

    // 构建卡片元素
    const elements: any[] = [];

    // 1. 概览信息卡片
    elements.push({
      tag: 'div',
      text: {
        tag: 'lark_md',
        content: `📅 **排班周期**\n${startDate} ~ ${endDate}（共 ${totalDays} 天）\n\n📊 **统计概览**\n• 排班记录：${totalShifts} 条\n• 参与员工：${totalEmployees} 人\n• 平均每天：${Math.round(totalShifts / totalDays)} 个班次`,
      },
    });

    elements.push({ tag: 'hr' });

    // 2. 每日排班详情
    const dates = Object.keys(schedulesByDate).sort();
    
    // 将日期分组，每3天一组
    for (let i = 0; i < dates.length; i += 3) {
      const dateGroup = dates.slice(i, i + 3);
      
      dateGroup.forEach((date, index) => {
        const daySchedules = schedulesByDate[date];
        const weekDay = getWeekDay(date);
        const isWeekend = weekDay === '周六' || weekDay === '周日';
        
        // 日期标题
        let dateContent = `${isWeekend ? '🌟 ' : '📌 '}**${date} ${weekDay}** （${daySchedules.length} 个班次）\n\n`;

        // 按岗位和班次分组
        const grouped = groupSchedulesByPositionAndShift(daySchedules, employees);
        grouped.forEach((group) => {
          // 使用表情符号区分不同班次
          let shiftIcon = '🌞';
          if (group.shift_type.includes('晚') || group.shift_type.includes('夜')) {
            shiftIcon = '🌙';
          } else if (group.shift_type.includes('中')) {
            shiftIcon = '☀️';
          }

          dateContent += `${shiftIcon} **${group.position} - ${group.shift_type}** (${group.start_time}-${group.end_time})\n`;
          dateContent += `   👤 ${group.employees.join(' • ')}\n\n`;
        });

        elements.push({
          tag: 'div',
          text: {
            tag: 'lark_md',
            content: dateContent.trim(),
          },
        });

        // 每个日期之间添加分隔线（除了最后一个）
        if (!(i + index === dates.length - 1)) {
          elements.push({ 
            tag: 'hr',
            style: {
              margin: '8px 0',
            },
          });
        }
      });

      // 每组之间添加更明显的分隔
      if (i + 3 < dates.length) {
        elements.push({ tag: 'hr' });
      }
    }

    elements.push({ tag: 'hr' });

    // 3. 员工排班统计
    const employeeStats = calculateEmployeeStats(schedules, employees);
    let statsContent = '👥 **员工排班统计**\n\n';
    
    // 将员工分为两列显示
    const halfLength = Math.ceil(employeeStats.length / 2);
    for (let i = 0; i < halfLength; i++) {
      const leftStat = employeeStats[i];
      const rightStat = employeeStats[i + halfLength];
      
      let line = `• ${leftStat.name}：${leftStat.count} 天`;
      if (rightStat) {
        line += `    • ${rightStat.name}：${rightStat.count} 天`;
      }
      statsContent += line + '\n';
    }

    elements.push({
      tag: 'div',
      text: {
        tag: 'lark_md',
        content: statsContent,
      },
    });

    elements.push({ tag: 'hr' });

    // 4. 底部信息
    elements.push({
      tag: 'note',
      elements: [
        {
          tag: 'plain_text',
          content: `🤖 由华小班自动生成 | ⏰ ${new Date().toLocaleString('zh-CN', { 
            year: 'numeric',
            month: '2-digit', 
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
          })}`,
        },
      ],
    });

    // 5. 添加操作按钮
    elements.push({
      tag: 'action',
      actions: [
        {
          tag: 'button',
          text: {
            tag: 'plain_text',
            content: '📱 查看详情',
          },
          type: 'primary',
          url: 'http://localhost:9001/schedules',
        },
        {
          tag: 'button',
          text: {
            tag: 'plain_text',
            content: '📊 工作量分析',
          },
          type: 'default',
          url: 'http://localhost:9001/workload',
        },
      ],
    });

    // 发送卡片消息
    const response = await axios.post(FEISHU_WEBHOOK_URL, {
      msg_type: 'interactive',
      card: {
        config: {
          wide_screen_mode: true,
          enable_forward: true,
        },
        header: {
          title: {
            tag: 'plain_text',
            content: '✨ 智能排班结果通知',
          },
          template: 'turquoise',
        },
        elements,
      },
    });

    return response.data.code === 0;
  } catch (error) {
    console.error('发送飞书排班卡片失败:', error);
    return false;
  }
};

/**
 * 发送简化版排班通知
 */
export const sendSimpleScheduleNotification = async (
  scheduleCount: number,
  startDate: string,
  endDate: string
): Promise<boolean> => {
  try {
    // 使用卡片形式的简化通知，更美观
    const response = await axios.post(FEISHU_WEBHOOK_URL, {
      msg_type: 'interactive',
      card: {
        config: {
          wide_screen_mode: true,
        },
        header: {
          title: {
            tag: 'plain_text',
            content: '✅ 排班生成成功',
          },
          template: 'green',
        },
        elements: [
          {
            tag: 'div',
            text: {
              tag: 'lark_md',
              content: `📅 **排班周期**\n${startDate} ~ ${endDate}\n\n📊 **排班结果**\n✅ 成功生成 **${scheduleCount}** 条排班记录`,
            },
          },
          {
            tag: 'hr',
          },
          {
            tag: 'note',
            elements: [
              {
                tag: 'plain_text',
                content: `⏰ 生成时间：${new Date().toLocaleString('zh-CN', {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false
                })}`,
              },
            ],
          },
          {
            tag: 'action',
            actions: [
              {
                tag: 'button',
                text: {
                  tag: 'plain_text',
                  content: '📋 查看排班表',
                },
                type: 'primary',
                url: 'http://localhost:9001/schedules',
              },
            ],
          },
        ],
      },
    });

    return response.data.code === 0;
  } catch (error) {
    console.error('发送飞书简化通知失败:', error);
    return false;
  }
};

// ========== 辅助函数 ==========

/**
 * 获取星期几
 */
function getWeekDay(dateStr: string): string {
  const date = new Date(dateStr);
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return days[date.getDay()];
}

/**
 * 按岗位和班次分组排班
 */
function groupSchedulesByPositionAndShift(
  schedules: Schedule[],
  employees: Employee[]
): Array<{
  position: string;
  shift_type: string;
  start_time: string;
  end_time: string;
  employees: string[];
}> {
  const grouped: Record<string, {
    position: string;
    shift_type: string;
    start_time: string;
    end_time: string;
    employees: string[];
  }> = {};

  schedules.forEach((schedule) => {
    const key = `${schedule.position}-${schedule.shift_type}`;
    if (!grouped[key]) {
      grouped[key] = {
        position: schedule.position,
        shift_type: schedule.shift_type,
        start_time: schedule.start_time,
        end_time: schedule.end_time,
        employees: [],
      };
    }

    const employee = employees.find((e) => e.id === schedule.employee_id);
    if (employee) {
      grouped[key].employees.push(employee.name);
    }
  });

  return Object.values(grouped);
}

/**
 * 计算每个员工的排班统计
 */
function calculateEmployeeStats(
  schedules: Schedule[],
  employees: Employee[]
): Array<{ name: string; count: number }> {
  const stats: Record<string, number> = {};

  schedules.forEach((schedule) => {
    if (!stats[schedule.employee_id]) {
      stats[schedule.employee_id] = 0;
    }
    stats[schedule.employee_id]++;
  });

  return employees
    .filter((emp) => stats[emp.id])
    .map((emp) => ({
      name: emp.name,
      count: stats[emp.id],
    }))
    .sort((a, b) => b.count - a.count);
}

/**
 * 发送员工个人排班卡片到飞书
 */
export const sendEmployeeScheduleCard = async (
  employeeId: string,
  schedules: Schedule[],
  employees: Employee[],
  startDate: string,
  endDate: string
): Promise<boolean> => {
  try {
    const employee = employees.find(e => e.id === employeeId);
    if (!employee) {
      console.error('未找到员工信息');
      return false;
    }

    // 按日期分组排班
    const schedulesByDate = schedules.reduce((acc, schedule) => {
      if (!acc[schedule.shift_date]) {
        acc[schedule.shift_date] = [];
      }
      acc[schedule.shift_date].push(schedule);
      return acc;
    }, {} as Record<string, Schedule[]>);

    // 统计数据
    const totalDays = schedules.length;
    let totalHours = 0;
    schedules.forEach(s => {
      const start = new Date(`2000-01-01 ${s.start_time}`);
      const end = new Date(`2000-01-01 ${s.end_time}`);
      let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      if (hours < 0) hours += 24;
      totalHours += hours;
    });

    // 构建卡片元素
    const elements: any[] = [];

    // 1. 概览信息
    elements.push({
      tag: 'div',
      text: {
        tag: 'lark_md',
        content: `👤 **员工姓名**\n${employee.name}\n\n📅 **排班周期**\n${startDate} ~ ${endDate}\n\n📊 **排班统计**\n• 排班天数：${totalDays} 天\n• 工作时长：${totalHours.toFixed(1)} 小时\n• 岗位：${employee.position}`,
      },
    });

    elements.push({ tag: 'hr' });

    // 2. 详细排班信息
    const dates = Object.keys(schedulesByDate).sort();
    
    let scheduleContent = '📋 **排班详情**\n\n';
    dates.forEach((date) => {
      const daySchedules = schedulesByDate[date];
      const weekDay = getWeekDay(date);
      const isWeekend = weekDay === '周六' || weekDay === '周日';
      
      daySchedules.forEach(schedule => {
        let shiftIcon = '🌞';
        if (schedule.shift_type.includes('晚') || schedule.shift_type.includes('夜')) {
          shiftIcon = '🌙';
        } else if (schedule.shift_type.includes('中')) {
          shiftIcon = '☀️';
        }

        scheduleContent += `${isWeekend ? '🌟 ' : '📌 '}**${date} ${weekDay}**\n`;
        scheduleContent += `${shiftIcon} ${schedule.position} - ${schedule.shift_type} (${schedule.start_time}-${schedule.end_time})\n\n`;
      });
    });

    elements.push({
      tag: 'div',
      text: {
        tag: 'lark_md',
        content: scheduleContent.trim(),
      },
    });

    elements.push({ tag: 'hr' });

    // 3. 温馨提示
    elements.push({
      tag: 'note',
      elements: [
        {
          tag: 'plain_text',
          content: `💡 温馨提示：请提前做好工作安排，如有特殊情况请及时与店长沟通调整`,
        },
      ],
    });

    elements.push({ tag: 'hr' });

    // 4. 底部信息
    elements.push({
      tag: 'note',
      elements: [
        {
          tag: 'plain_text',
          content: `🤖 由华小班自动生成 | ⏰ ${new Date().toLocaleString('zh-CN', { 
            year: 'numeric',
            month: '2-digit', 
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
          })}`,
        },
      ],
    });

    // 5. 添加操作按钮
    elements.push({
      tag: 'action',
      actions: [
        {
          tag: 'button',
          text: {
            tag: 'plain_text',
            content: '📱 查看完整排班表',
          },
          type: 'primary',
          url: 'http://localhost:9001/schedules',
        },
      ],
    });

    // 发送卡片消息
    const response = await axios.post(FEISHU_WEBHOOK_URL, {
      msg_type: 'interactive',
      card: {
        config: {
          wide_screen_mode: true,
          enable_forward: true,
        },
        header: {
          title: {
            tag: 'plain_text',
            content: '📅 个人排班通知',
          },
          template: 'blue',
        },
        elements,
      },
    });

    return response.data.code === 0;
  } catch (error) {
    console.error('发送员工个人排班卡片失败:', error);
    return false;
  }
};

/**
 * 批量发送员工个人排班通知
 */
export const sendAllEmployeeSchedules = async (
  schedules: Schedule[],
  employees: Employee[],
  startDate: string,
  endDate: string
): Promise<{ success: number; failed: number }> => {
  const result = { success: 0, failed: 0 };
  
  // 按员工分组
  const schedulesByEmployee: Record<string, Schedule[]> = {};
  schedules.forEach(schedule => {
    if (!schedulesByEmployee[schedule.employee_id]) {
      schedulesByEmployee[schedule.employee_id] = [];
    }
    schedulesByEmployee[schedule.employee_id].push(schedule);
  });

  // 为每个员工发送通知
  for (const [employeeId, employeeSchedules] of Object.entries(schedulesByEmployee)) {
    const success = await sendEmployeeScheduleCard(
      employeeId,
      employeeSchedules,
      employees,
      startDate,
      endDate
    );
    
    if (success) {
      result.success++;
      // 添加延迟避免频繁请求
      await new Promise(resolve => setTimeout(resolve, 500));
    } else {
      result.failed++;
    }
  }

  return result;
};

