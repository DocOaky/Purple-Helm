import { HashRouter, Routes, Route } from "react-router-dom";
import { useLeagueData } from "./hooks/useLeagueData";
import { LoadingScreen, ErrorScreen } from "./components/StateScreens";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Standings from "./pages/Standings";
import History from "./pages/History";
import Trophies from "./pages/Trophies";
import Managers from "./pages/Managers";
import ManagerProfile from "./pages/ManagerProfile";

export default function App() {
  const { data, error, loadingMessage, lastUpdated, refresh } = useLeagueData();

  if (error && !data) return <ErrorScreen error={error} onRetry={refresh} />;
  if (!data) return <LoadingScreen message={loadingMessage} />;

  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout lastUpdated={lastUpdated} onRefresh={refresh} />}>
          <Route path="/" element={<Dashboard leagueData={data} />} />
          <Route path="/standings" element={<Standings leagueData={data} />} />
          <Route path="/history" element={<History leagueData={data} />} />
          <Route path="/trophies" element={<Trophies leagueData={data} />} />
          <Route path="/managers" element={<Managers leagueData={data} />} />
          <Route path="/managers/:ownerId" element={<ManagerProfile leagueData={data} />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
