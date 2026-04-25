import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { salesAPI } from '../utils/api';
import toast from 'react-hot-toast';

const fmt = n => n >= 100000 ? `₹${(n/100000).toFixed(1)}L` : `₹${Math.round(n).toLocaleString()}`;

// ─── Invoice PDF Generator ───────────────────────────────
function printInvoice(sale) {
  const win = window.open('', '_blank');
  const date = new Date(sale.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' });
  const items = (sale.items || []).map(item => `
    <tr>
      <td style="padding:10px 12px;border-bottom:1px solid #f0f0f0">
        <div style="font-weight:600;color:#1a1f36">${item.laptopName}</div>
        <div style="font-size:11px;color:#888;margin-top:2px;font-family:monospace">${item.sku}</div>
      </td>
      <td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;text-align:center">${item.quantity}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;text-align:right;font-family:monospace">₹${Math.round(item.unitPrice).toLocaleString()}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;text-align:center">${item.discount || 0}%</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;text-align:right;font-family:monospace;font-weight:600">₹${Math.round(item.total).toLocaleString()}</td>
    </tr>
  `).join('');

  win.document.write(`<!DOCTYPE html><html><head><title>Invoice ${sale.invoiceNumber}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:Inter,-apple-system,sans-serif;color:#1a1f36;background:#fff;padding:40px;font-size:13px}
    @media print{body{padding:20px} .no-print{display:none}}
  </style></head><body>
  <div style="max-width:760px;margin:0 auto">

    <!-- Header -->
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:36px;padding-bottom:24px;border-bottom:2px solid #e86c00">
      <div>
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
          <div style="width:36px;height:36px;background:linear-gradient(135deg,#e86c00,#ff8c2a);border-radius:8px;display:flex;align-items:center;justify-content:center;color:white;font-weight:800;font-size:16px">L</div>
          <div style="font-size:20px;font-weight:800;letter-spacing:-.5px">Laptop<span style="color:#e86c00">Vault</span></div>
        </div>
        <div style="font-size:12px;color:#697386;line-height:1.8">
          Smart Inventory System<br>
          Anna Nagar, Chennai — 600040<br>
          📞 +91 98765 43210 &nbsp;|&nbsp; ✉ info@laptopvault.in<br>
          GSTIN: 33AAPFT0939F1ZV
        </div>
      </div>
      <div style="text-align:right">
        <div style="font-size:26px;font-weight:800;color:#e86c00;letter-spacing:-.5px">INVOICE</div>
        <div style="margin-top:8px;font-size:12px;color:#697386;line-height:1.8">
          <strong style="color:#1a1f36;font-family:monospace">${sale.invoiceNumber}</strong><br>
          Date: ${date}<br>
          Status: <span style="color:${sale.paymentStatus==='Paid'?'#059669':'#d97706'};font-weight:600">${sale.paymentStatus}</span><br>
          Method: ${sale.paymentMethod}
        </div>
      </div>
    </div>

    <!-- Bill To -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:28px">
      <div style="background:#f8fafc;border-radius:8px;padding:16px;border:1px solid #e2e8f0">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#697386;margin-bottom:8px">Bill To</div>
        <div style="font-weight:700;font-size:14px;color:#1a1f36;margin-bottom:4px">${sale.customer?.name || 'Walk-in Customer'}</div>
        <div style="font-size:12px;color:#697386;line-height:1.7">
          ${sale.customer?.phone ? '📞 '+sale.customer.phone+'<br>' : ''}
          ${sale.customer?.email ? '✉ '+sale.customer.email+'<br>' : ''}
          ${sale.customer?.gstin ? 'GSTIN: '+sale.customer.gstin : ''}
        </div>
      </div>
      <div style="background:#fff8f3;border-radius:8px;padding:16px;border:1px solid #fed7aa">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#697386;margin-bottom:8px">Payment Summary</div>
        <div style="font-size:12px;color:#697386;line-height:1.9">
          Subtotal: <span style="float:right;color:#1a1f36;font-family:monospace">₹${Math.round(sale.subtotal).toLocaleString()}</span><br>
          ${sale.couponDiscount>0?`Coupon (${sale.couponCode}): <span style="float:right;color:#059669;font-family:monospace">−₹${Math.round(sale.couponDiscount).toLocaleString()}</span><br>`:''}
          GST (${sale.taxRate}%): <span style="float:right;color:#1a1f36;font-family:monospace">₹${Math.round(sale.taxAmount).toLocaleString()}</span>
        </div>
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid #fed7aa;display:flex;justify-content:space-between;align-items:center">
          <span style="font-weight:700;font-size:13px">Total</span>
          <span style="font-weight:800;font-size:18px;color:#e86c00;font-family:monospace">₹${Math.round(sale.totalAmount).toLocaleString()}</span>
        </div>
      </div>
    </div>

    <!-- Items Table -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:28px">
      <thead>
        <tr style="background:#1a1f36;color:white">
          <th style="padding:11px 12px;text-align:left;font-size:11px;font-weight:600;letter-spacing:.06em;border-radius:6px 0 0 0">PRODUCT</th>
          <th style="padding:11px 12px;text-align:center;font-size:11px;font-weight:600;letter-spacing:.06em">QTY</th>
          <th style="padding:11px 12px;text-align:right;font-size:11px;font-weight:600;letter-spacing:.06em">UNIT PRICE</th>
          <th style="padding:11px 12px;text-align:center;font-size:11px;font-weight:600;letter-spacing:.06em">DISC</th>
          <th style="padding:11px 12px;text-align:right;font-size:11px;font-weight:600;letter-spacing:.06em;border-radius:0 6px 0 0">TOTAL</th>
        </tr>
      </thead>
      <tbody>${items}</tbody>
    </table>

    <!-- Notes -->
    ${sale.notes ? `<div style="margin-bottom:24px;padding:12px 16px;background:#f8fafc;border-radius:8px;border-left:3px solid #e86c00;font-size:12px;color:#697386"><strong>Notes:</strong> ${sale.notes}</div>` : ''}

    <!-- Footer -->
    <div style="border-top:1px solid #e2e8f0;padding-top:20px;display:flex;justify-content:space-between;align-items:center">
      <div style="font-size:11px;color:#a3acb9;line-height:1.7">
        Thank you for shopping at LaptopVault!<br>
        Warranty claims: warranty@laptopvault.in &nbsp;|&nbsp; Support: +91 98765 43210<br>
        This is a computer-generated invoice and does not require a signature.
      </div>
      <div style="text-align:right;font-size:11px;color:#a3acb9">
        Sold by: ${sale.soldBy?.name || 'LaptopVault'}<br>
        Printed: ${new Date().toLocaleString('en-IN')}
      </div>
    </div>

    <!-- Print button -->
    <div class="no-print" style="margin-top:28px;text-align:center">
      <button onclick="window.print()" style="background:#e86c00;color:white;border:none;padding:10px 28px;border-radius:6px;font-size:13px;font-weight:600;cursor:pointer;margin-right:10px">🖨 Print Invoice</button>
      <button onclick="window.close()" style="background:#f4f5f7;color:#1a1f36;border:1px solid #dde1e7;padding:10px 20px;border-radius:6px;font-size:13px;font-weight:600;cursor:pointer">Close</button>
    </div>
  </div>
  </body></html>`);
  win.document.close();
}

// ─── Return Modal ────────────────────────────────────────
function ReturnModal({ sale, onClose, onSuccess }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');
  const [returnItems, setReturnItems] = useState(
    sale.items.map(i => ({ laptopId: i.laptop?._id || i.laptop, laptopName: i.laptopName, quantity: i.quantity, maxQty: i.quantity, selected: true }))
  );

  const mutation = useMutation({
    mutationFn: () => salesAPI.processReturn(sale._id, {
      reason,
      returnItems: returnItems.filter(i => i.selected).map(i => ({ laptopId: i.laptopId, quantity: i.quantity }))
    }),
    onSuccess: () => { qc.invalidateQueries(['sales']); qc.invalidateQueries(['laptops']); toast.success('Return processed & stock restored!'); onSuccess(); onClose(); },
    onError: e => toast.error(e.response?.data?.message || 'Return failed'),
  });

  const refundAmt = returnItems.filter(i => i.selected).reduce((sum, ri) => {
    const si = sale.items.find(i => (i.laptop?._id || i.laptop)?.toString() === ri.laptopId?.toString());
    return sum + (si ? si.unitPrice * ri.quantity : 0);
  }, 0);

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:300,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
      <div style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:'var(--radius-lg)',width:'100%',maxWidth:480,boxShadow:'var(--shadow-md)'}}>
        <div style={{padding:'14px 18px',borderBottom:'1px solid var(--border)',background:'var(--bg-app)',borderRadius:'var(--radius-lg) var(--radius-lg) 0 0',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <span style={{fontWeight:700,fontSize:14,color:'var(--text-primary)'}}>Process Return — {sale.invoiceNumber}</span>
          <button className="btn-icon" onClick={onClose}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{width:14,height:14}}><path d="M6 18L18 6M6 6l12 12"/></svg></button>
        </div>
        <div style={{padding:20}}>
          <div style={{marginBottom:14}}>
            <label className="form-label" style={{marginBottom:6,display:'block'}}>Items to Return</label>
            {returnItems.map((ri, i) => (
              <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'9px 12px',background:'var(--bg-app)',borderRadius:'var(--radius-sm)',marginBottom:6,border:'1px solid var(--border)'}}>
                <input type="checkbox" checked={ri.selected} onChange={e => setReturnItems(prev => prev.map((x,j) => j===i ? {...x, selected:e.target.checked} : x))} style={{width:15,height:15,accentColor:'var(--orange)'}}/>
                <span style={{flex:1,fontSize:13,color:'var(--text-primary)',fontWeight:500}}>{ri.laptopName}</span>
                <div style={{display:'flex',alignItems:'center',gap:6}}>
                  <span style={{fontSize:11,color:'var(--text-muted)'}}>Qty:</span>
                  <input type="number" min="1" max={ri.maxQty} value={ri.quantity}
                    onChange={e => setReturnItems(prev => prev.map((x,j) => j===i ? {...x, quantity:Math.min(Number(e.target.value),ri.maxQty)} : x))}
                    style={{width:52,padding:'4px 8px',border:'1px solid var(--border)',borderRadius:'var(--radius-sm)',fontSize:12,textAlign:'center',background:'var(--bg-card)',color:'var(--text-primary)'}}
                    disabled={!ri.selected}/>
                </div>
              </div>
            ))}
          </div>
          <div className="form-group" style={{marginBottom:14}}>
            <label className="form-label">Reason for Return *</label>
            <select className="form-select" value={reason} onChange={e => setReason(e.target.value)}>
              <option value="">Select reason…</option>
              <option>Customer changed mind</option>
              <option>Defective / damaged product</option>
              <option>Wrong item delivered</option>
              <option>Performance issues</option>
              <option>Customer dissatisfied</option>
              <option>Other</option>
            </select>
          </div>
          {refundAmt > 0 && (
            <div style={{padding:'10px 14px',background:'var(--red-light)',border:'1px solid var(--red-border)',borderRadius:'var(--radius-sm)',fontSize:13,color:'var(--red)',marginBottom:14}}>
              Refund Amount: <strong>₹{Math.round(refundAmt).toLocaleString()}</strong> · Stock will be restored automatically
            </div>
          )}
        </div>
        <div style={{padding:'12px 18px',borderTop:'1px solid var(--border)',display:'flex',justifyContent:'flex-end',gap:8,background:'var(--bg-app)',borderRadius:'0 0 var(--radius-lg) var(--radius-lg)'}}>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger btn-sm" disabled={!reason || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? 'Processing…' : 'Confirm Return'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Sales List ──────────────────────────────────────────
