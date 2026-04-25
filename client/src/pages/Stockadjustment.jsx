import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { laptopAPI } from '../utils/api';
import { BrandLogo } from '../utils/Brandlogos';
import toast from 'react-hot-toast';

export default function StockAdjustment() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [adjusting, setAdjusting] = useState(null);
  const [adjType, setAdjType] = useState('add');
  const [adjQty, setAdjQty] = useState(1);
  const [adjReason, setAdjReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['laptops-stock', search],
    queryFn: () => laptopAPI.getAll({ limit:100, search }).then(r => r.data),
  });

  const mutation = useMutation({
    mutationFn: ({ id, data }) => laptopAPI.adjustStock(id, data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries(['laptops']);
      qc.invalidateQueries(['laptop-stats']);
      qc.invalidateQueries(['laptops-stock']);
      toast.success(`Stock ${vars.data.type === 'add' ? 'added' : 'removed'} successfully!`);
      setAdjusting(null);
      setAdjQty(1);
      setAdjReason('');
    },
    onError: e => toast.error(e.response?.data?.message || 'Adjustment failed'),
  });

  const handleAdjust = (laptop) => {
    setAdjusting(laptop);
    setAdjType('add');
    setAdjQty(1);
    setAdjReason('');
  };

  const submitAdjustment = () => {
    if (!adjReason) { toast.error('Please select a reason'); return; }
    if (adjQty < 1) { toast.error('Quantity must be at least 1'); return; }
    mutation.mutate({ id: adjusting._id, data: { type: adjType, quantity: Number(adjQty), reason: adjReason } });
  };

  const newQty = adjusting
    ? (adjType === 'add'
        ? adjusting.inventory.quantity + Number(adjQty)
        : adjusting.inventory.quantity - Number(adjQty))
    : 0;

  const reasons = {
    add:    ['Stock received from supplier','Returned by customer','Stock count correction','Transfer from other branch','Damaged item replaced','Other'],
    remove: ['Damaged / defective','Stolen / lost','Stock count correction','Sample / demo unit','Expired warranty stock','Other'],
  };

  return (
    <>
      {/* Adjustment Modal */}
      {adjusting && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:300,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
          <div style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:'var(--radius-lg)',width:'100%',maxWidth:440,boxShadow:'var(--shadow-md)'}}>
            <div style={{padding:'14px 18px',borderBottom:'1px solid var(--border)',background:'var(--bg-app)',borderRadius:'var(--radius-lg) var(--radius-lg) 0 0',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <span style={{fontWeight:700,fontSize:14,color:'var(--text-primary)'}}>Stock Adjustment</span>
              <button className="btn-icon" onClick={() => setAdjusting(null)}>
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{width:14,height:14}}><path d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            <div style={{padding:20}}>
              {/* Product info */}
              <div style={{display:'flex',alignItems:'center',gap:10,padding:'10px 14px',background:'var(--bg-app)',borderRadius:'var(--radius)',border:'1px solid var(--border)',marginBottom:16}}>
                <BrandLogo brand={adjusting.brand} size={36}/>
                <div>
                  <div style={{fontWeight:700,fontSize:13,color:'var(--text-primary)'}}>{adjusting.brand} {adjusting.name}</div>
                  <div style={{fontSize:11,color:'var(--text-muted)',fontFamily:'var(--font-mono)'}}>
                    {adjusting.sku} · Current stock: <strong style={{color:'var(--text-primary)'}}>{adjusting.inventory.quantity}</strong>
                  </div>
                </div>
              </div>

              {/* Add / Remove toggle */}
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:14}}>
                <button onClick={() => setAdjType('add')} style={{padding:'9px',borderRadius:'var(--radius-sm)',border:`2px solid ${adjType==='add'?'var(--green)':'var(--border)'}`,background:adjType==='add'?'var(--green-light)':'var(--bg-card)',color:adjType==='add'?'var(--green)':'var(--text-muted)',fontWeight:700,fontSize:13,cursor:'pointer',transition:'all .12s'}}>
                  + Add Stock
                </button>
                <button onClick={() => setAdjType('remove')} style={{padding:'9px',borderRadius:'var(--radius-sm)',border:`2px solid ${adjType==='remove'?'var(--red)':'var(--border)'}`,background:adjType==='remove'?'var(--red-light)':'var(--bg-card)',color:adjType==='remove'?'var(--red)':'var(--text-muted)',fontWeight:700,fontSize:13,cursor:'pointer',transition:'all .12s'}}>
                  − Remove Stock
                </button>
              </div>

              {/* Quantity */}
              <div className="form-group" style={{marginBottom:14}}>
                <label className="form-label">Quantity *</label>
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  max={adjType==='remove' ? adjusting.inventory.quantity : 9999}
                  value={adjQty}
                  onChange={e => setAdjQty(e.target.value)}
                  style={{textAlign:'center',fontSize:18,fontWeight:700}}
                />
              </div>

              {/* Reason */}
              <div className="form-group" style={{marginBottom:16}}>
                <label className="form-label">Reason *</label>
                <select className="form-select" value={adjReason} onChange={e => setAdjReason(e.target.value)}>
                  <option value="">Select reason…</option>
                  {reasons[adjType].map(r => <option key={r}>{r}</option>)}
                </select>
              </div>

              {/* Preview */}
              <div style={{padding:'10px 14px',background:adjType==='add'?'var(--green-light)':'var(--red-light)',border:`1px solid ${adjType==='add'?'var(--green-border)':'var(--red-border)'}`,borderRadius:'var(--radius-sm)',fontSize:13,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <span style={{color:'var(--text-secondary)'}}>Stock after adjustment:</span>
                <span style={{fontWeight:800,fontSize:16,color:adjType==='add'?'var(--green)':'var(--red)',fontFamily:'var(--font-mono)'}}>
                  {adjusting.inventory.quantity} → {Math.max(0, newQty)}
                </span>
              </div>
            </div>

            <div style={{padding:'12px 18px',borderTop:'1px solid var(--border)',display:'flex',justifyContent:'flex-end',gap:8,background:'var(--bg-app)',borderRadius:'0 0 var(--radius-lg) var(--radius-lg)'}}>
              <button className="btn btn-secondary btn-sm" onClick={() => setAdjusting(null)}>Cancel</button>
              <button
                className={`btn btn-sm ${adjType==='add'?'btn-success':'btn-danger'}`}
                disabled={mutation.isPending || !adjReason}
                onClick={submitAdjustment}
              >
                {mutation.isPending ? 'Saving…' : adjType==='add' ? '+ Add Stock' : '− Remove Stock'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div className="page-title-area">
          <h1 className="page-title">Stock Adjustment</h1>
          <span style={{color:'#dde1e7',fontSize:16,margin:'0 6px'}}>|</span>
          <p className="page-subtitle">Manually adjust inventory levels</p>
        </div>
        <Link to="/inventory" className="btn btn-secondary btn-sm">← Back to Inventory</Link>
      </div>

      <div className="page-body">
        <div style={{padding:'12px 16px',background:'var(--amber-light)',border:'1px solid var(--amber-border)',borderRadius:'var(--radius)',marginBottom:18,fontSize:13,color:'var(--amber)',display:'flex',alignItems:'center',gap:8}}>
          ⚠ Use stock adjustments for corrections only — damaged items, counting errors, or transfers. All adjustments are logged.
        </div>

        <div className="toolbar">
          <form onSubmit={e => { e.preventDefault(); setSearch(searchInput); }} className="search-wrap">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input className="search-input" placeholder="Search laptops…" value={searchInput} onChange={e => setSearchInput(e.target.value)}/>
          </form>
        </div>

        {isLoading ? (
          <div className="loading-screen" style={{height:300}}><div className="loader-ring"/></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Product</th><th>SKU</th><th>Category</th>
                  <th>Current Stock</th><th>Min Level</th><th>Status</th><th>Adjust</th>
                </tr>
              </thead>
              <tbody>
                {(data?.laptops || []).map(l => (
                  <tr key={l._id}>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:9}}>
                        <BrandLogo brand={l.brand} size={34}/>
                        <div>
                          <div className="td-primary">{l.brand} {l.name}</div>
                          <div style={{fontSize:11,color:'var(--text-muted)'}}>{l.model}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="td-mono" style={{color:'var(--text-muted)'}}>{l.sku}</span></td>
                    <td><span className="badge badge-violet">{l.category}</span></td>
                    <td>
                      <span style={{fontFamily:'var(--font-mono)',fontWeight:700,fontSize:16,
                        color: l.inventory.quantity === 0 ? 'var(--red)'
                          : l.inventory.quantity <= l.inventory.minStockLevel ? 'var(--amber)'
                          : 'var(--green)'}}>
                        {l.inventory.quantity}
                      </span>
                    </td>
                    <td><span className="td-mono" style={{color:'var(--text-muted)'}}>{l.inventory.minStockLevel}</span></td>
                    <td>
                      {l.inventory.quantity === 0
                        ? <span className="badge badge-red">Out of Stock</span>
                        : l.inventory.quantity <= l.inventory.minStockLevel
                        ? <span className="badge badge-amber">Low Stock</span>
                        : <span className="badge badge-green">In Stock</span>}
                    </td>
                    <td>
                      <button className="btn btn-secondary btn-xs" onClick={() => handleAdjust(l)}>
                        ± Adjust
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data?.laptops?.length && (
              <div className="empty-state">
                <div className="empty-icon">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/></svg>
                </div>
                <div className="empty-title">No laptops found</div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}