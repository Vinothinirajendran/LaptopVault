import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerAPI } from '../utils/api';
import toast from 'react-hot-toast';

const EMPTY = { name:'', email:'', phone:'', address:'', city:'', gstin:'', notes:'' };

const tier = spent => {
  if (spent >= 500000) return { label:'Platinum', color:'#b45309', bg:'#fef3c7' };
  if (spent >= 200000) return { label:'Gold',     color:'#6b21a8', bg:'#f3e8ff' };
  if (spent >= 50000)  return { label:'Silver',   color:'#0369a1', bg:'#e0f2fe' };
  return                      { label:'Bronze',   color:'#92400e', bg:'#fef9c3' };
};

const fmt = n => n >= 100000 ? `₹${(n/100000).toFixed(1)}L` : `₹${Math.round(n).toLocaleString()}`;

// ── Must be OUTSIDE the component to prevent re-mount on every keystroke ──
const FG = ({ label, children }) => (
  <div className="form-group">
    <label className="form-label">{label}</label>
    {children}
  </div>
);

export default function Customers() {
  const qc = useQueryClient();
  const [search, setSearch]     = useState('');
  const [page, setPage]         = useState(1);
  const [form, setForm]         = useState(EMPTY);
  const [editing, setEditing]   = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', page, search],
    queryFn:  () => customerAPI.getAll({ page, limit:10, search }).then(r => r.data),
  });

  const { data: detail } = useQuery({
    queryKey: ['customer', selected],
    queryFn:  () => customerAPI.getById(selected).then(r => r.data),
    enabled:  !!selected,
  });

  const createM = useMutation({
    mutationFn: customerAPI.create,
    onSuccess: () => { qc.invalidateQueries(['customers']); toast.success('Customer added'); closeModal(); },
    onError: e => toast.error(e.response?.data?.message || 'Failed'),
  });

  const updateM = useMutation({
    mutationFn: ({ id, d }) => customerAPI.update(id, d),
    onSuccess: () => { qc.invalidateQueries(['customers']); qc.invalidateQueries(['customer', editing]); toast.success('Updated'); closeModal(); },
    onError: e => toast.error(e.response?.data?.message || 'Failed'),
  });

  const deleteM = useMutation({
    mutationFn: customerAPI.delete,
    onSuccess: () => { qc.invalidateQueries(['customers']); toast.success('Deleted'); setSelected(null); },
    onError: e => toast.error(e.response?.data?.message || 'Failed'),
  });

  const closeModal = () => { setShowForm(false); setEditing(null); setForm(EMPTY); };
  const submit     = e  => { e.preventDefault(); editing ? updateM.mutate({ id:editing, d:form }) : createM.mutate(form); };
  const openEdit   = c  => { setEditing(c._id); setForm({ name:c.name, email:c.email||'', phone:c.phone||'', address:c.address||'', city:c.city||'', gstin:c.gstin||'', notes:c.notes||'' }); setShowForm(true); };

  return (
    <>
      {/* ── MODAL ─────────────────────────────────────── */}
      {showForm && (
        <div
          style={{ position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.6)', zIndex:9999, display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}
          onClick={e => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)', width:'100%', maxWidth:520, maxHeight:'90vh', overflowY:'auto', boxShadow:'0 20px 60px rgba(0,0,0,0.4)' }}>

            {/* Modal Header */}
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'16px 20px', borderBottom:'1px solid var(--border)', background:'var(--bg-app)', borderRadius:'var(--radius-lg) var(--radius-lg) 0 0', position:'sticky', top:0, zIndex:1 }}>
              <div>
                <h2 style={{ fontSize:15, fontWeight:700, color:'var(--text-primary)', margin:0 }}>{editing ? 'Edit Customer' : 'Add Customer'}</h2>
                <p style={{ fontSize:11, color:'var(--text-muted)', margin:0, marginTop:2 }}>Fill in the customer details below</p>
              </div>
              <button className="btn-icon" onClick={closeModal}>
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width:14, height:14 }}><path d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={submit} style={{ padding:'20px 24px' }}>
              <div className="form-grid" style={{ marginBottom:14 }}>
                <FG label="Full Name *">
                  <input className="form-input" required value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder="Raj Kumar"/>
                </FG>
                <FG label="Phone">
                  <input className="form-input" value={form.phone} onChange={e => setForm({...form, phone:e.target.value})} placeholder="+91 9876543210"/>
                </FG>
                <FG label="Email">
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm({...form, email:e.target.value})} placeholder="raj@email.com"/>
                </FG>
                <FG label="City">
                  <input className="form-input" value={form.city} onChange={e => setForm({...form, city:e.target.value})} placeholder="Mumbai"/>
                </FG>
                <FG label="Address">
                  <input className="form-input" value={form.address} onChange={e => setForm({...form, address:e.target.value})} placeholder="Street, Area"/>
                </FG>
                <FG label="GSTIN">
                  <input className="form-input" value={form.gstin} onChange={e => setForm({...form, gstin:e.target.value})} placeholder="Optional — for B2B"/>
                </FG>
              </div>

              <FG label="Notes">
                <textarea className="form-textarea" value={form.notes} onChange={e => setForm({...form, notes:e.target.value})} placeholder="Any notes about this customer…" style={{ minHeight:64, fontSize:13 }}/>
              </FG>

              {/* Footer */}
              <div style={{ display:'flex', justifyContent:'flex-end', gap:10, marginTop:20, paddingTop:16, borderTop:'1px solid var(--border)' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={createM.isPending || updateM.isPending}>
                  {createM.isPending || updateM.isPending ? 'Saving…' : editing ? 'Save Changes' : 'Add Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── PAGE HEADER ───────────────────────────────── */}
      <div className="page-header">
        <div className="page-title-area">
          <div className="page-eyebrow">CRM</div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">{data?.pagination?.total || 0} customers registered</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => { setEditing(null); setForm(EMPTY); setShowForm(true); }}>+ Add Customer</button>
        </div>
      </div>

      {/* ── PAGE BODY ─────────────────────────────────── */}
      <div className="page-body">
        <div className="toolbar">
          <div className="search-wrap">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input className="search-input" placeholder="Search by name, email, phone…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}/>
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns: selected ? '1fr 340px' : '1fr', gap:16, alignItems:'start' }}>
          <div>
            {isLoading ? (
              <div className="loading-screen" style={{ height:300 }}><div className="loader-ring"/></div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr><th>Customer</th><th>Contact</th><th>City</th><th>Purchases</th><th>Total Spent</th><th>Tier</th><th>Points</th><th></th></tr>
                  </thead>
                  <tbody>
                    {(data?.customers || []).map(c => {
                      const t = tier(c.totalSpent);
                      return (
                        <tr key={c._id} style={{ cursor:'pointer' }} onClick={() => setSelected(c._id === selected ? null : c._id)}>
                          <td>
                            <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                              <div style={{ width:32, height:32, borderRadius:'50%', background:'var(--zoho-blue-light)', border:'1px solid var(--zoho-blue-mid)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'var(--zoho-blue)', flexShrink:0, fontFamily:'var(--font-mono)' }}>
                                {c.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2)}
                              </div>
                              <div className="td-primary">{c.name}</div>
                            </div>
                          </td>
                          <td>
                            <div style={{ fontSize:12, color:'var(--text-secondary)' }}>{c.email}</div>
                            <div className="td-mono" style={{ color:'var(--text-muted)' }}>{c.phone}</div>
                          </td>
                          <td style={{ color:'var(--text-secondary)', fontSize:13 }}>{c.city || '—'}</td>
                          <td><span className="td-mono">{c.totalPurchases}</span></td>
                          <td><span style={{ fontFamily:'var(--font-mono)', color:'var(--green)', fontWeight:600 }}>{fmt(c.totalSpent)}</span></td>
                          <td>
                            <span style={{ background:t.bg, color:t.color, padding:'2px 9px', borderRadius:99, fontSize:10, fontFamily:'var(--font-mono)', fontWeight:700 }}>
                              {t.label}
                            </span>
                          </td>
                          <td><span style={{ fontFamily:'var(--font-mono)', fontSize:12, color:'var(--text-secondary)' }}>{c.loyaltyPoints} pts</span></td>
                          <td>
                            <div style={{ display:'flex', gap:5 }}>
                              <button className="btn btn-secondary btn-xs" onClick={e => { e.stopPropagation(); openEdit(c); }}>Edit</button>
                              <button className="btn btn-danger btn-xs" onClick={e => { e.stopPropagation(); if (window.confirm('Delete this customer?')) deleteM.mutate(c._id); }}>Del</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!data?.customers?.length && (
                  <div className="empty-state">
                    <div className="empty-icon"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div>
                    <div className="empty-title">No customers yet</div>
                    <div className="empty-desc">Add your first customer above</div>
                  </div>
                )}
              </div>
            )}
            {data?.pagination?.pages > 1 && (
              <div className="pagination">
                <span className="pagination-info">Page {page} of {data.pagination.pages}</span>
                <div className="pagination-controls">
                  <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p-1)}>←</button>
                  {Array.from({ length:data.pagination.pages }, (_,i) => (
                    <button key={i+1} className={`page-btn${page === i+1 ? ' active' : ''}`} onClick={() => setPage(i+1)}>{i+1}</button>
                  ))}
                  <button className="page-btn" disabled={page === data.pagination.pages} onClick={() => setPage(p => p+1)}>→</button>
                </div>
              </div>
            )}
          </div>

          {/* ── DETAIL PANEL ──────────────────────────── */}
          {selected && detail && (
            <div style={{ position:'sticky', top:24, background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)', overflow:'hidden' }}>
              <div style={{ padding:'14px 16px', background:'var(--bg-app)', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <span style={{ fontSize:11, fontWeight:700, color:'var(--text-secondary)', textTransform:'uppercase', letterSpacing:'.08em' }}>Customer Profile</span>
                <button className="btn-icon" style={{ padding:4 }} onClick={() => setSelected(null)}>
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width:12, height:12 }}><path d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>
              <div style={{ padding:18 }}>
                <div style={{ textAlign:'center', marginBottom:16 }}>
                  <div style={{ width:52, height:52, borderRadius:'50%', background:'var(--zoho-blue-light)', border:'2px solid var(--zoho-blue-mid)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, fontWeight:700, color:'var(--zoho-blue)', margin:'0 auto 8px', fontFamily:'var(--font-mono)' }}>
                    {detail.customer.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2)}
                  </div>
                  <div style={{ fontWeight:700, color:'var(--text-primary)', fontSize:15 }}>{detail.customer.name}</div>
                  {detail.customer.email && <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>{detail.customer.email}</div>}
                  {detail.customer.phone && <div style={{ fontSize:12, color:'var(--text-muted)', fontFamily:'var(--font-mono)' }}>{detail.customer.phone}</div>}
                  {detail.customer.city  && <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>📍 {detail.customer.city}</div>}
                </div>

                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:16 }}>
                  {[
                    { label:'Purchases',   value:detail.customer.totalPurchases,                  color:'var(--zoho-blue)' },
                    { label:'Total Spent', value:fmt(detail.customer.totalSpent),                 color:'var(--green)'     },
                    { label:'Loyalty Pts', value:detail.customer.loyaltyPoints + ' pts',          color:'#6b21a8'          },
                    { label:'Tier',        value:tier(detail.customer.totalSpent).label,          color:tier(detail.customer.totalSpent).color },
                  ].map(s => (
                    <div key={s.label} style={{ background:'var(--bg-app)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', padding:'10px 12px' }}>
                      <div style={{ fontSize:9, fontFamily:'var(--font-mono)', color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'.15em', marginBottom:4 }}>{s.label}</div>
                      <div style={{ fontSize:16, fontWeight:700, color:s.color }}>{s.value}</div>
                    </div>
                  ))}
                </div>

                <div style={{ fontSize:11, fontWeight:700, color:'var(--text-secondary)', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:10 }}>Purchase History</div>
                {(detail.purchases || []).slice(0,5).map(p => (
                  <div key={p._id} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 0', borderBottom:'1px solid var(--border)' }}>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:10, color:'var(--zoho-blue)', background:'var(--zoho-blue-light)', padding:'1px 6px', borderRadius:4, flexShrink:0 }}>{p.invoiceNumber}</span>
                    <span style={{ flex:1, fontSize:12, color:'var(--text-secondary)' }}>{new Date(p.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short' })}</span>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:12, fontWeight:700, color:'var(--text-primary)' }}>₹{Math.round(p.totalAmount).toLocaleString()}</span>
                  </div>
                ))}
                {!detail.purchases?.length && <p style={{ fontSize:12, color:'var(--text-muted)', textAlign:'center', padding:'12px 0' }}>No purchases yet</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}