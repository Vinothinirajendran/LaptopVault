import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { analyticsAPI } from '../utils/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line, Legend, ReferenceLine } from 'recharts';
import { BrandLogo } from '../utils/Brandlogos';

const RISK_COLORS = {
  Critical: { bg: 'var(--red-light)',    text: 'var(--red)',    border: 'var(--red-border)',    dot: '#dc2626' },
  High:     { bg: 'var(--amber-light)',  text: 'var(--amber)',  border: 'var(--amber-border)',  dot: '#d97706' },
  Medium:   { bg: 'var(--zoho-blue-light)', text: 'var(--zoho-blue)', border: 'var(--zoho-blue-mid)', dot: '#1b6fdc' },
  Low:      { bg: 'var(--green-light)',  text: 'var(--green)',  border: 'var(--green-border)',  dot: '#0d8043' },
};

const TREND_ICONS = {
  rising:  { icon: '↑', color: '#0d8043', label: 'Rising demand' },
  falling: { icon: '↓', color: '#dc2626', label: 'Falling demand' },
  stable:  { icon: '→', color: '#1b6fdc', label: 'Stable demand' },
};

const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function RiskBadge({ risk }) {
  const c = RISK_COLORS[risk];
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:5, padding:'3px 10px', borderRadius:99, fontSize:11, fontWeight:700, background:c.bg, color:c.text, border:`1px solid ${c.border}` }}>
      <span style={{ width:6, height:6, borderRadius:'50%', background:c.dot, flexShrink:0 }}/>
      {risk}
    </span>
  );
}

