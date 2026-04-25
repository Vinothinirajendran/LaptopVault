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

/* ── Inline styles matching the Suppliers modal exactly ── */
const M = {
  overlay: {
    position:       'fixed',
    inset:          0,
    background:     'rgba(0,0,0,0.55)',
    zIndex:         200,
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    padding:        '20px',
    overflowY:      'auto',
  },
  box: {
    background:   '#ffffff',
    borderRadius: 12,
    padding:      '28px 28px 24px',
    width:        '100%',
    maxWidth:     520,
    boxShadow:    '0 20px 60px rgba(0,0,0,0.25)',
    position:     'relative',
  },
  title: {
    fontSize:   20,
    fontWeight: 700,
    color:      '#111827',
    margin:     0,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color:    '#6b7280',
    margin:   0,
    marginBottom: 22,
  },
  grid: {
    display:             'grid',
    gridTemplateColumns: '1fr 1fr',
    gap:                 '16px',
    marginBottom:        16,
  },
  field: {
    display:       'flex',
    flexDirection: 'column',
    gap:           6,
  },
  label: {
    fontSize:   13,
    fontWeight: 500,
    color:      '#374151',
    lineHeight: 1.3,
  },
  input: {
    width:        '100%',
    padding:      '9px 12px',
    border:       '1px solid #d1d5db',
    borderRadius: 6,
    fontSize:     13,
    color:        '#111827',
    background:   '#ffffff',
    outline:      'none',
    boxSizing:    'border-box',
    fontFamily:   'inherit',
    transition:   'border-color 0.15s',
  },
  textarea: {
    width:        '100%',
    padding:      '10px 12px',
    border:       '1px solid #d1d5db',
    borderRadius: 6,
    fontSize:     13,
    color:        '#111827',
    background:   '#ffffff',
    outline:      'none',
    boxSizing:    'border-box',
    fontFamily:   'inherit',
    resize:       'vertical',
    minHeight:    80,
  },
  divider: {
    borderTop:    '1px solid #f3f4f6',
    margin:       '20px 0 16px',
  },
  footer: {
    display:        'flex',
    justifyContent: 'flex-end',
    gap:            10,
    paddingTop:     16,
    borderTop:      '1px solid #f3f4f6',
    marginTop:      20,
  },
  btnCancel: {
    padding:      '9px 20px',
    background:   '#ffffff',
    border:       '1px solid #d1d5db',
    borderRadius: 6,
    fontSize:     13,
    fontWeight:   500,
    color:        '#374151',
    cursor:       'pointer',
    fontFamily:   'inherit',
  },
  btnSubmit: {
    padding:      '9px 20px',
    background:   '#f97316',
    border:       'none',
    borderRadius: 6,
    fontSize:     13,
    fontWeight:   600,
    color:        '#ffffff',
    cursor:       'pointer',
    fontFamily:   'inherit',
  },
  closeBtn: {
    position:   'absolute',
    top:        16,
    right:      16,
    background: 'none',
    border:     '1px solid #e5e7eb',
    borderRadius: 6,
    width:      28,
    height:     28,
    display:    'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor:     'pointer',
    color:      '#6b7280',
  },
};

/* ── Field component — white-modal style ── */
const Field = ({ label, children, fullWidth }) => (
  <div style={{ ...M.field, ...(fullWidth ? { gridColumn: '1 / -1' } : {}) }}>
    <label style={M.label}>{label}</label>
    {children}
  </div>
);

