import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { discountAPI } from '../utils/api';
import toast from 'react-hot-toast';

const today = () => new Date().toISOString().split('T')[0];
const futureDate = days => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().split('T')[0]; };
const EMPTY = { code: '', description: '', type: 'percentage', value: '', minOrderValue: 0, maxDiscount: '', usageLimit: '', validFrom: today(), validUntil: futureDate(30), isActive: true };

const inputStyle = {
  width: '100%',
  padding: '9px 12px',
  border: '1px solid #D1D5DB',
  borderRadius: 8,
  fontSize: 13,
  color: '#111827',
  background: '#fff',
  outline: 'none',
  boxSizing: 'border-box',
};

const FG = ({ label, children, half }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, gridColumn: half ? 'span 1' : 'span 2' }}>
    <label style={{ fontSize: 13, fontWeight: 500, color: '#374151' }}>{label}</label>
    {children}
  </div>
);

export default function Discounts() {
  const qc = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const { data, isLoading } = useQuery({ queryKey: ['discounts'], queryFn: () => discountAPI.getAll().then(r => r.data) });
  const createM = useMutation({ mutationFn: discountAPI.create, onSuccess: () => { qc.invalidateQueries(['discounts']); toast.success('Coupon created'); setShowForm(false); setForm(EMPTY); }, onError: e => toast.error(e.response?.data?.message || 'Failed') });
  const updateM = useMutation({ mutationFn: ({ id, d }) => discountAPI.update(id, d), onSuccess: () => { qc.invalidateQueries(['discounts']); toast.success('Updated'); setShowForm(false); setEditing(null); setForm(EMPTY); }, onError: e => toast.error(e.response?.data?.message || 'Failed') });
  const deleteM = useMutation({ mutationFn: discountAPI.delete, onSuccess: () => { qc.invalidateQueries(['discounts']); toast.success('Deleted'); }, onError: e => toast.error(e.response?.data?.message || 'Failed') });

  const submit = e => { e.preventDefault(); editing ? updateM.mutate({ id: editing, d: form }) : createM.mutate(form); };
  const openEdit = d => { setEditing(d._id); setForm({ code: d.code, description: d.description || '', type: d.type, value: d.value, minOrderValue: d.minOrderValue || 0, maxDiscount: d.maxDiscount || '', usageLimit: d.usageLimit || '', validFrom: d.validFrom?.split('T')[0] || today(), validUntil: d.validUntil?.split('T')[0] || futureDate(30), isActive: d.isActive }); setShowForm(true); };
  const isValid = d => { const now = new Date(); return d.isActive && now >= new Date(d.validFrom) && now <= new Date(d.validUntil) && (!d.usageLimit || d.usedCount < d.usageLimit); };

  return (
    <>
      <div className="page-header">
        <div className="page-title-area">
          <div className="page-eyebrow">Promotions</div>
          <h1 className="page-title">Discounts & Coupons</h1>
          <p className="page-subtitle">{data?.discounts?.length || 0} coupons total</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm(EMPTY); setShowForm(true); }}>+ Create Coupon</button>
      </div>

      <div className="page-body">

        {/* ── Modal ── */}
        {showForm && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <div style={{ background: '#fff', borderRadius: 12, padding: '28px 32px', width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.18)' }}>

              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: 0 }}>{editing ? 'Edit Coupon' : 'Create Coupon'}</h2>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6B7280' }}>Fill in the coupon details below</p>
                </div>
                <button
                  onClick={() => { setShowForm(false); setEditing(null); setForm(EMPTY); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#9CA3AF', lineHeight: 1 }}
                >
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width: 18, height: 18 }}><path d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: '16px 0' }} />

              <form onSubmit={submit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 20px', marginBottom: 16 }}>

                  <FG label="Coupon Code *" half>
                    <input
                      style={{ ...inputStyle, fontFamily: 'monospace', letterSpacing: '.08em', textTransform: 'uppercase' }}
                      required
                      value={form.code}
                      onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                      placeholder="SAVE20"
                    />
                  </FG>

                  <FG label="Discount Type" half>
                    <select style={inputStyle} value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                      <option value="percentage">Percentage (%)</option>
                      <option value="flat">Flat Amount (₹)</option>
                    </select>
                  </FG>

                  <FG label={`Value (${form.type === 'percentage' ? '%' : '₹'}) *`} half>
                    <input
                      style={inputStyle}
                      type="number"
                      required
                      min="0"
                      value={form.value}
                      onChange={e => setForm({ ...form, value: e.target.value })}
                      placeholder={form.type === 'percentage' ? '20' : '500'}
                    />
                  </FG>

                  {form.type === 'percentage'
                    ? <FG label="Max Discount (₹)" half>
                        <input style={inputStyle} type="number" min="0" value={form.maxDiscount} onChange={e => setForm({ ...form, maxDiscount: e.target.value })} placeholder="Optional cap" />
                      </FG>
                    : <div style={{ gridColumn: 'span 1' }} />
                  }

                  <FG label="Min Order Value (₹)" half>
                    <input style={inputStyle} type="number" min="0" value={form.minOrderValue} onChange={e => setForm({ ...form, minOrderValue: e.target.value })} placeholder="0" />
                  </FG>

                  <FG label="Usage Limit" half>
                    <input style={inputStyle} type="number" min="1" value={form.usageLimit} onChange={e => setForm({ ...form, usageLimit: e.target.value })} placeholder="Unlimited" />
                  </FG>

                  <FG label="Valid From *" half>
                    <input style={inputStyle} type="date" required value={form.validFrom} onChange={e => setForm({ ...form, validFrom: e.target.value })} />
                  </FG>

                  <FG label="Valid Until *" half>
                    <input style={inputStyle} type="date" required value={form.validUntil} onChange={e => setForm({ ...form, validUntil: e.target.value })} />
                  </FG>

                  <FG label="Description">
                    <input style={inputStyle} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="e.g. 20% off on all Gaming laptops" />
                  </FG>

                </div>

                {/* Active checkbox */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                  <input
                    type="checkbox"
                    id="active"
                    checked={form.isActive}
                    onChange={e => setForm({ ...form, isActive: e.target.checked })}
                    style={{ width: 16, height: 16, accentColor: '#F97316', cursor: 'pointer' }}
                  />
                  <label htmlFor="active" style={{ fontSize: 13, color: '#374151', cursor: 'pointer' }}>Active</label>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: '0 0 20px' }} />

                {/* Buttons */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setEditing(null); setForm(EMPTY); }}
                    style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #D1D5DB', background: '#fff', fontSize: 13, fontWeight: 500, color: '#374151', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createM.isPending || updateM.isPending}
                    style={{ padding: '9px 20px', borderRadius: 8, border: 'none', background: '#F97316', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: createM.isPending || updateM.isPending ? 0.7 : 1 }}
                  >
                    {createM.isPending || updateM.isPending ? 'Saving…' : editing ? 'Save Changes' : 'Create Coupon'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Coupon Cards ── */}
        {isLoading ? (
          <div className="loading-screen" style={{ height: 300 }}><div className="loader-ring" /></div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 14 }}>
            {(data?.discounts || []).map(d => {
              const valid = isValid(d);
              const usagePct = d.usageLimit ? Math.round((d.usedCount / d.usageLimit) * 100) : null;
              return (
                <div key={d._id} style={{ background: 'var(--bg-elevated)', border: `1px solid ${valid ? 'rgba(104,211,145,.2)' : 'var(--border-subtle)'}`, borderRadius: 'var(--radius-lg)', padding: 20, position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: valid ? 'linear-gradient(90deg,var(--emerald),transparent)' : 'linear-gradient(90deg,var(--text-dim),transparent)' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '.05em', marginBottom: 3 }}>{d.code}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.description || '—'}</div>
                    </div>
                    <span className={`badge ${valid ? 'badge-green' : 'badge-red'}`}>{valid ? 'Active' : 'Expired'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                    <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--cyan)', letterSpacing: '-1px' }}>{d.type === 'percentage' ? `${d.value}%` : `₹${Math.round(d.value).toLocaleString()}`}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>off{d.type === 'percentage' && d.maxDiscount ? <><br />max ₹{Math.round(d.maxDiscount).toLocaleString()}</> : ''}</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 12 }}>
                    <div>Min order: {d.minOrderValue ? `₹${Math.round(d.minOrderValue).toLocaleString()}` : 'None'}</div>
                    <div>Used: {d.usedCount}{d.usageLimit ? ` / ${d.usageLimit}` : ' / ∞'}</div>
                    <div>From: {new Date(d.validFrom).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</div>
                    <div>Until: {new Date(d.validUntil).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</div>
                  </div>
                  {usagePct !== null && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ height: 3, background: 'var(--bg-glass)', borderRadius: 2, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${usagePct}%`, background: usagePct > 80 ? 'var(--rose)' : 'var(--emerald)', borderRadius: 2, transition: 'width .3s' }} />
                      </div>
                      <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', marginTop: 3 }}>{usagePct}% used</div>
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 6, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                    <button className="btn btn-ghost btn-xs" onClick={() => openEdit(d)}>Edit</button>
                    <button className="btn btn-danger btn-xs" onClick={() => { if (window.confirm('Delete coupon?')) deleteM.mutate(d._id); }}>Delete</button>
                  </div>
                </div>
              );
            })}
            {!data?.discounts?.length && (
              <div className="empty-state" style={{ gridColumn: '1/-1' }}>
                <div className="empty-icon">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M7 7h.01M17 17h.01M7 17L17 7M9 7a2 2 0 11-4 0 2 2 0 014 0zm10 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                </div>
                <div className="empty-title">No coupons yet</div>
                <div className="empty-desc">Create your first discount coupon above</div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}