function MiniSparkline({ data, predicted, months }) {
  const allData = [
    ...data.map((v, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      return { name: MONTHS_SHORT[d.getMonth()], actual: v, type: 'actual' };
    }),
    ...predicted.map((v, i) => ({ name: months[i], predicted: v, type: 'predicted' }))
  ];
  return (
    <ResponsiveContainer width="100%" height={52}>
      <LineChart data={allData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
        <Line type="monotone" dataKey="actual" stroke="#1b6fdc" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="predicted" stroke="#e86c00" strokeWidth={2} dot={false} strokeDasharray="4 3" />
      </LineChart>
    </ResponsiveContainer>
  );
}

export default function Forecast() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['forecast'],
    queryFn: () => analyticsAPI.getForecast().then(r => r.data),
    refetchInterval: 60000,
  });

  const forecasts = (data?.forecasts || []).filter(f => {
    if (filter !== 'all' && f.risk.toLowerCase() !== filter) return false;
    if (search && !f.laptop.name.toLowerCase().includes(search.toLowerCase()) && !f.laptop.sku.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const nextMonths = data?.nextMonths || ['M1', 'M2', 'M3'];
  const summary = data?.summary || {};

  // Chart data for top 6 forecasted demand
  const chartData = (data?.forecasts || [])
    .filter(f => f.totalPredicted > 0)
    .slice(0, 6)
    .map(f => ({
      name: f.laptop.name.replace(/^(Apple|Dell|HP|Lenovo|Asus|Acer|MSI|Samsung|Microsoft|Razer)\s/i, '').slice(0, 14),
      current: f.currentStock,
      [nextMonths[0]]: f.predictions[0],
      [nextMonths[1]]: f.predictions[1],
      [nextMonths[2]]: f.predictions[2],
    }));

  const Tip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: '#fff', border: '1px solid #dde1e7', borderRadius: 8, padding: '9px 14px', fontSize: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }}>
        <p style={{ color: '#697386', marginBottom: 4, fontWeight: 600 }}>{label}</p>
        {payload.map((p, i) => <p key={i} style={{ color: p.color, fontWeight: 600 }}>{p.name}: {p.value} units</p>)}
      </div>
    );
  };

  if (isLoading) return <div className="loading-screen"><div className="loader-ring"/><div className="loading-label">Analysing sales data…</div></div>;

  return (
    <>
      <div className="page-header">
        <div className="page-title-area">
          <h1 className="page-title">Demand Forecasting</h1>
          <span style={{ color: '#dde1e7', fontSize: 16, margin: '0 6px' }}>|</span>
          <p className="page-subtitle">Predicted stock needs for next 3 months based on sales history</p>
        </div>
        <div className="page-actions">
          <Link to="/inventory/stock-adjustment" className="btn btn-secondary btn-sm">± Stock Adjust</Link>
          <Link to="/purchase-orders" className="btn btn-primary btn-sm">+ New PO</Link>
        </div>
      </div>

      <div className="page-body">

        {/* Summary Cards */}
        <div className="stats-grid" style={{ marginBottom: 20 }}>
          <div className="stat-card c4" style={{ cursor: 'pointer' }} onClick={() => setFilter('critical')}>
            <div className="stat-icon rose">🚨</div>
            <div className="stat-label">Critical Stock</div>
            <div className="stat-value rose">{summary.critical || 0}</div>
            <div className="stat-trend down">Stock &lt; 15 days</div>
          </div>
          <div className="stat-card" style={{ '--c-line': 'linear-gradient(90deg,#d97706,#fbbf24)', cursor: 'pointer' }} onClick={() => setFilter('high')}>
            <div className="stat-icon" style={{ background: 'var(--amber-light)', color: 'var(--amber)', border: '1px solid var(--amber-border)' }}>⚠</div>
            <div className="stat-label">High Risk</div>
            <div className="stat-value" style={{ color: 'var(--amber)' }}>{summary.high || 0}</div>
            <div className="stat-trend" style={{ color: 'var(--amber)' }}>Stock &lt; 30 days</div>
          </div>
          <div className="stat-card c1" style={{ cursor: 'pointer' }} onClick={() => setFilter('all')}>
            <div className="stat-icon cyan">📦</div>
            <div className="stat-label">Reorder Needed</div>
            <div className="stat-value cyan">{summary.reorderNeeded || 0}</div>
            <div className="stat-trend neutral">items need restocking</div>
          </div>
          <div className="stat-card c2" style={{ cursor: 'pointer' }} onClick={() => setFilter('low')}>
            <div className="stat-icon emerald">✓</div>
            <div className="stat-label">Well Stocked</div>
            <div className="stat-value emerald">{summary.low || 0}</div>
            <div className="stat-trend up">Stock &gt; 60 days</div>
          </div>
        </div>

        {/* Forecast Chart */}
        {chartData.length > 0 && (
          <div className="chart-card" style={{ marginBottom: 20 }}>
            <div className="chart-header">
              <span className="chart-title">Predicted Demand — Next 3 Months</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 11, color: '#697386' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 3, background: '#1b6fdc', display: 'inline-block', borderRadius: 2 }}/> Current Stock</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 3, background: '#e86c00', display: 'inline-block', borderRadius: 2 }}/> {nextMonths[0]}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 3, background: '#f59e0b', display: 'inline-block', borderRadius: 2 }}/> {nextMonths[1]}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 3, background: '#6b21a8', display: 'inline-block', borderRadius: 2 }}/> {nextMonths[2]}</span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f3" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#a3acb9', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#a3acb9', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<Tip />} />
                <Bar dataKey="current" fill="#1b6fdc" radius={[3, 3, 0, 0]} name="Current Stock" />
                <Bar dataKey={nextMonths[0]} fill="#e86c00" radius={[3, 3, 0, 0]} />
                <Bar dataKey={nextMonths[1]} fill="#f59e0b" radius={[3, 3, 0, 0]} />
                <Bar dataKey={nextMonths[2]} fill="#6b21a8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Filters */}
        <div className="toolbar">
          <div className="search-wrap">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input className="search-input" placeholder="Search laptops…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {['all', 'critical', 'high', 'medium', 'low'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`} style={{ textTransform: 'capitalize' }}>
              {f === 'all' ? 'All' : f}
            </button>
          ))}
        </div>

        {/* How it works banner */}
        <div style={{ padding: '11px 16px', background: '#f0f6ff', border: '1px solid var(--zoho-blue-mid)', borderRadius: 'var(--radius)', marginBottom: 16, fontSize: 12, color: 'var(--zoho-blue)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>ℹ</span>
          <span>Forecasts are calculated using <strong>3-month moving average</strong> with trend analysis from your last 6 months of sales data. Blue line = actual sales, Orange dashed = predicted.</span>
        </div>

        {/* Forecast Table */}
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Risk</th>
                <th>Current Stock</th>
                <th>Avg/Month</th>
                <th>Days of Stock</th>
                <th>Predicted ({nextMonths[0]}/{nextMonths[1]}/{nextMonths[2]})</th>
                <th>Need to Order</th>
                <th>Trend</th>
                <th>Sales Trend</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {forecasts.map((f, i) => {
                const trend = TREND_ICONS[f.trendDirection];
                const rc = RISK_COLORS[f.risk];
                return (
                  <tr key={i} style={{ background: f.risk === 'Critical' ? 'rgba(220,38,38,0.03)' : f.risk === 'High' ? 'rgba(217,119,6,0.03)' : 'transparent' }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <BrandLogo brand={f.laptop.brand} size={32} />
                        <div>
                          <div className="td-primary" style={{ fontSize: 12 }}>{f.laptop.name}</div>
                          <div className="td-mono" style={{ color: 'var(--text-muted)', fontSize: 10 }}>{f.laptop.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td><RiskBadge risk={f.risk} /></td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 15, color: f.currentStock <= f.minStockLevel ? 'var(--red)' : 'var(--text-primary)' }}>
                        {f.currentStock}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 4 }}>units</span>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', fontSize: 13 }}>{f.avgMonthlySales}</span>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 13, color: f.daysOfStock < 15 ? 'var(--red)' : f.daysOfStock < 30 ? 'var(--amber)' : 'var(--green)' }}>
                        {f.daysOfStock >= 999 ? '∞' : f.daysOfStock} days
                      </span>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
                        {f.predictions[0]} / {f.predictions[1]} / {f.predictions[2]}
                      </span>
                    </td>
                    <td>
                      {f.stockNeeded > 0 ? (
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13, color: 'var(--red)', background: 'var(--red-light)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--red-border)' }}>
                          +{f.stockNeeded}
                        </span>
                      ) : (
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)' }}>Sufficient</span>
                      )}
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: trend.color, fontWeight: 600 }}>
                        <span style={{ fontSize: 16, lineHeight: 1 }}>{trend.icon}</span>
                        {trend.label}
                      </span>
                    </td>
                    <td style={{ width: 120 }}>
                      <MiniSparkline data={f.monthlySales} predicted={f.predictions} months={nextMonths} />
                    </td>
                    <td>
                      {f.reorderRecommended ? (
                        <Link to="/purchase-orders" className="btn btn-primary btn-xs">
                          Reorder
                        </Link>
                      ) : (
                        <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {forecasts.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg></div>
              <div className="empty-title">No forecast data</div>
              <div className="empty-desc">Record some sales first to generate demand forecasts</div>
            </div>
          )}
        </div>

        {/* Legend */}
        <div style={{ marginTop: 16, padding: '14px 18px', background: 'var(--bg-app)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
          {Object.entries(RISK_COLORS).map(([risk, c]) => (
            <div key={risk} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: c.dot, flexShrink: 0, marginTop: 3 }} />
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: c.text }}>{risk}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {risk === 'Critical' ? 'Less than 15 days of stock' :
                   risk === 'High'     ? '15–30 days of stock' :
                   risk === 'Medium'   ? '30–60 days of stock' :
                                        'More than 60 days of stock'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}