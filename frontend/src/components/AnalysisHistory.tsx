import React, { useState, useEffect } from 'react';
import { analysisApi, AnalysisReport } from '../api/analysis';
import { AnalysisReportView } from './AnalysisReportView';

export const AnalysisHistory: React.FC = () => {
  const [reports, setReports] = useState<AnalysisReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await analysisApi.getHistory();
        setReports(data);
      } catch (error) {
        console.error('获取历史记录失败:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#C4612F]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-serif text-[#1F2421] mb-2">
            历史 <span className="italic text-[#C4612F]">分析</span> 记录
          </h1>
          <p className="text-[#5C635D] font-light">查看之前生成的所有分析报告，可继续追问</p>
        </div>

        {selectedId ? (
          <div className="space-y-4">
            <button
              onClick={() => setSelectedId(null)}
              className="text-sm text-[#C4612F] hover:underline font-light"
            >
              返回历史列表
            </button>
            <AnalysisReportView reportId={selectedId} />
          </div>
        ) : reports.length === 0 ? (
          <div className="bg-[#FBF9F5] border border-[#E7E1D7] rounded-2xl p-12 text-center">
            <p className="text-[#5C635D]">暂无分析记录</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((report) => (
              <button
                key={report.id}
                onClick={() => setSelectedId(report.id)}
                className="w-full text-left bg-white border border-[#E7E1D7] rounded-2xl p-6 hover:shadow-md hover:border-[#C4612F] transition-all"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className="inline-block px-3 py-1 text-xs font-light rounded-full bg-[#F2E3D6] text-[#C4612F]">
                        {report.timeRange}天分析
                      </span>
                      <span
                        className={`inline-block px-3 py-1 text-xs font-light rounded-full ${
                          report.status === 'completed'
                            ? 'bg-green-100 text-green-800'
                            : report.status === 'failed'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {report.status === 'completed'
                          ? '已完成'
                          : report.status === 'failed'
                          ? '失败'
                          : '生成中'}
                      </span>
                      {report.messages && report.messages.length > 3 && (
                        <span className="inline-block px-3 py-1 text-xs font-light rounded-full bg-[#FBF9F5] border border-[#E7E1D7] text-[#5C635D]">
                          已有追问
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#5C635D]">
                      {new Date(report.createdAt).toLocaleString('zh-CN')}
                    </p>
                    {report.customRequirement && (
                      <p className="text-xs text-[#5C635D] italic mt-1 line-clamp-1">
                        要求：{report.customRequirement}
                      </p>
                    )}
                  </div>
                  <span className="text-[#C4612F] text-sm font-light">查看</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
