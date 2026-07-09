import React from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const Layout = ({ children, title }) => {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-dark-bg text-white bg-grid-pattern">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Panel */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Navbar */}
        <Navbar title={title} />

        {/* Scrollable Workspace Content */}
        <main className="flex-1 overflow-y-auto p-8">
          <div className="max-w-7xl mx-auto space-y-8 animate-[fade-in_0.3s_ease-out]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
