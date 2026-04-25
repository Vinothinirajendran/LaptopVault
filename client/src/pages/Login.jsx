import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('staff');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, role });
      }
      toast.success(mode === 'login' ? 'Welcome back!' : 'Account created!');
      window.location.href = '/';
    } catch (err) {
      toast.error(err.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setMode(m => m === 'login' ? 'register' : 'login');
    setName(''); setEmail(''); setPassword(''); setRole('staff');
  };

  return (
    <div className="login-page">
      <div className="login-split">

        <div className="login-left">
          <div className="login-left-grid" />
          <div className="login-brand">
            <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:48 }}>
              <div style={{ width:42, height:42, borderRadius:12, background:'linear-gradient(135deg,rgba(99,179,237,.2),rgba(183,148,244,.15))', border:'1px solid rgba(255,255,255,.1)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>💻</div>
              <span style={{ fontSize:22, fontWeight:700, letterSpacing:'-.5px' }}>Laptop<span style={{ color:'var(--cyan)' }}>Vault</span></span>
            </div>
            <h1 className="login-headline">Inventory that<br /><em>thinks ahead</em></h1>
            <p className="login-tagline">A smart command center for your laptop showroom — track stock, close sales, and read your numbers in real time.</p>
            <div className="login-features">
              {['Real-time stock levels & low-stock alerts','Customer CRM with loyalty points','Supplier & purchase order management','Coupon & discount engine','CSV export for all reports','Role-based access for your team'].map(f => (
                <div key={f} className="login-feature">{f}</div>
              ))}
            </div>
          </div>
        </div>

        <div className="login-right">
          <div className="login-form-card">
            <h2 className="login-form-title">{mode === 'login' ? 'Sign in' : 'Create account'}</h2>
            <p className="login-form-sub">{mode === 'login' ? 'Access your showroom dashboard' : 'Join your showroom team'}</p>

            <form onSubmit={handleSubmit}>
              {mode === 'register' && (
                <div className="form-group" style={{ marginBottom:12 }}>
                  <label className="form-label">Full Name</label>
                  <input className="form-input" type="text" placeholder="Alex Johnson" value={name} onChange={e => setName(e.target.value)} required />
                </div>
              )}

              <div className="form-group" style={{ marginBottom:12 }}>
                <label className="form-label">Email</label>
                <input className="form-input" type="email" placeholder="you@showroom.com" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>

              <div className="form-group" style={{ marginBottom: mode === 'register' ? 12 : 20 }}>
                <label className="form-label">Password</label>
                <input className="form-input" type="password" placeholder="min 6 characters" value={password} onChange={e => setPassword(e.target.value)} required />
              </div>

              {mode === 'register' && (
                <div className="form-group" style={{ marginBottom:20 }}>
                  <label className="form-label">Role</label>
                  <select className="form-select" value={role} onChange={e => setRole(e.target.value)}>
                    <option value="staff">Staff</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              )}

              <button type="submit" className="btn btn-primary w-full" style={{ justifyContent:'center', padding:'11px 18px', fontSize:14 }} disabled={loading}>
                {loading ? 'Authenticating...' : mode === 'login' ? 'Sign in' : 'Create account'}
              </button>
            </form>

            <div className="login-divider"><span>or</span></div>
            <div className="login-toggle">
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button onClick={switchMode}>{mode === 'login' ? 'Register' : 'Sign in'}</button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}