/*
 * @Author:  fengyingxiang@hworld.com
 * @Date: 2025-10-21 09:33:20
 * @LastEditors:  fengyingxiang@hworld.com
 * @LastEditTime: 2025-10-22 17:51:46
 * @FilePath: \智能排班智能体20251021\智能排班智能体20251020\智能排班智能体\智能排班智能体\schedule-assistant\src\services\dashscope.ts
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import axios from 'axios';
import type { DashScopeResponse, DashScopeRequest, UploadedFile } from '@/types';

// API配置
const API_CONFIG = {
  baseUrl: 'https://dashscope.aliyuncs.com/api/v1',
  appId: '0e190f808d144177a531011803f4331d',
  apiKey: 'sk-91223bb69fdb4d909d996ad71fe15254',
};

// 创建axios实例
const axiosInstance = axios.create({
  headers: {
    'Authorization': `Bearer ${API_CONFIG.apiKey}`,
    'Content-Type': 'application/json',
  },
});

// 调用百炼AI应用
 export const callDashScope = async (
  request: DashScopeRequest,
  signal?: AbortSignal
): Promise<DashScopeResponse> => {
  try {
    const url = `${API_CONFIG.baseUrl}/apps/${API_CONFIG.appId}/completion`;
    
    const data: any = {
      input: {
        prompt: request.prompt,
      },
      parameters: {
        has_thoughts: request.has_thoughts || false,
      },
    };

    // 添加会话ID支持多轮对话
    if (request.session_id) {
      data.input.session_id = request.session_id;
    }

    // 添加文件ID
    if (request.session_file_ids && request.session_file_ids.length > 0) {
      data.parameters.session_file_ids = request.session_file_ids;
    }

    const response = await axiosInstance.post(url, data, {
      signal, // 支持取消请求
    });
    return response.data;
  } catch (error: any) {
    // 如果是用户主动取消
    if (axios.isCancel(error) || error.name === 'CanceledError') {
      throw new Error('已取消请求');
    }
    console.error('DashScope API调用失败:', error);
    throw new Error(error.response?.data?.message || error.message || '调用AI失败');
  }
};

// 调用百炼AI应用（流式输出）
export const callDashScopeStream = async (
  request: DashScopeRequest,
  onChunk: (chunk: string) => void,
  onThinking?: (thinking: string) => void, // 新增思考过程回调
  signal?: AbortSignal
): Promise<DashScopeResponse> => {
  try {
    const url = `${API_CONFIG.baseUrl}/apps/${API_CONFIG.appId}/completion`;
    
    const data: any = {
      input: {
        prompt: request.prompt,
      },
      parameters: {
        has_thoughts: request.has_thoughts || false,
      },
    };

    // 添加会话ID支持多轮对话
    if (request.session_id) {
      data.input.session_id = request.session_id;
    }

    // 添加文件ID
    if (request.session_file_ids && request.session_file_ids.length > 0) {
      data.parameters.session_file_ids = request.session_file_ids;
    }

    console.log('🚀 发送 SSE 请求到:', url);
    console.log('📝 请求体:', JSON.stringify(data, null, 2));

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_CONFIG.apiKey}`,
        'Content-Type': 'application/json',
        'X-DashScope-SSE': 'enable', // 启用流式输出
      },
      body: JSON.stringify(data),
      signal,
    });

    // 调试：打印响应头
    console.log('📡 SSE Response Headers:');
    response.headers.forEach((value, key) => {
      console.log(`  ${key}: ${value}`);
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('无法获取响应流');
    }

    const decoder = new TextDecoder();
    let fullText = '';
    let sessionId = '';
    let requestId = '';
    
    console.log('🔄 开始读取 SSE 流数据...');
    
    try {
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        // 解码数据块
        const chunk = decoder.decode(value, { stream: true });
        console.log('📦 收到数据块:', chunk.substring(0, 100) + '...');
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          // SSE格式: data: {...}
          if (line.startsWith('data:')) {
            const jsonStr = line.slice(5).trim();
            
            // 跳过空行
            if (!jsonStr) continue;
            
            try {
              const data = JSON.parse(jsonStr);
              console.log('✅ 解析成功:', { 
                hasText: !!data.output?.text, 
                textLength: data.output?.text?.length,
                sessionId: data.output?.session_id,
                requestId: data.request_id,
                hasThoughts: !!data.output?.thoughts 
              });
              
              // 保存session_id和request_id
              if (data.output?.session_id) {
                sessionId = data.output.session_id;
              }
              if (data.request_id) {
                requestId = data.request_id;
              }
              
              // 处理思考过程
              if (data.output?.thoughts && onThinking) {
                const thoughts = data.output.thoughts;
                if (Array.isArray(thoughts) && thoughts.length > 0) {
                  // 解析最新的思考节点
                  const latestThought = thoughts[thoughts.length - 1];
                  if (latestThought.response) {
                    try {
                      const thoughtData = JSON.parse(latestThought.response);
                      const nodeName = thoughtData.nodeName || '';
                      const nodeStatus = thoughtData.nodeStatus || '';
                      
                      // 格式化思考信息
                      let thinkingText = '';
                      if (nodeStatus === 'executing') {
                        thinkingText = `🔄 正在执行: ${nodeName}`;
                      } else if (nodeStatus === 'success') {
                        thinkingText = `✅ 完成: ${nodeName}`;
                        // 如果有结果，也展示
                        if (thoughtData.nodeResult) {
                          try {
                            const result = JSON.parse(thoughtData.nodeResult);
                            if (result.result) {
                              thinkingText += ` → ${result.result}`;
                            }
                          } catch {
                            // 忽略解析错误
                          }
                        }
                      }
                      
                      if (thinkingText) {
                        onThinking(thinkingText);
                      }
                    } catch (e) {
                      console.warn('解析思考数据失败:', e);
                    }
                  }
                }
              }
              
              // 获取增量文本
              if (data.output?.text) {
                const incrementalText = data.output.text;
                fullText += incrementalText;
                
                // 回调通知新的文本块
                onChunk(incrementalText);
              }
            } catch (e) {
              // 忽略JSON解析错误
              console.warn('⚠️ 解析SSE数据失败:', e, 'jsonStr:', jsonStr);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    // 返回完整的响应对象
    return {
      output: {
        text: fullText,
        finish_reason: 'stop',
        session_id: sessionId,
      },
      request_id: requestId,
    };
  } catch (error: any) {
    // 如果是用户主动取消
    if (error.name === 'AbortError') {
      throw new Error('已取消请求');
    }
    console.error('DashScope 流式API调用失败:', error);
    throw new Error(error.message || '调用AI失败');
  }
};

// 申请文件上传租约
export const applyFileUploadLease = async (file: File): Promise<string> => {
  try {
    // 计算文件MD5
    const md5 = await calculateFileMD5(file);
    
    const url = `${API_CONFIG.baseUrl}/datacenter/file_upload_lease`;
    const response = await axiosInstance.post(url, {
      CategoryId: 'default',
      FileName: file.name,
      Md5: md5,
      SizeInBytes: file.size,
      CategoryType: 'SESSION_FILE',
    });

    return response.data.Data.FileUploadLeaseId;
  } catch (error: any) {
    console.error('申请文件上传租约失败:', error);
    throw new Error(error.response?.data?.message || '申请上传租约失败');
  }
};

// 上传文件到阿里云
export const uploadFileToOSS = async (file: File, uploadUrl: string, headers: Record<string, string>): Promise<void> => {
  try {
    await axios.put(uploadUrl, file, {
      headers: {
        ...headers,
        'Content-Type': file.type,
      },
    });
  } catch (error: any) {
    console.error('上传文件失败:', error);
    throw new Error('上传文件失败');
  }
};

// 添加文件到百炼
export const addFileToDashScope = async (leaseId: string): Promise<string> => {
  try {
    const url = `${API_CONFIG.baseUrl}/datacenter/file`;
    const response = await axiosInstance.post(url, {
      LeaseId: leaseId,
      CategoryId: 'default',
      CategoryType: 'SESSION_FILE',
    });

    return response.data.Data.FileId;
  } catch (error: any) {
    console.error('添加文件到百炼失败:', error);
    throw new Error(error.response?.data?.message || '添加文件失败');
  }
};

// 查询文件状态
export const checkFileStatus = async (fileId: string): Promise<string> => {
  try {
    const url = `${API_CONFIG.baseUrl}/datacenter/file/${fileId}`;
    const response = await axiosInstance.get(url);
    return response.data.Data.Status;
  } catch (error: any) {
    console.error('查询文件状态失败:', error);
    throw new Error('查询文件状态失败');
  }
};

// 完整的文件上传流程
export const uploadFile = async (
  file: File,
  onProgress?: (progress: number) => void
): Promise<UploadedFile> => {
  try {
    onProgress?.(10);
    
    // 1. 申请上传租约
    const leaseId = await applyFileUploadLease(file);
    onProgress?.(30);

    // 2. 获取上传URL (简化处理,实际需要从租约响应中获取)
    // 这里需要调用实际的租约详情接口获取uploadUrl和headers
    // 为了简化,我们直接调用addFile
    
    // 3. 添加文件到百炼
    const fileId = await addFileToDashScope(leaseId);
    onProgress?.(70);

    // 4. 等待文件处理完成
    let status = 'INIT';
    let retries = 0;
    const maxRetries = 30;

    while (status !== 'FILE_IS_READY' && retries < maxRetries) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      status = await checkFileStatus(fileId);
      onProgress?.(70 + (retries / maxRetries) * 25);
      retries++;

      if (status === 'PARSE_FAILED' || status === 'SAFE_CHECK_FAILED' || status === 'INDEX_BUILDING_FAILED') {
        throw new Error('文件处理失败');
      }
    }

    if (status !== 'FILE_IS_READY') {
      throw new Error('文件处理超时');
    }

    onProgress?.(100);

    return {
      id: fileId,
      name: file.name,
      size: file.size,
      type: file.type,
      session_file_id: fileId,
      status: 'ready',
    };
  } catch (error: any) {
    console.error('文件上传失败:', error);
    throw error;
  }
};

// 计算文件MD5
const calculateFileMD5 = async (file: File): Promise<string> => {
  // 简化版本,实际应该使用crypto-js或类似库计算真实MD5
  // 这里使用文件名和大小的简单hash
  const str = `${file.name}-${file.size}-${file.lastModified}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(32, '0');
};

// 人员管理API配置
const STAFF_API_CONFIG = {
  baseUrl: 'https://dashscope.aliyuncs.com/api/v1',
  appId: 'fd7e263ee30c426f9e41fbcdb0d57be9',
  apiKey: 'sk-91223bb69fdb4d909d996ad71fe15254',
};

// 人员管理API响应类型
interface StaffApiResponse {
  status: string;
  code: number;
  message: string;
  data: Array<{
    staff_id: string;
    name: string;
    position: string;
    store_code: string;
    store_name: string;
    preferences: string | null;
  }>;
}

// 调用人员管理API获取员工信息
export const fetchStaffFromAPI = async (): Promise<StaffApiResponse> => {
  try {
    const url = `${STAFF_API_CONFIG.baseUrl}/apps/${STAFF_API_CONFIG.appId}/completion`;
    
    const data = {
      input: {
        prompt: 'HZ001',
      },
      parameters: {
        has_thoughts: false,
      },
    };

    const response = await axios.post(url, data, {
      headers: {
        'Authorization': `Bearer ${STAFF_API_CONFIG.apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    // 解析AI返回的JSON数据
    const aiResponse = response.data;
    const outputText = aiResponse.output?.text || '';
    
    console.log('API原始返回:', outputText);
    
    // 尝试从返回文本中提取JSON
    let parsedData: any;
    try {
      // 如果返回的是纯JSON字符串
      parsedData = JSON.parse(outputText);
    } catch {
      // 如果返回的是包含JSON的文本，尝试提取
      const jsonMatch = outputText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('无法解析API返回的数据');
      }
    }

    console.log('解析后的数据:', parsedData);

    // 处理不同的返回格式
    let staffData: StaffApiResponse;
    
    // 标准化员工数据的函数
    const normalizeEmployee = (emp: any) => ({
      staff_id: emp.employee_id || emp.staff_id || emp['员工工号'] || emp.id,
      name: emp.name || emp['员工姓名'],
      position: emp.position || emp['岗位'],
      store_code: emp.store_code || emp['门店编码'],
      store_name: emp.store_name || emp['门店名称'],
      preferences: emp.preferences || emp['偏好设置'] || null,
    });
    
    if (parsedData['门店人员信息']) {
      // 格式1: 中文字段 { 门店人员信息: [...] }
      staffData = {
        status: 'success',
        code: 200,
        message: '获取成功',
        data: parsedData['门店人员信息'].map(normalizeEmployee),
      };
    } else if (parsedData.employees) {
      // 格式2: 英文字段 { employees: [...] }
      staffData = {
        status: 'success',
        code: 200,
        message: '获取成功',
        data: parsedData.employees.map(normalizeEmployee),
      };
    } else if (parsedData.data) {
      // 格式3: { status, data: [...] }
      staffData = {
        ...parsedData,
        data: parsedData.data.map(normalizeEmployee),
      };
    } else if (Array.isArray(parsedData)) {
      // 格式4: 直接是数组
      staffData = {
        status: 'success',
        code: 200,
        message: '获取成功',
        data: parsedData.map(normalizeEmployee),
      };
    } else {
      throw new Error('未知的数据格式');
    }

    console.log('最终返回数据:', staffData);
    return staffData;
  } catch (error: any) {
    console.error('获取员工信息失败:', error);
    throw new Error(error.response?.data?.message || error.message || '获取员工信息失败');
  }
};

// 规则解析API配置
const RULE_PARSER_API_CONFIG = {
  baseUrl: 'https://dashscope.aliyuncs.com/api/v1',
  appId: '6c5559a492194d4cb2380658dd9fd63b',
  apiKey: 'sk-91223bb69fdb4d909d996ad71fe15254',
};

// 规则解析响应类型
export interface ParsedRule {
  规则分类: string;
  具体规则项: string;
  '默认值/说明': string;
}

// 调用规则解析API
export const parseRulesFromFile = async (
  onThinking?: (thinking: string) => void
): Promise<ParsedRule[]> => {
  try {
    const url = `${RULE_PARSER_API_CONFIG.baseUrl}/apps/${RULE_PARSER_API_CONFIG.appId}/completion`;
    
    const data = {
      input: {
        prompt: '获取规则信息',
      },
      parameters: {
        has_thoughts: true, // 启用思考过程
      },
    };

    const response = await axios.post(url, data, {
      headers: {
        'Authorization': `Bearer ${RULE_PARSER_API_CONFIG.apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    const aiResponse = response.data;
    
    // 如果有思考过程，回调通知
    if (aiResponse.output?.thoughts && onThinking) {
      const thoughts = Array.isArray(aiResponse.output.thoughts) 
        ? aiResponse.output.thoughts.join('\n') 
        : JSON.stringify(aiResponse.output.thoughts);
      onThinking(thoughts);
    }
    
    const outputText = aiResponse.output?.text || '';
    
    console.log('规则解析API原始返回:', outputText);
    
    // 尝试从返回文本中提取JSON数组
    let parsedRules: ParsedRule[];
    try {
      // 如果返回的是纯JSON字符串
      parsedRules = JSON.parse(outputText);
    } catch {
      // 如果返回的是包含JSON的文本，尝试提取
      const jsonMatch = outputText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        parsedRules = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('无法解析API返回的规则数据');
      }
    }

    console.log('解析后的规则数据:', parsedRules);

    // 验证数据格式
    if (!Array.isArray(parsedRules)) {
      throw new Error('返回的数据格式不正确，应为数组');
    }

    return parsedRules;
  } catch (error: any) {
    console.error('解析规则失败:', error);
    throw new Error(error.response?.data?.message || error.message || '解析规则失败');
  }
};

// 参数配置API - 用于保存配置时通知AI
export const sendConfigToAI = async (
  configData: any,
  sessionId?: string
): Promise<DashScopeResponse> => {
  try {
    const url = `${API_CONFIG.baseUrl}/apps/${API_CONFIG.appId}/completion`;
    
    const data: any = {
      input: {
        prompt: `用户更新了门店参数配置，配置信息如下：\n${JSON.stringify(configData, null, 2)}`,
      },
      parameters: {
        has_thoughts: false,
      },
    };

    // 如果有会话ID，继续使用该会话
    if (sessionId) {
      data.input.session_id = sessionId;
    }

    const response = await axiosInstance.post(url, data);
    
    console.log('参数配置API响应:', response.data);
    
    return response.data;
  } catch (error: any) {
    console.error('发送配置到AI失败:', error);
    throw new Error(error.response?.data?.message || error.message || '发送配置失败');
  }
};

