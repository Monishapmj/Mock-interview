import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import DashboardLayout from './layouts/DashboardLayout';
import Interview from './pages/Interview';
import TechnicalHRInterview from './pages/TechnicalHRInterview';
import Feedback from './pages/Feedback';
import LandingPage from './pages/LandingPage';

import Reports from './pages/Reports';
import Profile from './pages/Profile';
import SkillGap from './pages/SkillGap';
import Settings from './pages/Settings';
import StartInterview from './pages/StartInterview';
import { useContext } from 'react';
import AuthContext from './context/AuthContext';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return <div>Loading...</div>;
  return user ? children : <Navigate to="/login" />;
};

import { ThemeProvider } from './context/ThemeContext';

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Router>
          <div className="min-h-screen bg-dark-surface text-text-primary transition-colors duration-300">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/dashboard" element={
                <PrivateRoute>
                  <DashboardLayout>
                    <Dashboard />
                  </DashboardLayout>
                </PrivateRoute>
              } />
              <Route path="/interview/new" element={
                <PrivateRoute>
                  <DashboardLayout>
                    <StartInterview />
                  </DashboardLayout>
                </PrivateRoute>
              } />
              <Route path="/interview/:id" element={<PrivateRoute><Interview /></PrivateRoute>} />
              <Route path="/technical-hr-interview/:id" element={<PrivateRoute><TechnicalHRInterview /></PrivateRoute>} />
              <Route path="/feedback/:id" element={
                <PrivateRoute>
                  <DashboardLayout>
                    <Feedback />
                  </DashboardLayout>
                </PrivateRoute>
              } />

              <Route path="/reports" element={
                <PrivateRoute>
                  <DashboardLayout>
                    <Reports />
                  </DashboardLayout>
                </PrivateRoute>
              } />
              <Route path="/profile" element={
                <PrivateRoute>
                  <DashboardLayout>
                    <Profile />
                  </DashboardLayout>
                </PrivateRoute>
              } />
              <Route path="/skill-gap" element={
                <PrivateRoute>
                  <DashboardLayout>
                    <SkillGap />
                  </DashboardLayout>
                </PrivateRoute>
              } />
              <Route path="/settings" element={
                <PrivateRoute>
                  <DashboardLayout>
                    <Settings />
                  </DashboardLayout>
                </PrivateRoute>
              } />
            </Routes>
          </div>
        </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
