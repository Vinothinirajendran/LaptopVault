import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supplierAPI } from '../utils/api';
import toast from 'react-hot-toast';

const EMPTY = { name:'', contactPerson:'', email:'', phone:'', address:'', city:'', gstin:'', brands:[], paymentTerms:'Net 30', rating:3, notes:'' };
const BRANDS = ['Apple','Dell','HP','Lenovo','Asus','Acer','MSI','Samsung','Microsoft','Razer','Other'];

const Stars = ({ n }) => (
  <span>{Array.from({length:5},(_,i)=><span key={i} style={{color:i<n?'var(--amber)':'var(--text-dim)',fontSize:14}}>★</span>)}</span>
);

// ← MUST be outside Suppliers component — otherwise React recreates
//   it on every keystroke and the input loses focus after 1 character
const FG = ({ label, children }) => (
  <div className="form-group">
    {label && <label className="form-label">{label}</label>}
    {children}
  </div>
);

export default function Suppliers() {
  const qc = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const { data, isLoading } = useQuery({ queryKey:['suppliers'], queryFn:()=>supplierAPI.getAll().then(r=>r.data) });

  const createM = useMutation({ mutationFn:supplierAPI.create, onSuccess:()=>{qc.invalidateQueries(['suppliers']);toast.success('Supplier added');closeModal();}, onError:e=>toast.error(e.response?.data?.message||'Failed') });
  const updateM = useMutation({ mutationFn:({id,d})=>supplierAPI.update(id,d), onSuccess:()=>{qc.invalidateQueries(['suppliers']);toast.success('Updated');closeModal();}, onError:e=>toast.error(e.response?.data?.message||'Failed') });
  const deleteM = useMutation({ mutationFn:supplierAPI.delete, onSuccess:()=>{qc.invalidateQueries(['suppliers']);toast.success('Supplier deactivated');}, onError:e=>toast.error(e.response?.data?.message||'Failed') });

  const closeModal = () => { setShowForm(false); setEditing(null); setForm(EMPTY); };
  const submit = e => { e.preventDefault(); editing ? updateM.mutate({id:editing,d:form}) : createM.mutate(form); };
  const openEdit = s => { setEditing(s._id); setForm({name:s.name,contactPerson:s.contactPerson||'',email:s.email||'',phone:s.phone||'',address:s.address||'',city:s.city||'',gstin:s.gstin||'',brands:s.brands||[],paymentTerms:s.paymentTerms||'Net 30',rating:s.rating||3,notes:s.notes||''}); setShowForm(true); };
  const toggleBrand = b => setForm(f=>({...f,brands:f.brands.includes(b)?f.brands.filter(x=>x!==b):[...f.brands,b]}));

  return (
    <>
      {/* ── MODAL ─────────────────────────────────────── */}
      {showForm && (
        <div
          style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.6)',zIndex:9999,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}
          onClick={e=>{ if(e.target===e.currentTarget) closeModal(); }}
        >
          <div style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:'var(--radius-lg)',width:'100%',maxWidth:560,maxHeight:'90vh',overflowY:'auto',boxShadow:'0 20px 60px rgba(0,0,0,0.4)'}}>

            {/* Header */}
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'16px 20px',borderBottom:'1px solid var(--border)',background:'var(--bg-app)',borderRadius:'var(--radius-lg) var(--radius-lg) 0 0',position:'sticky',top:0,zIndex:1}}>
              <div>
                <h2 style={{fontSize:15,fontWeight:700,color:'var(--text-primary)',margin:0}}>{editing?'Edit Supplier':'Add Supplier'}</h2>
                <p style={{fontSize:11,color:'var(--text-muted)',margin:0,marginTop:2}}>Fill in supplier details and brand mapping</p>
              </div>
              <button className="btn-icon" onClick={closeModal}>
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{width:14,height:14}}><path d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            {/* Body */}
            <form onSubmit={submit} style={{padding:'20px 24px'}}>
              <div className="form-grid" style={{marginBottom:14}}>
                <FG label="Company Name *"><input className="form-input" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="TechDistrib Pvt Ltd"/></FG>
                <FG label="Contact Person"><input className="form-input" value={form.contactPerson} onChange={e=>setForm({...form,contactPerson:e.target.value})} placeholder="Ramesh Gupta"/></FG>
                <FG label="Email"><input className="form-input" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="contact@supplier.com"/></FG>
                <FG label="Phone"><input className="form-input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+91 9876543210"/></FG>
                <FG label="City"><input className="form-input" value={form.city} onChange={e=>setForm({...form,city:e.target.value})} placeholder="Delhi"/></FG>
                <FG label="GSTIN"><input className="form-input" value={form.gstin} onChange={e=>setForm({...form,gstin:e.target.value})} placeholder="27AAPFU0939F1ZV"/></FG>
                <FG label="Payment Terms">
                  <select className="form-select" value={form.paymentTerms} onChange={e=>setForm({...form,paymentTerms:e.target.value})}>
                    <option>Net 15</option><option>Net 30</option><option>Net 45</option><option>Net 60</option><option>Advance</option><option>COD</option>
                  </select>
                </FG>
                <FG label="Rating">
                  <select className="form-select" value={form.rating} onChange={e=>setForm({...form,rating:Number(e.target.value)})}>
                    <option value={1}>★ 1 — Poor</option>
                    <option value={2}>★★ 2 — Fair</option>
                    <option value={3}>★★★ 3 — Good</option>
                    <option value={4}>★★★★ 4 — Very Good</option>
                    <option value={5}>★★★★★ 5 — Excellent</option>
                  </select>
                </FG>
              </div>

              {/* Brands */}
              <div className="form-group" style={{marginBottom:14}}>
                <label className="form-label">Brands Supplied</label>
                <div style={{display:'flex',flexWrap:'wrap',gap:6,marginTop:6}}>
                  {BRANDS.map(b=>(
                    <button key={b} type="button" onClick={()=>toggleBrand(b)} style={{padding:'4px 12px',borderRadius:99,fontSize:11,fontFamily:'var(--font-mono)',border:'1px solid',cursor:'pointer',transition:'all .15s',borderColor:form.brands.includes(b)?'var(--zoho-blue)':'var(--border)',background:form.brands.includes(b)?'var(--zoho-blue-light)':'transparent',color:form.brands.includes(b)?'var(--zoho-blue)':'var(--text-muted)',fontWeight:form.brands.includes(b)?700:400}}>
                      {b}
                    </button>
                  ))}
                </div>
                {form.brands.length>0&&<p style={{fontSize:11,color:'var(--text-muted)',marginTop:6,marginBottom:0}}>{form.brands.length} brand{form.brands.length>1?'s':''} selected</p>}
              </div>

              {/* Notes */}
              <div className="form-group" style={{marginBottom:20}}>
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes about this supplier…" style={{minHeight:64,fontSize:13}}/>
              </div>

              {/* Footer */}
              <div style={{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:16,borderTop:'1px solid var(--border)'}}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={createM.isPending||updateM.isPending}>
                  {createM.isPending||updateM.isPending?'Saving…':editing?'Save Changes':'Add Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── PAGE HEADER ───────────────────────────────── */}
      <div className="page-header">
        <div className="page-title-area">
          <div className="page-eyebrow">Supply Chain</div>
          <h1 className="page-title">Suppliers</h1>
          <p className="page-subtitle">{data?.suppliers?.length||0} active suppliers</p>
        </div>
        <button className="btn btn-primary" onClick={()=>{setEditing(null);setForm(EMPTY);setShowForm(true);}}>+ Add Supplier</button>
      </div>

      {/* ── PAGE BODY ─────────────────────────────────── */}
      <div className="page-body">
        {isLoading ? (
          <div className="loading-screen" style={{height:300}}><div className="loader-ring"/></div>
        ) : (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:14}}>
            {(data?.suppliers||[]).map(s=>(
              <div key={s._id}
                style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:'var(--radius-lg)',padding:20,transition:'box-shadow .2s, border-color .2s'}}
                onMouseEnter={e=>{e.currentTarget.style.borderColor='var(--zoho-blue)';e.currentTarget.style.boxShadow='0 4px 16px rgba(27,111,220,0.08)';}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--border)';e.currentTarget.style.boxShadow='none';}}
              >
                {/* Card header */}
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
                  <div>
                    <div style={{fontWeight:700,color:'var(--text-primary)',fontSize:14,marginBottom:3}}>{s.name}</div>
                    <div style={{fontSize:12,color:'var(--text-muted)'}}>{s.contactPerson}</div>
                  </div>
                  <Stars n={s.rating}/>
                </div>

                {/* Contact info */}
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:7,marginBottom:12,fontSize:12,color:'var(--text-secondary)'}}>
                  {s.email&&<div style={{display:'flex',alignItems:'center',gap:5,gridColumn:'1/-1',overflow:'hidden'}}>
                    <span style={{color:'var(--text-dim)',flexShrink:0}}>✉</span>
                    <span style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{s.email}</span>
                  </div>}
                  {s.phone&&<div style={{display:'flex',alignItems:'center',gap:5,fontFamily:'var(--font-mono)',fontSize:11}}>
                    <span style={{color:'var(--text-dim)'}}>☎</span>{s.phone}
                  </div>}
                  {s.city&&<div style={{display:'flex',alignItems:'center',gap:5}}>
                    <span style={{color:'var(--text-dim)'}}>⌖</span>{s.city}
                  </div>}
                  <div style={{display:'flex',alignItems:'center',gap:5}}>
                    <span style={{color:'var(--text-dim)'}}>⏱</span>{s.paymentTerms}
                  </div>
                  {s.gstin&&<div style={{display:'flex',alignItems:'center',gap:5,gridColumn:'1/-1',fontFamily:'var(--font-mono)',fontSize:10,color:'var(--text-muted)'}}>
                    <span style={{color:'var(--text-dim)'}}>GST</span>{s.gstin}
                  </div>}
                </div>

                {/* Brand tags */}
                {s.brands?.length>0&&(
                  <div style={{display:'flex',flexWrap:'wrap',gap:4,marginBottom:12}}>
                    {s.brands.map(b=>(
                      <span key={b} style={{fontSize:10,fontFamily:'var(--font-mono)',padding:'2px 8px',borderRadius:99,background:'var(--zoho-blue-light)',color:'var(--zoho-blue)',border:'1px solid var(--zoho-blue-mid)'}}>
                        {b}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div style={{display:'flex',gap:6,paddingTop:12,borderTop:'1px solid var(--border)'}}>
                  <button className="btn btn-secondary btn-xs" onClick={()=>openEdit(s)}>Edit</button>
                  <button className="btn btn-danger btn-xs" onClick={()=>{if(window.confirm('Deactivate this supplier?'))deleteM.mutate(s._id);}}>Deactivate</button>
                </div>
              </div>
            ))}

            {!data?.suppliers?.length&&(
              <div className="empty-state" style={{gridColumn:'1/-1'}}>
                <div className="empty-icon"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5"/></svg></div>
                <div className="empty-title">No suppliers yet</div>
                <div className="empty-desc">Add your first supplier above</div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}