import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
// import Dashboard from './pages/Dashboard'; // Removed
import DashboardAnalytics from './pages/DashboardAnalytics';
import DataEntry from './pages/DataEntry';
import MasterMachines from './pages/MasterMachines';
import MasterPrograms from './pages/MasterPrograms';
import MasterProblems from './pages/MasterProblems';
import MasterCategories from './pages/MasterCategories';
import ToleranceSettings from './pages/ToleranceSettings';
import ExpertAnalysisList from './pages/ExpertAnalysisList';
import ExpertAnalysisDetail from './pages/ExpertAnalysisDetail';
import { ToleranceProvider } from './lib/ToleranceContext';


function App() {
  return (
    <ToleranceProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<DashboardAnalytics />} />
            <Route path="analytics" element={<Navigate to="/" replace />} />
            <Route path="data-entry" element={<DataEntry />} />
            <Route path="expert-analysis" element={<ExpertAnalysisList />} />
            <Route path="expert-analysis/:id" element={<ExpertAnalysisDetail />} />
            <Route path="master/machines" element={<MasterMachines />} />
            <Route path="master/programs" element={<MasterPrograms />} />
            <Route path="master/categories" element={<MasterCategories />} />
            <Route path="master/problems" element={<MasterProblems />} />
            <Route path="settings" element={<ToleranceSettings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToleranceProvider>
  );
}

export default App;
