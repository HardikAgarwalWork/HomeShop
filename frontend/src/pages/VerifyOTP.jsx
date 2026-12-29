import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import '../styles/auth.css';

const RESEND_COOLDOWN_SECONDS = 30;

const VerifyOTP = () => {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useContext(AuthContext);

  // Email passed from Register.jsx
  const email = location.state?.email;

  useEffect(() => {
    if (!email) {
      navigate('/register');
    }
  }, [email, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!email) {
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback({ type: '', text: '' });

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          otp: otp.trim(),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        alert('Email verified successfully!');
        login(data);
        navigate('/');
      } else {
        setFeedback({ type: 'error', text: data.message || 'Invalid OTP' });
      }
    } catch (error) {
      console.error(error);
      setFeedback({ type: 'error', text: 'Something went wrong.' });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || resending || loading) return;

    setResending(true);
    setFeedback({ type: '', text: '' });

    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (res.ok) {
        setOtp('');
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setFeedback({
          type: 'success',
          text: data.message || 'A new OTP has been sent to your email.',
        });
      } else {
        setFeedback({
          type: 'error',
          text: data.message || 'Could not resend OTP.',
        });
      }
    } catch (error) {
      console.error(error);
      setFeedback({ type: 'error', text: 'Something went wrong.' });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleSubmit} className="auth-form">
        <h2>Verify OTP</h2>

        <p style={{ marginBottom: '4px', textAlign: 'center' }}>
          OTP sent to
          <br />
          <strong>{email}</strong>
        </p>

        {feedback.text ? (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              fontSize: '0.9rem',
              textAlign: 'center',
              backgroundColor: feedback.type === 'success' ? '#dcfce7' : '#fee2e2',
              color: feedback.type === 'success' ? '#15803d' : '#dc2626',
              border: `1px solid ${feedback.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
            }}
          >
            {feedback.text}
          </div>
        ) : null}

        <input
          type="text"
          placeholder="Enter 6-digit OTP"
          value={otp}
          maxLength={6}
          onChange={(e) => setOtp(e.target.value)}
          required
        />

        <button type="submit" className="btn" disabled={loading || resending}>
          {loading ? 'Verifying...' : 'Verify OTP'}
        </button>

        <button
          type="button"
          onClick={handleResendOtp}
          disabled={cooldown > 0 || resending || loading}
          style={{
            background: 'transparent',
            border: 'none',
            padding: '6px 0',
            color: cooldown > 0 || resending ? '#94a3b8' : '#ea580c',
            fontWeight: 600,
            fontSize: '0.95rem',
            cursor: cooldown > 0 || resending || loading ? 'not-allowed' : 'pointer',
          }}
        >
          {resending
            ? 'Sending new OTP...'
            : cooldown > 0
              ? `Resend OTP in ${cooldown}s`
              : 'Resend OTP'}
        </button>

        <p>
          Wrong email? <Link to="/register">Register Again</Link>
        </p>
      </form>
    </div>
  );
};

export default VerifyOTP;