export default function Customers() {
  const qc = useQueryClient();
  const [search,   setSearch]   = useState('');
  const [page,     setPage]     = useState(1);
  const [form,     setForm]     = useState(EMPTY);
  const [editing,  setEditing]  = useState(null);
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
    onSuccess:  () => { qc.invalidateQueries(['customers']); toast.success('Customer added'); closeForm(); },
    onError:    e  => toast.error(e.response?.data?.message || 'Failed'),
  });

  const updateM = useMutation({
    mutationFn: ({ id, d }) => customerAPI.update(id, d),
    onSuccess:  () => {
      qc.invalidateQueries(['customers']);
      qc.invalidateQueries(['customer', editing]);
      toast.success('Updated');
      closeForm();
    },
    onError: e => toast.error(e.response?.data?.message || 'Failed'),
  });

  const deleteM = useMutation({
    mutationFn: customerAPI.delete,
    onSuccess:  () => { qc.invalidateQueries(['customers']); toast.success('Deleted'); setSelected(null); },
    onError:    e  => toast.error(e.response?.data?.message || 'Failed'),
  });

  const submit    = e => { e.preventDefault(); editing ? updateM.mutate({ id: editing, d: form }) : createM.mutate(form); };
  const openEdit  = c => {
    setEditing(c._id);
    setForm({ name:c.name, email:c.email||'', phone:c.phone||'', address:c.address||'', city:c.city||'', gstin:c.gstin||'', notes:c.notes||'' });
    setShowForm(true);
  };
  const closeForm = () => { setShowForm(false); setEditing(null); setForm(EMPTY); };
  const f         = k  => e => setForm(prev => ({ ...prev, [k]: e.target.value }));

  return (
    <>
      {/* ── Page header ── */}
      <div className="page-header">
        <div className="page-title-area">
          <div className="page-eyebrow">CRM</div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">{data?.pagination?.total || 0} customers registered</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => { setEditing(null); setForm(EMPTY); setShowForm(true); }}>
            + Add Customer
          </button>
        </div>
      </div>

      <div className="page-body">

        {/* ════════════════════════════════════════════════════
            ADD / EDIT MODAL — styled like the Suppliers modal:
            white background, gray labels, bordered inputs
        ════════════════════════════════════════════════════ */}
        {showForm && (
          <div
            style={M.overlay}
            onClick={e => { if (e.target === e.currentTarget) closeForm(); }}
          >
            <div style={M.box}>

              {/* Close button */}
              <button style={M.closeBtn} onClick={closeForm}>
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width:14, height:14 }}>
                  <path d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>

              {/* Header */}
              <h2 style={M.title}>{editing ? 'Edit Customer' : 'Add Customer'}</h2>
              <p style={M.subtitle}>Fill in customer details below</p>

              {/* Form */}
              <form onSubmit={submit}>
                <div style={M.grid}>

                  <Field label="Full Name *">
                    <input
                      style={M.input}
                      required
                      value={form.name}
                      onChange={f('name')}
                      placeholder="Raj Kumar"
                    />
                  </Field>

                  <Field label="Phone">
                    <input
                      style={M.input}
                      value={form.phone}
                      onChange={f('phone')}
                      placeholder="+91 9876543210"
                    />
                  </Field>

                  <Field label="Email">
                    <input
                      style={M.input}
                      type="email"
                      value={form.email}
                      onChange={f('email')}
                      placeholder="raj@email.com"
                    />
                  </Field>

                  <Field label="City">
                    <input
                      style={M.input}
                      value={form.city}
                      onChange={f('city')}
                      placeholder="Mumbai"
                    />
                  </Field>

                  <Field label="Address">
                    <input
                      style={M.input}
                      value={form.address}
                      onChange={f('address')}
                      placeholder="Street, Area"
                    />
                  </Field>

                  <Field label="GSTIN">
                    <input
                      style={M.input}
                      value={form.gstin}
                      onChange={f('gstin')}
                      placeholder="27AAPFU0939F1ZV"
                    />
                  </Field>

                  <Field label="Notes" fullWidth>
                    <textarea
                      style={M.textarea}
                      value={form.notes}
                      onChange={f('notes')}
                      placeholder="Notes about this customer..."
                    />
                  </Field>

                </div>

                {/* Footer buttons */}
                <div style={M.footer}>
                  <button type="button" style={M.btnCancel} onClick={closeForm}>Cancel</button>
                  <button
                    type="submit"
                    style={{ ...M.btnSubmit, opacity: createM.isPending || updateM.isPending ? 0.7 : 1 }}
                    disabled={createM.isPending || updateM.isPending}
                  >
                    {createM.isPending || updateM.isPending ? 'Saving…' : editing ? 'Save Changes' : 'Add Customer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Search toolbar ── */}
        <div className="toolbar">
          <div className="search-wrap">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              className="search-input"
              placeholder="Search by name, email, phone…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        </div>

        {/* ── Table + detail panel ── */}
        <div style={{ display:'grid', gridTemplateColumns: selected ? '1fr 340px' : '1fr', gap:16, alignItems:'start' }}>

          <div>
            {isLoading
              ? <div className="loading-screen" style={{ height:300 }}><div className="loader-ring"/></div>
              : (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Customer</th><th>Contact</th><th>City</th>
                        <th>Purchases</th><th>Total Spent</th><th>Tier</th><th>Points</th><th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.customers || []).map(c => {
                        const t = tier(c.totalSpent);
                        return (
                          <tr
                            key={c._id}
                            style={{ cursor:'pointer' }}
                            onClick={() => setSelected(c._id === selected ? null : c._id)}
                          >
                            <td>
                              <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                                <div style={{
                                  width:32, height:32, borderRadius:'50%',
                                  background:'var(--cyan-dim)', border:'1px solid rgba(99,179,237,.2)',
                                  display:'flex', alignItems:'center', justifyContent:'center',
                                  fontSize:11, fontWeight:700, color:'var(--cyan)',
                                  flexShrink:0, fontFamily:'var(--font-mono)',
                                }}>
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
                            <td><span style={{ fontFamily:'var(--font-mono)', color:'var(--emerald)', fontWeight:600 }}>{fmt(c.totalSpent)}</span></td>
                            <td>
                              <span style={{ background:t.bg, color:t.color, padding:'2px 8px', borderRadius:99, fontSize:10, fontFamily:'var(--font-mono)', fontWeight:600 }}>
                                {t.label}
                              </span>
                            </td>
                            <td><span style={{ fontFamily:'var(--font-mono)', fontSize:12, color:'var(--violet)' }}>{c.loyaltyPoints} pts</span></td>
                            <td>
                              <div style={{ display:'flex', gap:5 }}>
                                <button className="btn btn-ghost btn-xs" onClick={e => { e.stopPropagation(); openEdit(c); }}>Edit</button>
                                <button className="btn btn-danger btn-xs" onClick={e => { e.stopPropagation(); if (window.confirm('Delete?')) deleteM.mutate(c._id); }}>Del</button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {!data?.customers?.length && (
                    <div className="empty-state">
                      <div className="empty-icon">
                        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                          <circle cx="9" cy="7" r="4"/>
                        </svg>
                      </div>
                      <div className="empty-title">No customers yet</div>
                      <div className="empty-desc">Add your first customer above</div>
                    </div>
                  )}
                </div>
              )
            }

            {/* Pagination */}
            {data?.pagination?.pages > 1 && (
              <div className="pagination">
                <span className="pagination-info">Page {page} of {data.pagination.pages}</span>
                <div className="pagination-controls">
                  <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p-1)}>←</button>
                  {Array.from({ length: data.pagination.pages }, (_, i) => (
                    <button key={i+1} className={`page-btn${page === i+1 ? ' active' : ''}`} onClick={() => setPage(i+1)}>{i+1}</button>
                  ))}
                  <button className="page-btn" disabled={page === data.pagination.pages} onClick={() => setPage(p => p+1)}>→</button>
                </div>
              </div>
            )}
          </div>

          {/* ── Detail panel ── */}
          {selected && detail && (
            <div style={{ position:'sticky', top:24, background:'var(--bg-elevated)', border:'1px solid var(--border-default)', borderRadius:'var(--radius-lg)', overflow:'hidden' }}>
              <div style={{ padding:'14px 16px', background:'rgba(255,255,255,.03)', borderBottom:'1px solid var(--border-subtle)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <span style={{ fontSize:11, fontWeight:600, color:'var(--text-secondary)', textTransform:'uppercase', letterSpacing:'.08em' }}>Profile</span>
                <button className="btn-icon" style={{ padding:4 }} onClick={() => setSelected(null)}>
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width:12, height:12 }}>
                    <path d="M6 18L18 6M6 6l12 12"/>
                  </svg>
                </button>
              </div>
              <div style={{ padding:18 }}>
                <div style={{ textAlign:'center', marginBottom:16 }}>
                  <div style={{ width:52, height:52, borderRadius:'50%', background:'var(--cyan-dim)', border:'1px solid rgba(99,179,237,.3)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, fontWeight:700, color:'var(--cyan)', margin:'0 auto 8px', fontFamily:'var(--font-mono)' }}>
                    {detail.customer.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2)}
                  </div>
                  <div style={{ fontWeight:600, color:'var(--text-primary)' }}>{detail.customer.name}</div>
                  {detail.customer.email && <div style={{ fontSize:12, color:'var(--text-muted)' }}>{detail.customer.email}</div>}
                  {detail.customer.phone && <div style={{ fontSize:12, color:'var(--text-muted)', fontFamily:'var(--font-mono)' }}>{detail.customer.phone}</div>}
                </div>

                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:16 }}>
                  {[
                    { label:'Purchases',   value: detail.customer.totalPurchases,         color:'#1b6fdc' },
                    { label:'Total Spent', value: fmt(detail.customer.totalSpent),        color:'#0d8043' },
                    { label:'Loyalty Pts', value: detail.customer.loyaltyPoints,          color:'#6b21a8' },
                    { label:'Tier',        value: tier(detail.customer.totalSpent).label, color: tier(detail.customer.totalSpent).color },
                  ].map(s => (
                    <div key={s.label} style={{ background:'var(--bg-glass)', border:'1px solid var(--border-subtle)', borderRadius:'var(--radius-sm)', padding:'10px 12px' }}>
                      <div style={{ fontSize:9, fontFamily:'var(--font-mono)', color:'var(--text-dim)', textTransform:'uppercase', letterSpacing:'.15em', marginBottom:4 }}>{s.label}</div>
                      <div style={{ fontSize:16, fontWeight:700, color:s.color, letterSpacing:'-.5px' }}>{s.value}</div>
                    </div>
                  ))}
                </div>

                <div style={{ fontSize:11, fontWeight:600, color:'var(--text-secondary)', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:10 }}>
                  Purchase History
                </div>
                {(detail.purchases || []).slice(0,5).map(p => (
                  <div key={p._id} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 0', borderBottom:'1px solid var(--border-subtle)' }}>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:10, color:'var(--cyan)', background:'var(--cyan-dim)', padding:'1px 6px', borderRadius:4, flexShrink:0 }}>{p.invoiceNumber}</span>
                    <span style={{ flex:1, fontSize:12, color:'var(--text-secondary)' }}>{new Date(p.createdAt).toLocaleDateString('en-IN',{ day:'2-digit', month:'short' })}</span>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:12, fontWeight:600, color:'var(--text-primary)' }}>₹{Math.round(p.totalAmount).toLocaleString()}</span>
                  </div>
                ))}
                {!detail.purchases?.length && (
                  <p style={{ fontSize:12, color:'var(--text-muted)', textAlign:'center', padding:'12px 0' }}>No purchases yet</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}