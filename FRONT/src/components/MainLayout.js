import React, { useState } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const MainLayout = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col w-full overflow-x-hidden">
      <Navbar toggleSidebar={toggleSidebar} />
      <div className="flex flex-1 pt-16 w-full min-w-0">
        <Sidebar collapsed={sidebarCollapsed} />
        
        {/* Main Content Area */}
        <main
          className={`flex-1 min-w-0 transition-all duration-300 ease-in-out w-full overflow-x-hidden ${
            !sidebarCollapsed ? 'lg:ml-64' : 'ml-0'
          }`}
        >
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full min-w-0 box-border">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;