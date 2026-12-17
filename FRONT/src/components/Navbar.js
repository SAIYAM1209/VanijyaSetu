import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Navbar = ({ toggleSidebar }) => { // Accept toggleSidebar as a prop
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white shadow-lg fixed w-full top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            {/* Sidebar toggle button */}
            <button 
              onClick={toggleSidebar}
              className="text-gray-500 hover:text-gray-700 mr-3.5 p-2 rounded-xl hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              aria-label="Toggle sidebar"
            >
              <i className="fas fa-bars text-xl"></i>
            </button>
            
            {/* VanijyaSetu Brand Header */}
            <Link to="/dashboard" className="flex items-center space-x-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-200 group-hover:scale-105 transition-transform duration-200">
                <i className="fas fa-layer-group text-sm"></i>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-gray-900 group-hover:text-indigo-600 transition-colors leading-none">
                  Vanijya<span className="text-indigo-600">Setu</span>
                </span>
                <span className="text-[9px] uppercase tracking-wider font-extrabold text-indigo-500/80 mt-1 hidden sm:block">
                  Cloud Retail &amp; ERP
                </span>
              </div>
            </Link>
          </div>
          <div className="flex items-center space-x-3">
            {user?.organizationName && (
              <div className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 shadow-xs">
                <i className={`fas ${
                  user.isDemoSandbox ? 'fa-store text-indigo-600' :
                  user.organizationCode === 'grocery' ? 'fa-shopping-basket text-emerald-600' :
                  user.organizationCode === 'electronics' ? 'fa-bolt text-indigo-600' :
                  user.organizationCode === 'medicine' ? 'fa-pills text-rose-600' :
                  'fa-store text-indigo-600'
                } mr-1.5`}></i>
                <span>{user.organizationName}</span>
                {user.isDemoSandbox && (
                  <span className="ml-1.5 px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[10px] rounded-md font-bold uppercase tracking-wider">
                    Demo
                  </span>
                )}
              </div>
            )}
            <div className="relative">
              <button 
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center space-x-2 text-gray-700 hover:text-gray-900"
              >
                <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
                  <i className="fas fa-user text-indigo-600 text-sm"></i>
                </div>
                <span className="font-medium">{user?.name || 'User'}</span>
                <i className="fas fa-chevron-down text-xs"></i>
              </button>
              {showDropdown && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-scaleUp">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <span className="font-extrabold text-xs text-gray-900 block truncate">{user?.name}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 block mt-0.5">{user?.role?.replace('_', ' ')}</span>
                  </div>
                  <Link 
                    to="/settings"
                    onClick={() => setShowDropdown(false)}
                    className="flex items-center space-x-2 px-4 py-2 text-xs font-bold text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                  >
                    <i className="fas fa-cog text-xs text-indigo-500"></i>
                    <span>Role Settings</span>
                  </Link>
                  <button 
                    onClick={handleLogout}
                    className="flex items-center space-x-2 w-full text-left px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <i className="fas fa-sign-out-alt text-xs"></i>
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;