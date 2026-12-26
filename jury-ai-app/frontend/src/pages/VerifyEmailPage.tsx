import { api } from '../services/api';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

export default function VerifyEmailPage() {
  const [token] = useState(() => window.location.hash.slice(1));
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const validLink = /^[a-f0-9]{64}$/.test(token);

  const verifyEmail = async () => {
    setBusy(true);
    try {
      await api.post('/auth/verify-email', { token });
      window.history.replaceState(null, '', window.location.pathname);
      setVerified(true);
      setStatus('Your email is verified. You can now sign in.');
    } catch (error) {
      setStatus(axios.isAxiosError(error)
        ? error.response?.data?.message || 'Verification is temporarily unavailable.'
        : 'Verification is temporarily unavailable.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page"><section className="auth-card verify-card"><div className="auth-header">
      <h1>Verify your email</h1></div>
      {!validLink && <p>Open the verification link from your email.</p>}
      {status && <p role="status">{status}</p>}
      {validLink && !verified && (
        <button className="btn btn-primary me-3" type="button" disabled={busy} onClick={verifyEmail}>
          {busy ? 'Verifying…' : 'Verify email'}
        </button>
      )}
      <Link to="/login">Return to sign in</Link>
    </section></main>
  );
}
