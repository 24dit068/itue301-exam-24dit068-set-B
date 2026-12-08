import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

const LoginPage = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      if (isRegister) {
        const res = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, phone }),
        });
        const data = await res.json();
        if (!res.ok) setError(data.message || 'Registration failed');
        else {
          setMessage('Registered successfully! You can now log in.');
          setIsRegister(false);
          setPassword('');
        }
      } else {
        const res = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) setError(data.message || 'Login failed');
        else {
          if (!data.user || !data.token) {
            setError(data.message || 'Login response was incomplete.');
            return;
          }
          login({ user: data.user, token: data.token });
          navigate(data.user.role === 'doctor' ? '/doctor' : '/my-appointments');
        }
      }
    } catch {
      setError('Unable to connect to the server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-shell">
      <section className="login-story" aria-label="MediSlot clinic services">
        <p className="login-eyebrow"><span /> YOUR HEALTH, ON YOUR TIME</p>
        <h1>Better care.<br /><span>Less waiting.</span></h1>
        <p className="login-description">
          Find trusted doctors, choose a time that works, and keep every visit in one simple place.
        </p>
        <div className="login-highlights">
          <div><strong>01</strong><span>Choose your specialist</span></div>
          <div><strong>02</strong><span>Book a convenient slot</span></div>
          <div><strong>03</strong><span>Stay on top of your care</span></div>
        </div>
        <div className="login-orbit" aria-hidden="true"><span>+</span><i /><b /></div>
        <p className="login-footnote">A calmer way to manage your clinic visits.</p>
      </section>
      <div className="login-card-wrap">
        <form className="card form-card" onSubmit={handleSubmit}>
          <span className="login-form-label">{isRegister ? 'CREATE YOUR ACCOUNT' : 'PATIENT & DOCTOR ACCESS'}</span>
          <h2>{isRegister ? 'Patient Registration' : 'Welcome back'}</h2>
          <p className="login-form-hint">{isRegister ? 'Get started with your MediSlot account.' : 'Sign in to continue to your care dashboard.'}</p>
          {isRegister && (
            <>
              <label>Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required />
              <label>Phone (10 digits)</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </>
          )}
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p className="error">{error}</p>}
          {message && <p className="success">{message}</p>}
          <button type="submit" disabled={submitting} style={{ marginTop: 16 }}>
            {submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in to MediSlot'}
          </button>
          <button type="button" className="toggle-link" onClick={() => { setIsRegister(!isRegister); setError(''); setMessage(''); }}>
            {isRegister ? 'Already have an account? Sign in' : 'New to MediSlot? Create an account'}
          </button>
          <p className="login-security"><span>✓</span> Your account details stay protected</p>
        </form>
      </div>
    </main>
  );
};

export default LoginPage;

