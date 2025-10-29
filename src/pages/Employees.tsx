import { useState, useEffect } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Plus, Pencil, Trash2, Search, Users, RefreshCw } from 'lucide-react';
import { employeeStorage } from '@/services/storage';
import { fetchStaffFromAPI } from '@/services/dashscope';
import type { Employee } from '@/types';
import { toast } from 'sonner';

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [positionFilter, setPositionFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    staff_id: '',
    name: '',
    position: '前台',
    store_code: '',
    store_name: '',
    preferences: '',
    status: 'active' as 'active' | 'inactive',
  });

  const positions = ['前台', '客房', '餐饮', '店助', '销售'];

  // 加载员工数据并自动同步
  useEffect(() => {
    const initEmployees = async () => {
      // 先加载本地数据
      const localData = employeeStorage.getAll();
      setEmployees(localData);
      
      // 加载最后同步时间
      const lastSync = localStorage.getItem('last_staff_sync_time');
      setLastSyncTime(lastSync);

      // 如果本地没有数据，自动同步
      if (localData.length === 0) {
        await autoSyncStaff();
      }
    };

    initEmployees();
  }, []);

  // 过滤员工
  useEffect(() => {
    filterEmployees();
  }, [employees, searchTerm, positionFilter]);

  const loadEmployees = () => {
    const data = employeeStorage.getAll();
    setEmployees(data);
  };

  // 自动同步（静默模式，不显示加载提示）
  const autoSyncStaff = async () => {
    try {
      setIsSyncing(true);
      const response = await fetchStaffFromAPI();
      
      if (response.status === 'success' && response.data) {
        const syncedEmployees: Employee[] = response.data.map(staff => ({
          id: staff.staff_id,
          name: staff.name,
          position: staff.position,
          status: 'active' as const,
          staff_id: staff.staff_id,
          store_code: staff.store_code,
          store_name: staff.store_name,
          preferences: staff.preferences,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }));

        localStorage.setItem('schedule_assistant_employees', JSON.stringify(syncedEmployees));
        setEmployees(syncedEmployees);
        toast.success(`已自动同步 ${syncedEmployees.length} 条员工信息`);
      }
    } catch (error) {
      console.error('自动同步失败:', error);
      // 自动同步失败时不显示错误提示，避免打扰用户
    } finally {
      setIsSyncing(false);
    }
  };

  const filterEmployees = () => {
    let filtered = [...employees];

    if (searchTerm) {
      filtered = filtered.filter(emp =>
        emp.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (positionFilter !== 'all') {
      filtered = filtered.filter(emp => emp.position === positionFilter);
    }

    setFilteredEmployees(filtered);
  };

  const handleOpenDialog = (employee?: Employee) => {
    if (employee) {
      setEditingEmployee(employee);
      setFormData({
        staff_id: employee.staff_id || '',
        name: employee.name,
        position: employee.position,
        store_code: employee.store_code || '',
        store_name: employee.store_name || '',
        preferences: employee.preferences || '',
        status: employee.status,
      });
    } else {
      setEditingEmployee(null);
      setFormData({
        staff_id: '',
        name: '',
        position: '前台',
        store_code: '',
        store_name: '',
        preferences: '',
        status: 'active',
      });
    }
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('请输入员工姓名');
      return;
    }

    try {
      if (editingEmployee) {
        employeeStorage.update(editingEmployee.id, formData);
        toast.success('员工信息更新成功');
      } else {
        employeeStorage.add({
          id: '',
          ...formData,
        });
        toast.success('员工添加成功');
      }
      
      setDialogOpen(false);
      loadEmployees();
    } catch (error) {
      console.error('保存员工信息失败:', error);
      toast.error('保存失败');
    }
  };

  const handleDelete = () => {
    if (!employeeToDelete) return;

    try {
      employeeStorage.delete(employeeToDelete);
      toast.success('员工删除成功');
      setDeleteDialogOpen(false);
      setEmployeeToDelete(null);
      loadEmployees();
    } catch (error) {
      console.error('删除员工失败:', error);
      toast.error('删除失败');
    }
  };

  // 同步员工数据（带缓存和增量更新）
  const handleSyncStaff = async () => {
    setIsSyncing(true);
    try {
      toast.loading('正在同步员工数据...', { id: 'sync-staff' });
      
      const response = await fetchStaffFromAPI();
      
      if (response.status === 'success' && response.data) {
        // 转换API数据为本地Employee格式
        const apiEmployees: Employee[] = response.data.map(staff => ({
          id: staff.staff_id,
          name: staff.name,
          position: staff.position,
          status: 'active' as const,
          staff_id: staff.staff_id,
          store_code: staff.store_code,
          store_name: staff.store_name,
          preferences: staff.preferences,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }));

        // 获取本地现有员工数据
        const localEmployees = employeeStorage.getAll();
        
        // 对比并找出需要更新的员工
        let addedCount = 0;
        let updatedCount = 0;
        const mergedEmployees: Employee[] = [];
        
        // 创建本地员工映射表（按 staff_id 索引）
        const localMap = new Map(localEmployees.map(emp => [emp.staff_id || emp.id, emp]));
        
        apiEmployees.forEach(apiEmp => {
          const localEmp = localMap.get(apiEmp.staff_id);
          
          if (!localEmp) {
            // 新增员工
            mergedEmployees.push(apiEmp);
            addedCount++;
          } else {
            // 检查是否有更新
            const hasChanges = 
              localEmp.name !== apiEmp.name ||
              localEmp.position !== apiEmp.position ||
              localEmp.store_code !== apiEmp.store_code ||
              localEmp.store_name !== apiEmp.store_name ||
              localEmp.preferences !== apiEmp.preferences;
            
            if (hasChanges) {
              // 保留本地的创建时间和状态，但更新其他字段
              mergedEmployees.push({
                ...apiEmp,
                id: localEmp.id,
                status: localEmp.status,
                created_at: localEmp.created_at,
                updated_at: new Date().toISOString(),
              });
              updatedCount++;
            } else {
              // 无变化，保留本地数据
              mergedEmployees.push(localEmp);
            }
            
            // 从映射表中移除已处理的员工
            localMap.delete(apiEmp.staff_id);
          }
        });
        
        // 将 API 中没有但本地存在的员工也保留（标记为离职状态）
        const remainingLocal = Array.from(localMap.values());
        remainingLocal.forEach(emp => {
          mergedEmployees.push({
            ...emp,
            status: 'inactive' as const,
            updated_at: new Date().toISOString(),
          });
        });

        // 保存合并后的数据
        employeeStorage.save(mergedEmployees);
        loadEmployees();
        
        // 显示同步结果
        if (addedCount === 0 && updatedCount === 0) {
          toast.success('员工数据已是最新，无需更新', { id: 'sync-staff' });
        } else {
          const messages = [];
          if (addedCount > 0) messages.push(`新增 ${addedCount} 人`);
          if (updatedCount > 0) messages.push(`更新 ${updatedCount} 人`);
          toast.success(`同步成功：${messages.join('，')}`, { id: 'sync-staff' });
        }
        
        // 缓存同步时间
        const syncTime = new Date().toISOString();
        localStorage.setItem('last_staff_sync_time', syncTime);
        setLastSyncTime(syncTime);
      } else {
        throw new Error(response.message || '同步失败');
      }
    } catch (error: any) {
      console.error('同步员工数据失败:', error);
      toast.error(error.message || '同步失败，请稍后重试', { id: 'sync-staff' });
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-gradient-to-br from-gray-50 to-blue-50/30">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              <Users className="w-8 h-8 text-blue-600" />
              员工管理
            </h1>
          <div className="mt-2 space-y-1">
            <p className="text-muted-foreground">管理酒店员工信息</p>
            {lastSyncTime && (
              <p className="text-xs text-muted-foreground">
                最后同步：{new Date(lastSyncTime).toLocaleString('zh-CN', {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            )}
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={handleSyncStaff}
            disabled={isSyncing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? '同步中...' : '同步员工'}
          </Button>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="h-4 w-4 mr-2" />
                添加员工
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingEmployee ? '编辑员工' : '添加员工'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="staff_id">员工编号</Label>
                  <Input
                    id="staff_id"
                    value={formData.staff_id}
                    onChange={(e) => setFormData({ ...formData, staff_id: e.target.value })}
                    placeholder="请输入员工编号"
                  />
                </div>
                
                <div>
                  <Label htmlFor="name">姓名</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="请输入姓名"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="position">岗位</Label>
                  <Select
                    value={formData.position}
                    onValueChange={(value) => setFormData({ ...formData, position: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择岗位" />
                    </SelectTrigger>
                    <SelectContent>
                      {positions.map(pos => (
                        <SelectItem key={pos} value={pos}>
                          {pos}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="store_code">门店编号</Label>
                  <Input
                    id="store_code"
                    value={formData.store_code}
                    onChange={(e) => setFormData({ ...formData, store_code: e.target.value })}
                    placeholder="请输入门店编号"
                  />
                </div>
                
                <div>
                  <Label htmlFor="store_name">门店名称</Label>
                  <Input
                    id="store_name"
                    value={formData.store_name}
                    onChange={(e) => setFormData({ ...formData, store_name: e.target.value })}
                    placeholder="请输入门店名称"
                  />
                </div>
                
                <div>
                  <Label htmlFor="preferences">偏好</Label>
                  <Input
                    id="preferences"
                    value={formData.preferences}
                    onChange={(e) => setFormData({ ...formData, preferences: e.target.value })}
                    placeholder="请输入偏好设置"
                  />
                </div>
                
                <div>
                  <Label htmlFor="status">状态</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value: 'active' | 'inactive') =>
                      setFormData({ ...formData, status: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择状态" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">在职</SelectItem>
                      <SelectItem value="inactive">离职</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                  >
                    取消
                  </Button>
                  <Button type="submit">保存</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>员工列表</CardTitle>
          <div className="flex gap-4 mt-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索员工姓名..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={positionFilter} onValueChange={setPositionFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="筛选岗位" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部岗位</SelectItem>
                {positions.map(pos => (
                  <SelectItem key={pos} value={pos}>
                    {pos}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>员工编号</TableHead>
                <TableHead>姓名</TableHead>
                <TableHead>岗位</TableHead>
                <TableHead>门店</TableHead>
                <TableHead>偏好</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground h-32">
                    {searchTerm || positionFilter !== 'all'
                      ? '没有找到符合条件的员工'
                      : '暂无员工数据，点击右上角"同步员工"从系统获取数据'}
                  </TableCell>
                </TableRow>
              ) : (
                filteredEmployees.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell className="font-mono text-sm">
                      {employee.staff_id || '-'}
                    </TableCell>
                    <TableCell className="font-medium">{employee.name}</TableCell>
                    <TableCell>{employee.position}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{employee.store_name || '-'}</span>
                        {employee.store_code && (
                          <span className="text-xs text-muted-foreground">{employee.store_code}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[200px]">
                      {employee.preferences ? (
                        <span className="text-sm text-muted-foreground line-clamp-2">
                          {employee.preferences}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={employee.status === 'active' ? 'default' : 'secondary'}>
                        {employee.status === 'active' ? '在职' : '离职'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDialog(employee)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEmployeeToDelete(employee.id);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将永久删除该员工信息,是否继续?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>确认删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>
    </div>
  );
}

