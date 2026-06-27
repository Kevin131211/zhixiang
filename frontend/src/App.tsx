import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Dashboard } from './components/Dashboard';
import { AnalysisHistory } from './components/AnalysisHistory';
import { Settings } from './components/Settings';
import { Chat } from './components/Chat';
import { Usage } from './components/Usage';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-[#F7F4EF]">
        {/* 导航栏 */}
        <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-[#E7E1D7]">
          <div className="max-w-6xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <Link to="/" className="text-xl font-serif text-[#1F2421]">
                智<span className="italic text-[#C4612F]">享</span>
              </Link>
              <div className="flex items-center space-x-6">
                <Link
                  to="/"
                  className="text-sm font-light text-[#5C635D] hover:text-[#C4612F] transition-colors"
                >
                  分析
                </Link>
                <Link
                  to="/chat"
                  className="text-sm font-light text-[#5C635D] hover:text-[#C4612F] transition-colors"
                >
                  对话
                </Link>
                <Link
                  to="/history"
                  className="text-sm font-light text-[#5C635D] hover:text-[#C4612F] transition-colors"
                >
                  历史记录
                </Link>
                <Link
                  to="/usage"
                  className="text-sm font-light text-[#5C635D] hover:text-[#C4612F] transition-colors"
                >
                  额度
                </Link>
                <Link
                  to="/settings"
                  className="text-sm font-light text-[#5C635D] hover:text-[#C4612F] transition-colors"
                >
                  设置
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* 路由 */}
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/history" element={<AnalysisHistory />} />
          <Route path="/usage" element={<Usage />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
