import { useEffect, useState } from 'react';
import mark from './logo-mark.svg';
import './login.css';

// Demo sign-in: no request leaves the browser. The session is one local flag,
// to be replaced by the Microsoft sign-in redirect when the tenant is connected.
const KEY = 'talent-radar-session';
const CHANGED = 'talent-radar-session-changed';

export const signedIn = () => localStorage.getItem(KEY) === 'microsoft';
export function signIn() {
  localStorage.setItem(KEY, 'microsoft');
  window.dispatchEvent(new Event(CHANGED));
}
export function signOut() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(CHANGED));
}

const copy = {
  vi: {
    title: 'Đăng nhập',
    hint: 'Dùng tài khoản Microsoft công ty.',
    action: 'Đăng nhập bằng Microsoft',
    busy: 'Đang đăng nhập…',
  },
  en: {
    title: 'Sign in',
    hint: 'Use your company Microsoft account.',
    action: 'Sign in with Microsoft',
    busy: 'Signing in…',
  },
};

const current = () =>
  (new URLSearchParams(location.search).get('lang') || localStorage.getItem('seta-language')) === 'en'
    ? 'en'
    : 'vi';

export function Login({ onDone = signIn, delay = 900 }) {
  const [lang, setLang] = useState(current);
  const [busy, setBusy] = useState(false);
  const text = copy[lang];
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(onDone, delay);
    return () => clearTimeout(timer);
  }, [busy, onDone, delay]);
  const change = (value) => {
    localStorage.setItem('seta-language', value);
    const url = new URL(location.href);
    url.searchParams.set('lang', value);
    history.replaceState({}, '', url.pathname + url.search);
    setLang(value);
  };
  return (
    <main className="signin">
      <fieldset className="signinLanguages" aria-label="Language / Ngôn ngữ">
        {['vi', 'en'].map((id) => (
          <button type="button" key={id} lang={id} aria-pressed={lang === id} onClick={() => change(id)}>
            {id === 'vi' ? 'VIE' : 'ENG'}
          </button>
        ))}
      </fieldset>
      <section className="signinCard" aria-labelledby="signin-title">
        <div className="signinBrand">
          <span className="signinMark">
            <img src={mark} alt="" width="30" height="30" />
          </span>
          <span>
            Talent <b>Radar</b>
          </span>
        </div>
        <p className="signinEyebrow">Talent Radar</p>
        <h1 id="signin-title">{text.title}</h1>
        <p className="signinHint">{text.hint}</p>
        <button type="button" className="signinButton" disabled={busy} onClick={() => setBusy(true)}>
          {busy ? (
            <span className="signinSpinner" aria-hidden="true" />
          ) : (
            <span className="signinMicrosoft" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          )}
          <span aria-live="polite">{busy ? text.busy : text.action}</span>
        </button>
      </section>
      <p className="signinFoot">© 2026 Talent Radar</p>
    </main>
  );
}

// Shows the sign-in screen until there is a session, then the app. Signing out
// from anywhere in the app comes back here.
export function Gate({ children }) {
  const [inside, setInside] = useState(signedIn);
  useEffect(() => {
    const sync = () => {
      const now = signedIn();
      const lang = current();
      if (now && location.pathname === '/login') history.replaceState({}, '', '/?lang=' + lang);
      if (!now) history.replaceState({}, '', '/login?lang=' + lang);
      setInside(now);
    };
    window.addEventListener(CHANGED, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGED, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return inside ? children : <Login />;
}
