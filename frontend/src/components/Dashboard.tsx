import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { streamUrls } from '../api/analysis';
import { postSSE } from '../lib/sseStream';
import { loadStoredConfig } from '../lib/useAIConfig';
import { AnalysisReportView } from './AnalysisReportView';

const PHASE_LABEL: Record<string, string> = {
  fetching_github: '收集 GitHub 数据中',
  fetching_repos: '抓取 Top 仓库 README 目录',
  streaming: 'AI 流式生成报告中',
};

export const Dashboard: React.FC = () => {
  const [timeRange, setTimeRange] = useState<7 | 14 | 30>(7);
  const [customRequirement, setCustomRequirement] = useState('');
  const [includeRepoContent, setIncludeRepoContent] = useState(true);
  const [repoContentLimit, setRepoContentLimit] = useState(3);
  const [analyzing, setAnalyzing] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [phase, setPhase] = useState<string | null>(null);
  const [currentReportId, setCurrentReportId] = useState<string | null>(null);
  const [streamDone, setStreamDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // 检查配置是否完整
  useEffect(() => {
    const { aiConfig, githubToken } = loadStoredConfig();
    setIsConfigured(!!(aiConfig && githubToken));
  }, []);

  const startAnalysis = async () => {
    setError(null);
    setStreamingText('');
    setStreamDone(false);
    setCurrentReportId(null);
    setPhase(null);

    const { aiConfig, githubToken, missingFields } = loadStoredConfig();
    if (!aiConfig) {
      setError(`请先在设置页面完善 AI 配置（缺少：${missingFields.join('、')}）`);
      return;
    }
    if (!githubToken) {
      setError('请先在设置页面配置 GitHub Token');
      return;
    }

    setAnalyzing(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await postSSE(
        streamUrls.generate(),
        {
          timeRange,
          aiConfig,
          githubToken,
          customRequirement: customRequirement.trim() || undefined,
          includeRepoContent,
          repoContentLimit,
        },
        {
          signal: controller.signal,
          onEvent: (event, data) => {
            switch (event) {
              case 'report_id':
                setCurrentReportId(data.reportId);
                break;
              case 'phase':
                setPhase(data.phase);
                break;
              case 'delta':
                setStreamingText((prev) => prev + (data.content || ''));
                break;
              case 'done':
                setStreamDone(true);
                setPhase(null);
                break;
              case 'error':
                setError(data.message || '生成失败');
                break;
            }
          },
        }
      );
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setError('已取消生成');
      } else {
        setError(err.message);
      }
    } finally {
      setAnalyzing(false);
      abortRef.current = null;
    }
  };

  const cancelAnalysis = () => {
    abortRef.current?.abort();
  };

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* 头部 */}
        <div className="mb-12">
          <div className="inline-block px-4 py-1.5 text-xs font-light rounded-full bg-[#F2E3D6] text-[#C4612F] mb-4">
            AI 分析工具
          </div>
          <h1 className="text-4xl font-serif text-[#1F2421] mb-2">
            GitHub <span className="italic text-[#C4612F]">活动</span> 分析
          </h1>
          <p className="text-[#5C635D] font-light">
            使用AI深度分析您的GitHub开发活动，获取专业洞察
          </p>
        </div>

        {/* 顶部快捷入口 */}
        <div className="flex justify-end mb-4">
          <Link
            to="/chat"
            className="inline-flex items-center space-x-2 text-sm text-[#C4612F] hover:underline font-light"
          >
            <span>打开自由对话</span>
          </Link>
        </div>

        {/* 配置提醒 */}
        {!isConfigured && (
          <div className="bg-[#FBF9F5] border border-[#E7E1D7] rounded-2xl p-6 mb-8">
            <div className="flex items-start space-x-4">
              <div className="flex-1">
                <h3 className="text-lg font-serif text-[#1F2421] mb-2">
                  首次使用需要配置
                </h3>
                <p className="text-sm text-[#5C635D] mb-4">
                  在开始分析之前 您需要配置AI模型和GitHub访问权限
                </p>
                <Link
                  to="/settings"
                  className="inline-block px-6 py-2.5 bg-[#C4612F] hover:bg-[#A94E22] text-white rounded-full transition-all text-sm font-light"
                >
                  前往设置
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* 分析控制区 */}
        <div className="bg-white border border-[#E7E1D7] rounded-2xl p-8 mb-8 shadow-sm">
          <h2 className="text-xl font-serif text-[#1F2421] mb-6">开始新的分析</h2>

          <div className="space-y-6">
            {/* 时间范围选择 */}
            <div>
              <label className="block text-sm font-light text-[#1F2421] mb-3">
                选择分析时间范围
              </label>
              <div className="flex gap-3">
                {[7, 14, 30].map((days) => (
                  <button
                    key={days}
                    onClick={() => setTimeRange(days as 7 | 14 | 30)}
                    className={`flex-1 py-3 px-4 rounded-full border transition-all text-sm font-light ${
                      timeRange === days
                        ? 'bg-[#C4612F] text-white border-[#C4612F] shadow-md'
                        : 'bg-[#FBF9F5] text-[#1F2421] border-[#E7E1D7] hover:border-[#C4612F]'
                    }`}
                  >
                    {days} 天
                  </button>
                ))}
              </div>
            </div>

            {/* 自定义分析要求 */}
            <div>
              <label className="block text-sm font-light text-[#1F2421] mb-3">
                自定义分析要求 <span className="text-[#5C635D]">（可选）</span>
              </label>
              <textarea
                value={customRequirement}
                onChange={(e) => setCustomRequirement(e.target.value)}
                placeholder="例如：重点分析 Rust 项目的代码质量；评估近期的开源贡献节奏；给出转后端方向的学习建议……"
                rows={4}
                maxLength={1000}
                className="w-full px-4 py-3 border border-[#E7E1D7] rounded-2xl bg-[#FBF9F5] focus:outline-none focus:border-[#C4612F] text-sm font-light resize-y"
              />
              <p className="text-xs text-[#5C635D] mt-2 ml-4">
                AI 会在标准分析维度之外重点回答你的自定义需求（{customRequirement.length}/1000）
              </p>
            </div>

            {/* 仓库内容深度抓取 */}
            <div className="bg-[#FBF9F5] border border-[#E7E1D7] rounded-2xl p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeRepoContent}
                  onChange={(e) => setIncludeRepoContent(e.target.checked)}
                  className="mt-1 accent-[#C4612F]"
                />
                <div className="flex-1">
                  <div className="text-sm font-light text-[#1F2421]">
                    自动抓取 Top 仓库内容（README、目录结构、元信息）
                  </div>
                  <p className="text-xs text-[#5C635D] mt-1">
                    打开后，后端会调 GitHub API 把活跃仓库的 README 和目录结构塞进 prompt，
                    AI 就能真正"看到"项目内容，而不是只看统计数字。
                  </p>
                </div>
              </label>
              {includeRepoContent && (
                <div className="mt-3 ml-7 flex items-center gap-2">
                  <span className="text-xs text-[#5C635D]">抓取数量：</span>
                  {[1, 3, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => setRepoContentLimit(n)}
                      className={`px-3 py-1 rounded-full text-xs font-light border transition-all ${
                        repoContentLimit === n
                          ? 'bg-[#C4612F] text-white border-[#C4612F]'
                          : 'bg-white border-[#E7E1D7] hover:border-[#C4612F]'
                      }`}
                    >
                      Top {n}
                    </button>
                  ))}
                  <span className="text-xs text-[#5C635D] ml-2">数量越大越费 token</span>
                </div>
              )}
            </div>

            {/* 错误提示 */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            {/* 开始/取消按钮 */}
            {analyzing ? (
              <div className="flex gap-3">
                <button
                  disabled
                  className="flex-1 py-3.5 bg-[#5C635D] text-white rounded-full font-light"
                >
                  <span className="flex items-center justify-center space-x-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>{phase ? PHASE_LABEL[phase] || phase : '准备中…'}</span>
                  </span>
                </button>
                <button
                  onClick={cancelAnalysis}
                  className="px-6 py-3.5 bg-white border border-[#E7E1D7] text-[#1F2421] rounded-full transition-all hover:border-red-500 hover:text-red-700 font-light"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                onClick={startAnalysis}
                className="w-full py-3.5 bg-[#C4612F] hover:bg-[#A94E22] text-white rounded-full transition-all hover:shadow-lg hover:-translate-y-0.5 font-light"
              >
                开始 AI 分析
              </button>
            )}
          </div>
        </div>

        {/* 流式输出区（流式过程中实时显示） */}
        {(analyzing || (streamingText && !streamDone)) && streamingText && (
          <div className="bg-white border border-[#E7E1D7] rounded-2xl p-6 mb-8 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-[#C4612F] animate-pulse" />
              <span className="text-sm font-light text-[#5C635D]">
                {streamDone ? '生成完成' : '流式生成中…'}
              </span>
            </div>
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown>{streamingText}</ReactMarkdown>
            </div>
          </div>
        )}

        {/* 分析报告展示（流式结束后显示完整报告 + 追问） */}
        {currentReportId && streamDone && (
          <div className="mb-8">
            <h2 className="text-xl font-serif text-[#1F2421] mb-6">分析报告</h2>
            <AnalysisReportView reportId={currentReportId} />
          </div>
        )}
      </div>
    </div>
  );
};
