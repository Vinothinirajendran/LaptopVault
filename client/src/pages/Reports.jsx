import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportAPI } from '../utils/api';
import toast from 'react-hot-toast';

const fmt = n => n>=100000?`₹${(n/100000).toFixed(1)}L`:`₹${Math.round(n).toLocaleString()}`;
const today = () => new Date().toISOString().split('T')[0];
const monthStart = () => { const d=new Date(); d.setDate(1); return d.toISOString().split('T')[0]; };

const StatBox = ({ label, value, color }) => (
  <div style={{background:'var(--bg-glass)',border:'1px solid var(--border-subtle)',borderRadius:'var(--radius)',padding:'14px 16px',textAlign:'center'}}>
    <div style={{fontSize:9,fontFamily:'var(--font-mono)',color:'var(--text-dim)',textTransform:'uppercase',letterSpacing:'.15em',marginBottom:6}}>{label}</div>
    <div style={{fontSize:22,fontWeight:700,color:color||'var(--text-primary)',letterSpacing:'-1px'}}>{value}</div>
  </div>
);

export default function Reports() {
  const [tab, setTab] = useState('sales');
  const [startDate, setStartDate] = useState(monthStart());
  const [endDate, setEndDate] = useState(today());
  const [exporting, setExporting] = useState(false);

  const { data:salesData, isLoading:salesLoading } = useQuery({
    queryKey:['report-sales',startDate,endDate],
    queryFn:()=>reportAPI.getSales({startDate,endDate}).then(r=>r.data),
    enabled: tab==='sales'
  });

  const { data:invData, isLoading:invLoading } = useQuery({
    queryKey:['report-inventory'],
    queryFn:()=>reportAPI.getInventory().then(r=>r.data),
    enabled: tab==='inventory'
  });

  const { data:custData, isLoading:custLoading } = useQuery({
    queryKey:['report-customers'],
    queryFn:()=>reportAPI.getCustomers().then(r=>r.data),
    enabled: tab==='customers'
  });

  const exportCSV = async () => {
    setExporting(true);
    try {
      const params = tab==='sales'?{startDate,endDate}:{};
      const response = await reportAPI.exportCSV(tab,params);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href=url; a.download=`${tab}-report-${today()}.csv`; a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Report downloaded!');
    } catch { toast.error('Export failed'); }
    finally { setExporting(false); }
  };

  const tabs = [{id:'sales',label:'Sales Report'},{id:'inventory',label:'Inventory Report'},{id:'customers',label:'Customer Report'}];

  return (
    <>
      <div className="page-header">
        <div className="page-title-area"><div className="page-eyebrow">Intelligence</div><h1 className="page-title">Reports & Export</h1><p className="page-subtitle">Analyse and export your data</p></div>
        <button className="btn btn-primary" onClick={exportCSV} disabled={exporting}>
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{width:14,height:14}}><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
          {exporting?'Exporting…':'Export CSV'}
        </button>
      </div>

      <div className="page-body">
        {/* Tabs */}
        <div style={{display:'flex',gap:4,marginBottom:20,background:'var(--bg-elevated)',padding:4,borderRadius:'var(--radius)',border:'1px solid var(--border-subtle)',width:'fit-content'}}>
          {tabs.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{padding:'7px 16px',borderRadius:8,fontSize:13,fontWeight:500,cursor:'pointer',border:'none',transition:'all .15s',background:tab===t.id?'var(--cyan-dim)':'transparent',color:tab===t.id?'var(--cyan)':'var(--text-muted)'}}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Date filters for sales */}
        {tab==='sales'&&(
          <div style={{display:'flex',gap:10,alignItems:'center',marginBottom:20}}>
            <div className="form-group" style={{marginBottom:0}}>
              <label className="form-label">From</label>
              <input className="form-input" type="date" value={startDate} onChange={e=>setStartDate(e.target.value)}/>
            </div>
            <div className="form-group" style={{marginBottom:0}}>
              <label className="form-label">To</label>
              <input className="form-input" type="date" value={endDate} onChange={e=>setEndDate(e.target.value)}/>
            </div>
          </div>
        )}

        {/* Sales Report */}
        {tab==='sales'&&(salesLoading?<div className="loading-screen" style={{height:300}}><div className="loader-ring"/></div>:(
          <>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:20}}>
              <StatBox label="Total Sales" value={salesData?.summary?.totalSales||0} color="var(--cyan)"/>
              <StatBox label="Revenue" value={fmt(salesData?.summary?.totalRevenue||0)} color="var(--emerald)"/>
              <StatBox label="Units Sold" value={salesData?.summary?.totalUnits||0} color="var(--violet)"/>
              <StatBox label="Avg Order" value={fmt(salesData?.summary?.avgOrderValue||0)} color="var(--amber)"/>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:20}}>
              <div style={{background:'var(--bg-elevated)',border:'1px solid var(--border-subtle)',borderRadius:'var(--radius-lg)',padding:18}}>
                <div style={{fontSize:11,fontWeight:600,color:'var(--text-secondary)',textTransform:'uppercase',letterSpacing:'.08em',marginBottom:12}}>By Payment Method</div>
                {Object.entries(salesData?.summary?.byPaymentMethod||{}).map(([m,c])=>(
                  <div key={m} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid var(--border-subtle)',fontSize:13}}>
                    <span style={{color:'var(--text-secondary)'}}>{m}</span>
                    <span style={{fontFamily:'var(--font-mono)',fontWeight:600,color:'var(--text-primary)'}}>{c} orders</span>
                  </div>
                ))}
              </div>
              <div style={{background:'var(--bg-elevated)',border:'1px solid var(--border-subtle)',borderRadius:'var(--radius-lg)',padding:18}}>
                <div style={{fontSize:11,fontWeight:600,color:'var(--text-secondary)',textTransform:'uppercase',letterSpacing:'.08em',marginBottom:12}}>By Status</div>
                {Object.entries(salesData?.summary?.byStatus||{}).map(([s,c])=>(
                  <div key={s} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid var(--border-subtle)',fontSize:13}}>
                    <span style={{color:'var(--text-secondary)'}}>{s}</span>
                    <span style={{fontFamily:'var(--font-mono)',fontWeight:600,color:'var(--text-primary)'}}>{c}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="table-container">
              <table>
                <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Items</th><th>Subtotal</th><th>Tax</th><th>Total</th><th>Method</th><th>Status</th></tr></thead>
                <tbody>
                  {(salesData?.sales||[]).slice(0,50).map(s=>(
                    <tr key={s._id}>
                      <td><span style={{fontFamily:'var(--font-mono)',fontSize:10,color:'var(--cyan)'}}>{s.invoiceNumber}</span></td>
                      <td><span className="td-mono" style={{color:'var(--text-muted)'}}>{new Date(s.createdAt).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</span></td>
                      <td><span className="td-primary">{s.customer?.name}</span></td>
                      <td><span className="td-mono">{s.items?.length}</span></td>
                      <td><span className="td-mono">₹{Math.round(s.subtotal).toLocaleString()}</span></td>
                      <td><span className="td-mono">₹{Math.round(s.taxAmount).toLocaleString()}</span></td>
                      <td><span style={{fontFamily:'var(--font-mono)',fontWeight:600,color:'var(--emerald)'}}>₹{Math.round(s.totalAmount).toLocaleString()}</span></td>
                      <td><span className="badge badge-gray">{s.paymentMethod}</span></td>
                      <td><span className={`badge ${s.paymentStatus==='Paid'?'badge-green':s.paymentStatus==='Pending'?'badge-amber':'badge-red'}`}>{s.paymentStatus}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!salesData?.sales?.length&&<div className="empty-state"><div className="empty-title">No sales in this period</div></div>}
            </div>
          </>
        ))}

        {/* Inventory Report */}
        {tab==='inventory'&&(invLoading?<div className="loading-screen" style={{height:300}}><div className="loader-ring"/></div>:(
          <>
            <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:12,marginBottom:20}}>
              <StatBox label="Products" value={invData?.summary?.totalProducts||0} color="var(--cyan)"/>
              <StatBox label="Total Units" value={invData?.summary?.totalUnits||0} color="var(--violet)"/>
              <StatBox label="Inventory Value" value={fmt(invData?.summary?.totalValue||0)} color="var(--emerald)"/>
              <StatBox label="Out of Stock" value={invData?.summary?.outOfStock||0} color="var(--rose)"/>
              <StatBox label="Low Stock" value={invData?.summary?.lowStock||0} color="var(--amber)"/>
            </div>
            <div className="table-container">
              <table>
                <thead><tr><th>Brand</th><th>Name</th><th>SKU</th><th>Category</th><th>Cost</th><th>Selling</th><th>Stock</th><th>Value</th><th>Status</th></tr></thead>
                <tbody>
                  {(invData?.laptops||[]).map(l=>(
                    <tr key={l._id}>
                      <td>{l.brand}</td>
                      <td className="td-primary">{l.name}</td>
                      <td><span className="td-mono" style={{color:'var(--text-muted)'}}>{l.sku}</span></td>
                      <td><span className="badge badge-violet">{l.category}</span></td>
                      <td><span className="td-mono">₹{l.pricing?.costPrice?.toLocaleString()}</span></td>
                      <td><span className="td-mono">₹{l.pricing?.sellingPrice?.toLocaleString()}</span></td>
                      <td><span style={{fontFamily:'var(--font-mono)',fontWeight:600,color:l.inventory?.quantity===0?'var(--rose)':l.inventory?.quantity<=l.inventory?.minStockLevel?'var(--amber)':'var(--text-primary)'}}>{l.inventory?.quantity}</span></td>
                      <td><span className="td-mono" style={{color:'var(--cyan)'}}>₹{Math.round((l.pricing?.costPrice||0)*(l.inventory?.quantity||0)).toLocaleString()}</span></td>
                      <td><span className={`badge ${l.stockStatus==='In Stock'?'badge-green':l.stockStatus==='Low Stock'?'badge-amber':'badge-red'}`}>{l.stockStatus}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ))}

        {/* Customer Report */}
        {tab==='customers'&&(custLoading?<div className="loading-screen" style={{height:300}}><div className="loader-ring"/></div>:(
          <>
            <div className="table-container">
              <table>
                <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th><th>Purchases</th><th>Total Spent</th><th>Loyalty</th><th>Tier</th></tr></thead>
                <tbody>
                  {(custData?.customers||[]).map(c=>{
                    const spent=c.totalSpent||0;
                    const t=spent>=500000?{label:'Platinum',color:'var(--amber)'}:spent>=200000?{label:'Gold',color:'var(--violet)'}:spent>=50000?{label:'Silver',color:'var(--cyan)'}:{label:'Bronze',color:'var(--text-muted)'};
                    return(
                      <tr key={c._id}>
                        <td><div style={{display:'flex',alignItems:'center',gap:8}}><div style={{width:28,height:28,borderRadius:'50%',background:'var(--cyan-dim)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,fontWeight:700,color:'var(--cyan)',flexShrink:0,fontFamily:'var(--font-mono)'}}>{c.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2)}</div><span className="td-primary">{c.name}</span></div></td>
                        <td style={{fontSize:12,color:'var(--text-secondary)'}}>{c.email||'—'}</td>
                        <td><span className="td-mono" style={{color:'var(--text-muted)'}}>{c.phone||'—'}</span></td>
                        <td style={{color:'var(--text-secondary)'}}>{c.city||'—'}</td>
                        <td><span className="td-mono">{c.totalPurchases}</span></td>
                        <td><span style={{fontFamily:'var(--font-mono)',fontWeight:600,color:'var(--emerald)'}}>₹{Math.round(c.totalSpent).toLocaleString()}</span></td>
                        <td><span style={{fontFamily:'var(--font-mono)',color:'var(--violet)'}}>{c.loyaltyPoints} pts</span></td>
                        <td><span style={{fontSize:10,fontFamily:'var(--font-mono)',fontWeight:600,color:t.color}}>{t.label}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!custData?.customers?.length&&<div className="empty-state"><div className="empty-title">No customers yet</div></div>}
            </div>
          </>
        ))}
      </div>
    </>
  );
}
