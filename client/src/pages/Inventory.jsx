import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { laptopAPI } from '../utils/api';
import { BrandLogo } from '../utils/Brandlogos';
import toast from 'react-hot-toast';

const SBadge = ({ s }) => {
  const m = { 'Out of Stock':'badge-red', 'Low Stock':'badge-amber', 'In Stock':'badge-green' };
  return <span className={`badge ${m[s]||'badge-gray'}`}>{s}</span>;
};

export function Inventory() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['laptops', page, search, brand, category, status],
    queryFn: () => laptopAPI.getAll({ page, limit:12, search, brand, category, status }).then(r => r.data),
    keepPreviousData: true,
  });

  const del = useMutation({
    mutationFn: id => laptopAPI.delete(id),
    onSuccess: () => { qc.invalidateQueries(['laptops']); qc.invalidateQueries(['laptop-stats']); toast.success('Deleted'); },
    onError: e => toast.error(e.response?.data?.message || 'Failed'),
  });

  return (
    <>
      <div className="page-header">
        <div className="page-title-area">
          <div className="page-eyebrow">Catalog</div>
          <h1 className="page-title">Inventory</h1>
          <p className="page-subtitle">{data?.pagination?.total || 0} products</p>
        </div>
        <div className="page-actions">
          <Link to="/inventory/add" className="btn btn-primary">+ Add Laptop</Link>
        </div>
      </div>

      <div className="page-body">
        <div className="toolbar">
          <form onSubmit={e => { e.preventDefault(); setSearch(searchInput); setPage(1); }} className="search-wrap">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input className="search-input" placeholder="Search laptops…" value={searchInput} onChange={e => setSearchInput(e.target.value)} />
          </form>
          <select className="filter-select" value={brand} onChange={e => { setBrand(e.target.value); setPage(1); }}>
            <option value="">All Brands</option>
            {['Apple','Dell','HP','Lenovo','Asus','Acer','MSI','Samsung','Microsoft','Razer'].map(b => <option key={b}>{b}</option>)}
          </select>
          <select className="filter-select" value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}>
            <option value="">All Categories</option>
            {['Gaming','Business','Ultrabook','Budget','Workstation','Chromebook','2-in-1'].map(c => <option key={c}>{c}</option>)}
          </select>
          <select className="filter-select" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            <option>Active</option><option>Discontinued</option><option>Coming Soon</option>
          </select>
        </div>

        {isLoading ? <div className="loading-screen" style={{height:300}}><div className="loader-ring"/></div> : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Product</th><th>SKU</th><th>Category</th>
                    <th>Specs</th><th>Price</th><th>Stock</th><th>Status</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.laptops || []).map(l => (
                    <tr key={l._id}>
                      <td>
                        <div style={{display:'flex', alignItems:'center', gap:10}}>
                          <BrandLogo brand={l.brand} size={38} />
                          <div>
                            <div className="td-primary">{l.brand} {l.name}</div>
                            <div className="td-mono" style={{color:'var(--text-muted)'}}>{l.model}</div>
                          </div>
                        </div>
                      </td>
                      <td><span className="td-mono" style={{color:'var(--text-muted)'}}>{l.sku}</span></td>
                      <td><span className="badge badge-violet">{l.category}</span></td>
                      <td>
                        <div style={{fontSize:11,color:'var(--text-secondary)'}}>{l.specs?.processor}</div>
                        <div style={{fontSize:10,color:'var(--text-muted)'}}>{l.specs?.ram} · {l.specs?.storage}</div>
                      </td>
                      <td>
                        <div className="td-primary td-mono">₹{Math.round(l.effectivePrice || l.pricing?.sellingPrice).toLocaleString()}</div>
                        {l.pricing?.discount > 0 && <div style={{fontSize:10,color:'var(--green)',fontFamily:'var(--font-mono)'}}>−{l.pricing.discount}%</div>}
                      </td>
                      <td>
                        <div className="td-primary td-mono">{l.inventory?.quantity}</div>
                        <div style={{fontSize:10,color:'var(--text-muted)'}}>min {l.inventory?.minStockLevel}</div>
                      </td>
                      <td><SBadge s={l.stockStatus} /></td>
                      <td>
                        <div style={{display:'flex', gap:5}}>
                          <Link to={`/inventory/edit/${l._id}`} className="btn btn-ghost btn-xs">Edit</Link>
                          <button className="btn btn-danger btn-xs" onClick={() => { if(window.confirm('Delete?')) del.mutate(l._id); }}>Del</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data?.laptops?.length && (
                <div className="empty-state">
                  <div className="empty-icon"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/></svg></div>
                  <div className="empty-title">No laptops found</div>
                  <div className="empty-desc"><Link to="/inventory/add">Add your first laptop</Link></div>
                </div>
              )}
            </div>
            {data?.pagination?.pages > 1 && (
              <div className="pagination">
                <span className="pagination-info">Page {page} of {data.pagination.pages} · {data.pagination.total} total</span>
                <div className="pagination-controls">
                  <button className="page-btn" disabled={page===1} onClick={() => setPage(p => p-1)}>←</button>
                  {Array.from({length: Math.min(data.pagination.pages, 7)}, (_, i) => (
                    <button key={i+1} className={`page-btn ${page===i+1?'active':''}`} onClick={() => setPage(i+1)}>{i+1}</button>
                  ))}
                  <button className="page-btn" disabled={page===data.pagination.pages} onClick={() => setPage(p => p+1)}>→</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

// ─── Add Laptop ──────────────────────────────────────────
export function AddLaptop() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('Gaming');
  const [warranty, setWarranty] = useState('1 Year');
  const [processor, setProcessor] = useState('');
  const [ram, setRam] = useState('');
  const [storage, setStorage] = useState('');
  const [display, setDisplay] = useState('');
  const [gpu, setGpu] = useState('');
  const [battery, setBattery] = useState('');
  const [os, setOs] = useState('Windows 11');
  const [weight, setWeight] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [discount, setDiscount] = useState(0);
  const [quantity, setQuantity] = useState(0);
  const [minStock, setMinStock] = useState(5);
  const [location, setLocation] = useState('Main Showroom');

  const mutation = useMutation({
    mutationFn: laptopAPI.create,
    onSuccess: () => { qc.invalidateQueries(['laptops']); qc.invalidateQueries(['laptop-stats']); toast.success('Laptop added!'); navigate('/inventory'); },
    onError: e => toast.error(e.response?.data?.message || 'Failed'),
  });

  const handleSubmit = e => {
    e.preventDefault();
    mutation.mutate({ name, brand, model, sku, category, warranty, specs:{processor,ram,storage,display,gpu,battery,os,weight}, pricing:{costPrice:Number(costPrice),sellingPrice:Number(sellingPrice),discount:Number(discount)}, inventory:{quantity:Number(quantity),minStockLevel:Number(minStock),location} });
  };

  const brands = ['Apple','Dell','HP','Lenovo','Asus','Acer','MSI','Samsung','Microsoft','Razer','Other'];
  const cats   = ['Gaming','Business','Ultrabook','Budget','Workstation','Chromebook','2-in-1'];
  const FG = ({label, children}) => <div className="form-group"><label className="form-label">{label}</label>{children}</div>;

  return (
    <>
      <div className="page-header">
        <div className="page-title-area">
          <div className="page-eyebrow">Catalog</div>
          <h1 className="page-title">Add New Laptop</h1>
          <p className="page-subtitle">Fill in product details</p>
        </div>
        <div className="page-actions">
          {brand && <BrandLogo brand={brand} size={40} />}
          <Link to="/inventory" className="btn btn-secondary btn-sm">← Back</Link>
        </div>
      </div>
      <div className="page-body">
        <form onSubmit={handleSubmit}>
          <div className="form-section">
            <div className="form-section-title">Basic Information</div>
            <div className="form-grid">
              <FG label="Laptop Name *"><input className="form-input" required value={name} onChange={e=>setName(e.target.value)} placeholder="MacBook Pro 14"/></FG>
              <FG label="Brand *">
                <select className="form-select" required value={brand} onChange={e=>setBrand(e.target.value)}>
                  <option value="">Select brand…</option>
                  {brands.map(b=><option key={b}>{b}</option>)}
                </select>
              </FG>
              <FG label="Model *"><input className="form-input" required value={model} onChange={e=>setModel(e.target.value)} placeholder="A2442"/></FG>
              <FG label="SKU *"><input className="form-input" required value={sku} onChange={e=>setSku(e.target.value.toUpperCase())} placeholder="APL-MBP14-M3"/></FG>
              <FG label="Category">
                <select className="form-select" value={category} onChange={e=>setCategory(e.target.value)}>
                  {cats.map(c=><option key={c}>{c}</option>)}
                </select>
              </FG>
              <FG label="Warranty"><input className="form-input" value={warranty} onChange={e=>setWarranty(e.target.value)} placeholder="1 Year"/></FG>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Specifications</div>
            <div className="form-grid">
              <FG label="Processor *"><input className="form-input" required value={processor} onChange={e=>setProcessor(e.target.value)} placeholder="Apple M3 Pro"/></FG>
              <FG label="RAM *"><input className="form-input" required value={ram} onChange={e=>setRam(e.target.value)} placeholder="18GB"/></FG>
              <FG label="Storage *"><input className="form-input" required value={storage} onChange={e=>setStorage(e.target.value)} placeholder="512GB SSD"/></FG>
              <FG label="Display *"><input className="form-input" required value={display} onChange={e=>setDisplay(e.target.value)} placeholder='14.2" Retina'/></FG>
              <FG label="GPU"><input className="form-input" value={gpu} onChange={e=>setGpu(e.target.value)} placeholder="18-core GPU"/></FG>
              <FG label="Battery"><input className="form-input" value={battery} onChange={e=>setBattery(e.target.value)} placeholder="18 hrs"/></FG>
              <FG label="OS"><input className="form-input" value={os} onChange={e=>setOs(e.target.value)} placeholder="macOS Sonoma"/></FG>
              <FG label="Weight"><input className="form-input" value={weight} onChange={e=>setWeight(e.target.value)} placeholder="1.61 kg"/></FG>
            </div>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:14}}>
            <div className="form-section" style={{marginBottom:0}}>
              <div className="form-section-title">Pricing</div>
              <FG label="Cost Price (₹) *"><input className="form-input" type="number" required min="0" value={costPrice} onChange={e=>setCostPrice(e.target.value)} placeholder="150000"/></FG>
              <div style={{height:10}}/>
              <FG label="Selling Price (₹) *"><input className="form-input" type="number" required min="0" value={sellingPrice} onChange={e=>setSellingPrice(e.target.value)} placeholder="185000"/></FG>
              <div style={{height:10}}/>
              <FG label="Discount (%)"><input className="form-input" type="number" min="0" max="100" value={discount} onChange={e=>setDiscount(e.target.value)}/></FG>
              {costPrice && sellingPrice && (
                <div style={{marginTop:10,padding:'8px 12px',background:'var(--indigo-light)',borderRadius:8,border:'1px solid var(--indigo-border)',fontSize:12,color:'var(--indigo)',fontFamily:'var(--font-mono)'}}>
                  Effective: ₹{Math.round(sellingPrice*(1-discount/100)).toLocaleString()}
                </div>
              )}
            </div>
            <div className="form-section" style={{marginBottom:0}}>
              <div className="form-section-title">Inventory</div>
              <FG label="Quantity *"><input className="form-input" type="number" required min="0" value={quantity} onChange={e=>setQuantity(e.target.value)}/></FG>
              <div style={{height:10}}/>
              <FG label="Min Stock Alert"><input className="form-input" type="number" min="0" value={minStock} onChange={e=>setMinStock(e.target.value)}/></FG>
              <div style={{height:10}}/>
              <FG label="Location"><input className="form-input" value={location} onChange={e=>setLocation(e.target.value)}/></FG>
            </div>
          </div>
          <div style={{display:'flex',gap:10}}>
            <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>{mutation.isPending?'Adding…':'+ Add Laptop'}</button>
            <Link to="/inventory" className="btn btn-secondary">Cancel</Link>
          </div>
        </form>
      </div>
    </>
  );
}

