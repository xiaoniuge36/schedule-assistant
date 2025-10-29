import { useState, useEffect } from 'react';
import { X, ZoomIn, ZoomOut, RotateCw, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ImagePreviewProps {
  open: boolean;
  onClose: () => void;
  imageSrc: string;
  title?: string;
  description?: string;
}

export default function ImagePreview({ 
  open, 
  onClose, 
  imageSrc, 
  title = '图片预览',
  description 
}: ImagePreviewProps) {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (open) {
      // 重置缩放和旋转
      setScale(1);
      setRotation(0);
      
      // 禁止页面滚动
      document.body.style.overflow = 'hidden';
    } else {
      // 恢复页面滚动
      document.body.style.overflow = 'auto';
    }

    // 清理函数
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [open]);

  // 键盘事件处理
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case '+':
        case '=':
          handleZoomIn();
          break;
        case '-':
        case '_':
          handleZoomOut();
          break;
        case 'r':
        case 'R':
          handleRotate();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, scale, rotation]);

  const handleZoomIn = () => {
    setScale(prev => Math.min(prev + 0.25, 5)); // 最大放大5倍
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev - 0.25, 0.25)); // 最小缩小到0.25倍
  };

  const handleRotate = () => {
    setRotation(prev => (prev + 90) % 360);
  };

  const handleReset = () => {
    setScale(1);
    setRotation(0);
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = imageSrc;
    link.download = title || 'image.jpg';
    link.click();
  };

  if (!open) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/95 backdrop-blur-sm z-[100] flex flex-col"
      onClick={onClose}
    >
      {/* 顶部工具栏 */}
      <div 
        className="bg-black/50 border-b border-white/10 px-4 py-3 flex items-center justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          {description && (
            <span className="text-sm text-gray-300">{description}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* 缩放控制 */}
          <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-1.5">
            <Button
              size="sm"
              variant="ghost"
              onClick={handleZoomOut}
              className="h-8 w-8 p-0 text-white hover:bg-white/20"
              title="缩小 (-)"
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            <span className="text-white text-sm font-medium min-w-[60px] text-center">
              {Math.round(scale * 100)}%
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleZoomIn}
              className="h-8 w-8 p-0 text-white hover:bg-white/20"
              title="放大 (+)"
            >
              <ZoomIn className="w-4 h-4" />
            </Button>
          </div>

          {/* 旋转按钮 */}
          <Button
            size="sm"
            variant="ghost"
            onClick={handleRotate}
            className="h-8 w-8 p-0 text-white hover:bg-white/20"
            title="旋转 (R)"
          >
            <RotateCw className="w-4 h-4" />
          </Button>

          {/* 下载按钮 */}
          <Button
            size="sm"
            variant="ghost"
            onClick={handleDownload}
            className="h-8 w-8 p-0 text-white hover:bg-white/20"
            title="下载图片"
          >
            <Download className="w-4 h-4" />
          </Button>

          {/* 重置按钮 */}
          <Button
            size="sm"
            variant="ghost"
            onClick={handleReset}
            className="text-white hover:bg-white/20 px-3"
            title="重置"
          >
            重置
          </Button>

          {/* 关闭按钮 */}
          <Button
            size="sm"
            variant="ghost"
            onClick={onClose}
            className="h-8 w-8 p-0 text-white hover:bg-white/20"
            title="关闭 (ESC)"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* 图片显示区域 */}
      <div 
        className="flex-1 flex items-center justify-center overflow-hidden p-8"
        onClick={onClose}
      >
        <div 
          className="relative transition-transform duration-300 ease-out cursor-move"
          style={{
            transform: `scale(${scale}) rotate(${rotation}deg)`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <img 
            src={imageSrc}
            alt={title}
            className="max-w-full max-h-full object-contain select-none"
            draggable={false}
            style={{
              maxWidth: '90vw',
              maxHeight: '80vh',
            }}
          />
        </div>
      </div>

      {/* 底部提示 */}
      <div 
        className="bg-black/50 border-t border-white/10 px-6 py-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-center gap-6 text-sm text-gray-300">
          <span>💡 点击图片外区域关闭</span>
          <span>|</span>
          <span>⌨️ ESC 关闭 • +/- 缩放 • R 旋转</span>
          <span>|</span>
          <span>🖱️ 鼠标滚轮可缩放</span>
        </div>
      </div>
    </div>
  );
}

