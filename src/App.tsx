/*
 * @Author: niuge 694838286@qq.com
 * @Date: 2025-10-20 20:22:46
 * @LastEditors: niuge 694838286@qq.com
 * @LastEditTime: 2025-10-20 23:53:02
 * @FilePath: \智能排班智能体20251020 (2)\智能排班智能体20251020\智能排班智能体\智能排班智能体\schedule-assistant\src\App.tsx
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useEffect, useState, useCallback } from 'react';
import Layout from '@/components/Layout';
import FloatingAIAssistant from '@/components/FloatingAIAssistant';
import WelcomeDialog from '@/components/WelcomeDialog';
import BookingAlertDialog from '@/components/BookingAlertDialog';
import type { BookingAlert } from '@/types';
import AIAssistant from '@/pages/AIAssistant';
import Employees from '@/pages/Employees';
import ShiftRules from '@/pages/ShiftRules';
import Schedules from '@/pages/Schedules';
import WorkloadAnalysis from '@/pages/WorkloadAnalysis';
import ConfigParams from '@/pages/ConfigParams';

function App() {
  const [showWelcome, setShowWelcome] = useState(false);
  const [bookingAlert, setBookingAlert] = useState<BookingAlert | null>(null);
  const [showBookingAlert, setShowBookingAlert] = useState(false);

  // 检查是否是今天首次访问 - 使用useCallback优化
  const checkFirstVisitToday = useCallback(() => {
    const today = new Date().toDateString();
    const lastVisit = localStorage.getItem('last_visit_date');
    
    if (lastVisit !== today) {
      // 今天首次访问，显示欢迎对话框
      localStorage.setItem('last_visit_date', today);
      
      // 延迟1秒显示，让页面先加载
      setTimeout(() => {
        setShowWelcome(true);
      }, 1000);
    }
  }, []);

  // 处理预定变更 - 使用useCallback优化
  const handleBookingChange = useCallback((event: CustomEvent<BookingAlert>) => {
    setBookingAlert(event.detail);
    setShowBookingAlert(true);
  }, []);

  useEffect(() => {
    // 检查是否是今天首次访问
    checkFirstVisitToday();

    // 监听预定变更事件
    window.addEventListener('bookingChange', handleBookingChange as EventListener);

    return () => {
      window.removeEventListener('bookingChange', handleBookingChange as EventListener);
    };
  }, [checkFirstVisitToday, handleBookingChange]);

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<AIAssistant />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/rules" element={<ShiftRules />} />
          <Route path="/schedules" element={<Schedules />} />
          <Route path="/workload" element={<WorkloadAnalysis />} />
          <Route path="/config" element={<ConfigParams />} />
        </Routes>
      </Layout>
      <FloatingAIAssistant />
      
      {/* 欢迎对话框 */}
      <WelcomeDialog 
        open={showWelcome} 
        onClose={() => setShowWelcome(false)} 
      />
      
      {/* 预定变更提醒 */}
      <BookingAlertDialog
        open={showBookingAlert}
        onClose={() => setShowBookingAlert(false)}
        alert={bookingAlert}
      />
      
      <Toaster position="top-right" richColors />
    </BrowserRouter>
  );
}

export default App;