// ─── Edit Laptop ─────────────────────────────────────────
export function EditLaptop() {
  const {id} = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const {data, isLoading} = useQuery({queryKey:['laptop',id], queryFn:()=>laptopAPI.getById(id).then(r=>r.data.laptop)});

  const [name,setName]=useState(''); const [brand,setBrand]=useState(''); const [model,setModel]=useState('');
  const [sku,setSku]=useState(''); const [category,setCategory]=useState(''); const [warranty,setWarranty]=useState('');
  const [statusVal,setStatusVal]=useState('Active');
  const [processor,setProcessor]=useState(''); const [ram,setRam]=useState(''); const [storage,setStorage]=useState('');
  const [display,setDisplay]=useState(''); const [gpu,setGpu]=useState(''); const [os,setOs]=useState('');
  const [costPrice,setCostPrice]=useState(''); const [sellingPrice,setSellingPrice]=useState(''); const [discount,setDiscount]=useState(0);
  const [quantity,setQuantity]=useState(0); const [minStock,setMinStock]=useState(5); const [location,setLocation]=useState('');
  const [loaded,setLoaded]=useState(false);

  useEffect(()=>{
    if(data&&!loaded){
      setName(data.name||''); setBrand(data.brand||''); setModel(data.model||''); setSku(data.sku||'');
      setCategory(data.category||''); setWarranty(data.warranty||''); setStatusVal(data.status||'Active');
      setProcessor(data.specs?.processor||''); setRam(data.specs?.ram||''); setStorage(data.specs?.storage||'');
      setDisplay(data.specs?.display||''); setGpu(data.specs?.gpu||''); setOs(data.specs?.os||'');
      setCostPrice(data.pricing?.costPrice||''); setSellingPrice(data.pricing?.sellingPrice||''); setDiscount(data.pricing?.discount||0);
      setQuantity(data.inventory?.quantity||0); setMinStock(data.inventory?.minStockLevel||5); setLocation(data.inventory?.location||'');
      setLoaded(true);
    }
  },[data,loaded]);

  const mutation = useMutation({
    mutationFn: d=>laptopAPI.update(id,d),
    onSuccess:()=>{qc.invalidateQueries(['laptops']);toast.success('Updated!');navigate('/inventory');},
    onError:e=>toast.error(e.response?.data?.message||'Failed'),
  });

  const handleSubmit = e=>{
    e.preventDefault();
    mutation.mutate({name,brand,model,sku,category,warranty,status:statusVal,specs:{processor,ram,storage,display,gpu,os},pricing:{costPrice:Number(costPrice),sellingPrice:Number(sellingPrice),discount:Number(discount)},inventory:{quantity:Number(quantity),minStockLevel:Number(minStock),location}});
  };

  if(isLoading||!loaded) return <div className="loading-screen"><div className="loader-ring"/></div>;

  const brands=['Apple','Dell','HP','Lenovo','Asus','Acer','MSI','Samsung','Microsoft','Razer','Other'];
  const cats=['Gaming','Business','Ultrabook','Budget','Workstation','Chromebook','2-in-1'];
  const FG=({label,children})=><div className="form-group"><label className="form-label">{label}</label>{children}</div>;

  return (
    <>
      <div className="page-header">
        <div className="page-title-area">
          <div className="page-eyebrow">Catalog</div>
          <h1 className="page-title">Edit Laptop</h1>
          <p className="page-subtitle">{brand} {name}</p>
        </div>
        <div className="page-actions">
          <BrandLogo brand={brand} size={40} />
          <Link to="/inventory" className="btn btn-secondary btn-sm">← Back</Link>
        </div>
      </div>
      <div className="page-body">
        <form onSubmit={handleSubmit}>
          <div className="form-section">
            <div className="form-section-title">Basic Information</div>
            <div className="form-grid">
              <FG label="Name"><input className="form-input" value={name} onChange={e=>setName(e.target.value)}/></FG>
              <FG label="Brand"><select className="form-select" value={brand} onChange={e=>setBrand(e.target.value)}>{brands.map(b=><option key={b}>{b}</option>)}</select></FG>
              <FG label="Model"><input className="form-input" value={model} onChange={e=>setModel(e.target.value)}/></FG>
              <FG label="SKU"><input className="form-input" value={sku} onChange={e=>setSku(e.target.value.toUpperCase())}/></FG>
              <FG label="Category"><select className="form-select" value={category} onChange={e=>setCategory(e.target.value)}>{cats.map(c=><option key={c}>{c}</option>)}</select></FG>
              <FG label="Status"><select className="form-select" value={statusVal} onChange={e=>setStatusVal(e.target.value)}><option>Active</option><option>Discontinued</option><option>Coming Soon</option></select></FG>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Specifications</div>
            <div className="form-grid">
              <FG label="Processor"><input className="form-input" value={processor} onChange={e=>setProcessor(e.target.value)}/></FG>
              <FG label="RAM"><input className="form-input" value={ram} onChange={e=>setRam(e.target.value)}/></FG>
              <FG label="Storage"><input className="form-input" value={storage} onChange={e=>setStorage(e.target.value)}/></FG>
              <FG label="Display"><input className="form-input" value={display} onChange={e=>setDisplay(e.target.value)}/></FG>
              <FG label="GPU"><input className="form-input" value={gpu} onChange={e=>setGpu(e.target.value)}/></FG>
              <FG label="OS"><input className="form-input" value={os} onChange={e=>setOs(e.target.value)}/></FG>
            </div>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:14}}>
            <div className="form-section" style={{marginBottom:0}}>
              <div className="form-section-title">Pricing</div>
              <FG label="Cost Price (₹)"><input className="form-input" type="number" value={costPrice} onChange={e=>setCostPrice(e.target.value)}/></FG>
              <div style={{height:10}}/>
              <FG label="Selling Price (₹)"><input className="form-input" type="number" value={sellingPrice} onChange={e=>setSellingPrice(e.target.value)}/></FG>
              <div style={{height:10}}/>
              <FG label="Discount (%)"><input className="form-input" type="number" min="0" max="100" value={discount} onChange={e=>setDiscount(e.target.value)}/></FG>
            </div>
            <div className="form-section" style={{marginBottom:0}}>
              <div className="form-section-title">Inventory</div>
              <FG label="Quantity"><input className="form-input" type="number" min="0" value={quantity} onChange={e=>setQuantity(e.target.value)}/></FG>
              <div style={{height:10}}/>
              <FG label="Min Stock"><input className="form-input" type="number" min="0" value={minStock} onChange={e=>setMinStock(e.target.value)}/></FG>
              <div style={{height:10}}/>
              <FG label="Location"><input className="form-input" value={location} onChange={e=>setLocation(e.target.value)}/></FG>
            </div>
          </div>
          <div style={{display:'flex',gap:10}}>
            <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>{mutation.isPending?'Saving…':'Save Changes'}</button>
            <Link to="/inventory" className="btn btn-secondary">Cancel</Link>
          </div>
        </form>
      </div>
    </>
  );
}

export default Inventory;