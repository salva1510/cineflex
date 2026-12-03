/* CineFlex Build 333.0 — Continue Watching manager.
 * Filters the existing cloud shelf and safely removes entries from continueWatching only.
 * Watch history and playback records are never deleted.
 */
(() => {
  'use strict';
  if (window.CineFlexContinueManager) return;
  let activeFilter = 'all', observer = null, decorating = false;
  const profileId = () => localStorage.getItem('cineflex_profile') || window.CF_CURRENT_PROFILE || '';
  const getRef = () => {
    const user = window.auth?.currentUser || window.currentUser;
    const db = window.db, pid = profileId();
    return user && db && pid ? db.collection('users').doc(user.uid).collection('profiles').doc(pid) : null;
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function applyFilter(section) {
    section.querySelectorAll('.cf-ultimate-continue-card').forEach(card => {
      const type = new URL(card.href, location.href).searchParams.get('type');
      card.hidden = activeFilter !== 'all' && type !== activeFilter;
    });
    section.querySelectorAll('[data-cf-filter]').forEach(btn => {
      const on = btn.dataset.cfFilter === activeFilter;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  }
  async function removeItem(item, card) {
    if (!confirm('Remove this title from Continue Watching? Your Recently Watched history will remain.')) return;
    const ref = getRef();
    if (!ref) { alert('Mag-login muna para ma-update ang Continue Watching.'); return; }
    const key = item.type + ':' + String(item.id);
    try {
      const db = window.db;
      if (typeof db.runTransaction === 'function') {
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (!snap.exists) return;
          const data = snap.data() || {};
          const list = Array.isArray(data.continueWatching) ? data.continueWatching : [];
          tx.set(ref, { continueWatching: list.filter(x => !(x && x.type + ':' + String(x.id) === key)) }, { merge: true });
        });
      } else {
        const snap = await ref.get();
        const list = snap.exists && Array.isArray(snap.data().continueWatching) ? snap.data().continueWatching : [];
        await ref.set({ continueWatching: list.filter(x => !(x && x.type + ':' + String(x.id) === key)) }, { merge: true });
      }
      card.remove();
      const section = document.getElementById('cf-ultimate-continue');
      if (section) applyFilter(section);
      window.CineFlexUltimateSync?.refresh?.();
    } catch (error) {
      console.warn('[CineFlex] Continue Watching removal failed:', error);
      alert('Hindi na-remove ang title. Check internet o Firestore permissions.');
    }
  }
  function decorate() {
    if (decorating) return;
    const section = document.getElementById('cf-ultimate-continue');
    if (!section) return;
    decorating = true;
    try {
      const row = section.querySelector('.cf-ultimate-continue-row');
      if (!row) return;
      let toolbar = section.querySelector('.cf-continue-manager');
      if (!toolbar) {
        toolbar = document.createElement('div');
        toolbar.className = 'cf-continue-manager';
        toolbar.innerHTML = '<div class="cf-continue-filters" role="group" aria-label="Filter Continue Watching"><button type="button" data-cf-filter="all">All</button><button type="button" data-cf-filter="movie">Movies</button><button type="button" data-cf-filter="tv">TV Shows</button></div><span>Manage your list</span>';
        toolbar.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => { activeFilter = btn.dataset.cfFilter; applyFilter(section); }));
        section.insertBefore(toolbar, row);
      }
      row.querySelectorAll('.cf-ultimate-continue-card').forEach(card => {
        if (card.querySelector('.cf-continue-remove')) return;
        const params = new URL(card.href, location.href).searchParams;
        const item = { id: params.get('id'), type: params.get('type') };
        if (!item.id || !['movie','tv'].includes(item.type)) return;
        const remove = document.createElement('button');
        remove.type = 'button'; remove.className = 'cf-continue-remove';
        remove.setAttribute('aria-label', 'Remove ' + (card.querySelector('b')?.textContent || 'title') + ' from Continue Watching');
        remove.title = 'Remove from Continue Watching'; remove.textContent = '×';
        remove.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); removeItem(item, card); });
        card.appendChild(remove);
      });
      applyFilter(section);
    } finally { decorating = false; }
  }
  function start() {
    if (!observer && document.body) {
      observer = new MutationObserver(() => decorate());
      observer.observe(document.body, { childList: true, subtree: true });
    }
    decorate();
  }
  window.CineFlexContinueManager = { refresh: decorate, setFilter: filter => { activeFilter = ['all','movie','tv'].includes(filter) ? filter : 'all'; decorate(); } };
  window.addEventListener('cineflex-auth-state', start);
  window.addEventListener('cineflex-login', start);
  window.addEventListener('cineflex:watch-synced', start);
  window.addEventListener('cineflex:profile-switched', () => { activeFilter = 'all'; setTimeout(start, 250); });
  document.addEventListener('DOMContentLoaded', start);
  setTimeout(start, 1600);
})();
