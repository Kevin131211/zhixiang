import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// 预设：仅用于快速填充 URL，仍需用户确认/编辑
const PRESETS = {
  openai_official: {
    provider: 'openai' as const,
    url: 'https://api.openai.com/v1',
    model: 'gpt-4-turbo-preview',
    label: 'OpenAI 官方',
  },
  claude_official: {
    provider: 'claude' as const,
    url: 'https://api.anthropic.com',
    model: 'claude-3-5-sonnet-20241022',
    label: 'Claude 官方',
  },
};

export const Settings: React.FC = () => {
  const navigate = useNavigate();

  // AI 配置
  const [aiProvider, setAiProvider] = useState<'openai' | 'claude'>('openai');
  const [aiApiKey, setAiApiKey] = useState('');
  const [aiModel, setAiModel] = useState('');
  const [apiBaseUrl, setApiBaseUrl] = useState('');

  // GitHub 配置
  const [githubToken, setGithubToken] = useState('');

  const [saved, setSaved] = useState(false);

  // 加载已保存的配置
  useEffect(() => {
    const savedProvider = localStorage.getItem('ai_provider');
    const savedApiKey = localStorage.getItem('ai_api_key');
    const savedModel = localStorage.getItem('ai_model');
    const savedBaseUrl = localStorage.getItem('ai_base_url');
    const savedGithubToken = localStorage.getItem('github_token');

    // 兼容旧值：把任何非 openai/claude 的旧 provider 迁移到 openai
    if (savedProvider === 'openai' || savedProvider === 'claude') {
      setAiProvider(savedProvider);
    } else if (savedProvider) {
      setAiProvider('openai');
    }
    if (savedApiKey) setAiApiKey(savedApiKey);
    if (savedModel) setAiModel(savedModel);
    // 兼容旧字段名 custom_api_url
    if (savedBaseUrl) {
      setApiBaseUrl(savedBaseUrl);
    } else {
      const legacy = localStorage.getItem('custom_api_url');
      if (legacy) setApiBaseUrl(legacy);
    }
    if (savedGithubToken) setGithubToken(savedGithubToken);
  }, []);

  // 快速选择预设
  const applyPreset = (key: keyof typeof PRESETS) => {
    const preset = PRESETS[key];
    setAiProvider(preset.provider);
    setApiBaseUrl(preset.url);
    if (!aiModel) setAiModel(preset.model);
  };

  const handleSave = () => {
    localStorage.setItem('ai_provider', aiProvider);
    localStorage.setItem('ai_api_key', aiApiKey);
    localStorage.setItem('ai_model', aiModel);
    localStorage.setItem('ai_base_url', apiBaseUrl);
    localStorage.setItem('github_token', githubToken);
    // 清掉旧字段
    localStorage.removeItem('custom_api_url');

    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      navigate('/');
    }, 1500);
  };

  const isConfigComplete =
    aiProvider && aiApiKey.trim() && aiModel.trim() && apiBaseUrl.trim() && githubToken.trim();

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-serif text-[#1F2421] mb-2">
            <span className="italic text-[#C4612F]">配置</span> 设置
          </h1>
          <p className="text-[#5C635D] font-light">
            配置 AI 服务和 GitHub 访问权限。仅支持 OpenAI 和 Claude 两种 API 协议格式。
          </p>
        </div>

        {/* 快速预设 */}
        <div className="bg-white border border-[#E7E1D7] rounded-2xl p-8 mb-6 shadow-sm">
          <h2 className="text-xl font-serif text-[#1F2421] mb-4">
            <span className="italic text-[#C4612F]">快速</span> 预设
          </h2>
          <p className="text-sm text-[#5C635D] mb-4 font-light">
            点击预设可一键填充官方 URL，仍可手动修改为任意兼容端点
          </p>

          <div className="grid grid-cols-2 gap-4">
            {(Object.keys(PRESETS) as Array<keyof typeof PRESETS>).map((key) => {
              const preset = PRESETS[key];
              return (
                <button
                  key={key}
                  onClick={() => applyPreset(key)}
                  className="p-5 border-2 border-[#E7E1D7] rounded-2xl hover:border-[#C4612F] transition-all text-left group"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="text-lg font-serif text-[#1F2421] group-hover:text-[#C4612F] transition-colors">
                      {preset.label}
                    </div>
                  </div>
                  <div className="text-xs text-[#5C635D] space-y-1">
                    <p>协议：{preset.provider === 'openai' ? 'OpenAI 兼容' : 'Claude 兼容'}</p>
                    <p className="truncate">URL：{preset.url}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* AI 配置 */}
        <div className="bg-white border border-[#E7E1D7] rounded-2xl p-8 mb-6 shadow-sm">
          <h2 className="text-xl font-serif text-[#1F2421] mb-6">AI 模型配置</h2>

          {/* 协议格式选择 */}
          <div className="mb-6">
            <label className="block text-sm font-light text-[#1F2421] mb-3">
              API 协议格式 <span className="text-[#C4612F]">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setAiProvider('openai')}
                className={`py-3 px-4 rounded-full border transition-all text-sm font-light ${
                  aiProvider === 'openai'
                    ? 'bg-[#C4612F] text-white border-[#C4612F] shadow-md'
                    : 'bg-[#FBF9F5] text-[#1F2421] border-[#E7E1D7] hover:border-[#C4612F]'
                }`}
              >
                OpenAI 兼容
              </button>
              <button
                onClick={() => setAiProvider('claude')}
                className={`py-3 px-4 rounded-full border transition-all text-sm font-light ${
                  aiProvider === 'claude'
                    ? 'bg-[#C4612F] text-white border-[#C4612F] shadow-md'
                    : 'bg-[#FBF9F5] text-[#1F2421] border-[#E7E1D7] hover:border-[#C4612F]'
                }`}
              >
                Claude 兼容
              </button>
            </div>
            <p className="text-xs text-[#5C635D] mt-2 ml-4">
              {aiProvider === 'openai'
                ? '请求体格式：{ model, messages, ... }，路径：POST /chat/completions'
                : '请求体格式：{ model, messages, system, ... }，路径：POST /v1/messages'}
            </p>
          </div>

          {/* API 端点 URL */}
          <div className="mb-6">
            <label className="block text-sm font-light text-[#1F2421] mb-2">
              API 端点地址 (Base URL) <span className="text-[#C4612F]">*</span>
            </label>
            <input
              type="text"
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
              placeholder={
                aiProvider === 'openai'
                  ? '例如：https://api.openai.com/v1'
                  : '例如：https://api.anthropic.com'
              }
              className="w-full px-4 py-3 border border-[#E7E1D7] rounded-full bg-[#FBF9F5] focus:outline-none focus:border-[#C4612F] text-sm font-light"
            />
            <p className="text-xs text-[#5C635D] mt-2 ml-4">
              填写完整的 Base URL（含协议）。例：阿里云百炼{' '}
              <code className="text-[#C4612F]">
                https://xxx.cn-beijing.maas.aliyuncs.com/compatible-mode/v1
              </code>{' '}
              请选 OpenAI 兼容。
            </p>
          </div>

          {/* API 密钥 */}
          <div className="mb-6">
            <label className="block text-sm font-light text-[#1F2421] mb-2">
              API 密钥 <span className="text-[#C4612F]">*</span>
            </label>
            <input
              type="password"
              value={aiApiKey}
              onChange={(e) => setAiApiKey(e.target.value)}
              placeholder="请输入您的 API 密钥"
              className="w-full px-4 py-3 border border-[#E7E1D7] rounded-full bg-[#FBF9F5] focus:outline-none focus:border-[#C4612F] text-sm font-light"
            />
            <p className="text-xs text-[#5C635D] mt-2 ml-4">
              密钥仅存储在浏览器本地，不会上传到服务器
            </p>
          </div>

          {/* 模型名称 */}
          <div>
            <label className="block text-sm font-light text-[#1F2421] mb-2">
              模型名称 <span className="text-[#C4612F]">*</span>
            </label>
            <input
              type="text"
              value={aiModel}
              onChange={(e) => setAiModel(e.target.value)}
              placeholder={
                aiProvider === 'openai'
                  ? '例如：gpt-4-turbo-preview / qwen-max / deepseek-chat'
                  : '例如：claude-3-5-sonnet-20241022'
              }
              className="w-full px-4 py-3 border border-[#E7E1D7] rounded-full bg-[#FBF9F5] focus:outline-none focus:border-[#C4612F] text-sm font-light"
            />
          </div>
        </div>

        {/* GitHub 配置 */}
        <div className="bg-white border border-[#E7E1D7] rounded-2xl p-8 mb-6 shadow-sm">
          <h2 className="text-xl font-serif text-[#1F2421] mb-6">GitHub 配置</h2>

          <div>
            <label className="block text-sm font-light text-[#1F2421] mb-2">
              GitHub Personal Access Token <span className="text-[#C4612F]">*</span>
            </label>
            <input
              type="password"
              value={githubToken}
              onChange={(e) => setGithubToken(e.target.value)}
              placeholder="ghp_xxxxxxxxxxxx"
              className="w-full px-4 py-3 border border-[#E7E1D7] rounded-full bg-[#FBF9F5] focus:outline-none focus:border-[#C4612F] text-sm font-light"
            />
            <div className="text-xs text-[#5C635D] mt-2 ml-4 space-y-1">
              <p>需要 repo 读取权限</p>
              <p>
                <a
                  href="https://github.com/settings/tokens/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C4612F] hover:underline"
                >
                  点击创建 Token
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex space-x-4">
          <button
            onClick={handleSave}
            disabled={!isConfigComplete}
            className="flex-1 py-3.5 bg-[#C4612F] hover:bg-[#A94E22] disabled:bg-[#5C635D] text-white rounded-full transition-all hover:shadow-lg hover:-translate-y-0.5 disabled:hover:translate-y-0 disabled:hover:shadow-none font-light"
          >
            {saved ? '保存成功' : '保存配置'}
          </button>
          <button
            onClick={() => navigate('/')}
            className="px-8 py-3.5 bg-[#FBF9F5] text-[#1F2421] border border-[#E7E1D7] rounded-full hover:border-[#C4612F] transition-all font-light"
          >
            取消
          </button>
        </div>

        {!isConfigComplete && (
          <p className="text-center text-sm text-[#5C635D] mt-4">
            请填写所有必填项后保存
          </p>
        )}
      </div>
    </div>
  );
};
