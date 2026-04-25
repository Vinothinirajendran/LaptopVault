import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { laptopAPI, notificationAPI } from '../utils/api';
import toast from 'react-hot-toast';

const Ic = ({ d, d2 }) => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path d={d} />{d2 && <path d={d2} />}
  </svg>
);

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: stats } = useQuery({ queryKey: ['laptop-stats'], queryFn: () => laptopAPI.getStats().then(r => r.data), refetchInterval: 60000 });
  const { data: notifData } = useQuery({ queryKey: ['notifications'], queryFn: () => notificationAPI.getAll().then(r => r.data), refetchInterval: 30000 });

  const alertCount = (stats?.outOfStock || 0) + (stats?.lowStock || 0);
  const unread = notifData?.unreadCount || 0;
  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  const handleLogout = () => { logout(); toast.success('Signed out'); navigate('/login'); };

  const nl = (to, label, iconD, end, badge) => (
    <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
      <Ic d={iconD} />
      {label}
      {badge > 0 && <span className="nav-badge">{badge}</span>}
    </NavLink>
  );

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-mark">
            <div className="logo-icon">💻</div>
            <span className="logo-wordmark">Laptop<span>Vault</span></span>
          </div>
          <div className="logo-sub">Smart Inventory v2</div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-group">
            <span className="nav-group-label">Overview</span>
            {nl('/', 'Dashboard', 'M3 7h18M3 12h18M3 17h18', true)}
          </div>
          <div className="nav-group">
            <span className="nav-group-label">Inventory</span>
            {nl('/inventory', 'Products', 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4', false, alertCount || null)}
            {nl('/purchase-orders', 'Purchase Orders', 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2')}
            {nl('/suppliers', 'Suppliers', 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4')}
          </div>
          <div className="nav-group">
            <span className="nav-group-label">Sales & CRM</span>
            {nl('/sales', 'Sales', 'M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z')}
            {nl('/customers', 'Customers', 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2')}
            {nl('/discounts', 'Discounts', 'M7 7h.01M17 17h.01M7 17L17 7M9 7a2 2 0 11-4 0 2 2 0 014 0zm10 10a2 2 0 11-4 0 2 2 0 014 0z')}
          </div>
          <div className="nav-group">
            <span className="nav-group-label">Intelligence</span>
            {nl('/forecast', 'Demand Forecast', 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6')}
            {nl('/reports', 'Reports & Export', 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z')}
            {nl('/notifications', 'Notifications', 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9', false, unread || null)}
          </div>
          <div className="nav-group">
            <span className="nav-group-label">Quick Add</span>
            {nl('/inventory/stock-adjustment', 'Stock Adjustment', 'M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4')}
            <button className="nav-item" onClick={() => navigate('/inventory/add')}>
              <Ic d="M12 4v16m8-8H4" /> Add Laptop
            </button>
            <button className="nav-item" onClick={() => navigate('/sales/new')}>
              <Ic d="M12 4v16m8-8H4" /> New Sale
            </button>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{initials}</div>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} style={{ width: 13, height: 13 }}>
              <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="page-container"><Outlet /></div>
      </main>
    </div>
  );
}