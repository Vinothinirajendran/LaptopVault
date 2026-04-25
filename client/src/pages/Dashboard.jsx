import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { analyticsAPI, laptopAPI } from '../utils/api';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const BRAND_COLORS = ['#1b6fdc','#e86c00','#0d8043','#6b21a8','#c0392b','#0891b2'];
const fmt = n => n>=10000000?`₹${(n/10000000).toFixed(1)}Cr`:n>=100000?`₹${(n/100000).toFixed(1)}L`:n>=1000?`₹${(n/1000).toFixed(0)}K`:`₹${Math.round(n)}`;

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{background:'#fff',border:'1px solid #dde1e7',borderRadius:8,padding:'10px 14px',fontSize:12,fontFamily:'Inter,sans-serif',boxShadow:'0 4px 16px rgba(0,0,0,0.1)'}}>
      <p style={{color:'#697386',marginBottom:4,fontSize:11,fontWeight:600}}>{label}</p>
      {payload.map((p,i)=><p key={i} style={{color:p.color,fontWeight:700,fontSize:13}}>{p.name==='revenue'?fmt(p.value):p.value}</p>)}
    </div>
  );
};

export default function Dashboard() {
  const { data:analytics, isLoading } = useQuery({ queryKey:['dashboard'], queryFn:()=>analyticsAPI.getDashboard().then(r=>r.data) });
  const { data:statsData } = useQuery({ queryKey:['laptop-stats'], queryFn:()=>laptopAPI.getStats().then(r=>r.data) });

  if (isLoading) return <div className="loading-screen"><div className="loader-ring"/><div className="loading-label">Loading dashboard</div></div>;

  const trend = (analytics?.monthlyTrend||[]).map(d=>({ name:MONTHS[d._id.month-1], revenue:Math.round(d.revenue), sales:d.count }));
  const brandData = (analytics?.brandDistribution||[]).slice(0,6);
  const growth = analytics?.thisMonth?.revenueGrowth;

  return (
    <>
      <div className="page-header">
        <div className="page-title-area">
          <h1 className="page-title">Dashboard</h1>
          <span style={{color:'#dde1e7',fontSize:16,margin:'0 6px'}}>|</span>
          <p className="page-subtitle">Overview of your showroom</p>
        </div>
        <div className="page-actions">
          <Link to="/inventory/add" className="btn btn-secondary btn-sm">+ Add Laptop</Link>
          <Link to="/sales/new" className="btn btn-primary btn-sm">New Sale</Link>
        </div>
      </div>

      <div className="page-body">
        {/* Summary Cards */}
        <div className="stats-grid">
          <div className="stat-card c1">
            <div className="stat-icon cyan">₹</div>
            <div className="stat-label">Monthly Revenue</div>
            <div className="stat-value cyan">{fmt(analytics?.thisMonth?.revenue||0)}</div>
            <div className={`stat-trend ${growth>=0?'up':'down'}`}>{growth>=0?'↑':'↓'} {Math.abs(growth||0)}% vs last month</div>
          </div>
          <div className="stat-card c2">
            <div className="stat-icon emerald">
              <svg fill="none" viewBox="0 0 20 20" stroke="currentColor" strokeWidth={1.5} style={{width:15,height:15}}><path d="M3 3h2l.4 2M7 13h10l4-8H5.4"/><circle cx="7" cy="17" r="1"/><circle cx="17" cy="17" r="1"/></svg>
            </div>
            <div className="stat-label">Sales This Month</div>
            <div className="stat-value emerald">{analytics?.thisMonth?.salesCount||0}</div>
            <div className="stat-trend neutral">{analytics?.thisMonth?.unitsSold||0} units sold</div>
          </div>
          <div className="stat-card c3">
            <div className="stat-icon violet">
              <svg fill="none" viewBox="0 0 20 20" stroke="currentColor" strokeWidth={1.5} style={{width:15,height:15}}><path d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/></svg>
            </div>
            <div className="stat-label">Products</div>
            <div className="stat-value violet">{statsData?.totalProducts||0}</div>
            <div className="stat-trend neutral">Value {fmt(statsData?.inventoryValue||0)}</div>
          </div>
          <div className="stat-card c4">
            <div className="stat-icon rose">
              <svg fill="none" viewBox="0 0 20 20" stroke="currentColor" strokeWidth={1.5} style={{width:15,height:15}}><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
            </div>
            <div className="stat-label">Stock Alerts</div>
            <div className="stat-value rose">{(statsData?.outOfStock||0)+(statsData?.lowStock||0)}</div>
            <div className="stat-trend down">{statsData?.outOfStock||0} out · {statsData?.lowStock||0} low</div>
          </div>
        </div>

        {/* Charts */}
        <div className="charts-grid">
          <div className="chart-card">
            <div className="chart-header">
              <span className="chart-title">Sales Revenue — Last 6 Months</span>
              <div style={{display:'flex',alignItems:'center',gap:6,fontSize:11,color:'#697386'}}>
                <div style={{width:8,height:8,borderRadius:2,background:'#1b6fdc'}}/>Revenue
              </div>
            </div>
            <ResponsiveContainer width="100%" height={210}>
              <AreaChart data={trend} margin={{top:4,right:4,bottom:0,left:0}}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#1b6fdc" stopOpacity={0.12}/>
                    <stop offset="95%" stopColor="#1b6fdc" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f3" vertical={false}/>
                <XAxis dataKey="name" tick={{fill:'#a3acb9',fontSize:11,fontFamily:'Inter,sans-serif'}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fill:'#a3acb9',fontSize:11,fontFamily:'Inter,sans-serif'}} axisLine={false} tickLine={false} tickFormatter={fmt} width={46}/>
                <Tooltip content={<Tip/>}/>
                <Area type="monotone" dataKey="revenue" stroke="#1b6fdc" strokeWidth={2} fill="url(#revGrad)" dot={false} activeDot={{r:4,fill:'#1b6fdc',strokeWidth:2,stroke:'#fff'}}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-card">
            <div className="chart-header"><span className="chart-title">Stock by Brand</span></div>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={brandData} dataKey="totalStock" nameKey="_id" cx="50%" cy="50%" innerRadius={48} outerRadius={74} paddingAngle={3}>
                  {brandData.map((_,i)=><Cell key={i} fill={BRAND_COLORS[i%BRAND_COLORS.length]} stroke="transparent"/>)}
                </Pie>
                <Tooltip contentStyle={{background:'#fff',border:'1px solid #dde1e7',borderRadius:8,fontSize:11,fontFamily:'Inter,sans-serif',color:'#1a1f36',boxShadow:'0 4px 16px rgba(0,0,0,0.1)'}}/>
              </PieChart>
            </ResponsiveContainer>
            <div style={{display:'flex',flexWrap:'wrap',gap:'4px 10px',justifyContent:'center'}}>
              {brandData.map((b,i)=>(
                <div key={i} style={{display:'flex',alignItems:'center',gap:4,fontSize:11,color:'#697386',fontFamily:'Inter,sans-serif'}}>
                  <div style={{width:7,height:7,borderRadius:2,background:BRAND_COLORS[i%BRAND_COLORS.length]}}/>
                  {b._id}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom row */}
        <div className="charts-3">
          <div className="chart-card">
            <div className="chart-header">
              <span className="chart-title">Monthly Sales Count</span>
              <div style={{display:'flex',alignItems:'center',gap:6,fontSize:11,color:'#697386'}}>
                <div style={{width:8,height:8,borderRadius:2,background:'#e86c00'}}/>Sales
              </div>
            </div>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={trend} margin={{top:4,right:4,bottom:0,left:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f3" vertical={false}/>
                <XAxis dataKey="name" tick={{fill:'#a3acb9',fontSize:11,fontFamily:'Inter,sans-serif'}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fill:'#a3acb9',fontSize:11,fontFamily:'Inter,sans-serif'}} axisLine={false} tickLine={false}/>
                <Tooltip content={<Tip/>}/>
                <Bar dataKey="sales" fill="#e86c00" radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-card">
            <div className="chart-header"><span className="chart-title">Top Selling Items</span></div>
            {(analytics?.topSelling||[]).slice(0,5).map((item,i)=>(
              <div key={i} className="top-item">
                <div className={`top-rank${i===0?' gold':''}`}>{i+1}</div>
                <div style={{flex:1,fontSize:12,color:'#3c4257',fontWeight:500,lineHeight:1.4}}>{item.name}</div>
                <div style={{fontSize:11,color:'#0d8043',fontWeight:700}}>{item.unitsSold} sold</div>
              </div>
            ))}
            {!analytics?.topSelling?.length&&<p style={{color:'#a3acb9',fontSize:12,padding:'12px 0',textAlign:'center'}}>No sales data yet</p>}
          </div>

          <div className="chart-card">
            <div className="chart-header"><span className="chart-title">Recent Transactions</span></div>
            {(analytics?.recentSales||[]).slice(0,5).map((sale,i)=>(
              <div key={i} className="recent-item">
                <span className="recent-inv">{sale.invoiceNumber?.split('-').slice(-1)[0]}</span>
                <div style={{flex:1,fontSize:12,color:'#697386',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{sale.customer?.name}</div>
                <div style={{fontSize:12,fontWeight:700,color:'#1a1f36',fontFamily:'JetBrains Mono,monospace',flexShrink:0}}>{fmt(sale.totalAmount)}</div>
              </div>
            ))}
            {!analytics?.recentSales?.length&&<p style={{color:'#a3acb9',fontSize:12,padding:'12px 0',textAlign:'center'}}>No recent sales</p>}
          </div>
        </div>
      </div>
    </>
  );
}