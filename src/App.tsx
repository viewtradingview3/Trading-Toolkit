import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Dashboard from "./pages/Dashboard";
import Goals from "./pages/Goals";
import Journal from "./pages/Journal";
import Login from "./pages/Login";
import LotSize from "./pages/LotSize";
import Profile from "./pages/Profile";
import RiskCalculator from "./pages/RiskCalculator";
import Settings from "./pages/Settings";
import Statistics from "./pages/Statistics";
import Strategies from "./pages/Strategies";
import TradingPlan from "./pages/TradingPlan";
import Community from "./pages/Community";
import { UiProvider, useUi } from "./ui/UiContext";

function WorkspaceInner() {
  const { sidebarCollapsed } = useUi();

  return (
    <ProtectedRoute>
      <div className={`app-shell ${sidebarCollapsed ? "sidebar-is-collapsed" : ""}`}>
        <Sidebar />
        <div className="workspace">
          <Topbar />
          <main className="workspace-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/journal" element={<Journal />} />
              <Route path="/risk" element={<RiskCalculator />} />
              <Route path="/lotsize" element={<LotSize />} />
              <Route path="/statistics" element={<Statistics />} />
              <Route path="/strategies" element={<Strategies />} />
              <Route path="/plan" element={<TradingPlan />} />
              <Route path="/goals" element={<Goals />} />
              <Route path="/community" element={<Community />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <UiProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/*" element={<WorkspaceInner />} />
      </Routes>
    </UiProvider>
  );
}
