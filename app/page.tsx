'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { normalizeSessionCode, SESSION_CODE_PATTERN } from '@/lib/session-code';

export default function Home() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [transitionCode, setTransitionCode] = useState('');

  useEffect(() => {
    function clearTransitionOnReturn(event: PageTransitionEvent) {
      if (event.persisted) setTransitionCode('');
    }

    window.addEventListener('pageshow', clearTransitionOnReturn);
    return () => window.removeEventListener('pageshow', clearTransitionOnReturn);
  }, []);

  function openMenu(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeSessionCode(code);
    if (!SESSION_CODE_PATTERN.test(normalized)) {
      setError('Enter your 6-character code or an animal-bird code, like PANDA-OWL.');
      return;
    }

    setError('');
    setTransitionCode(normalized);
    window.requestAnimationFrame(() => {
      window.location.assign(`/s/${encodeURIComponent(normalized)}`);
    });
  }

  return (
    <main className="center">
      <section className="hero glass">
        <div className="bean">☕</div>
        <p className="eyebrow">A LITTLE DAILY RITUAL</p>
        <h1>Coffee Dude</h1>
        <p className="muted">Good mornings start with your order.</p>
        <form onSubmit={openMenu}>
          <label htmlFor="code">Have a session code?</label>
          <input
            id="code"
            autoCapitalize="characters"
            autoComplete="off"
            value={code}
            onChange={event => setCode(event.target.value.toUpperCase())}
            maxLength={24}
            placeholder="e.g. PANDA-OWL"
            aria-describedby={error ? 'code-error' : 'code-help'}
            required
          />
          {error ? <p className="error" id="code-error" role="alert">{error}</p> : <p className="codeHelp" id="code-help">Type the code shared by your coffee admin.</p>}
          <button className="primary" disabled={!!transitionCode}>Open your menu <span>→</span></button>
        </form>
        <Link className="adminLink" href="/admin">Admin sign in</Link>
      </section>
      {transitionCode && (
        <div className="codeTransition" role="status" aria-label={`Opening menu with code ${transitionCode}`}>
          <span className="codeTrail codeTrailOne" aria-hidden="true">{transitionCode}</span>
          <span className="codeTrail codeTrailTwo" aria-hidden="true">{transitionCode}</span>
          <span
            className="transitionCode"
            style={{ fontSize: `clamp(16px, ${Math.min(11, 120 / transitionCode.length)}vw, 84px)` }}
          >
            {transitionCode}
          </span>
          <span className="codeTrail codeTrailThree" aria-hidden="true">{transitionCode}</span>
          <span className="transitionCaption">Your menu is on its way</span>
        </div>
      )}
    </main>
  );
}
