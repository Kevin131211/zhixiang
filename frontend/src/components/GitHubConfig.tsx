import React, { useState, useEffect } from 'react';
import {
  startGitHubAuth,
  saveGitHubToken,
  getGitHubUser,
  verifyGitHubToken,
  disconnectGitHub,
  checkGitHubStatus,
  GitHubUser,
} from '../services/github.api';

type AuthMethod = 'oauth' | 'token';

const GitHubConfig: React.FC = () => {
  const [authMethod, setAuthMethod] = useState<AuthMethod>('oauth');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [userInfo, setUserInfo] = useState<GitHubUser | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    checkConnectionStatus();
    
    const params = new URLSearchParams(window.location.search);
    const authStatus = params.get('auth');
    if (authStatus === 'success') {
      setSuccess('GitHub授权成功！');
      loadUserInfo();
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (authStatus === 'failed') {
      setError('GitHub授权失败，请重试');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const checkConnectionStatus = async () => {
    try {
      const status = await checkGitHubStatus();
      setConnected(status.connected);
      if (status.connected) {
        loadUserInfo();
      }
    } catch (err) {
      console.error('检查连接状态失败:', err);
    }
  };

  const loadUserInfo = async () => {
    try {
      const user = await getGitHubUser();
      setUserInfo(user);
    } catch (err: any) {
      console.error('获取用户信息失败:', err);
      setError(err.response?.data?.message || '获取用户信息失败');
    }
  };

  const handleOAuthAuth = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { authUrl } = await startGitHubAuth();
      window.location.href = authUrl;
    } catch (err: any) {
      setError(err.response?.data?.message || 'OAuth授权失败');
      setLoading(false);
    }
  };

  const handleTokenAuth = async () => {
    if (!token.trim()) {
      setError('请输入Personal Access Token');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await saveGitHubToken(token);
      if (result.success) {
        setSuccess('Token保存成功！');
        setToken('');
        setConnected(true);
        loadUserInfo();
      } else {
        setError(result.message || 'Token保存失败');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Token保存失败');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyToken = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await verifyGitHubToken();
      if (result.valid) {
        setSuccess('Token验证通过！');
      } else {
        setError(result.message || 'Token无效');
        setConnected(false);
        setUserInfo(null);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Token验证失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('确定要断开GitHub连接吗？')) {
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await disconnectGitHub();
      setSuccess('已断开GitHub连接');
      setConnected(false);
      setUserInfo(null);
    } catch (err: any) {
      setError(err.response?.data?.message || '断开连接失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4EF] py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-serif text-[#1F2421] mb-2">
            GitHub 账号配置
          </h1>
          <p className="text-[#5C635D]">连接你的GitHub账号以开始分析</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-full text-red-800">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-6 p-4 bg-[#F2E3D6] border border-[#C4612F] rounded-full text-[#A94E22]">
            {success}
          </div>
        )}

        {connected && userInfo ? (
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-[#E7E1D7]">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <img
                  src={userInfo.avatar_url}
                  alt={userInfo.login}
                  className="w-16 h-16 rounded-full"
                />
                <div>
                  <h3 className="text-xl font-serif text-[#1F2421]">{userInfo.name || userInfo.login}</h3>
                  <p className="text-[#5C635D]">@{userInfo.login}</p>
                </div>
              </div>
              <span className="px-4 py-1.5 bg-[#F2E3D6] text-[#C4612F] rounded-full text-sm font-medium">
                已连接
              </span>
            </div>

            {userInfo.bio && (
              <p className="text-[#5C635D] mb-6">{userInfo.bio}</p>
            )}

            <div className="grid grid-cols-3 gap-4 mb-6 text-center">
              <div className="bg-[#FBF9F5] p-4 rounded-2xl">
                <div className="text-2xl font-serif text-[#1F2421]">{userInfo.public_repos}</div>
                <div className="text-sm text-[#5C635D]">仓库</div>
              </div>
              <div className="bg-[#FBF9F5] p-4 rounded-2xl">
                <div className="text-2xl font-serif text-[#1F2421]">{userInfo.followers}</div>
                <div className="text-sm text-[#5C635D]">关注者</div>
              </div>
              <div className="bg-[#FBF9F5] p-4 rounded-2xl">
                <div className="text-2xl font-serif text-[#1F2421]">{userInfo.following}</div>
                <div className="text-sm text-[#5C635D]">正在关注</div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleVerifyToken}
                disabled={loading}
                className="flex-1 px-6 py-3 bg-[#FBF9F5] text-[#1F2421] rounded-full font-medium hover:bg-[#F7F4EF] transition-all disabled:opacity-50"
              >
                {loading ? '验证中...' : '验证连接'}
              </button>
              <button
                onClick={handleDisconnect}
                disabled={loading}
                className="flex-1 px-6 py-3 bg-white border border-[#E7E1D7] text-[#5C635D] rounded-full font-medium hover:border-[#C4612F] hover:text-[#C4612F] transition-all disabled:opacity-50"
              >
                断开连接
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-[#E7E1D7]">
            <div className="mb-8">
              <label className="block text-sm font-medium text-[#1F2421] mb-3">选择授权方式</label>
              <div className="flex gap-3">
                <button
                  onClick={() => setAuthMethod('oauth')}
                  className={`flex-1 px-6 py-3 rounded-full font-medium transition-all ${
                    authMethod === 'oauth'
                      ? 'bg-[#C4612F] text-white'
                      : 'bg-[#FBF9F5] text-[#5C635D] hover:bg-[#F7F4EF]'
                  }`}
                >
                  OAuth授权（推荐）
                </button>
                <button
                  onClick={() => setAuthMethod('token')}
                  className={`flex-1 px-6 py-3 rounded-full font-medium transition-all ${
                    authMethod === 'token'
                      ? 'bg-[#C4612F] text-white'
                      : 'bg-[#FBF9F5] text-[#5C635D] hover:bg-[#F7F4EF]'
                  }`}
                >
                  Personal Access Token
                </button>
              </div>
            </div>

            {authMethod === 'oauth' && (
              <div>
                <div className="mb-6 p-4 bg-[#FBF9F5] rounded-2xl">
                  <h4 className="font-medium text-[#1F2421] mb-2">需要的权限：</h4>
                  <ul className="space-y-1 text-sm text-[#5C635D]">
                    <li>• <strong>read:user</strong> - 读取基本用户信息</li>
                    <li>• <strong>user:email</strong> - 访问邮箱地址</li>
                    <li>• <strong>repo</strong> - 访问仓库数据（用于分析）</li>
                  </ul>
                </div>

                <div className="mb-6 p-4 bg-[#F2E3D6] rounded-2xl text-sm text-[#A94E22]">
                  <strong>隐私保护承诺：</strong> 我们只读取必要的数据用于分析，不会修改你的任何仓库内容，也不会存储你的代码。所有Token均加密存储。
                </div>

                <button
                  onClick={handleOAuthAuth}
                  disabled={loading}
                  className="w-full px-6 py-3 bg-[#C4612F] text-white rounded-full font-medium hover:bg-[#A94E22] transition-all disabled:opacity-50"
                >
                  {loading ? '跳转中...' : '使用GitHub授权'}
                </button>
              </div>
            )}

            {authMethod === 'token' && (
              <div>
                <div className="mb-6 p-4 bg-[#FBF9F5] rounded-2xl text-sm text-[#5C635D]">
                  <p className="mb-2">
                    前往 <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" className="text-[#C4612F] underline">GitHub Settings - Developer settings - Personal access tokens</a> 创建Token
                  </p>
                  <p>需要选择以下权限：<strong>read:user, user:email, repo</strong></p>
                </div>

                <div className="mb-6">
                  <label htmlFor="token" className="block text-sm font-medium text-[#1F2421] mb-2">
                    Personal Access Token
                  </label>
                  <input
                    id="token"
                    type="password"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                    className="w-full px-4 py-3 border border-[#E7E1D7] rounded-full focus:outline-none focus:ring-2 focus:ring-[#C4612F] focus:border-transparent"
                  />
                </div>

                <div className="mb-6 p-4 bg-[#F2E3D6] rounded-2xl text-sm text-[#A94E22]">
                  <strong>隐私保护：</strong> 你的Token将使用AES加密存储，我们承诺不会泄露或滥用你的Token。
                </div>

                <button
                  onClick={handleTokenAuth}
                  disabled={loading || !token.trim()}
                  className="w-full px-6 py-3 bg-[#C4612F] text-white rounded-full font-medium hover:bg-[#A94E22] transition-all disabled:opacity-50"
                >
                  {loading ? '保存中...' : '保存Token'}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 text-center text-sm text-[#5C635D]">
          <p>
            首次使用？请先在 <a href="https://github.com/settings/developers" target="_blank" rel="noopener noreferrer" className="text-[#C4612F] underline">GitHub Developer Settings</a> 创建OAuth App
          </p>
        </div>
      </div>
    </div>
  );
};

export default GitHubConfig;
