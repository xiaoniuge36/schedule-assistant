import { useState, useRef, useEffect, memo, useCallback } from 'react';
import { MessageCircle, Sparkles } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

function FloatingAIAssistant() {
  const navigate = useNavigate();
  const location = useLocation();
  const [position, setPosition] = useState({ x: window.innerWidth - 140, y: window.innerHeight - 180 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const floatingRef = useRef<HTMLDivElement>(null);
  const hasMoved = useRef(false); // 用于跟踪是否真正发生了拖动
  const startPosition = useRef({ x: 0, y: 0 }); // 记录开始拖动时的位置

  // 处理鼠标按下 - 使用useCallback优化
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!floatingRef.current) return;
    
    const rect = floatingRef.current.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    
    // 记录起始位置
    startPosition.current = { x: e.clientX, y: e.clientY };
    hasMoved.current = false;
    setIsDragging(true);
    e.preventDefault();
  }, []);

  // 处理鼠标移动
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;

      // 计算移动距离
      const moveDistance = Math.sqrt(
        Math.pow(e.clientX - startPosition.current.x, 2) + 
        Math.pow(e.clientY - startPosition.current.y, 2)
      );

      // 如果移动距离超过5px，认为是拖动而非点击
      if (moveDistance > 5) {
        hasMoved.current = true;
      }

      const newX = e.clientX - dragOffset.x;
      const newY = e.clientY - dragOffset.y;

      // 限制在屏幕范围内
      const maxX = window.innerWidth - 70;
      const maxY = window.innerHeight - 70;

      setPosition({
        x: Math.max(10, Math.min(newX, maxX)),
        y: Math.max(10, Math.min(newY, maxY)),
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  // 在AI助手页面，小人不可点击跳转（因为已经在该页面）
  const isOnAIPage = location.pathname === '/';

  // 处理点击 - 使用useCallback优化
  const handleClick = useCallback(() => {
    // 只有在没有发生拖动时才导航，且不在AI助手页面
    if (!hasMoved.current && !isOnAIPage) {
      navigate('/');
    }
  }, [isOnAIPage, navigate]);

  // 监听窗口大小变化，确保悬浮小人始终在可见区域
  useEffect(() => {
    const handleResize = () => {
      setPosition(prev => ({
        x: Math.min(prev.x, window.innerWidth - 140),
        y: Math.min(prev.y, window.innerHeight - 140)
      }));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div
      ref={floatingRef}
      className={`fixed z-50 cursor-pointer group ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transition: isDragging ? 'none' : 'transform 0.3s ease-out',
        willChange: isDragging ? 'transform' : 'auto',
      }}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative" style={{ transform: 'translateZ(0)' }}>
        {/* 柔和的背景光晕 - 优化性能 */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 via-purple-400/15 to-cyan-400/20 blur-2xl animate-pulse scale-125" style={{ animationDuration: '4s', willChange: 'opacity' }}></div>
        
        {/* 主要小人容器 - 无圆圈背景 */}
        <div className="relative w-32 h-40 flex items-center justify-center">
          {/* 小人图片容器 - 添加悬浮动画 */}
          <div className="relative w-full h-full floating-assistant-animate">
            {/* 小人图片 */}
            <img 
              src="/悬浮人物.png" 
              alt="AI助手华小班" 
              className="relative w-full h-full object-contain transform group-hover:scale-110 transition-all duration-500 ease-out floating-assistant-sway"
              style={{
                filter: 'drop-shadow(0 8px 20px rgba(59, 130, 246, 0.25)) drop-shadow(0 0 10px rgba(168, 85, 247, 0.15))',
              }}
            />
            
            {/* 动态光点环绕 - 左侧 */}
            <div className="absolute top-1/4 -left-2 w-2 h-2 bg-cyan-400 rounded-full animate-ping opacity-70" style={{ animationDuration: '2s', animationDelay: '0s' }}></div>
            <div className="absolute top-1/2 -left-1 w-1.5 h-1.5 bg-blue-400 rounded-full animate-ping opacity-60" style={{ animationDuration: '2.5s', animationDelay: '0.7s' }}></div>
            
            {/* 动态光点环绕 - 右侧 */}
            <div className="absolute top-1/3 -right-2 w-2 h-2 bg-purple-400 rounded-full animate-ping opacity-70" style={{ animationDuration: '2.2s', animationDelay: '0.3s' }}></div>
            <div className="absolute top-2/3 -right-1 w-1.5 h-1.5 bg-pink-400 rounded-full animate-ping opacity-60" style={{ animationDuration: '2.8s', animationDelay: '1s' }}></div>
            
            {/* 动态光点环绕 - 顶部 */}
            <div className="absolute top-4 left-1/4 w-1.5 h-1.5 bg-yellow-400 rounded-full animate-ping opacity-60" style={{ animationDuration: '2.3s', animationDelay: '0.5s' }}></div>
            <div className="absolute top-6 right-1/4 w-1 h-1 bg-indigo-400 rounded-full animate-ping opacity-50" style={{ animationDuration: '3s', animationDelay: '1.2s' }}></div>
            
            {/* 底部投影 */}
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-24 h-3 bg-gradient-to-t from-slate-900/25 to-transparent rounded-full blur-md"></div>
          </div>
          
          {/* 装饰星星 */}
          <Sparkles className="absolute top-2 right-4 w-5 h-5 text-yellow-400 animate-bounce z-20" style={{ animationDuration: '2s' }} />
          <Sparkles className="absolute top-0 left-6 w-4 h-4 text-cyan-400 animate-pulse z-20" style={{ animationDelay: '0.5s' }} />
          <Sparkles className="absolute bottom-8 left-2 w-3.5 h-3.5 text-pink-400 animate-bounce z-20" style={{ animationDuration: '2.5s', animationDelay: '1s' }} />
          
          {/* 消息气泡提示 */}
          <div className="absolute -right-1 top-6 animate-bounce z-20" style={{ animationDuration: '3s' }}>
            <div className="relative bg-white rounded-full p-2 shadow-lg border-2 border-blue-400">
              <MessageCircle className="w-4 h-4 text-blue-600" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse"></div>
            </div>
          </div>
        </div>

        {/* 提示文字 - 更精美的样式 */}
        {isHovered && !isDragging && (
          <div className="absolute right-full mr-4 top-1/2 -translate-y-1/2 whitespace-nowrap animate-in slide-in-from-right-2 fade-in duration-200">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm px-4 py-2.5 rounded-xl shadow-2xl border border-white/20">
              <div className="flex items-center gap-2">
                <span className="font-medium">嗨！我是华小班</span>
                <MessageCircle className="w-4 h-4" />
              </div>
              <p className="text-xs text-blue-100 mt-0.5">
                {isOnAIPage ? '随时为您服务' : '点击与我对话'}
              </p>
              {/* 箭头 */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2">
                <div className="w-0 h-0 border-t-8 border-t-transparent border-b-8 border-b-transparent border-l-8 border-l-purple-600"></div>
              </div>
            </div>
          </div>
        )}

        {/* 拖拽提示 - 优化样式 */}
        {isDragging && (
          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-3 whitespace-nowrap animate-in fade-in zoom-in-50">
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs px-3 py-2 rounded-lg shadow-xl border border-white/30">
              <div className="flex items-center gap-1.5">
                <span>松开鼠标放置</span>
                <span className="text-lg">✋</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// 使用memo包装以减少不必要的重渲染
export default memo(FloatingAIAssistant);
