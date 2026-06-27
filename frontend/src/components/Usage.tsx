import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  usageApi,
  UsageSummary,
  UsageRecord,
  BalanceInfo,
  GitHubRateLimit,
} from '../api/analysis';
import { loadStoredConfig } from '../lib/useAIConfig';

const KIND_LABEL: Record<string, string> = {
  analysis: 'GitHub 分析',
  followup: '报告追问',
  chat: '自由对话',
};

function formatCost(n: number | undefined): string {
  if (!n) return '$0';
  if (n < 0.01) return `$${n.toFixed(6)}`;
  return `$${n.toFixed(4)}`;
}

function formatNumber(n: number | undefined): string {
  if (!n) return '0';
  return n.toLocaleString('en-US');
}

function formatResetTime(unixSec: number): string {
  const d = new Date(unixSec * 1000);
  return d.toLocaleString('zh-CN');
}

export const Usage: React.FC = () => {
  const [days, setDays] = useState<number | null>(null);
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [records, setRecords] = useState<UsageRecord[]>([]);
  const [balance, setBalance] = useState<BalanceInfo | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [githubQuota, setGithubQuota] = useState<GitHubRateLimit | null>(null);
  const [githubError, setGithubError] = useState<string | null>(null);
  const [githubLoading, setGithubLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshLocal = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sum, recs] = await Promise.all([
        usageApi.summary(days ?? undefined),
        usageApi.records(50),
      ]);
      setSummary(sum);
      setRecords(recs);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshLocal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const checkBalance = async () => {
    setBalanceError(null);
    setBalance(null);
    const { aiConfig, missingFields } = loadStoredConfig();
    if (!aiConfig) {
      setBalanceError(`请先在设置中完善 AI 配置（缺少：${missingFields.join('、')}）`);
      return;
    }
    setBalanceLoading(true);
    try {
      const info = await usageApi.aiBalance(aiConfig);
      setBalance(info);
    } catch (err: any) {
      setBalanceError(err.message);
    } finally {
      setBalanceLoading(false);
    }
  };

  const checkGithubQuota = async () => {
    setGithubError(null);
    setGithubQuota(null);
    const { githubToken } = loadStoredConfig();
    if (!githubToken) {
      setGithubError('请先在设置中填写 GitHub Token');
      return;
    }
    setGithubLoading(true);
    try {
      const info = await usageApi.githubQuota(githubToken);
      setGithubQuota(info);
    } catch (err: any) {
      setGithubError(err.message);
    } finally {
      setGithubLoading(false);
    }
  };

  const handleClear = async () => {
    if (!confirm('确认清空所有本地用量统计？此操作不可撤销。')) return;
    try {
      await usageApi.clear();
      await refreshLocal();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <div className="inline-block px-4 py-1.5 text-xs font-light rounded-full bg-[#F2E3D6] text-[#C4612F] mb-4">
              用量与额度
            </div>
            <h1 className="text-4xl font-serif text-[#1F2421] mb-2">
              <span className="italic text-[#C4612F]">额度</span> 监控
            </h1>
            <p className="text-[#5C635D] font-light">
              本地调用统计、AI 提供商余额、GitHub API 配额
            </p>
          </div>
          <Link to="/" className="text-sm text-[#C4612F] hover:underline font-light whitespace-nowrap">
            回到分析
          </Link>
        </div>

        {/* 本地用量统计 */}
        <section className="bg-white border border-[#E7E1D7] rounded-2xl p-6 mb-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-serif text-[#1F2421]">本地调用统计</h2>
            <div className="flex items-center gap-2">
              {[
                { label: '全部', val: null },
                { label: '7 天', val: 7 },
                { label: '30 天', val: 30 },
              ].map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => setDays(opt.val)}
                  className={`px-3 py-1 rounded-full text-xs font-light transition-all border ${
                    days === opt.val
                      ? 'bg-[#C4612F] text-white border-[#C4612F]'
                      : 'bg-[#FBF9F5] border-[#E7E1D7] hover:border-[#C4612F]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              <button
                onClick={refreshLocal}
                className="px-3 py-1 rounded-full text-xs font-light bg-[#FBF9F5] border border-[#E7E1D7] hover:border-[#C4612F]"
              >
                刷新
              </button>
              <button
                onClick={handleClear}
                className="px-3 py-1 rounded-full text-xs font-light bg-[#FBF9F5] border border-[#E7E1D7] hover:border-red-500 text-red-700"
              >
                清空
              </button>
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-[#5C635D]">加载中…</p>
          ) : error ? (
            <p className="text-sm text-red-700">{error}</p>
          ) : !summary ? null : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <StatCard
                  title="总调用次数"
                  value={formatNumber(summary.totalCalls)}
                  hint={`成功 ${summary.successCalls} / 失败 ${summary.failedCalls}`}
                />
                <StatCard title="总 Token" value={formatNumber(summary.totalTokens)} />
                <StatCard
                  title="输入 / 输出"
                  value={`${formatNumber(summary.totalPromptTokens)} / ${formatNumber(
                    summary.totalCompletionTokens
                  )}`}
                />
                <StatCard
                  title="估算费用"
                  value={formatCost(summary.estimatedCostUSD)}
                  hint="USD，仅供参考"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#FBF9F5] border border-[#E7E1D7] rounded-2xl p-4">
                  <h3 className="text-sm font-medium text-[#1F2421] mb-3">按调用类型</h3>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-[#5C635D] border-b border-[#E7E1D7]">
                        <th className="text-left py-1 font-light">类型</th>
                        <th className="text-right py-1 font-light">次数</th>
                        <th className="text-right py-1 font-light">Token</th>
                        <th className="text-right py-1 font-light">费用</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(Object.keys(summary.byKind) as Array<keyof typeof summary.byKind>).map(
                        (k) => (
                          <tr key={k} className="border-b border-[#E7E1D7] last:border-0">
                            <td className="py-1.5">{KIND_LABEL[k] || k}</td>
                            <td className="text-right py-1.5">{summary.byKind[k].calls}</td>
                            <td className="text-right py-1.5">
                              {formatNumber(summary.byKind[k].tokens)}
                            </td>
                            <td className="text-right py-1.5">
                              {formatCost(summary.byKind[k].costUSD)}
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="bg-[#FBF9F5] border border-[#E7E1D7] rounded-2xl p-4">
                  <h3 className="text-sm font-medium text-[#1F2421] mb-3">按模型</h3>
                  {Object.keys(summary.byModel).length === 0 ? (
                    <p className="text-sm text-[#5C635D]">暂无数据</p>
                  ) : (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-[#5C635D] border-b border-[#E7E1D7]">
                          <th className="text-left py-1 font-light">模型</th>
                          <th className="text-right py-1 font-light">次数</th>
                          <th className="text-right py-1 font-light">Token</th>
                          <th className="text-right py-1 font-light">费用</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(summary.byModel).map(([model, m]) => (
                          <tr key={model} className="border-b border-[#E7E1D7] last:border-0">
                            <td className="py-1.5 truncate max-w-[160px]" title={model}>
                              {model}
                            </td>
                            <td className="text-right py-1.5">{m.calls}</td>
                            <td className="text-right py-1.5">{formatNumber(m.tokens)}</td>
                            <td className="text-right py-1.5">{formatCost(m.costUSD)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </>
          )}
        </section>

        {/* AI 余额 */}
        <section className="bg-white border border-[#E7E1D7] rounded-2xl p-6 mb-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-serif text-[#1F2421]">AI 提供商余额</h2>
            <button
              onClick={checkBalance}
              disabled={balanceLoading}
              className="px-4 py-1.5 rounded-full text-xs font-light bg-[#C4612F] hover:bg-[#A94E22] disabled:bg-[#5C635D] text-white transition-all"
            >
              {balanceLoading ? '查询中…' : '查询余额'}
            </button>
          </div>
          {balanceError && <p className="text-sm text-red-700 mb-2">{balanceError}</p>}
          {balance && (
            <>
              {balance.unsupportedReason ? (
                <div className="bg-[#FBF9F5] border border-[#E7E1D7] rounded-2xl p-4 text-sm text-[#5C635D]">
                  {balance.unsupportedReason}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {balance.balance !== undefined && balance.balance !== null && (
                    <StatCard
                      title="可用余额"
                      value={`${balance.balance} ${balance.currency || ''}`}
                    />
                  )}
                  {balance.grantedCredits !== undefined &&
                    balance.grantedCredits !== null && (
                      <StatCard
                        title="赠送额度"
                        value={`${balance.grantedCredits} ${balance.currency || ''}`}
                      />
                    )}
                  {balance.usedCredits !== undefined && balance.usedCredits !== null && (
                    <StatCard
                      title="已用额度"
                      value={`${balance.usedCredits} ${balance.currency || ''}`}
                    />
                  )}
                </div>
              )}
              {balance.raw != null && (
                <details className="mt-3">
                  <summary className="text-xs text-[#5C635D] cursor-pointer">
                    原始响应
                  </summary>
                  <pre className="text-xs bg-[#FBF9F5] border border-[#E7E1D7] rounded-2xl p-3 mt-2 overflow-x-auto">
                    {JSON.stringify(balance.raw, null, 2)}
                  </pre>
                </details>
              )}
            </>
          )}
          {!balance && !balanceError && (
            <p className="text-sm text-[#5C635D]">
              点击右上角"查询余额"按钮。不同提供商支持情况不同：
              <br />
              • <b>DeepSeek</b>：可查询余额
              <br />
              • <b>OpenAI / Claude / 阿里百炼</b>：API 不提供查询接口，请到控制台查看
            </p>
          )}
        </section>

        {/* GitHub 配额 */}
        <section className="bg-white border border-[#E7E1D7] rounded-2xl p-6 mb-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-serif text-[#1F2421]">GitHub API 配额</h2>
            <button
              onClick={checkGithubQuota}
              disabled={githubLoading}
              className="px-4 py-1.5 rounded-full text-xs font-light bg-[#C4612F] hover:bg-[#A94E22] disabled:bg-[#5C635D] text-white transition-all"
            >
              {githubLoading ? '查询中…' : '查询配额'}
            </button>
          </div>
          {githubError && <p className="text-sm text-red-700 mb-2">{githubError}</p>}
          {githubQuota && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <StatCard
                title="核心 API"
                value={`${githubQuota.rate.remaining} / ${githubQuota.rate.limit}`}
                hint={`已用 ${githubQuota.rate.used}，重置于 ${formatResetTime(
                  githubQuota.rate.reset
                )}`}
              />
              {Object.entries(githubQuota.resources)
                .filter(([k]) => k !== 'core')
                .map(([k, v]) => (
                  <StatCard
                    key={k}
                    title={`资源：${k}`}
                    value={`${v.remaining} / ${v.limit}`}
                    hint={`重置于 ${formatResetTime(v.reset)}`}
                  />
                ))}
            </div>
          )}
          {!githubQuota && !githubError && (
            <p className="text-sm text-[#5C635D]">
              点击右上角"查询配额"按钮。GitHub 个人 Token 默认每小时 5000 次请求。
            </p>
          )}
        </section>

        {/* 最近调用 */}
        <section className="bg-white border border-[#E7E1D7] rounded-2xl p-6 shadow-sm">
          <h2 className="text-xl font-serif text-[#1F2421] mb-4">最近调用记录</h2>
          {records.length === 0 ? (
            <p className="text-sm text-[#5C635D]">暂无记录</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[#5C635D] border-b border-[#E7E1D7]">
                    <th className="text-left py-2 font-light">时间</th>
                    <th className="text-left py-2 font-light">类型</th>
                    <th className="text-left py-2 font-light">模型</th>
                    <th className="text-right py-2 font-light">Token</th>
                    <th className="text-right py-2 font-light">费用</th>
                    <th className="text-right py-2 font-light">耗时</th>
                    <th className="text-center py-2 font-light">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r, i) => (
                    <tr key={i} className="border-b border-[#E7E1D7] last:border-0">
                      <td className="py-1.5 text-[#5C635D] text-xs">
                        {new Date(r.timestamp).toLocaleString('zh-CN')}
                      </td>
                      <td className="py-1.5">{KIND_LABEL[r.kind] || r.kind}</td>
                      <td className="py-1.5 truncate max-w-[200px]" title={r.model}>
                        {r.model}
                      </td>
                      <td className="py-1.5 text-right">
                        {formatNumber(r.totalTokens)}
                      </td>
                      <td className="py-1.5 text-right">
                        {formatCost(r.estimatedCostUSD)}
                      </td>
                      <td className="py-1.5 text-right">{(r.durationMs / 1000).toFixed(1)}s</td>
                      <td className="py-1.5 text-center">
                        {r.success ? (
                          <span className="text-green-700 text-xs">成功</span>
                        ) : (
                          <span className="text-red-700 text-xs" title={r.errorMessage}>
                            失败
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: string;
  hint?: string;
}
const StatCard: React.FC<StatCardProps> = ({ title, value, hint }) => (
  <div className="bg-[#FBF9F5] border border-[#E7E1D7] rounded-2xl p-4">
    <div className="text-xs text-[#5C635D] font-light mb-1">{title}</div>
    <div className="text-xl font-serif text-[#1F2421]">{value}</div>
    {hint && <div className="text-xs text-[#5C635D] mt-1">{hint}</div>}
  </div>
);
