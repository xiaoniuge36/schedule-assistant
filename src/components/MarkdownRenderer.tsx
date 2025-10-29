import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import type { Components } from 'react-markdown';
import { useMemo } from 'react';

interface MarkdownRendererProps {
  content: string;
  onSchemeSelect?: (scheme: string) => void; // 新增：方案选择回调
}

export default function MarkdownRenderer({ content, onSchemeSelect }: MarkdownRendererProps) {
  const navigate = useNavigate();

  // 定义需要转换为按钮的关键词
  const actionKeywords = [
    '方案一', 
    '方案二', 
    '方案三',
    '继续排班',
    '无需调整',
    '开始排班',
    '查看排班',
  ];

  // 预处理内容，将关键词转换为自定义标记
  const processedContent = useMemo(() => {
    if (!onSchemeSelect) return content;
    
    let processed = content;
    
    // 将关键词替换为特殊的 HTML 标记
    actionKeywords.forEach((keyword) => {
      // 使用正则表达式，确保不会重复替换
      const regex = new RegExp(`(?<!<action-btn>)${keyword}(?!</action-btn>)`, 'g');
      processed = processed.replace(regex, `<action-btn data-action="${keyword}">${keyword}</action-btn>`);
    });
    
    return processed;
  }, [content, onSchemeSelect]);

  // 自定义组件映射
  const components: Components = {
    // 自定义链接组件
    a: ({ href, children, ...props }) => {
      const handleClick = (e: React.MouseEvent) => {
        e.preventDefault();
        
        if (!href) return;
        
        // 解析链接，判断是内部路由还是外部链接
        const linkMap: Record<string, string> = {
          'config': '/config',
          '调整配置': '/config',
          '排班页面': '/schedules',
          '员工管理': '/employees',
          '规则管理': '/rules',
          '工作量分析': '/workload',
          'AI助手': '/',
        };
        
        // 检查是否是内部路由
        let targetRoute: string | null = null;
        
        // 先检查完整匹配
        if (linkMap[href]) {
          targetRoute = linkMap[href];
        } else {
          // 检查是否包含关键词
          for (const [key, route] of Object.entries(linkMap)) {
            if (href.includes(key) || (children && children.toString().includes(key))) {
              targetRoute = route;
              break;
            }
          }
        }
        
        if (targetRoute) {
          // 内部路由，使用 navigate
          navigate(targetRoute);
        } else if (href.startsWith('http://') || href.startsWith('https://')) {
          // 外部链接，在新窗口打开
          window.open(href, '_blank', 'noopener,noreferrer');
        } else if (href.startsWith('/')) {
          // 以 / 开头的路由
          navigate(href);
        } else {
          // 其他情况，尝试作为外部链接打开
          window.open(`https://${href}`, '_blank', 'noopener,noreferrer');
        }
      };

      return (
        <a
          href={href}
          onClick={handleClick}
          className="inline-flex items-center px-3 py-1 mx-1 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 transform hover:scale-105 active:scale-95 no-underline"
          {...props}
        >
          {children}
        </a>
      );
    },
    // 自定义按钮组件
    'action-btn': ({ children, ...props }: any) => {
      const action = props['data-action'] || children?.toString() || '';
      
      const handleClick = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (onSchemeSelect && action) {
          onSchemeSelect(action);
        }
      };

      return (
        <button
          onClick={handleClick}
          // className="inline-flex items-center px-3 py-1 mx-1 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 transform hover:scale-105 active:scale-95"
        >
          {children}
        </button>
      );
    },
  };

  return (
    <div className="prose prose-sm max-w-none prose-table:text-sm prose-th:bg-gradient-to-r prose-th:from-gray-100 prose-th:to-gray-50 prose-th:p-3 prose-td:p-3 prose-table:border-2 prose-th:border prose-td:border prose-table:rounded-lg prose-headings:text-gray-800">
      <ReactMarkdown 
        remarkPlugins={[remarkGfm]} 
        rehypePlugins={[rehypeRaw]}
        components={components}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  );
}

