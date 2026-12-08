import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { user, token, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('patient');

  // TEMPORARY demo login: no password check until the backend is built
  function handleSubmit(e) {
    e.preventDefault();
    login({ name: email.split('@')[0], email, role }, 'demo-token');
    navigate(role === 'doctor' ? '/doctor' : '/book');
  }

  if (token) {
    return <p>You are logged in as <strong>{user.name}</strong>. Use the menu above.</p>;
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h1>Login</h1>
      <p className="notice">Demo login: any email and password will work for now.</p>

      <label>
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>

      <label>
        Password
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </label>

      <label>
        Role (demo only)
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="patient">patient</option>
          <option value="doctor">doctor</option>
        </select>
      </label>

      <button type="submit">Login</button>
    </form>
  );
}
