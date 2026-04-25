import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { salesAPI, laptopAPI, customerAPI, discountAPI } from '../utils/api';
import toast from 'react-hot-toast';

export default function NewSale() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [customerRef, setCustomerRef] = useState('');
  const [custName, setCustName] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custGstin, setCustGstin] = useState('');
  const [items, setItems] = useState([{ laptopId:'', quantity:1, discount:0 }]);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [notes, setNotes] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponData, setCouponData] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const { data: laptopsData } = useQuery({ queryKey:['laptops-all'], queryFn:()=>laptopAPI.getAll({limit:200,status:'Active'}).then(r=>r.data) });
  const { data: customersData } = useQuery({ queryKey:['customers-all'], queryFn:()=>customerAPI.getAll({limit:200}).then(r=>r.data) });

  const mutation = useMutation({
    mutationFn: salesAPI.create,
    onSuccess: () => { qc.invalidateQueries(['sales']); qc.invalidateQueries(['laptops']); qc.invalidateQueries(['laptop-stats']); qc.invalidateQueries(['customers']); toast.success('Sale recorded!'); navigate('/sales'); },
    onError: e => toast.error(e.response?.data?.message || 'Sale failed'),
  });

  const getLaptop = id => laptopsData?.laptops?.find(l => l._id === id);
  const addItem = () => setItems(prev => [...prev, { laptopId:'', quantity:1, discount:0 }]);
  const removeItem = i => setItems(prev => prev.filter((_, j) => j !== i));
  const updateItemLaptop = (i, val) => setItems(prev => prev.map((it, j) => j===i ? {...it, laptopId:val} : it));
  const updateItemQty = (i, val) => setItems(prev => prev.map((it, j) => j===i ? {...it, quantity:parseInt(val)||1} : it));
  const updateItemDiscount = (i, val) => setItems(prev => prev.map((it, j) => j===i ? {...it, discount:parseFloat(val)||0} : it));

  const handleCustomerSelect = id => {
    setCustomerRef(id);
    if (!id) { setCustName(''); setCustEmail(''); setCustPhone(''); setCustAddress(''); setCustGstin(''); return; }
    const c = customersData?.customers?.find(x => x._id === id);
    if (c) { setCustName(c.name); setCustEmail(c.email||''); setCustPhone(c.phone||''); setCustAddress(c.address||''); setCustGstin(c.gstin||''); }
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const r = await discountAPI.validate({ code: couponCode, orderValue: subtotal });
      setCouponData(r.data);
      toast.success('Coupon applied! −₹' + r.data.discountAmount);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Invalid coupon');
      setCouponData(null);
    } finally { setCouponLoading(false); }
  };

  const subtotal = items.reduce((sum, it) => { const l=getLaptop(it.laptopId); if(!l) return sum; return sum+(l.pricing.sellingPrice*(1-(it.discount||0)/100))*(it.quantity||1); }, 0);
  const couponDisc = couponData?.discountAmount || 0;
  const taxable = subtotal - couponDisc;
  const tax = taxable * 0.18;
  const total = taxable + tax;
  const needsPaymentInfo = ['UPI','Bank Transfer','EMI'].includes(paymentMethod);

  const handleSubmit = e => {
    e.preventDefault();
    if (!custName.trim()) { toast.error('Customer name is required'); return; }
    if (!items.some(it => it.laptopId)) { toast.error('Please select at least one laptop'); return; }
    mutation.mutate({ customer:{ ref:customerRef||undefined, name:custName, email:custEmail, phone:custPhone, address:custAddress, gstin:custGstin }, items, paymentMethod, paymentStatus, couponCode:couponData?couponCode:'', notes, taxRate:18 });
  };

  return (
    <>
      {showPaymentModal && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:300,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
          <div style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:'var(--radius-lg)',width:'100%',maxWidth:440,boxShadow:'var(--shadow-md)',overflow:'hidden'}}>
            <div style={{padding:'14px 18px',borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center',background:'var(--bg-app)'}}>
              <span style={{fontWeight:600,fontSize:14,color:'var(--text-primary)'}}>
                {paymentMethod === 'UPI' ? '📱 UPI Payment' : paymentMethod === 'Bank Transfer' ? '🏦 Bank Transfer' : '💳 EMI Options'}
              </span>
              <button className="btn-icon" onClick={() => setShowPaymentModal(false)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{width:14,height:14}}><path d="M6 18L18 6M6 6l12 12"/></svg></button>
            </div>
            <div style={{padding:20}}>
              {paymentMethod === 'UPI' && (
                <div style={{textAlign:'center'}}>
                  <div style={{display:'inline-block',padding:10,background:'white',borderRadius:10,border:'1px solid var(--border)',marginBottom:14}}>
                    <img src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=upi://pay?pa=laptopvault@okicici&pn=LaptopVault&am=${Math.round(total)}&cu=INR`} alt="UPI QR" width={160} height={160} style={{display:'block',borderRadius:4}}/>
                  </div>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,background:'var(--zoho-blue-light)',border:'1px solid var(--zoho-blue-mid)',borderRadius:'var(--radius)',padding:'9px 14px',marginBottom:12}}>
                    <span style={{fontFamily:'var(--font-mono)',fontWeight:700,fontSize:14,color:'var(--zoho-blue)'}}>laptopvault@okicici</span>
                    <button onClick={()=>{navigator.clipboard.writeText('laptopvault@okicici');toast.success('Copied!');}} style={{background:'none',border:'none',cursor:'pointer',color:'var(--zoho-blue)',fontSize:11,fontWeight:600}}>COPY</button>
                  </div>
                  <div style={{padding:'8px 12px',background:'var(--amber-light)',border:'1px solid var(--amber-border)',borderRadius:6,fontSize:12,color:'var(--amber)'}}>⚠ Ask customer to enter exact amount ₹{Math.round(total).toLocaleString()}</div>
                </div>
              )}
              {paymentMethod === 'Bank Transfer' && (
                <div>
                  <div style={{background:'var(--bg-app)',border:'1px solid var(--border)',borderRadius:'var(--radius)',overflow:'hidden',marginBottom:12}}>
                    {[['Account Name','LaptopVault Showroom Pvt Ltd'],['Account Number','1234 5678 9012 3456'],['IFSC Code','ICIC0001234'],['Bank','ICICI Bank'],['Branch','Anna Nagar, Chennai']].map(([l,v],i)=>(
                      <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'9px 12px',borderBottom:i<4?'1px solid var(--border)':'none'}}>
                        <span style={{fontSize:12,color:'var(--text-muted)',fontWeight:500}}>{l}</span>
                        <div style={{display:'flex',alignItems:'center',gap:6}}>
                          <span style={{fontSize:12,fontWeight:600,color:'var(--text-primary)',fontFamily:'var(--font-mono)'}}>{v}</span>
                          <button onClick={()=>{navigator.clipboard.writeText(v);toast.success(l+' copied!');}} style={{background:'var(--zoho-blue-light)',border:'1px solid var(--zoho-blue-mid)',borderRadius:3,padding:'1px 6px',fontSize:10,fontWeight:600,color:'var(--zoho-blue)',cursor:'pointer'}}>COPY</button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={{padding:'9px 12px',background:'var(--zoho-blue-light)',border:'1px solid var(--zoho-blue-mid)',borderRadius:6,fontSize:12,color:'var(--zoho-blue)',textAlign:'center'}}>Transfer Amount: <strong>₹{Math.round(total).toLocaleString()}</strong></div>
                </div>
              )}
              {paymentMethod === 'EMI' && (
                <div>
                  {[{bank:'HDFC Bank',tenure:'3 months',emi:Math.round(total/3),note:'No Cost EMI'},{bank:'ICICI Bank',tenure:'6 months',emi:Math.round(total*1.01/6),note:'1% interest'},{bank:'SBI Card',tenure:'9 months',emi:Math.round(total*1.015/9),note:'1.5% interest'},{bank:'Bajaj Finserv',tenure:'12 months',emi:Math.round(total*1.02/12),note:'Easy approval'}].map((opt,i)=>(
                    <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 12px',border:'1px solid var(--border)',borderRadius:'var(--radius-sm)',marginBottom:7,background:'var(--bg-app)'}}>
                      <div><div style={{fontSize:13,fontWeight:600,color:'var(--text-primary)'}}>{opt.bank}</div><div style={{fontSize:11,color:'var(--text-muted)'}}>{opt.tenure} · {opt.note}</div></div>
                      <div style={{fontSize:14,fontWeight:700,color:'var(--zoho-blue)',fontFamily:'var(--font-mono)'}}>₹{opt.emi.toLocaleString()}<span style={{fontSize:10,fontWeight:400,color:'var(--text-muted)'}}>/mo</span></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{padding:'12px 18px',borderTop:'1px solid var(--border)',display:'flex',justifyContent:'flex-end',gap:8,background:'var(--bg-app)'}}>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowPaymentModal(false)}>Close</button>
              <button className="btn btn-primary btn-sm" onClick={() => setShowPaymentModal(false)}>Payment Received ✓</button>
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div className="page-title-area">
          <h1 className="page-title">New Sale</h1>
          <span style={{color:'#dde1e7',fontSize:16,margin:'0 6px'}}>|</span>
          <p className="page-subtitle">Record a transaction</p>
        </div>
        <Link to="/sales" className="btn btn-secondary btn-sm">← Back</Link>
      </div>

      <div className="page-body">
        <form onSubmit={handleSubmit}>
          <div style={{display:'grid',gridTemplateColumns:'1fr 300px',gap:16,alignItems:'start'}}>
            <div>
              <div className="form-section">
                <div className="form-section-title">Customer Details</div>
                <div className="form-group" style={{marginBottom:12}}>
                  <label className="form-label">Existing Customer</label>
                  <select className="form-select" value={customerRef} onChange={e=>handleCustomerSelect(e.target.value)}>
                    <option value="">New / Walk-in customer</option>
                    {(customersData?.customers||[]).map(c=><option key={c._id} value={c._id}>{c.name} — {c.phone}</option>)}
                  </select>
                </div>
                <div className="form-grid">
                  <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={custName} onChange={e=>setCustName(e.target.value)} placeholder="Priya Sharma" required/></div>
                  <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={custPhone} onChange={e=>setCustPhone(e.target.value)} placeholder="+91 9876543210"/></div>
                  <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={custEmail} onChange={e=>setCustEmail(e.target.value)} placeholder="customer@email.com"/></div>
                  <div className="form-group"><label className="form-label">GSTIN</label><input className="form-input" value={custGstin} onChange={e=>setCustGstin(e.target.value)} placeholder="Optional"/></div>
                </div>
              </div>

              <div className="form-section">
                <div className="form-section-title" style={{justifyContent:'space-between'}}>
                  <span>Items</span>
                  <button type="button" className="btn btn-ghost btn-xs" onClick={addItem}>+ Add Item</button>
                </div>
                {items.map((item,i)=>{
                  const laptop=getLaptop(item.laptopId);
                  const lineTotal=laptop?Math.round(laptop.pricing.sellingPrice*(1-(item.discount||0)/100)*(item.quantity||1)):0;
                  return(
                    <div key={i} style={{padding:'12px 0',borderBottom:i<items.length-1?'1px solid var(--border)':'none'}}>
                      <div style={{display:'grid',gridTemplateColumns:'1fr 72px 72px auto',gap:8,alignItems:'end'}}>
                        <div className="form-group" style={{marginBottom:0}}>
                          {i===0&&<label className="form-label">Laptop</label>}
                          <select className="form-select" value={item.laptopId} onChange={e=>updateItemLaptop(i,e.target.value)} required>
                            <option value="">Select laptop…</option>
                            {(laptopsData?.laptops||[]).map(l=><option key={l._id} value={l._id} disabled={l.inventory.quantity<1}>{l.brand} {l.name} — ₹{l.pricing.sellingPrice.toLocaleString()} (stock:{l.inventory.quantity})</option>)}
                          </select>
                        </div>
                        <div className="form-group" style={{marginBottom:0}}>
                          {i===0&&<label className="form-label">Qty</label>}
                          <input className="form-input" type="number" min="1" max={laptop?.inventory?.quantity||99} value={item.quantity} onChange={e=>updateItemQty(i,e.target.value)} style={{textAlign:'center'}}/>
                        </div>
                        <div className="form-group" style={{marginBottom:0}}>
                          {i===0&&<label className="form-label">Disc %</label>}
                          <input className="form-input" type="number" min="0" max="100" value={item.discount} onChange={e=>updateItemDiscount(i,e.target.value)} style={{textAlign:'center'}}/>
                        </div>
                        <div style={{marginTop:i===0?18:0}}>
                          {items.length>1&&<button type="button" className="btn-icon" onClick={()=>removeItem(i)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{width:13,height:13}}><path d="M6 18L18 6M6 6l12 12"/></svg></button>}
                        </div>
                      </div>
                      {laptop&&<div style={{marginTop:6,display:'flex',gap:10,fontSize:11,color:'var(--text-muted)'}}><span style={{fontFamily:'var(--font-mono)'}}>{laptop.sku}</span><span style={{color:'var(--green)',fontWeight:600}}>Line: ₹{lineTotal.toLocaleString()}</span>{laptop.inventory.quantity<=laptop.inventory.minStockLevel&&<span style={{color:'var(--amber)'}}>⚠ Low stock</span>}</div>}
                    </div>
                  );
                })}
              </div>

              <div className="form-section">
                <div className="form-section-title">Coupon & Payment</div>
                <div style={{display:'flex',gap:8,marginBottom:12}}>
                  <input className="form-input" placeholder="Coupon code (e.g. SAVE10)" value={couponCode} onChange={e=>{setCouponCode(e.target.value.toUpperCase());setCouponData(null);}} style={{flex:1,textTransform:'uppercase',fontFamily:'var(--font-mono)',letterSpacing:'.05em'}}/>
                  <button type="button" className="btn btn-secondary" onClick={applyCoupon} disabled={couponLoading||!couponCode.trim()}>{couponLoading?'…':'Apply'}</button>
                  {couponData&&<button type="button" className="btn btn-ghost" onClick={()=>{setCouponCode('');setCouponData(null);}}>✕</button>}
                </div>
                {couponData&&<div style={{marginBottom:12,padding:'8px 12px',background:'var(--green-light)',borderRadius:6,border:'1px solid var(--green-border)',fontSize:12,color:'var(--green)',fontFamily:'var(--font-mono)'}}>✓ Coupon applied — saving ₹{couponData.discountAmount.toLocaleString()}</div>}
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select className="form-select" value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}>
                      <option>Cash</option><option>Card</option><option>UPI</option><option>Bank Transfer</option><option>EMI</option>
                    </select>
                    {needsPaymentInfo&&total>0&&<button type="button" onClick={()=>setShowPaymentModal(true)} style={{marginTop:7,width:'100%',padding:'7px',borderRadius:'var(--radius-sm)',border:'1px solid var(--zoho-blue-mid)',background:'var(--zoho-blue-light)',color:'var(--zoho-blue)',fontSize:12,fontWeight:600,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:5}}>
                      {paymentMethod==='UPI'?'📱 Show QR Code':paymentMethod==='Bank Transfer'?'🏦 Show Bank Details':'💳 Show EMI Options'}
                    </button>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Status</label>
                    <select className="form-select" value={paymentStatus} onChange={e=>setPaymentStatus(e.target.value)}>
                      <option>Paid</option><option>Pending</option><option>Partial</option>
                    </select>
                  </div>
                  <div className="form-group form-full">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Any additional notes…" style={{minHeight:56}}/>
                  </div>
                </div>
              </div>
            </div>

            <div style={{position:'sticky',top:60}}>
              <div className="bill-card">
                <div className="bill-header">Order Summary</div>
                {items.filter(it=>getLaptop(it.laptopId)).map((it,i)=>{const l=getLaptop(it.laptopId);const price=Math.round(l.pricing.sellingPrice*(1-(it.discount||0)/100)*(it.quantity||1));return(<div key={i} className="bill-row"><span style={{fontSize:12,color:'var(--text-secondary)',flex:1,marginRight:8}}>{l.brand} {l.name}<br/><span style={{fontFamily:'var(--font-mono)',fontSize:10,color:'var(--text-muted)'}}>×{it.quantity}{it.discount>0?` −${it.discount}%`:''}</span></span><span style={{fontFamily:'var(--font-mono)',fontSize:12,color:'var(--text-primary)'}}>₹{price.toLocaleString()}</span></div>);})}
                {!items.some(it=>getLaptop(it.laptopId))&&<div style={{padding:'16px',textAlign:'center',fontSize:12,color:'var(--text-muted)'}}>Select items above</div>}
                <div className="bill-row" style={{borderTop:'1px solid var(--border)'}}><span style={{fontSize:12,color:'var(--text-muted)'}}>Subtotal</span><span style={{fontFamily:'var(--font-mono)',fontSize:12}}>₹{Math.round(subtotal).toLocaleString()}</span></div>
                {couponDisc>0&&<div className="bill-row"><span style={{fontSize:12,color:'var(--green)'}}>Coupon ({couponCode})</span><span style={{fontFamily:'var(--font-mono)',fontSize:12,color:'var(--green)'}}>−₹{Math.round(couponDisc).toLocaleString()}</span></div>}
                <div className="bill-row"><span style={{fontSize:12,color:'var(--text-muted)'}}>GST (18%)</span><span style={{fontFamily:'var(--font-mono)',fontSize:12}}>₹{Math.round(tax).toLocaleString()}</span></div>
                <div className="bill-row total"><span style={{fontSize:14,fontWeight:700,color:'var(--text-primary)'}}>Total</span><span className="bill-total-amt">₹{Math.round(total).toLocaleString()}</span></div>
              </div>
              <div style={{marginTop:10}}>
                <button type="submit" className="btn btn-primary w-full" style={{justifyContent:'center',padding:10}} disabled={mutation.isPending||total===0}>
                  {mutation.isPending?'Processing…':`Confirm Sale · ₹${Math.round(total).toLocaleString()}`}
                </button>
                <Link to="/sales" className="btn btn-secondary w-full" style={{justifyContent:'center',marginTop:8}}>Cancel</Link>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}