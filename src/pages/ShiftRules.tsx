import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { FileUp, FileText, Loader2, Upload } from 'lucide-react';
import type { ParsedRule } from '@/services/dashscope';
import { parseRulesFromFile } from '@/services/dashscope';
import { toast } from 'sonner';

export default function ShiftRules() {
  const [rules, setRules] = useState<ParsedRule[]>([]);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [thinking, setThinking] = useState('');
  const [processing, setProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // 可以从localStorage加载已保存的规则
    const savedRules = localStorage.getItem('parsedRules');
    if (savedRules) {
      try {
        setRules(JSON.parse(savedRules));
      } catch (e) {
        console.error('加载规则失败:', e);
      }
    }
  }, []);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploadProgress(0);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error('请先选择文件');
      return;
    }

    try {
      setUploading(true);
      setProcessing(false);
      setThinking('');
      setUploadProgress(0);

      // 模拟文件上传进度
      const uploadInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(uploadInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      // 等待上传动画完成
      await new Promise(resolve => setTimeout(resolve, 2000));
      clearInterval(uploadInterval);
      setUploadProgress(100);
      setUploading(false);
      
      // 开始处理
      setProcessing(true);
      setThinking('正在解析文件内容...');

      // 调用API解析规则
      const parsedRules = await parseRulesFromFile((thinkingText) => {
        setThinking(thinkingText || '正在分析规则信息...');
      });

      // 成功解析
      setRules(parsedRules);
      
      // 保存到localStorage
      localStorage.setItem('parsedRules', JSON.stringify(parsedRules));
      
      toast.success(`成功导入 ${parsedRules.length} 条规则`);
      setImportDialogOpen(false);
      setSelectedFile(null);
      setProcessing(false);
      setThinking('');
      
      // 重置文件输入
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error: any) {
      console.error('导入规则失败:', error);
      toast.error(error.message || '导入失败');
      setUploading(false);
      setProcessing(false);
      setThinking('');
    }
  };

  const handleOpenImportDialog = () => {
    setSelectedFile(null);
    setUploadProgress(0);
    setUploading(false);
    setProcessing(false);
    setThinking('');
    setImportDialogOpen(true);
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-gradient-to-br from-gray-50 to-blue-50/30">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              <FileText className="w-8 h-8 text-blue-600" />
              排班规则
            </h1>
            <p className="text-muted-foreground mt-2">通过文件导入配置排班规则</p>
          </div>
        
        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleOpenImportDialog}>
              <FileUp className="h-4 w-4 mr-2" />
              文件导入
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>导入规则文件</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* 文件选择区域 */}
              <div className="space-y-4">
                <Label htmlFor="file-upload">选择文件</Label>
                <div className="flex items-center gap-4">
                  <Input
                    id="file-upload"
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept=".xlsx,.xls,.csv,.txt,.pdf,.docx,.doc"
                    disabled={uploading || processing}
                    className="flex-1"
                  />
                  {selectedFile && (
                    <Badge variant="outline" className="whitespace-nowrap">
                      {(selectedFile.size / 1024).toFixed(2)} KB
                    </Badge>
                  )}
                </div>
              </div>

              {/* 上传进度条 */}
              {uploading && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">上传进度</span>
                    <span className="font-medium">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2.5">
                    <div
                      className="bg-primary h-2.5 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* 思考过程显示 */}
              {processing && (
                <div className="space-y-3 border border-border rounded-lg p-4 bg-muted/50">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>AI 正在分析处理...</span>
                  </div>
                  {thinking && (
                    <div className="text-sm text-muted-foreground whitespace-pre-wrap max-h-40 overflow-y-auto">
                      {thinking}
                    </div>
                  )}
                </div>
              )}

              {/* 操作按钮 */}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setImportDialogOpen(false)}
                  disabled={uploading || processing}
                >
                  取消
                </Button>
                <Button 
                  onClick={handleImport}
                  disabled={!selectedFile || uploading || processing}
                >
                  {uploading || processing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      {uploading ? '上传中...' : '解析中...'}
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      开始导入
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>规则列表</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>规则分类</TableHead>
                <TableHead>具体规则项</TableHead>
                <TableHead>默认值/说明</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground h-32">
                    暂无规则数据，请点击右上角"文件导入"按钮导入规则文件
                  </TableCell>
                </TableRow>
              ) : (
                rules.map((rule, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">
                      <Badge variant="outline">{rule.规则分类}</Badge>
                    </TableCell>
                    <TableCell>{rule.具体规则项}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {rule['默认值/说明']}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
