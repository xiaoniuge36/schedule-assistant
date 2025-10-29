/// <reference types="vite/client" />

interface ImportMetaEnv {
  // 语音服务配置
  readonly VITE_TTS_PROVIDER?: 'azure' | 'aliyun' | 'xunfei' | 'baidu' | 'browser';
  
  // Azure
  readonly VITE_AZURE_TTS_KEY?: string;
  readonly VITE_AZURE_TTS_REGION?: string;
  readonly VITE_AZURE_TTS_VOICE?: string;
  
  // 阿里云
  readonly VITE_ALIYUN_TTS_KEY?: string;
  readonly VITE_ALIYUN_TTS_SECRET?: string;
  readonly VITE_ALIYUN_TTS_APPKEY?: string;
  readonly VITE_ALIYUN_TTS_VOICE?: string;
  
  // 科大讯飞
  readonly VITE_XUNFEI_TTS_APPID?: string;
  readonly VITE_XUNFEI_TTS_API_KEY?: string;
  readonly VITE_XUNFEI_TTS_API_SECRET?: string;
  readonly VITE_XUNFEI_TTS_VOICE?: string;
  
  // 百度
  readonly VITE_BAIDU_TTS_API_KEY?: string;
  readonly VITE_BAIDU_TTS_SECRET_KEY?: string;
  readonly VITE_BAIDU_TTS_VOICE?: string;
  
  // 其他
  readonly DEV?: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

