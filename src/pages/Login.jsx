import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Package, Eye, EyeOff } from 'lucide-react';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (email === 'admin.graystone@gmail.com' && password === 'Sujith@2') {
      onLogin({ email, role: 'admin', name: 'System Admin' });
      navigate('/admin-dashboard');
    } else if (email === 'user@graystone.com' && password === 'user') {
      onLogin({ email, role: 'user', name: 'Demo User' });
      navigate('/user-dashboard');
    } else {
      let users = [];
      try {
        users = JSON.parse(localStorage.getItem('graystone_users') || '[]');
      } catch (e) {
        console.error(e);
      }
      const user = users.find(u => u.email === email && u.password === password);

      if (user) {
        onLogin({ email: user.email, role: user.role, name: user.name });
        navigate(user.role === 'admin' ? '/admin-dashboard' : '/user-dashboard');
      } else {
        setError('Invalid credentials');
      }
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      <div className="card w-full transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl" style={{ maxWidth: '420px', padding: '2.5rem' }}>
        <div className="mb-8 text-center flex flex-col items-center">
          <div className="flex items-center justify-center rounded-md mb-4" style={{ background: 'var(--accent-primary)', width: '48px', height: '48px' }}>
            <Package size={28} color="#fff" />
          </div>
          <h1 className="text-2xl mb-2">Welcome back</h1>
          <p className="text-secondary text-sm">Log in to your Graystone account to continue.</p>
        </div>

        {error && (
          <div className="badge badge-critical w-full mb-6 flex justify-center" style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email address</label>
            <input
              type="email"
              className="form-input"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <div className="flex justify-between items-center w-full">
              <label className="form-label">Password</label>
              <span className="text-xs font-medium cursor-pointer" style={{ color: 'var(--accent-primary)' }}>Forgot password?</span>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingRight: '2.5rem' }}
              />
              <button
                type="button"
                className="btn-ghost"
                style={{ position: 'absolute', right: '0.25rem', top: '50%', transform: 'translateY(-50%)', padding: '0.25rem', border: 'none' }}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full mt-4" style={{ padding: '0.75rem' }}>
            Sign In
          </button>

          <div className="flex gap-4 mt-6 pt-6 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <button
              type="button"
              onClick={() => { setEmail('admin.graystone@gmain.com'); setPassword('Sujith@2'); }}
              className="btn btn-secondary flex-1 text-xs"
            >
              Fill Admin Demo
            </button>
            <button
              type="button"
              onClick={() => { setEmail('user@graystone.com'); setPassword('user'); }}
              className="btn btn-secondary flex-1 text-xs"
            >
              Fill User Demo
            </button>
          </div>
        </form>

        <p className="text-center text-sm text-secondary mt-8">
          Don't have an account? <Link to="/register" className="font-medium" style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>Sign up</Link>
        </p>
      </div>
    </div>
  );
}
