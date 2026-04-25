import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { purchaseOrderAPI, supplierAPI, laptopAPI } from '../utils/api';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  Draft: 'badge-gray',
  Ordered: 'badge-blue',
  'Partially Received': 'badge-amber',
  Received: 'badge-green',
  Cancelled: 'badge-red'
};

const fmt = n => `₹${Math.round(n).toLocaleString()}`;

export default function PurchaseOrders() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    supplier: '',
    expectedDelivery: '',
    notes: '',
    items: [{ laptopId: '', laptopName: '', sku: '', quantity: 1, unitCost: '' }]
  });

  const { data, isLoading } = useQuery({
    queryKey: ['pos', page, statusFilter],
    queryFn: () => purchaseOrderAPI.getAll({ page, limit: 10, status: statusFilter }).then(r => r.data)
  });
  const { data: suppData } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => supplierAPI.getAll().then(r => r.data)
  });
  const { data: laptopsData } = useQuery({
    queryKey: ['laptops-all'],
    queryFn: () => laptopAPI.getAll({ limit: 200, status: 'Active' }).then(r => r.data)
  });

  const createM = useMutation({
    mutationFn: d => {
      const items = d.items.map(it => ({
        laptop: it.laptopId || undefined,
        laptopName: it.laptopName,
        sku: it.sku,
        quantity: Number(it.quantity),
        unitCost: Number(it.unitCost),
        total: Number(it.quantity) * Number(it.unitCost)
      }));
      const subtotal = items.reduce((s, i) => s + i.total, 0);
      return purchaseOrderAPI.create({
        supplier: d.supplier,
        expectedDelivery: d.expectedDelivery,
        notes: d.notes,
        items,
        subtotal,
        taxAmount: 0,
        totalAmount: subtotal,
        status: 'Ordered'
      });
    },
    onSuccess: () => {
      qc.invalidateQueries(['pos']);
      toast.success('Purchase order created');
      setShowForm(false);
      setForm({ supplier: '', expectedDelivery: '', notes: '', items: [{ laptopId: '', laptopName: '', sku: '', quantity: 1, unitCost: '' }] });
    },
    onError: e => toast.error(e.response?.data?.message || 'Failed')
  });

  const receiveM = useMutation({
    mutationFn: purchaseOrderAPI.receive,
    onSuccess: () => {
      qc.invalidateQueries(['pos']);
      qc.invalidateQueries(['laptops']);
      qc.invalidateQueries(['laptop-stats']);
      toast.success('Stock updated!');
    },
    onError: e => toast.error(e.response?.data?.message || 'Failed')
  });

  const cancelM = useMutation({
    mutationFn: purchaseOrderAPI.cancel,
    onSuccess: () => { qc.invalidateQueries(['pos']); toast.success('Cancelled'); },
    onError: e => toast.error(e.response?.data?.message || 'Failed')
  });

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { laptopId: '', laptopName: '', sku: '', quantity: 1, unitCost: '' }] }));
  const removeItem = i => setForm(f => ({ ...f, items: f.items.filter((_, j) => j !== i) }));
  const setItem = (i, field, val) => setForm(f => ({ ...f, items: f.items.map((it, j) => j === i ? { ...it, [field]: val } : it) }));

  const onLaptopSelect = (i, id) => {
    const l = laptopsData?.laptops?.find(x => x._id === id);
    setItem(i, 'laptopId', id);
    if (l) {
      setItem(i, 'laptopName', `${l.brand} ${l.name}`);
      setItem(i, 'sku', l.sku);
      setItem(i, 'unitCost', l.pricing.costPrice);
    }
  };

  const subtotal = form.items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitCost) || 0), 0);

  const closeModal = () => {
    setShowForm(false);
    setForm({ supplier: '', expectedDelivery: '', notes: '', items: [{ laptopId: '', laptopName: '', sku: '', quantity: 1, unitCost: '' }] });
  };

  return (
    <>
      {/* ── MODAL OVERLAY ─────────────────────────────── */}
      {showForm && (
        <div
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.6)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          onClick={e => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              width: '100%',
              maxWidth: 660,
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
            }}
          >
            {/* Modal Header */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '16px 20px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--bg-app)',
              borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
              position: 'sticky', top: 0, zIndex: 1,
            }}>
              <div>
                <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Create Purchase Order</h2>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, marginTop: 2 }}>Fill in supplier, items and expected delivery</p>
              </div>
              <button className="btn-icon" onClick={closeModal}>
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width: 14, height: 14 }}>
                  <path d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={e => { e.preventDefault(); createM.mutate(form); }} style={{ padding: '20px 24px' }}>

              {/* Supplier + Date row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Supplier *</label>
                  <select
                    className="form-select"
                    required
                    value={form.supplier}
                    onChange={e => setForm({ ...form, supplier: e.target.value })}
                  >
                    <option value="">Select supplier…</option>
                    {(suppData?.suppliers || []).map(s => (
                      <option key={s._id} value={s._id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Expected Delivery</label>
                  <input
                    className="form-input"
                    type="date"
                    value={form.expectedDelivery}
                    onChange={e => setForm({ ...form, expectedDelivery: e.target.value })}
                  />
                </div>
              </div>

              {/* Items section */}
              <div style={{
                background: 'var(--bg-app)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                padding: '14px 16px',
                marginBottom: 16,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '.08em' }}>
                    Items ({form.items.length})
                  </span>
                  <button type="button" className="btn btn-secondary btn-xs" onClick={addItem}>+ Add Item</button>
                </div>

                {/* Column headers */}
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 72px 110px 28px', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Laptop</span>
                  <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Qty</span>
                  <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Unit Cost ₹</span>
                  <span />
                </div>

                {form.items.map((item, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 72px 110px 28px', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                    <select
                      className="form-select"
                      value={item.laptopId}
                      onChange={e => onLaptopSelect(i, e.target.value)}
                      style={{ fontSize: 12 }}
                    >
                      <option value="">Select laptop…</option>
                      {(laptopsData?.laptops || []).map(l => (
                        <option key={l._id} value={l._id}>{l.brand} {l.name} ({l.sku})</option>
                      ))}
                    </select>
                    <input
                      className="form-input"
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={e => setItem(i, 'quantity', e.target.value)}
                      style={{ textAlign: 'center', fontSize: 13 }}
                    />
                    <input
                      className="form-input"
                      type="number"
                      min="0"
                      value={item.unitCost}
                      onChange={e => setItem(i, 'unitCost', e.target.value)}
                      placeholder="0"
                      style={{ fontSize: 13 }}
                    />
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => removeItem(i)}
                      disabled={form.items.length === 1}
                      style={{ opacity: form.items.length === 1 ? 0.3 : 1 }}
                    >
                      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
                        <path d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}

                {/* Subtotal */}
                <div style={{
                  display: 'flex', justifyContent: 'flex-end', alignItems: 'center',
                  gap: 8, marginTop: 10,
                  paddingTop: 10, borderTop: '1px solid var(--border)',
                }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Order Total:</span>
                  <span style={{ fontSize: 16, fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--zoho-blue)' }}>
                    {fmt(subtotal)}
                  </span>
                </div>
              </div>

              {/* Notes */}
              <div className="form-group" style={{ marginBottom: 20 }}>
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={form.notes}
                  onChange={e => setForm({ ...form, notes: e.target.value })}
                  placeholder="Any special instructions…"
                  style={{ minHeight: 60, fontSize: 13 }}
                />
              </div>

              {/* Footer actions */}
              <div style={{
                display: 'flex', justifyContent: 'flex-end', gap: 10,
                paddingTop: 16, borderTop: '1px solid var(--border)',
              }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={createM.isPending}>
                  {createM.isPending ? 'Creating…' : '+ Create PO'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── PAGE HEADER ───────────────────────────────── */}
      <div className="page-header">
        <div className="page-title-area">
          <div className="page-eyebrow">Procurement</div>
          <h1 className="page-title">Purchase Orders</h1>
          <p className="page-subtitle">{data?.pagination?.total || 0} orders total</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Create PO</button>
      </div>

      {/* ── PAGE BODY ─────────────────────────────────── */}
      <div className="page-body">
        <div className="toolbar">
          <select
            className="filter-select"
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
          >
            <option value="">All Status</option>
            <option>Draft</option>
            <option>Ordered</option>
            <option>Partially Received</option>
            <option>Received</option>
            <option>Cancelled</option>
          </select>
        </div>

        {isLoading ? (
          <div className="loading-screen" style={{ height: 300 }}><div className="loader-ring" /></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>PO Number</th>
                  <th>Supplier</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Expected</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {(data?.orders || []).map(o => (
                  <tr key={o._id}>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--violet)', background: 'var(--violet-dim)', border: '1px solid rgba(183,148,244,.2)', padding: '2px 7px', borderRadius: 4 }}>
                        {o.poNumber}
                      </span>
                    </td>
                    <td><div className="td-primary">{o.supplier?.name || o.supplierName}</div></td>
                    <td><span className="td-mono" style={{ color: 'var(--text-secondary)' }}>{o.items?.length} item(s)</span></td>
                    <td><span style={{ fontFamily: 'var(--font-mono)', color: 'var(--cyan)', fontWeight: 600 }}>{fmt(o.totalAmount)}</span></td>
                    <td><span className={`badge ${STATUS_COLORS[o.status] || 'badge-gray'}`}>{o.status}</span></td>
                    <td>
                      <span className="td-mono" style={{ color: 'var(--text-muted)' }}>
                        {o.expectedDelivery ? new Date(o.expectedDelivery).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—'}
                      </span>
                    </td>
                    <td>
                      <span className="td-mono" style={{ color: 'var(--text-muted)' }}>
                        {new Date(o.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        {(o.status === 'Ordered' || o.status === 'Partially Received') && (
                          <button
                            className="btn btn-success btn-xs"
                            onClick={() => { if (window.confirm('Mark as received and update stock?')) receiveM.mutate(o._id); }}
                          >
                            Receive
                          </button>
                        )}
                        {(o.status === 'Draft' || o.status === 'Ordered') && (
                          <button
                            className="btn btn-danger btn-xs"
                            onClick={() => { if (window.confirm('Cancel this PO?')) cancelM.mutate(o._id); }}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!data?.orders?.length && (
              <div className="empty-state">
                <div className="empty-icon">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
                  </svg>
                </div>
                <div className="empty-title">No purchase orders</div>
                <div className="empty-desc">Create your first PO above</div>
              </div>
            )}
          </div>
        )}

        {data?.pagination?.pages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {data.pagination.pages}</span>
            <div className="pagination-controls">
              <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>←</button>
              {Array.from({ length: data.pagination.pages }, (_, i) => (
                <button key={i + 1} className={`page-btn${page === i + 1 ? ' active' : ''}`} onClick={() => setPage(i + 1)}>{i + 1}</button>
              ))}
              <button className="page-btn" disabled={page === data.pagination.pages} onClick={() => setPage(p => p + 1)}>→</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}