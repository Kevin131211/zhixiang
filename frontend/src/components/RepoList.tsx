import { useState, useMemo } from 'react';
import { GitHubRepo } from '../types/github';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface RepoListProps {
  repos: GitHubRepo[];
}

type SortKey = 'stars' | 'forks' | 'updated';

export default function RepoList({ repos }: RepoListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('stars');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const filteredAndSortedRepos = useMemo(() => {
    let filtered = repos.filter(repo =>
      repo.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (repo.description && repo.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    filtered.sort((a, b) => {
      let compareValue = 0;
      switch (sortKey) {
        case 'stars':
          compareValue = a.stargazers_count - b.stargazers_count;
          break;
        case 'forks':
          compareValue = a.forks_count - b.forks_count;
          break;
        case 'updated':
          compareValue = new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
          break;
      }
      return sortOrder === 'asc' ? compareValue : -compareValue;
    });

    return filtered;
  }, [repos, searchTerm, sortKey, sortOrder]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('desc');
    }
  };

  return (
    <div style={{
      backgroundColor: '#FFFFFF',
      borderRadius: '12px',
      border: '1px solid #E7E1D7',
      padding: '32px',
      boxShadow: '0 1px 3px rgba(31, 36, 33, 0.04)'
    }}>
      <h3 style={{
        fontSize: '24px',
        fontWeight: '500',
        color: '#1F2421',
        marginBottom: '24px'
      }}>
        仓库列表
      </h3>

      <div style={{ marginBottom: '24px' }}>
        <input
          type="text"
          placeholder="搜索仓库..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 16px',
            fontSize: '15px',
            border: '1px solid #E7E1D7',
            borderRadius: '8px',
            outline: 'none',
            transition: 'border-color 0.2s',
          }}
          onFocus={(e) => e.target.style.borderColor = '#C4612F'}
          onBlur={(e) => e.target.style.borderColor = '#E7E1D7'}
        />
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #E7E1D7' }}>
              <th style={tableHeaderStyle}>仓库名</th>
              <th style={tableHeaderStyle}>描述</th>
              <th style={{ ...tableHeaderStyle, cursor: 'pointer' }} onClick={() => handleSort('stars')}>
                Stars {sortKey === 'stars' && (sortOrder === 'asc' ? 'asc' : 'desc')}
              </th>
              <th style={{ ...tableHeaderStyle, cursor: 'pointer' }} onClick={() => handleSort('forks')}>
                Forks {sortKey === 'forks' && (sortOrder === 'asc' ? 'asc' : 'desc')}
              </th>
              <th style={tableHeaderStyle}>语言</th>
              <th style={{ ...tableHeaderStyle, cursor: 'pointer' }} onClick={() => handleSort('updated')}>
                更新时间 {sortKey === 'updated' && (sortOrder === 'asc' ? 'asc' : 'desc')}
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSortedRepos.map((repo) => (
              <tr
                key={repo.id}
                style={{
                  borderBottom: '1px solid #E7E1D7',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FBF9F5'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <td style={tableCellStyle}>
                  <a
                    href={repo.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: '#C4612F',
                      textDecoration: 'none',
                      fontWeight: '500'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
                    onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
                  >
                    {repo.name}
                  </a>
                </td>
                <td style={{ ...tableCellStyle, maxWidth: '300px' }}>
                  <div style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    color: '#5C635D'
                  }}>
                    {repo.description || '-'}
                  </div>
                </td>
                <td style={tableCellStyle}>{repo.stargazers_count}</td>
                <td style={tableCellStyle}>{repo.forks_count}</td>
                <td style={tableCellStyle}>
                  {repo.language && (
                    <span style={{
                      padding: '4px 12px',
                      backgroundColor: '#F2E3D6',
                      borderRadius: '999px',
                      fontSize: '13px',
                      color: '#C4612F',
                      fontWeight: '400'
                    }}>
                      {repo.language}
                    </span>
                  )}
                </td>
                <td style={{ ...tableCellStyle, color: '#5C635D', fontSize: '14px' }}>
                  {formatDistanceToNow(new Date(repo.updated_at), { addSuffix: true, locale: zhCN })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredAndSortedRepos.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '48px',
          color: '#5C635D',
          fontSize: '15px'
        }}>
          未找到匹配的仓库
        </div>
      )}
    </div>
  );
}

const tableHeaderStyle: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  fontSize: '14px',
  fontWeight: '500',
  color: '#5C635D',
  whiteSpace: 'nowrap'
};

const tableCellStyle: React.CSSProperties = {
  padding: '16px',
  fontSize: '15px',
  color: '#1F2421'
};
