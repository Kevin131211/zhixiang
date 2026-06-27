import React, { useState, useEffect, useRef } from 'react';
import { analysisApi, AnalysisReport, ChatMessage, streamUrls } from '../api/analysis';
import { postSSE } from '../lib/sseStream';
import { loadStoredConfig } from '../lib/useAIConfig';
import ReactMarkdown from 'react-markdown';

interface AnalysisReportViewProps {
  reportId: string;
}

// 仅展示给用户看的对话（剔除 system 和最初的 prompt）
function visibleConversation(messages: ChatMessage[] | undefined): ChatMessage[] {
  if (!messages || messages.length === 0) return [];
  // 跳过 system；跳过第一条 user（那是构造好的长 prompt）
  let firstUserSkipped = false;
  const result: ChatMessage[] = [];
  for (const m of messages) {
    if (m.role === 'system') continue;
    if (m.role === 'user' && !firstUserSkipped) {
      firstUserSkipped = true;
      continue;
    }
    result.push(m);
  }
  // result 第一项是首份 assistant 报告，前端单独展示报告 markdown，这里再剔掉
  if (result.length > 0 && result[0].role === 'assistant') {
    return result.slice(1);
  }
  return result;
}

export const AnalysisReportView: React.FC<AnalysisReportViewProps> = ({ reportId }) => {
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 追问相关
  const [question, setQuestion] = useState('');
  const [attachRepos, setAttachRepos] = useState('');
  const [asking, setAsking] = useState(false);
  const [streamingAnswer, setStreamingAnswer] = useState('');
  const [followUpError, setFollowUpError] = useState<string | null>(null);
  const conversationEndRef = useRef<HTMLDivElement | null>(null);
  const askAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    let interval: ReturnType<typeof setInterval> | null = null;

    const fetchReport = async () => {
      try {
        const data = await analysisApi.getReport(reportId);
        if (cancelled) return;
        setReport(data);

        if (data.status === 'pending') {
          interval = setInterval(async () => {
            try {
              const updated = await analysisApi.getReport(reportId);
              if (cancelled) return;
              setReport(updated);
              if (updated.status !== 'pending' && interval) {
                clearInterval(interval);
                interval = null;
              }
            } catch {
              /* 轮询过程中的错误忽略 */
            }
          }, 3000);
        }
      } catch (err: any) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchReport();
    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
    };
  }, [reportId]);

  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [report?.messages]);

  const handleAsk = async () => {
    if (!question.trim() || !report) return;
    setFollowUpError(null);

    const { aiConfig, githubToken, missingFields } = loadStoredConfig();
    if (!aiConfig) {
      setFollowUpError(`请先在设置页面完善 AI 配置（缺少：${missingFields.join('、')}）`);
      return;
    }

    const repoRefs = attachRepos
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    setAsking(true);
    setStreamingAnswer('');
    const controller = new AbortController();
    askAbortRef.current = controller;

    // 在 UI 中临时显示用户问题
    const tempUser: ChatMessage = { role: 'user', content: question.trim() };
    const baseMessages = report.messages ? [...report.messages, tempUser] : [tempUser];
    setReport({ ...report, messages: baseMessages });

    let acc = '';
    try {
      await postSSE(
        streamUrls.followUp(reportId),
        {
          question: question.trim(),
          aiConfig,
          ...(repoRefs.length && githubToken ? { githubToken, repoRefs } : {}),
        },
        {
          signal: controller.signal,
          onEvent: (event, data) => {
            if (event === 'delta') {
              acc += data.content || '';
              setStreamingAnswer(acc);
            } else if (event === 'error') {
              throw new Error(data.message || '追问失败');
            }
          },
        }
      );
      // 流式结束后，从服务端拉取最新报告（含完整 messages）
      const fresh = await analysisApi.getReport(reportId);
      setReport(fresh);
      setStreamingAnswer('');
      setQuestion('');
      setAttachRepos('');
    } catch (err: any) {
      if (err.name === 'AbortError') {
        // 取消：保留已生成的部分
        setFollowUpError('已取消');
      } else {
        setFollowUpError(err.message);
      }
      // 失败时回滚临时 user 消息
      setReport(report);
      setStreamingAnswer('');
    } finally {
      setAsking(false);
      askAbortRef.current = null;
    }
  };

  const handleCancelAsk = () => {
    askAbortRef.current?.abort();
  };

  const downloadMarkdown = () => {
    if (!report) return;
    const convo = visibleConversation(report.messages);
    let content = report.content;
    if (convo.length > 0) {
      content += '\n\n---\n\n## 追问记录\n\n';
      content += convo
        .map((m) => `**${m.role === 'user' ? '我' : 'AI'}：** ${m.content}`)
        .join('\n\n');
    }
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `分析报告_${new Date(report.createdAt).toLocaleDateString()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#C4612F]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">错误: {error}</p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <p className="text-yellow-800">报告不存在</p>
      </div>
    );
  }

  if (report.status === 'pending') {
    return (
      <div className="bg-[#FBF9F5] border border-[#E7E1D7] rounded-2xl p-8">
        <div className="flex items-center space-x-3">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#C4612F]"></div>
          <span className="text-[#1F2421]">AI正在分析您的GitHub数据...</span>
        </div>
      </div>
    );
  }

  if (report.status === 'failed') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <h3 className="font-semibold text-red-900 mb-2">分析失败</h3>
        <p className="text-red-700">{report.error || '未知错误'}</p>
      </div>
    );
  }

  const convo = visibleConversation(report.messages);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <span className="inline-block px-3 py-1 text-xs font-light rounded-full bg-[#F2E3D6] text-[#C4612F]">
            {report.timeRange}天分析
          </span>
          <p className="text-sm text-[#5C635D] mt-1">
            生成时间: {new Date(report.createdAt).toLocaleString('zh-CN')}
          </p>
          {report.customRequirement && (
            <p className="text-xs text-[#5C635D] mt-1 italic">
              自定义要求：{report.customRequirement}
            </p>
          )}
          {report.analyzedRepos && report.analyzedRepos.length > 0 && (
            <p className="text-xs text-[#5C635D] mt-1">
              已抓取仓库内容：{report.analyzedRepos.join('、')}
            </p>
          )}
        </div>
        <button
          onClick={downloadMarkdown}
          className="px-5 py-2.5 bg-[#C4612F] hover:bg-[#A94E22] text-white rounded-full transition-all hover:shadow-lg hover:-translate-y-0.5 text-sm font-light"
        >
          导出Markdown
        </button>
      </div>

      <div className="bg-white border border-[#E7E1D7] rounded-2xl p-8 prose prose-sm max-w-none">
        <ReactMarkdown>{report.content}</ReactMarkdown>
      </div>

      {/* 追问区 */}
      <div className="bg-white border border-[#E7E1D7] rounded-2xl p-6 shadow-sm">
        <h3 className="text-lg font-serif text-[#1F2421] mb-4">
          针对本报告 <span className="italic text-[#C4612F]">追问</span>
        </h3>

        {convo.length > 0 && (
          <div className="space-y-4 mb-4 max-h-[420px] overflow-y-auto pr-1">
            {convo.map((m, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl ${
                  m.role === 'user'
                    ? 'bg-[#F2E3D6] ml-12'
                    : 'bg-[#FBF9F5] mr-12 border border-[#E7E1D7]'
                }`}
              >
                <div className="text-xs text-[#5C635D] mb-1">
                  {m.role === 'user' ? '我' : 'AI'}
                </div>
                {m.role === 'user' ? (
                  <p className="text-sm whitespace-pre-wrap text-[#1F2421]">{m.content}</p>
                ) : (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  </div>
                )}
              </div>
            ))}
            {asking && (
              <div className="p-4 rounded-2xl bg-[#FBF9F5] mr-12 border border-[#E7E1D7]">
                <div className="text-xs text-[#5C635D] mb-1 flex items-center gap-2">
                  <span>AI</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-[#C4612F] animate-pulse" />
                </div>
                {streamingAnswer ? (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown>{streamingAnswer}</ReactMarkdown>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2 text-sm text-[#5C635D]">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#C4612F]"></div>
                    <span>思考中…</span>
                  </div>
                )}
              </div>
            )}
            <div ref={conversationEndRef} />
          </div>
        )}

        {followUpError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3">
            <p className="text-red-800 text-sm">{followUpError}</p>
          </div>
        )}

        <div className="flex gap-3">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleAsk();
              }
            }}
            placeholder="基于这份报告再问点什么？（Ctrl/Cmd+Enter 发送）"
            rows={2}
            disabled={asking}
            className="flex-1 px-4 py-3 border border-[#E7E1D7] rounded-2xl bg-[#FBF9F5] focus:outline-none focus:border-[#C4612F] text-sm font-light resize-y"
          />
          <button
            onClick={asking ? handleCancelAsk : handleAsk}
            disabled={!asking && !question.trim()}
            className={`px-6 py-3 rounded-full transition-all text-sm font-light whitespace-nowrap ${
              asking
                ? 'bg-white border border-[#E7E1D7] text-red-700 hover:border-red-500'
                : 'bg-[#C4612F] hover:bg-[#A94E22] disabled:bg-[#5C635D] text-white'
            }`}
          >
            {asking ? '取消' : '发送'}
          </button>
        </div>

        <div className="mt-3">
          <label className="block text-xs text-[#5C635D] font-light mb-1">
            附加仓库内容（可选）— 让 AI 看具体仓库的 README/目录
          </label>
          <input
            type="text"
            value={attachRepos}
            onChange={(e) => setAttachRepos(e.target.value)}
            placeholder="如 IDE-CLAW 或 owner/repo，多个用逗号分隔"
            disabled={asking}
            className="w-full px-4 py-2 border border-[#E7E1D7] rounded-full bg-[#FBF9F5] focus:outline-none focus:border-[#C4612F] text-sm font-light"
          />
        </div>
      </div>
    </div>
  );
};