export default function Sales() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [paymentStatus, setPaymentStatus] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [returnSale, setReturnSale] = useState(null);
  const [loadingInvoice, setLoadingInvoice] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['sales', page, paymentStatus, paymentMethod],
    queryFn: () => salesAPI.getAll({ page, limit:10, paymentStatus, paymentMethod }).then(r => r.data),
    keepPreviousData: true,
  });

  const handleInvoice = async (saleId) => {
    setLoadingInvoice(saleId);
    try {
      const res = await salesAPI.getInvoice(saleId);
      printInvoice(res.data.sale);
    } catch { toast.error('Failed to load invoice'); }
    finally { setLoadingInvoice(null); }
  };

  const SBadge = ({ s }) => {
    const m = { Paid:'badge-green', Pending:'badge-amber', Partial:'badge-blue', Refunded:'badge-red' };
    return <span className={`badge ${m[s]||'badge-gray'}`}>{s}</span>;
  };

  return (
    <>
      {returnSale && <ReturnModal sale={returnSale} onClose={() => setReturnSale(null)} onSuccess={() => setReturnSale(null)} />}

      <div className="page-header">
        <div className="page-title-area">
          <h1 className="page-title">Sales</h1>
          <span style={{color:'#dde1e7',fontSize:16,margin:'0 6px'}}>|</span>
          <p className="page-subtitle">{data?.pagination?.total || 0} transactions</p>
        </div>
        <Link to="/sales/new" className="btn btn-primary">+ New Sale</Link>
      </div>

      <div className="page-body">
        <div className="toolbar">
          <select className="filter-select" value={paymentStatus} onChange={e => { setPaymentStatus(e.target.value); setPage(1); }}>
            <option value="">All Payment Status</option>
            <option>Paid</option><option>Pending</option><option>Partial</option><option>Refunded</option>
          </select>
          <select className="filter-select" value={paymentMethod} onChange={e => { setPaymentMethod(e.target.value); setPage(1); }}>
            <option value="">All Methods</option>
            <option>Cash</option><option>Card</option><option>UPI</option><option>Bank Transfer</option><option>EMI</option>
          </select>
        </div>

        {isLoading ? <div className="loading-screen" style={{height:300}}><div className="loader-ring"/></div> : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Invoice</th><th>Customer</th><th>Items</th><th>Amount</th>
                    <th>Method</th><th>Status</th><th>Date</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.sales || []).map(s => (
                    <tr key={s._id}>
                      <td>
                        <span style={{fontFamily:'var(--font-mono)',fontSize:11,color:'var(--zoho-blue)',background:'var(--zoho-blue-light)',border:'1px solid var(--zoho-blue-mid)',padding:'2px 7px',borderRadius:3}}>
                          {s.invoiceNumber}
                        </span>
                      </td>
                      <td>
                        <div className="td-primary">{s.customer?.name}</div>
                        <div className="td-mono" style={{color:'var(--text-muted)'}}>{s.customer?.phone}</div>
                      </td>
                      <td><span className="td-mono">{s.items?.length} item(s)</span></td>
                      <td>
                        <div style={{fontFamily:'var(--font-mono)',fontWeight:700,color:'var(--green)'}}>₹{Math.round(s.totalAmount).toLocaleString()}</div>
                        {s.couponCode && <div style={{fontSize:10,color:'var(--amber)'}}>Coupon: {s.couponCode}</div>}
                      </td>
                      <td><span className="badge badge-gray">{s.paymentMethod}</span></td>
                      <td><SBadge s={s.paymentStatus}/></td>
                      <td><span className="td-mono" style={{color:'var(--text-muted)'}}>{new Date(s.createdAt).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</span></td>
                      <td>
                        <div style={{display:'flex',gap:5}}>
                          <button className="btn btn-ghost btn-xs" onClick={() => handleInvoice(s._id)} disabled={loadingInvoice===s._id} title="Print Invoice">
                            {loadingInvoice===s._id ? '…' : '🖨 PDF'}
                          </button>
                          {s.paymentStatus !== 'Refunded' && (
                            <button className="btn btn-danger btn-xs" onClick={() => setReturnSale(s)} title="Process Return">↩ Return</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data?.sales?.length && (
                <div className="empty-state">
                  <div className="empty-icon"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/></svg></div>
                  <div className="empty-title">No sales yet</div>
                  <div className="empty-desc"><Link to="/sales/new">Record your first sale →</Link></div>
                </div>
              )}
            </div>
            {data?.pagination?.pages > 1 && (
              <div className="pagination">
                <span className="pagination-info">Page {page} of {data.pagination.pages} · {data.pagination.total} total</span>
                <div className="pagination-controls">
                  <button className="page-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>←</button>
                  {Array.from({length:data.pagination.pages},(_,i)=>(
                    <button key={i+1} className={`page-btn ${page===i+1?'active':''}`} onClick={()=>setPage(i+1)}>{i+1}</button>
                  ))}
                  <button className="page-btn" disabled={page===data.pagination.pages} onClick={()=>setPage(p=>p+1)}>→</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}