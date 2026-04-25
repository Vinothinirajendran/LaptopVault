import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationAPI } from '../utils/api';
import toast from 'react-hot-toast';

const SEV = { error:'var(--rose)', warning:'var(--amber)', success:'var(--emerald)', info:'var(--cyan)' };
const SEV_BG = { error:'var(--rose-dim)', warning:'var(--amber-dim)', success:'var(--emerald-dim)', info:'var(--cyan-dim)' };
const TYPE_ICON = { low_stock:'📦', out_of_stock:'🚫', new_sale:'💰', po_received:'✅', system:'⚙️' };

export default function Notifications() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey:['notifications'], queryFn:()=>notificationAPI.getAll().then(r=>r.data), refetchInterval:15000 });
  const readAllM = useMutation({ mutationFn:notificationAPI.readAll, onSuccess:()=>{qc.invalidateQueries(['notifications']);toast.success('All marked as read');} });
  const readOneM = useMutation({ mutationFn:notificationAPI.readOne, onSuccess:()=>qc.invalidateQueries(['notifications']) });
  const checkM = useMutation({ mutationFn:notificationAPI.checkStock, onSuccess:(d)=>{qc.invalidateQueries(['notifications']);toast.success(`Checked: ${d.data.outOfStock} out of stock, ${d.data.lowStock} low stock`);}, onError:e=>toast.error(e.response?.data?.message||'Failed') });

  const grouped = (data?.notifications||[]).reduce((acc,n)=>{
    const date = new Date(n.createdAt).toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'});
    if(!acc[date])acc[date]=[];
    acc[date].push(n);
    return acc;
  },{});

  return (
    <>
      <div className="page-header">
        <div className="page-title-area">
          <div className="page-eyebrow">Alerts</div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">{data?.unreadCount||0} unread alerts</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary btn-sm" onClick={()=>checkM.mutate()} disabled={checkM.isPending}>{checkM.isPending?'Checking…':'Check Stock Now'}</button>
          {data?.unreadCount>0&&<button className="btn btn-ghost btn-sm" onClick={()=>readAllM.mutate()} disabled={readAllM.isPending}>Mark All Read</button>}
        </div>
      </div>

      <div className="page-body">
        {isLoading?<div className="loading-screen" style={{height:300}}><div className="loader-ring"/></div>:(
          Object.keys(grouped).length===0?(
            <div className="empty-state">
              <div className="empty-icon"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg></div>
              <div className="empty-title">All caught up!</div>
              <div className="empty-desc">No unread notifications. Click "Check Stock Now" to scan for alerts.</div>
            </div>
          ):(
            Object.entries(grouped).map(([date,notifs])=>(
              <div key={date} style={{marginBottom:24}}>
                <div style={{fontSize:10,fontFamily:'var(--font-mono)',color:'var(--text-dim)',textTransform:'uppercase',letterSpacing:'.15em',marginBottom:10,paddingLeft:2}}>{date}</div>
                <div style={{background:'var(--bg-elevated)',border:'1px solid var(--border-subtle)',borderRadius:'var(--radius-lg)',overflow:'hidden'}}>
                  {notifs.map((n,i)=>(
                    <div key={n._id} onClick={()=>readOneM.mutate(n._id)} style={{display:'flex',gap:14,padding:'14px 18px',borderBottom:i<notifs.length-1?'1px solid var(--border-subtle)':'none',cursor:'pointer',transition:'background .1s'}} onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,.025)'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <div style={{width:36,height:36,borderRadius:'var(--radius-sm)',background:SEV_BG[n.severity]||'var(--bg-glass)',border:`1px solid ${SEV[n.severity]||'var(--border-subtle)'}22`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,flexShrink:0}}>{TYPE_ICON[n.type]||'🔔'}</div>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:3}}>
                          <span style={{fontSize:13,fontWeight:600,color:'var(--text-primary)'}}>{n.title}</span>
                          <span style={{width:6,height:6,borderRadius:'50%',background:SEV[n.severity]||'var(--text-dim)',flexShrink:0}}/>
                          <span style={{fontSize:9,fontFamily:'var(--font-mono)',color:SEV[n.severity]||'var(--text-dim)',textTransform:'uppercase'}}>{n.severity}</span>
                        </div>
                        <div style={{fontSize:12,color:'var(--text-secondary)',lineHeight:1.5}}>{n.message}</div>
                        <div style={{fontSize:10,fontFamily:'var(--font-mono)',color:'var(--text-dim)',marginTop:4}}>{new Date(n.createdAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</div>
                      </div>
                      <button className="btn-icon" style={{flexShrink:0,padding:6,alignSelf:'center'}} onClick={e=>{e.stopPropagation();readOneM.mutate(n._id);}}>
                        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{width:12,height:12}}><path d="M6 18L18 6M6 6l12 12"/></svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )
        )}
      </div>
    </>
  );
}
