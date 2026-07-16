import React, { useState, useEffect } from 'react';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';

function App() {
  const [view, setView] = useState('landing');
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  return (
    <div className="min-h-screen bg-[#F5F7F8] dark:bg-gray-900 font-sans transition-colors duration-200">
      {view === 'landing' && (
        <LandingPage onGoDashboard={() => setView('dashboard')} />
      )}
      
      {view === 'dashboard' && (
        <Dashboard 
           onBack={() => setView('landing')} 
           isDarkMode={isDarkMode} 
           toggleDarkMode={toggleDarkMode}
        />
      )}
    </div>
  );
}

export default App;