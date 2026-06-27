import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { ChatMessage, streamUrls } from '../api/analysis';
import { postSSE } from '../lib/sseStream';
import { loadStoredConfig } from '../lib/useAIConfig';

const SYSTEM_PROMPT =
  '你是一个专业的开发助手与 GitHub 数据分析专家 回答简洁 专业 有条理 当上下文中包含 GitHub 搜索结果时 请基于真实结果给出推荐和下载链接';

const PHASE_LABEL: Record<string, string> = {
  intent_detect: '正在判断是否需要搜索 GitHub',
  searching_github: '正在 GitHub 搜索匹配的仓库',
  streaming: 'AI 生成回答中',
};

interface SearchInfo {
  query: string;
  count: number;
  repos: Array<{
    fullName: string;
    htmlUrl: string;
    description: string;
    stars: number;
    language: string;
  }>;
}

export const Chat: React.FC = () => {
  const [input, setInput] = useState('');
  const [attachRepos, setAttachRepos] = useState('');
  const [enableSearch, setEnableSearch] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState('');
  const [phase, setPhase] = useState<string | null>(null);
  const [searchInfo, setSearchInfo] = useState<SearchInfo | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming, searchInfo]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;

    setError(null);
    const { aiConfig, githubToken, missingFields } = loadStoredConfig();
    if (!aiConfig) {
      setError(`请先在设置页面完善 AI 配置 缺少 ${missingFields.join(' ')}`);
      return;
    }

    const next: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setSending(true);
    setStreaming('');
    setPhase(null);
    setSearchInfo(null);

    const repoRefs = attachRepos
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const fullHistory: ChatMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...next,
    ];

    const controller = new AbortController();
    abortRef.current = controller;

    let acc = '';
    const captured = { search: null as SearchInfo | null };
    try {
      await postSSE(
        streamUrls.chat(),
        {
          messages: fullHistory,
          aiConfig,
          enableSearch: enableSearch && !!githubToken,
          ...(repoRefs.length && githubToken ? { githubToken, repoRefs } : {}),
          ...(githubToken ? { githubToken } : {}),
        },
        {
          signal: controller.signal,
          onEvent: (event, data) => {
            switch (event) {
              case 'phase':
                setPhase(data.phase);
                break;
              case 'search':
                captured.search = data as SearchInfo;
                setSearchInfo(data as SearchInfo);
                break;
              case 'delta':
                acc += data.content || '';
                setStreaming(acc);
                break;
              case 'error':
                throw new Error(data.message || '聊天失败');
            }
          },
        }
      );
      // 把流式累计和搜索结果（如有）一起写入消息
      const finalContent = captured.search
        ? `> 已在 GitHub 搜索 \`${captured.search.query}\` 找到 ${captured.search.count} 个仓库\n\n${acc || '回复生成失败'}`
        : acc || '回复生成失败';
      setMessages([...next, { role: 'assistant', content: finalContent }]);
      setStreaming('');
      setSearchInfo(null);
      setPhase(null);
      setAttachRepos('');
    } catch (err: any) {
      if (err.name === 'AbortError') {
        if (acc) {
          setMessages([
            ...next,
            { role: 'assistant', content: acc + '\n\n（已取消）' },
          ]);
        } else {
          setMessages(messages);
          setInput(text);
        }
      } else {
        setError(err.message);
        setMessages(messages);
        setInput(text);
      }
      setStreaming('');
      setSearchInfo(null);
      setPhase(null);
    } finally {
      setSending(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleClear = () => {
    if (sending) return;
    setMessages([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <div className="inline-block px-4 py-1.5 text-xs font-light rounded-full bg-[#F2E3D6] text-[#C4612F] mb-4">
              自由对话
            </div>
            <h1 className="text-4xl font-serif text-[#1F2421] mb-2">
              AI <span className="italic text-[#C4612F]">聊天</span>
            </h1>
            <p className="text-[#5C635D] font-light">
              直接与已配置的 AI 模型对话 支持自动搜索 GitHub 仓库
            </p>
          </div>
          <Link
            to="/"
            className="text-sm text-[#C4612F] hover:underline font-light whitespace-nowrap"
          >
            回到分析
          </Link>
        </div>

        <div className="bg-white border border-[#E7E1D7] rounded-2xl p-6 shadow-sm">
          {/* 消息列表 */}
          <div className="space-y-4 mb-4 max-h-[55vh] overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="text-center py-16 text-[#5C635D] font-light">
                试试问 帮我找一个可以接入大模型的 IDE
              </div>
            ) : (
              messages.map((m, idx) => (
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
                    <p className="text-sm whitespace-pre-wrap text-[#1F2421]">
                      {m.content}
                    </p>
                  ) : (
                    <div className="prose prose-sm max-w-none">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  )}
                </div>
              ))
            )}
            {sending && (
              <div className="p-4 rounded-2xl bg-[#FBF9F5] border border-[#E7E1D7] mr-12">
                <div className="text-xs text-[#5C635D] mb-1 flex items-center gap-2">
                  <span>AI</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-[#C4612F] animate-pulse" />
                </div>

                {/* 阶段提示 */}
                {phase && !streaming && (
                  <div className="flex items-center space-x-2 text-sm text-[#5C635D] mb-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#C4612F]"></div>
                    <span>{PHASE_LABEL[phase] || phase}</span>
                  </div>
                )}

                {/* 搜索结果预览 */}
                {searchInfo && (
                  <div className="text-xs bg-white border border-[#E7E1D7] rounded-2xl p-3 mb-2">
                    <div className="text-[#5C635D] mb-2">
                      已搜索 <code className="text-[#C4612F]">{searchInfo.query}</code> 找到 {searchInfo.count} 个仓库
                    </div>
                    <ul className="space-y-1 max-h-32 overflow-y-auto">
                      {searchInfo.repos.slice(0, 5).map((r) => (
                        <li key={r.fullName}>
                          <a
                            href={r.htmlUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#C4612F] hover:underline"
                          >
                            {r.fullName}
                          </a>{' '}
                          <span className="text-[#5C635D]">
                            stars:{r.stars} {r.language || ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {streaming ? (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown>{streaming}</ReactMarkdown>
                  </div>
                ) : !phase ? (
                  <div className="flex items-center space-x-2 text-sm text-[#5C635D]">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#C4612F]"></div>
                    <span>思考中</span>
                  </div>
                ) : null}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <div className="flex gap-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="输入消息 想找仓库可以直接说 帮我找... 或用 /search 关键词 显式搜索（Ctrl/Cmd+Enter 发送）"
              rows={3}
              disabled={sending}
              className="flex-1 px-4 py-3 border border-[#E7E1D7] rounded-2xl bg-[#FBF9F5] focus:outline-none focus:border-[#C4612F] text-sm font-light resize-y"
            />
            <div className="flex flex-col gap-2">
              {sending ? (
                <button
                  onClick={handleCancel}
                  className="px-6 py-3 bg-white border border-[#E7E1D7] text-red-700 hover:border-red-500 rounded-full transition-all text-sm font-light whitespace-nowrap"
                >
                  取消
                </button>
              ) : (
                <button
                  onClick={handleSend}
                  disabled={!input.trim()}
                  className="px-6 py-3 bg-[#C4612F] hover:bg-[#A94E22] disabled:bg-[#5C635D] text-white rounded-full transition-all text-sm font-light whitespace-nowrap"
                >
                  发送
                </button>
              )}
              <button
                onClick={handleClear}
                disabled={sending || messages.length === 0}
                className="px-6 py-2 border border-[#E7E1D7] text-[#1F2421] hover:border-[#C4612F] disabled:opacity-50 rounded-full transition-all text-sm font-light whitespace-nowrap"
              >
                清空对话
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-4 flex-wrap">
            <label className="flex items-center gap-2 text-xs text-[#5C635D] cursor-pointer">
              <input
                type="checkbox"
                checked={enableSearch}
                onChange={(e) => setEnableSearch(e.target.checked)}
                disabled={sending}
                className="accent-[#C4612F]"
              />
              <span>自动 GitHub 搜库 检测到找仓库意图时自动检索</span>
            </label>
          </div>

          <div className="mt-3">
            <label className="block text-xs text-[#5C635D] font-light mb-1">
              附加仓库内容 可选 让 AI 看具体仓库的 README 目录
            </label>
            <input
              type="text"
              value={attachRepos}
              onChange={(e) => setAttachRepos(e.target.value)}
              placeholder="如 IDE-CLAW 或 owner/repo 多个用逗号分隔"
              disabled={sending}
              className="w-full px-4 py-2 border border-[#E7E1D7] rounded-full bg-[#FBF9F5] focus:outline-none focus:border-[#C4612F] text-sm font-light"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
