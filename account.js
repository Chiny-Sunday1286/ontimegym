/* account.js — member signup / sign-in / profile / sign-out.
   Talks to Pages Functions under /api/auth/*. */

const $ = (sel) => document.querySelector(sel);
const panels = { auth: $('#auth-panels'), account: $('#account-panel') };
const msg = { auth: $('#auth-msg'), acct: $('#acct-msg') };

const api = async (path, { method = 'GET', body } = {}) => {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* non-JSON error page */ }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
};

const say = (el, text, kind = '') => {
  el.textContent = text;
  el.dataset.kind = kind;
};

/* ---------- rendering ---------- */

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

const trialDaysLeft = (createdISO) => {
  const end = new Date(createdISO).getTime() + 7 * 86400_000;
  return Math.max(0, Math.ceil((end - Date.now()) / 86400_000));
};

function showSignedOut() {
  panels.auth.hidden = false;
  panels.account.hidden = true;
}

function showAccount(user) {
  panels.auth.hidden = true;
  panels.account.hidden = false;

  $('#acct-name').textContent = user.display_name || 'Member';
  $('#acct-email').textContent = user.email;
  $('#acct-tier').textContent = user.tier;
  $('#acct-tier').dataset.tier = user.tier;
  $('#acct-days').textContent = user.tier === 'trial' ? trialDaysLeft(user.created_at) : '∞';
  $('#acct-since').textContent = fmtDate(user.created_at);
  $('#acct-login').textContent = user.last_login ? fmtDate(user.last_login) : '—';
  $('#form-profile input[name="display_name"]').value = user.display_name || '';
}

/* ---------- tabs ---------- */

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => {
      t.classList.toggle('active', t === tab);
      t.setAttribute('aria-selected', String(t === tab));
    });
    const which = tab.dataset.tab;
    $('#form-signin').hidden = which !== 'signin';
    $('#form-signup').hidden = which !== 'signup';
    say(msg.auth, '');
  });
});

/* ---------- forms ---------- */

const busy = (form, on) => {
  form.querySelectorAll('button, input').forEach((el) => (el.disabled = on));
};

$('#form-signin').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  busy(form, true);
  say(msg.auth, 'Signing in…');
  try {
    const { user } = await api('/api/auth/login', {
      method: 'POST',
      body: {
        email: form.email.value.trim(),
        password: form.password.value,
      },
    });
    showAccount(user);
  } catch (err) {
    say(msg.auth, err.message, 'error');
  } finally {
    busy(form, false);
  }
});

$('#form-signup').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  busy(form, true);
  say(msg.auth, 'Creating your account…');
  try {
    const { user } = await api('/api/auth/signup', {
      method: 'POST',
      body: {
        email: form.email.value.trim(),
        password: form.password.value,
        display_name: form.display_name.value.trim(),
      },
    });
    showAccount(user);
  } catch (err) {
    say(msg.auth, err.message, 'error');
  } finally {
    busy(form, false);
  }
});

$('#form-profile').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  busy(form, true);
  try {
    const { user } = await api('/api/auth/me', {
      method: 'PATCH',
      body: { display_name: form.display_name.value.trim() },
    });
    showAccount(user);
    say(msg.acct, 'Saved.', 'ok');
  } catch (err) {
    say(msg.acct, err.message, 'error');
  } finally {
    busy(form, false);
  }
});

$('#btn-logout').addEventListener('click', async () => {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } finally {
    showSignedOut();
    say(msg.auth, 'Signed out.');
  }
});

/* ---------- boot ---------- */

(async () => {
  // deep-link straight to the signup tab: account.html#signup
  if (location.hash === '#signup') {
    document.querySelector('.tab[data-tab="signup"]')?.click();
  }
  try {
    const { user } = await api('/api/auth/me');
    showAccount(user);
  } catch {
    showSignedOut();
  }
})();
