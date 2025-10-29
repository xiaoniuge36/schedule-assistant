import { ttsConfig, isTTSConfigured } from '@/config/tts.config';

// 语音服务选项
interface SpeechOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
}

// 语音播报服务
class SpeechService {
  private synthesis: SpeechSynthesis;
  private isSpeaking: boolean = false;
  private currentAudio: HTMLAudioElement | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    this.synthesis = window.speechSynthesis;
    console.log('🎤 语音服务初始化');
    console.log('📢 当前提供商:', ttsConfig.provider);
    
    if (ttsConfig.provider !== 'browser') {
      const configured = isTTSConfigured();
      if (configured) {
        console.log('✅ 第三方语音服务已配置');
      } else {
        console.warn('⚠️ 第三方语音服务未配置，将降级使用浏览器原生语音');
      }
    }
  }

  // ========== 微软 Azure 语音服务 ==========
  private async speakWithAzure(text: string, options?: SpeechOptions): Promise<void> {
    const { azure } = ttsConfig;
    
    if (!isTTSConfigured('azure')) {
      throw new Error('Azure 语音服务未配置');
    }

    const endpoint = azure.endpoint.replace('{region}', azure.region);
    
    // 🎀 构建 SSML - 使用可爱的语音风格
    // 推荐使用 xiaoxiao（晓晓）或 xiaoyi（晓伊）获得最可爱效果
    const ssml = `
      <speak version='1.0' xml:lang='zh-CN'>
        <voice xml:lang='zh-CN' name='${azure.voice}'>
          <prosody rate='${options?.rate || 1.12}' pitch='${options?.pitch || 1.25}'>
            ${text}
          </prosody>
        </voice>
      </speak>
    `.trim();

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': azure.key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3',
      },
      body: ssml,
    });

    if (!response.ok) {
      throw new Error(`Azure TTS 请求失败: ${response.status} ${response.statusText}`);
    }

    const audioBlob = await response.blob();
    return this.playAudioBlob(audioBlob);
  }

  // ========== 百度语音服务 ==========
  private async speakWithBaidu(text: string, options?: SpeechOptions): Promise<void> {
    const { baidu } = ttsConfig;
    
    if (!isTTSConfigured('baidu')) {
      throw new Error('百度语音服务未配置');
    }

    // 1. 获取 access_token
    const tokenResponse = await fetch(
      `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${baidu.apiKey}&client_secret=${baidu.secretKey}`,
      { method: 'POST' }
    );
    
    if (!tokenResponse.ok) {
      throw new Error('获取百度 access_token 失败');
    }
    
    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // 🎀 2. 请求语音合成 - 使用更可爱的参数
    // 百度per参数: 0-普通女声, 1-普通男声, 3-情感合成女声, 4-情感合成男声, 5-度逍遥, 103-度米朵, 106-度博文, 110-度小童, 111-度小萌
    const params = new URLSearchParams({
      tex: text,
      tok: accessToken,
      cuid: 'schedule_assistant',
      ctp: '1',
      lan: 'zh',
      per: baidu.voice,
      spd: String(Math.round((options?.rate || 1.12) * 5.5)), // 0-15，调整为更快（6左右）
      pit: String(Math.round((options?.pitch || 1.25) * 6)), // 0-15，调整为更高音调（7-8）
      vol: String(Math.round((options?.volume || 0.98) * 15)), // 0-15，音量稍大
      aue: '3', // mp3格式
    });

    const response = await fetch(`${baidu.endpoint}?${params.toString()}`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`百度 TTS 请求失败: ${response.status}`);
    }

    // 检查是否返回错误
    const contentType = response.headers.get('Content-Type');
    if (contentType?.includes('application/json')) {
      const error = await response.json();
      throw new Error(`百度 TTS 错误: ${error.err_msg}`);
    }

    const audioBlob = await response.blob();
    return this.playAudioBlob(audioBlob);
  }

  // ========== 播放音频 Blob ==========
  private playAudioBlob(blob: Blob): Promise<void> {
    return new Promise((resolve, reject) => {
      const audioUrl = URL.createObjectURL(blob);
      const audio = new Audio(audioUrl);
      
      this.currentAudio = audio;
      
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        this.isSpeaking = false;
        resolve();
      };
      
      audio.onerror = (error) => {
        URL.revokeObjectURL(audioUrl);
        this.currentAudio = null;
        this.isSpeaking = false;
        reject(error);
      };
      
      this.isSpeaking = true;
      audio.play().catch(reject);
    });
  }

  // ========== 文本预处理：让语音更自然可爱 ==========
  private preprocessText(text: string): string {
    let processed = text;

    // 1. 移除emoji和特殊符号（保留必要的标点）
    processed = processed.replace(/[😊✨📅📆💪🎯🌟🚀💼👥•⭐🎀]/gu, '');

    // 2. 添加适当的停顿（用逗号或句号增加自然停顿）
    processed = processed
      .replace(/！/g, '！，')  // 感叹号后加短停顿
      .replace(/：/g, '，')    // 冒号改为逗号（更自然）
      .replace(/【/g, '')      // 移除方括号
      .replace(/】/g, '，')
      .replace(/（/g, '，')    // 括号改为停顿
      .replace(/）/g, '，');

    // 3. 数字转换为更自然的表达
    processed = processed
      .replace(/(\d+)个班次/g, '$1个班次哦')
      .replace(/(\d+)人/g, '$1个人')
      .replace(/共计(\d+)/g, '一共有$1');

    // 4. 添加可爱的语气词（让语音更亲切）
    processed = processed
      .replace(/今日排班/g, '今天的排班')
      .replace(/未来7天/g, '未来一周')
      .replace(/暂无排班安排/g, '暂时还没有排班安排呢')
      .replace(/让我为您播报/g, '让我来为您播报一下')
      .replace(/很高兴为您服务/g, '很高兴能为您服务呢');

    // 5. 清理多余的空格和标点
    processed = processed
      .replace(/\s+/g, ' ')           // 多个空格合并为一个
      .replace(/，+/g, '，')          // 多个逗号合并
      .replace(/，\s*，/g, '，')      // 移除重复逗号
      .replace(/，\s*$/g, '')         // 移除末尾逗号
      .replace(/^\s*，/g, '')         // 移除开头逗号
      .trim();

    return processed;
  }

  // ========== 浏览器原生语音 ==========
  private getBestChineseVoice(): SpeechSynthesisVoice | null {
    const voices = this.synthesis.getVoices();
    
    // 优先级1: 寻找最可爱、最自然的中文女声（参考成熟语音助手）
    // 按照可爱度和自然度排序
    const preferredVoices = [
      // 微软在线神经网络语音（最自然、最可爱）⭐⭐⭐⭐⭐
      'Microsoft Xiaoxiao Online (Natural) - Chinese (Mainland)', // 晓晓 - 温柔可爱
      'Microsoft Xiaoyi Online (Natural) - Chinese (Mainland)',   // 晓伊 - 甜美活泼
      'Microsoft Xiaomo Online (Natural) - Chinese (Mainland)',   // 晓墨 - 知性温柔
      'Microsoft Xiaohan Online (Natural) - Chinese (Mainland)',  // 晓涵 - 亲切自然
      'Microsoft Xiaoxuan Online (Natural) - Chinese (Mainland)', // 晓萱 - 青春活力
      
      // 微软本地高质量语音 ⭐⭐⭐⭐⭐
      'Microsoft Huihui - Chinese (Simplified)',  // 慧慧 - 经典女声
      'Microsoft Yaoyao - Chinese (Simplified)',  // 瑶瑶 - 温柔女声
      
      // Google 高质量语音 ⭐⭐⭐⭐
      'Google 普通话（中国大陆）',
      'Google 国语（中国大陆）',
      
      // macOS 系统语音 ⭐⭐⭐⭐
      'Ting-Ting',      // 婷婷 - macOS中文女声
      'Mei-Jia',        // 美佳 - macOS台湾女声
      
      // 其他在线语音
      'Microsoft Yunxi Online (Natural) - Chinese (Mainland)',    // 云希
      'Microsoft Yunyang Online (Natural) - Chinese (Mainland)',  // 云扬
    ];

    // 尝试精确匹配优先语音
    for (const preferredName of preferredVoices) {
      const voice = voices.find(v => v.name === preferredName);
      if (voice) {
        console.log('🎤 使用可爱语音:', voice.name);
        return voice;
      }
    }

    // 如果精确匹配失败，尝试模糊匹配（处理名称差异）
    const fuzzyPreferredKeywords = [
      'Xiaoxiao',  // 晓晓 - 最可爱
      'Xiaoyi',    // 晓伊 - 甜美
      'Xiaomo',    // 晓墨 - 温柔
      'Xiaohan',   // 晓涵 - 亲切
      'Xiaoxuan',  // 晓萱 - 活力
      'Huihui',    // 慧慧 - 经典
      'Yaoyao',    // 瑶瑶 - 温柔
      '普通话',    // Google普通话
      'Ting-Ting', // macOS婷婷
      'Yunxi',     // 云希
    ];

    for (const keyword of fuzzyPreferredKeywords) {
      const voice = voices.find(v => 
        (v.lang === 'zh-CN' || v.lang.startsWith('zh')) &&
        v.name.includes(keyword)
      );
      if (voice) {
        console.log('🎤 使用可爱语音(模糊匹配):', voice.name);
        return voice;
      }
    }

    // 优先级2: 寻找任何中文女声（Natural优先）
    const naturalFemaleVoice = voices.find(voice => 
      (voice.lang === 'zh-CN' || voice.lang.startsWith('zh')) &&
      voice.name.includes('Natural') &&
      (voice.name.includes('Female') || voice.name.includes('女') || voice.name.includes('Xiao'))
    );
    if (naturalFemaleVoice) {
      console.log('🎤 使用自然女声:', naturalFemaleVoice.name);
      return naturalFemaleVoice;
    }

    // 优先级3: 寻找包含"Female"、"女"或特定女声关键词的中文语音
    const femaleVoice = voices.find(voice => 
      (voice.lang === 'zh-CN' || voice.lang.startsWith('zh')) &&
      (voice.name.includes('Female') || 
       voice.name.includes('女') ||
       voice.name.includes('Xiao') || // 小
       voice.name.includes('Yao') ||
       voice.name.includes('Hui') ||
       voice.name.includes('Ting'))
    );
    if (femaleVoice) {
      console.log('🎤 使用女声:', femaleVoice.name);
      return femaleVoice;
    }

    // 优先级4: 任何中文语音
    const anyChineseVoice = voices.find(voice => 
      voice.lang === 'zh-CN' || voice.lang.startsWith('zh')
    );
    if (anyChineseVoice) {
      console.log('🎤 使用中文语音:', anyChineseVoice.name);
      return anyChineseVoice;
    }

    console.log('⚠️ 未找到中文语音，使用默认语音');
    return null;
  }

  private speakWithBrowser(text: string, options?: SpeechOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      // 如果正在播报，先彻底停止
      if (this.isSpeaking || this.synthesis.speaking || this.synthesis.pending) {
        this.synthesis.cancel();
        this.currentUtterance = null;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      this.currentUtterance = utterance;
      
      // 设置语言
      utterance.lang = options?.lang || 'zh-CN';
      
      // 🎀 优化参数以获得更可爱、更自然的语音效果
      // 参考成熟语音助手（如小爱同学、天猫精灵）的参数
      utterance.rate = options?.rate || 1.12;   // 稍快语速，更活泼（1.1-1.15最佳）
      utterance.pitch = options?.pitch || 1.25;  // 较高音调，更可爱甜美（1.2-1.3最佳）
      utterance.volume = options?.volume || 0.98; // 音量稍大，更清晰

      // 选择最佳中文语音
      const bestVoice = this.getBestChineseVoice();
      if (bestVoice) {
        utterance.voice = bestVoice;
      }

      utterance.onstart = () => {
        this.isSpeaking = true;
        console.log('▶️ 开始播报');
      };

      utterance.onend = () => {
        // 检查是否是当前的utterance，防止旧的回调影响状态
        if (this.currentUtterance === utterance) {
          this.isSpeaking = false;
          this.currentUtterance = null;
          console.log('✅ 播报完成');
          resolve();
        }
      };

      utterance.onerror = (error) => {
        // 检查是否是当前的utterance
        if (this.currentUtterance === utterance) {
          this.isSpeaking = false;
          this.currentUtterance = null;
          console.error('❌ 语音播报错误:', error);
          reject(error);
        }
      };

      try {
        this.synthesis.speak(utterance);
      } catch (error) {
        this.isSpeaking = false;
        this.currentUtterance = null;
        console.error('❌ 调用语音播报失败:', error);
        reject(error);
      }
    });
  }

  // ========== 主播报方法 ==========
  async speak(text: string, options?: SpeechOptions): Promise<void> {
    console.log('🎤 开始播报，提供商:', ttsConfig.provider);
    
    // 🎀 预处理文本，让语音更自然可爱
    const processedText = this.preprocessText(text);
    console.log('📝 原始文本长度:', text.length, '处理后:', processedText.length);
    
    try {
      // 根据配置选择语音服务
      switch (ttsConfig.provider) {
        case 'azure':
          if (isTTSConfigured('azure')) {
            console.log('📢 使用 Azure 语音服务');
            return await this.speakWithAzure(processedText, options);
          }
          console.warn('⚠️ Azure 未配置，降级使用浏览器语音');
          break;
          
        case 'baidu':
          if (isTTSConfigured('baidu')) {
            console.log('📢 使用百度语音服务');
            return await this.speakWithBaidu(processedText, options);
          }
          console.warn('⚠️ 百度语音未配置，降级使用浏览器语音');
          break;
          
        case 'browser':
        default:
          console.log('📢 使用浏览器原生语音');
          break;
      }
      
      // 降级或默认使用浏览器原生语音
      return await this.speakWithBrowser(processedText, options);
      
    } catch (error) {
      console.error('❌ 第三方语音服务失败:', error);
      console.log('🔄 降级使用浏览器原生语音');
      
      // 失败时降级到浏览器原生
      return await this.speakWithBrowser(processedText, options);
    }
  }

  // 停止播报
  stop(): void {
    console.log('🛑 停止语音播报');
    
    // 停止第三方语音
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
        // 移除事件监听器，防止触发onended
        this.currentAudio.onended = null;
        this.currentAudio.onerror = null;
        this.currentAudio = null;
        console.log('✅ 已停止第三方语音');
      } catch (error) {
        console.error('停止第三方语音失败:', error);
      }
    }
    
    // 清除当前的utterance引用
    if (this.currentUtterance) {
      this.currentUtterance.onstart = null;
      this.currentUtterance.onend = null;
      this.currentUtterance.onerror = null;
      this.currentUtterance = null;
    }
    
    // 停止浏览器原生语音
    try {
      if (this.synthesis.speaking || this.synthesis.pending) {
        this.synthesis.cancel();
        console.log('✅ 已停止浏览器语音');
      }
    } catch (error) {
      console.error('停止浏览器语音失败:', error);
    }
    
    this.isSpeaking = false;
  }

  // 暂停播报
  pause(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
    }
    if (this.synthesis.speaking) {
      this.synthesis.pause();
    }
  }

  // 恢复播报
  resume(): void {
    if (this.currentAudio && this.currentAudio.paused) {
      this.currentAudio.play();
    }
    if (this.synthesis.paused) {
      this.synthesis.resume();
    }
  }

  // 检查是否支持语音播报
  isSupported(): boolean {
    return 'speechSynthesis' in window || isTTSConfigured();
  }

  // 获取可用的语音列表
  getVoices(): SpeechSynthesisVoice[] {
    return this.synthesis.getVoices();
  }

  // 获取播报状态
  getSpeakingStatus(): boolean {
    return this.isSpeaking;
  }

  // 获取当前使用的语音服务
  getCurrentProvider(): string {
    if (ttsConfig.provider !== 'browser' && isTTSConfigured()) {
      return ttsConfig.provider;
    }
    return 'browser';
  }

  // 调试：打印所有可用语音（帮助开发者查看系统支持的语音）
  debugVoices(): void {
    console.log('🎤 当前语音提供商:', this.getCurrentProvider());
    
    if (this.getCurrentProvider() === 'browser') {
      const voices = this.synthesis.getVoices();
      console.log('🎤 系统可用语音列表：');
      console.log('总数:', voices.length);
      console.table(
        voices.map(v => ({
          名称: v.name,
          语言: v.lang,
          本地: v.localService ? '是' : '否',
          默认: v.default ? '是' : '否'
        }))
      );
      
      const chineseVoices = voices.filter(v => 
        v.lang === 'zh-CN' || v.lang.startsWith('zh')
      );
      console.log('🇨🇳 中文语音数量:', chineseVoices.length);
      console.table(chineseVoices.map(v => ({
        名称: v.name,
        语言: v.lang
      })));
    } else {
      console.log('✅ 使用第三方语音服务:', this.getCurrentProvider());
      console.log('📋 配置信息:', {
        provider: ttsConfig.provider,
        configured: isTTSConfigured(),
      });
    }
  }
}

// 导出单例
export const speechService = new SpeechService();

// 确保语音列表已加载
if (speechService.isSupported()) {
  // Chrome需要等待voices加载完成
  if (speechService.getVoices().length === 0) {
    window.speechSynthesis.onvoiceschanged = () => {
      speechService.getVoices();
      
      // 开发环境下打印可用语音，方便调试
      if (import.meta.env.DEV) {
        console.log('🎤 语音列表已加载');
        speechService.debugVoices();
      }
    };
  } else {
    // 语音已经加载好了
    if (import.meta.env.DEV) {
      console.log('🎤 语音列表已就绪');
      speechService.debugVoices();
    }
  }
  
  // 在浏览器控制台暴露调试方法
  if (import.meta.env.DEV) {
    (window as any).speechService = speechService;
    console.log('💡 提示：可以在控制台使用 speechService.debugVoices() 查看可用语音');
  }
}
