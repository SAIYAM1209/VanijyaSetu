import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Sidebar = ({ collapsed }) => { // Use 'collapsed' prop
  const { user } = useAuth();
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path ? 'bg-indigo-100 text-indigo-700' : 'text-gray-700 hover:bg-gray-100';
  };

  // UPDATED roles to remove 'manager' and 'accountant'
  const menuItems = [
    { path: '/dashboard', icon: 'fas fa-tachometer-alt', label: 'Dashboard', roles: ['admin', 'cashier', 'stock_manager'] },
    { path: '/pos', icon: 'fas fa-cash-register', label: 'POS Counter', roles: ['admin', 'cashier'] },
    { path: '/invoices', icon: 'fas fa-receipt', label: 'Invoices', roles: ['admin', 'cashier'] },
    { path: '/quotations', icon: 'fas fa-file-invoice-dollar', label: 'Quotations', roles: ['admin', 'cashier'] },
    { path: '/customers', icon: 'fas fa-users', label: 'Customers', roles: ['admin', 'cashier'] },
    { path: '/inventory', icon: 'fas fa-boxes', label: 'Inventory', roles: ['admin', 'stock_manager'] },
    { path: '/reports', icon: 'fas fa-chart-pie', label: 'Reports & GST', roles: ['admin', 'stock_manager'] },
    { path: '/activity-log', icon: 'fas fa-history', label: 'Activity Log', roles: ['admin', 'cashier', 'stock_manager'] },
    { path: '/settings', icon: 'fas fa-cog', label: 'Settings', roles: ['admin', 'cashier', 'stock_manager'] }
  ];

  const filteredMenuItems = menuItems.filter(item => 
    user?.role && item.roles.includes(user.role)
  );

  return (
    <div className={`sidebar fixed left-0 top-16 h-full w-64 bg-white shadow-lg z-30 ${collapsed ? 'collapsed' : ''}`}>
      <div className="p-4">
        <div className="mb-6">
          <div className="flex items-center space-x-3 p-3 bg-indigo-50 rounded-lg">
            <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center">
              <i className="fas fa-user text-white"></i>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{user?.name || 'User'}</h3>
              <p className="text-xs text-gray-500">{user?.role ? (user.role.charAt(0).toUpperCase() + user.role.slice(1)).replace('_', ' ') : 'User'}</p>
            </div>
          </div>
        </div>

        <nav className="space-y-2">
          {filteredMenuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${isActive(item.path)}`}
            >
              <i className={item.icon}></i>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>
      
      {/* Toggle button REMOVED from here */}
    </div>
  );
};

export default Sidebar;