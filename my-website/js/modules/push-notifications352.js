/* CineFlex Build 352.0 — Web Push subscription manager */
(() => {
  'use strict';
  const VAPID_PUBLIC_KEY = 'BNtAkpiiEkz5Lguz42umiiFYU-onfnWIQ30fDKfGD4ofbe06zi-ML0vOtZF78u80kZi43KLpxSN8LK8THZEr-pU';
  const DEVICE_KEY = 'cineflex_push_device_id_v352';
  const $ = (id) => document.getElementById(id);
  let registration = null;
  let messaging = null;

  function deviceId() {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = (crypto.randomUUID ? crypto.randomUUID() : 'cf-' + Date.now() + '-' + Math.random().toString(36).slice(2));
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  }
  function notice(message, error = false) {
    const status = $('cf352PushStatus');
    if (status) {
      status.textContent = message;
      status.style.color = error ? '#ff8585' : '#a7f3d0';
    }
  }
  function ensureUI() {
    if ($('cf352PushPanel')) return;
    const panel = document.createElement('section');
    panel.id = 'cf352PushPanel';
    panel.innerHTML = `
      <button type="button" id="cf352PushToggle" aria-expanded="false">🔔 Movie Alerts</button>
      <div id="cf352PushBody" hidden>
        <strong>New Movie Notifications</strong>
        <p>Makakatanggap ka ng alert kapag may bagong movie o series sa CineFlex.</p>
        <button type="button" id="cf352Enable">Enable notifications</button>
        <button type="button" id="cf352Disable">Turn off on this device</button>
        <small id="cf352PushStatus" role="status">Checking notification support…</small>
      </div>`;
    document.body.appendChild(panel);
    const style = document.createElement('style');
    style.textContent = `
      #cf352PushPanel{position:fixed;right:16px;bottom:82px;z-index:9998;font:500 13px Inter,Arial,sans-serif;color:#fff}
      #cf352PushToggle{border:1px solid #5a3035;background:linear-gradient(135deg,#e50914,#8f0710);color:#fff;border-radius:999px;padding:11px 16px;font-weight:800;box-shadow:0 8px 28px #0008;cursor:pointer}
      #cf352PushBody{width:min(310px,calc(100vw - 32px));margin-top:10px;padding:17px;border:1px solid #ffffff24;border-radius:16px;background:#151519;box-shadow:0 18px 50px #000b}
      #cf352PushBody p{color:#c4c4cc;line-height:1.5;margin:8px 0 13px}
      #cf352PushBody button{display:block;width:100%;margin:7px 0;padding:10px;border-radius:9px;border:1px solid #ffffff22;background:#29292f;color:#fff;font-weight:700;cursor:pointer}
      #cf352PushBody #cf352Enable{background:#e50914;border-color:#e50914}
      #cf352PushStatus{display:block;margin-top:10px;color:#aaa;line-height:1.4}
      @media(min-width:900px){#cf352PushPanel{bottom:24px}}
    `;
    document.head.appendChild(style);
    $('cf352PushToggle').onclick = () => {
      const body = $('cf352PushBody');
      body.hidden = !body.hidden;
      $('cf352PushToggle').setAttribute('aria-expanded', String(!body.hidden));
    };
    $('cf352Enable').onclick = enable;
    $('cf352Disable').onclick = disable;
  }
  async function ready() {
    if (!('serviceWorker' in navigator) || !('Notification' in window)) throw new Error('Hindi supported ang browser notifications sa device/browser na ito.');
    if (!window.auth || !window.db || !window.firebase?.messaging) throw new Error('Hindi pa handa ang Firebase Messaging. I-refresh ang page.');
    const supported = await firebase.messaging.isSupported();
    if (!supported) throw new Error('Hindi supported ng browser na ito ang Firebase Web Push.');
    registration = await navigator.serviceWorker.ready;
    messaging = firebase.messaging();
    return registration;
  }
  async function enable() {
    try {
      if (!auth.currentUser) throw new Error('Mag-login muna bago mag-enable ng movie alerts.');
      await ready();
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Hindi pinayagan ang notifications sa browser settings.');
      const token = await messaging.getToken({ vapidKey: VAPID_PUBLIC_KEY, serviceWorkerRegistration: registration });
      if (!token) throw new Error('Walang FCM token na naibalik. Subukang muli.');
      const ref = db.collection('users').doc(auth.currentUser.uid).collection('notificationDevices').doc(deviceId());
      await ref.set({
        token,
        enabled: true,
        platform: /Android/i.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iOS' : 'Web',
        userAgent: navigator.userAgent.slice(0, 300),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        build: '352.0'
      }, { merge: true });
      notice('Naka-enable ang movie alerts sa device na ito.');
    } catch (error) {
      console.error('CineFlex push enable failed:', error);
      notice(error.message || 'Hindi na-enable ang notifications.', true);
    }
  }
  async function disable() {
    try {
      if (auth.currentUser && window.db) {
        await db.collection('users').doc(auth.currentUser.uid).collection('notificationDevices').doc(deviceId()).delete().catch(() => {});
      }
      if (messaging || (window.firebase && firebase.messaging)) {
        messaging = messaging || firebase.messaging();
        await messaging.deleteToken().catch(() => {});
      }
      notice('Naka-off ang notifications sa device na ito.');
    } catch (error) {
      notice(error.message || 'Hindi na-off ang notifications.', true);
    }
  }
  async function init() {
    ensureUI();
    try {
      await ready();
      if (Notification.permission === 'granted') notice('May browser permission na. I-enable para i-link ang device.');
      else if (Notification.permission === 'denied') notice('Blocked ang notifications. I-enable muna sa browser site settings.', true);
      else notice('I-enable ang alerts para makatanggap ng bagong movie updates.');
    } catch (error) { notice(error.message, true); }
  }
  window.CineFlexPush352 = { enable, disable, init };
  window.addEventListener('cineflex-auth-state', () => {
    if (auth?.currentUser) init();
    else if ($('cf352PushPanel')) $('cf352PushPanel').remove();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();