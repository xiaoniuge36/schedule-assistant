// 语音服务配置
export const ttsConfig = {
  // 语音服务提供商
  provider: (import.meta.env.VITE_TTS_PROVIDER || 'browser') as 'azure' | 'aliyun' | 'xunfei' | 'baidu' | 'browser',
  
  // 微软 Azure 配置
  azure: {
    key: import.meta.env.VITE_AZURE_TTS_KEY || '',
    region: import.meta.env.VITE_AZURE_TTS_REGION || 'eastasia',
    voice: import.meta.env.VITE_AZURE_TTS_VOICE || 'zh-CN-XiaoxiaoNeural',
    // 推荐语音：
    // zh-CN-XiaoxiaoNeural - 晓晓（温柔女声，适合客服）⭐⭐⭐⭐⭐
    // zh-CN-XiaoyiNeural - 晓伊（甜美女声）⭐⭐⭐⭐⭐
    // zh-CN-YunxiNeural - 云希（专业女声）⭐⭐⭐⭐
    endpoint: 'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1'
  },
  
  // 阿里云配置
  aliyun: {
    key: import.meta.env.VITE_ALIYUN_TTS_KEY || '',
    secret: import.meta.env.VITE_ALIYUN_TTS_SECRET || '',
    appKey: import.meta.env.VITE_ALIYUN_TTS_APPKEY || '',
    voice: import.meta.env.VITE_ALIYUN_TTS_VOICE || 'Xiaoyun',
    // 推荐语音：
    // Xiaoyun - 小云（客服女声）⭐⭐⭐⭐⭐
    // Xiaogang - 小刚（客服男声）⭐⭐⭐⭐
    // Ruoxi - 若兮（温柔女声）⭐⭐⭐⭐⭐
    endpoint: 'https://nls-gateway.cn-shanghai.aliyuncs.com/stream/v1/tts'
  },
  
  // 科大讯飞配置
  xunfei: {
    appId: import.meta.env.VITE_XUNFEI_TTS_APPID || '',
    apiKey: import.meta.env.VITE_XUNFEI_TTS_API_KEY || '',
    apiSecret: import.meta.env.VITE_XUNFEI_TTS_API_SECRET || '',
    voice: import.meta.env.VITE_XUNFEI_TTS_VOICE || 'xiaoyan',
    // 推荐语音：
    // xiaoyan - 小燕（亲切女声）⭐⭐⭐⭐⭐
    // aisjiuxu - 许久（温柔女声）⭐⭐⭐⭐⭐
    // aisxping - 小萍（客服女声）⭐⭐⭐⭐
    endpoint: 'wss://tts-api.xfyun.cn/v2/tts'
  },
  
  // 百度配置
  baidu: {
    apiKey: import.meta.env.VITE_BAIDU_TTS_API_KEY || '',
    secretKey: import.meta.env.VITE_BAIDU_TTS_SECRET_KEY || '',
    voice: import.meta.env.VITE_BAIDU_TTS_VOICE || '5118',
    // 推荐语音：
    // 5118 - 度小鹿（客服女声）⭐⭐⭐⭐⭐
    // 5003 - 度小娇（温柔女声）⭐⭐⭐⭐
    // 106 - 度博文（专业男声）⭐⭐⭐⭐
    endpoint: 'https://tsn.baidu.com/text2audio'
  }
};

// 检查配置是否完整
export function isTTSConfigured(provider: string = ttsConfig.provider): boolean {
  switch (provider) {
    case 'azure':
      return !!ttsConfig.azure.key && !!ttsConfig.azure.region;
    case 'aliyun':
      return !!ttsConfig.aliyun.key && !!ttsConfig.aliyun.secret && !!ttsConfig.aliyun.appKey;
    case 'xunfei':
      return !!ttsConfig.xunfei.appId && !!ttsConfig.xunfei.apiKey && !!ttsConfig.xunfei.apiSecret;
    case 'baidu':
      return !!ttsConfig.baidu.apiKey && !!ttsConfig.baidu.secretKey;
    case 'browser':
      return true; // 浏览器原生总是可用
    default:
      return false;
  }
}

