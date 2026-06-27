import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title } from 'chart.js';
import { Pie, Line } from 'react-chartjs-2';
import { RepoStats } from '../types/github';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title);

interface StatsChartsProps {
  stats: RepoStats;
}

export default function StatsCharts({ stats }: StatsChartsProps) {
  const languageData = {
    labels: Object.keys(stats.languageDistribution),
    datasets: [
      {
        label: '仓库数量',
        data: Object.values(stats.languageDistribution),
        backgroundColor: [
          '#C4612F',
          '#A94E22',
          '#F2E3D6',
          '#E7E1D7',
          '#5C635D',
          '#1F2421',
        ],
        borderColor: '#FFFFFF',
        borderWidth: 2,
      },
    ],
  };

  const starTrendData = {
    labels: stats.starTrend.map((item, index) => `仓库 ${index + 1}`),
    datasets: [
      {
        label: 'Stars',
        data: stats.starTrend.map(item => item.stars),
        borderColor: '#C4612F',
        backgroundColor: 'rgba(196, 97, 47, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          font: {
            size: 13,
            family: 'Inter, sans-serif',
          },
          color: '#1F2421',
          padding: 16,
        },
      },
    },
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '24px' }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #E7E1D7',
        padding: '32px',
        boxShadow: '0 1px 3px rgba(31, 36, 33, 0.04)'
      }}>
        <h3 style={{
          fontSize: '20px',
          fontWeight: '500',
          color: '#1F2421',
          marginBottom: '24px'
        }}>
          语言分布
        </h3>
        <div style={{ height: '300px' }}>
          <Pie data={languageData} options={chartOptions} />
        </div>
      </div>

      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #E7E1D7',
        padding: '32px',
        boxShadow: '0 1px 3px rgba(31, 36, 33, 0.04)'
      }}>
        <h3 style={{
          fontSize: '20px',
          fontWeight: '500',
          color: '#1F2421',
          marginBottom: '24px'
        }}>
          Star 趋势
        </h3>
        <div style={{ height: '300px' }}>
          <Line data={starTrendData} options={chartOptions} />
        </div>
      </div>

      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #E7E1D7',
        padding: '32px',
        boxShadow: '0 1px 3px rgba(31, 36, 33, 0.04)',
        gridColumn: '1 / -1'
      }}>
        <h3 style={{
          fontSize: '20px',
          fontWeight: '500',
          color: '#1F2421',
          marginBottom: '24px'
        }}>
          仓库活跃度
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px' }}>
          {stats.repoActivity.map((repo, index) => (
            <div
              key={index}
              style={{
                padding: '16px',
                backgroundColor: '#FBF9F5',
                borderRadius: '8px',
                border: '1px solid #E7E1D7',
                transition: 'transform 0.2s, box-shadow 0.2s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 8px rgba(31, 36, 33, 0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{
                fontSize: '15px',
                fontWeight: '500',
                color: '#1F2421',
                marginBottom: '8px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {repo.name}
              </div>
              <div style={{
                fontSize: '13px',
                color: '#5C635D'
              }}>
                活跃度: {repo.commits}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
