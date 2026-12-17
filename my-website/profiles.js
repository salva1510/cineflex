// =========================================================
// CINEFLEX PROFILES — NETFLIX PROFILE MANAGEMENT v15
// Safe drop-in: works on profiles.html and index.html.
// =========================================================
(function () {
  const MAX_PROFILES = 5;
  const DEFAULT_AVATARS = [
    "https://api.dicebear.com/9.x/adventurer/svg?seed=CineFlexRed&backgroundColor=e50914",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=CineFlexBlue&backgroundColor=1f6feb",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=CineFlexGold&backgroundColor=f2cc60",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=CineFlexPurple&backgroundColor=8957e5",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=CineFlexGreen&backgroundColor=2ea043",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=CineFlexPink&backgroundColor=db61a2",
    "https://api.dicebear.com/9.x/bottts/svg?seed=CineFlexBot&backgroundColor=111111",
    "https://api.dicebear.com/9.x/thumbs/svg?seed=CineFlexKids&backgroundColor=ffd400",
    "https://api.dicebear.com/9.x/fun-emoji/svg?seed=CineFlexHero&backgroundColor=e50914",
    "https://api.dicebear.com/9.x/shapes/svg?seed=CineFlexNeon&backgroundColor=0d1117",
    "https://api.dicebear.com/9.x/pixel-art/svg?seed=CineFlexRetro&backgroundColor=161b22",
    "https://api.dicebear.com/9.x/lorelei/svg?seed=CineFlexStar&backgroundColor=30363d"
  ];

  let state = {
    profiles: [],
    manageMode: false,
    editingId: null,
    selectedAvatar: DEFAULT_AVATARS[0], selectedTheme: 'crimson',
    defaultProfileId: localStorage.getItem("cineflex_default_profile") || ""
  };

  let profilesLoadPromise = null;
  const $ = (id) => document.getElementById(id);
  const safeText = (value) => String(value || "").replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
  const isProfilesPage = () => location.pathname.indexOf("profiles.html") !== -1;

  function toast(message) {
    const old = document.querySelector(".toast-profile");
    if (old) old.remove();
    const el = document.createElement("div");
    el.className = "toast-profile";
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2300);
  }

  function ensureModal() {
    if ($("addProfileModal")) return;
    document.body.insertAdjacentHTML("beforeend", `
      <div id="addProfileModal" class="profile-modal hidden" aria-hidden="true">
        <div class="profile-modal-content">
          <button class="modal-x" onclick="closeAddProfile()" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
          <div class="modal-kicker">CINEFLEX PROFILE</div>
          <h2 id="profileModalTitle">Add Profile</h2>
          <p class="modal-copy">Gumawa ng profile na parang Netflix: sariling avatar, kids mode, watchlist at continue watching.</p>
          <div class="profile-editor-row">
            <div class="selected-avatar-wrap"><img id="selectedAvatarPreview" class="selected-avatar" alt="Selected avatar"><span id="kidsBadgePreview" class="kids-badge-preview hidden">KIDS</span></div>
            <div class="profile-fields"><input type="text" id="newProfileName" placeholder="Profile name" maxlength="20" autocomplete="off"><label class="kids-option"><input type="checkbox" id="kidsProfile"><span>Kids Profile</span></label><label class="kids-option"><input type="checkbox" id="defaultProfile"><span>Default Profile</span></label></div>
          </div>
          <div class="profile-pin-field"><label for="profilePin">Profile Lock / Parent PIN</label><input id="profilePin" type="password" inputmode="numeric" autocomplete="new-password" minlength="4" maxlength="6" pattern="[0-9]{4,6}" placeholder="4–6 digit PIN"><small id="profilePinHint">Optional. 4–6 digits para i-lock ang profile at protektahan ang Kids profile.</small></div>
          <div class="avatar-title">Choose avatar</div>
          <div id="avatarPicker" class="avatar-picker"></div>
          <div class="modal-buttons"><button class="cf-profile-btn ghost" onclick="closeAddProfile()">Cancel</button><button class="cf-profile-btn" onclick="saveProfile()" id="saveProfileBtn">Create Profile</button></div>
        </div>
      </div>`);
  }

  function ensureSelector() {
    const selector = $("profile-selector");
    const box = selector ? selector.querySelector(".profile-box") : null;
    if (box && !box.querySelector(".profile-brand")) {
      box.insertAdjacentHTML("afterbegin", `<div class="profile-brand">CINEFLEX</div>`);
    }
    if (box && !box.querySelector(".profile-subtitle")) {
      const h1 = box.querySelector("h1");
      h1 && h1.insertAdjacentHTML("afterend", `<p class="profile-subtitle">Piliin ang profile mo o gumawa ng bagong profile.</p>`);
    }
    if (selector && !selector.querySelector(".profile-aurora")) {
      selector.insertAdjacentHTML("afterbegin", `<div class="profile-aurora"></div>`);
    }
    if (box && !box.querySelector(".profile-actions")) {
      const oldButton = Array.from(box.children).find(el => el.tagName === "BUTTON");
      if (oldButton) oldButton.remove();
      box.insertAdjacentHTML("beforeend", `<div class="profile-actions"><button class="cf-profile-btn ghost" onclick="toggleManageProfiles()" id="manageProfilesBtn"><i class="fa-solid fa-pen"></i> Manage Profiles</button><button class="cf-profile-btn" onclick="createProfile()"><i class="fa-solid fa-plus"></i> Add Profile</button></div>`);
    }
  }


  function updateDrawerAccount(user) {
    const loginActions = $("drawerLoginActions");
    const accountActions = $("drawerAccountActions");
    const logoutBtn = $("logoutBtn");
    const photo = $("userPhoto");
    const name = $("userName");
    const email = $("userEmail");
    const badge = $("userBadge");
    const activeProfile = state.profiles.find(p => p.id === localStorage.getItem("cineflex_profile"));

    if (user) {
      if (photo) photo.src = activeProfile?.avatar || user.photoURL || "https://ui-avatars.com/api/?name=" + encodeURIComponent(user.displayName || user.email || "User") + "&background=e50914&color=fff";
      if (name) name.textContent = activeProfile?.name || user.displayName || "CineFlex User";
      if (email) email.textContent = user.email || "Logged in";
      if (badge) {
        const vip = !!window.CineFlexMembership?.isVip?.();
        badge.textContent = vip ? "👑 PREMIUM MEMBER" : (activeProfile?.kids ? "KIDS PROFILE" : "FREE MEMBER");
        badge.classList.toggle("cf-vip-badge", vip);
        badge.classList.toggle("cf-free-badge", !vip);
      }
      if (loginActions) loginActions.style.display = "none";
      if (accountActions) accountActions.style.display = "block";
      if (logoutBtn) logoutBtn.style.display = "flex";
    } else {
      if (photo) photo.src = "https://ui-avatars.com/api/?name=Guest&background=e50914&color=fff";
      if (name) name.textContent = "Guest";
      if (email) email.textContent = "Not logged in";
      if (badge) badge.textContent = "FREE MEMBER";
      if (loginActions) loginActions.style.display = "grid";
      if (accountActions) accountActions.style.display = "none";
      if (logoutBtn) logoutBtn.style.display = "none";
    }
  }

  function ensureDrawerProfiles() {
    const drawerLinks = document.querySelector("#menu-drawer .drawer-links");
    if (!drawerLinks || $("drawer-profiles")) return;
    drawerLinks.insertAdjacentHTML("afterbegin", `
      <div class="drawer-section drawer-profile-section">
        <div class="drawer-profile-head">
          <span>Who's Watching?</span>
          <button onclick="toggleManageProfiles()" type="button">Manage</button>
        </div>
        <div id="drawer-profiles" class="drawer-profiles"></div>
        <button class="drawer-add-profile" onclick="createProfile()" type="button"><i class="fa-solid fa-plus"></i> Add Profile</button>
      </div>`);
  }

  function renderDrawerProfiles() {
    ensureDrawerProfiles();
    updateDrawerAccount((window.auth && auth.currentUser) || null);
    const wrap = $("drawer-profiles");
    if (!wrap) return;
    const activeId = localStorage.getItem("cineflex_profile");
    wrap.innerHTML = "";
    state.profiles.forEach(profile => {
      const name = safeText(profile.name || "Profile");
      const avatar = safeText(profile.avatar || DEFAULT_AVATARS[0]);
      const active = profile.id === activeId ? "active" : "";
      const actions = state.manageMode ? `
        <div class="drawer-profile-actions">
          <button type="button" title="Edit profile" aria-label="Edit ${name}" onclick="event.stopPropagation(); editProfile('${profile.id}')"><i class="fa-solid fa-pen"></i><span>Edit</span></button>
          <button type="button" title="Delete profile" aria-label="Delete ${name}" class="delete" onclick="event.stopPropagation(); deleteProfile('${profile.id}')"><i class="fa-solid fa-trash"></i></button>
          <button type="button" title="Set default profile" aria-label="Set ${name} as default" class="star ${profile.id === state.defaultProfileId ? 'active' : ''}" onclick="event.stopPropagation(); setDefaultProfile('${profile.id}')"><i class="fa-solid fa-star"></i></button>
        </div>` : "";
      wrap.insertAdjacentHTML("beforeend", `
        <div class="drawer-profile-row">
          <button type="button" class="drawer-profile ${active}" onclick="selectProfile('${profile.id}')">
            <img src="${avatar}" alt="${name}">
            <span>${name}</span>
            ${profile.kids ? '<em>KIDS</em>' : ''}
          </button>
          ${actions}
        </div>`);
    });
    const addBtn = document.querySelector(".drawer-add-profile");
    if (addBtn) addBtn.style.display = state.profiles.length >= MAX_PROFILES ? "none" : "flex";
  }

  function waitForFirebaseUser(timeoutMs = 9000) {
    return new Promise((resolve) => {
      const started = Date.now();
      const getUser = () => (window.auth && window.auth.currentUser) || (typeof auth !== "undefined" && auth.currentUser) || null;
      const existing = getUser();
      if (existing) return resolve(existing);

      let done = false;
      const finish = (user) => {
        if (done) return;
        done = true;
        resolve(user || getUser());
      };

      try {
        const authObj = window.auth || (typeof auth !== "undefined" ? auth : null);
        if (authObj && typeof authObj.onAuthStateChanged === "function") {
          const unsub = authObj.onAuthStateChanged((user) => {
            if (user) {
              try { unsub && unsub(); } catch(e) {}
              finish(user);
            }
          });
        }
      } catch(e) {}

      const timer = setInterval(() => {
        const user = getUser();
        if (user || Date.now() - started > timeoutMs) {
          clearInterval(timer);
          finish(user);
        }
      }, 180);
    });
  }

  async function collectionRef(showMessage = false) {
    const authObj = window.auth || (typeof auth !== "undefined" ? auth : null);
    const dbObj = window.db || (typeof db !== "undefined" ? db : null);
    if (!authObj || !dbObj) {
      if (showMessage) toast("Firebase hindi pa loaded. Refresh muna kung kailangan.");
      return null;
    }
    const user = authObj.currentUser || await waitForFirebaseUser();
    if (!user) {
      if (showMessage) toast("Hindi pa ready ang Google login session. Sandali lang tapos subukan ulit.");
      return null;
    }
    return dbObj.collection("users").doc(user.uid).collection("profiles");
  }

  function loadProfiles() {
    // Coalesce simultaneous Firebase auth callbacks into one profile load.
    if (profilesLoadPromise) return profilesLoadPromise;
    profilesLoadPromise = (async () => {
      ensureSelector();
      ensureModal();
      try {
        const ref = await collectionRef(false);
        if (!ref) return;
        const snap = await ref.orderBy("createdAt", "asc").get().catch(() => ref.get());
        state.profiles = [];
        snap.forEach(doc => state.profiles.push({ id: doc.id, ...doc.data() }));

        // Clean up unused duplicate auto-created "Main" profiles.
        // Keep the oldest Main profile; only remove additional exact-name Main entries.
        const mainProfiles = state.profiles
          .filter(profile => String(profile.name || "").trim().toLowerCase() === "main")
          .sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0));
        if (mainProfiles.length > 1) {
          const duplicates = mainProfiles.slice(1);
          await Promise.all(duplicates.map(profile => ref.doc(profile.id).delete()));
          const duplicateIds = new Set(duplicates.map(profile => profile.id));
          state.profiles = state.profiles.filter(profile => !duplicateIds.has(profile.id));
          if (duplicateIds.has(localStorage.getItem("cineflex_profile"))) {
            localStorage.removeItem("cineflex_profile");
          }
          if (duplicateIds.has(localStorage.getItem("cineflex_default_profile"))) {
            localStorage.removeItem("cineflex_default_profile");
          }
        }

        if (!state.profiles.length) {
          await createDefaultProfile();
          return;
        }
        const firebaseDefault = state.profiles.find(p => p.isDefault)?.id;
        state.defaultProfileId = localStorage.getItem("cineflex_default_profile") || firebaseDefault || state.profiles[0].id;
        localStorage.setItem("cineflex_default_profile", state.defaultProfileId);
        const saved = localStorage.getItem("cineflex_profile");
        renderDrawerProfiles();
        if (!isProfilesPage()) {
          const usableId = (saved && state.profiles.some(p => p.id === saved)) ? saved : (state.defaultProfileId || state.profiles[0].id);
          await selectProfile(usableId, true);
          return;
        }
        renderProfiles();
      } catch (err) {
        console.error("CineFlex profiles load error:", err);
        toast("Hindi ma-load ang profiles. Check Firebase rules.");
      }
    })().finally(() => { profilesLoadPromise = null; });
    return profilesLoadPromise;
  }

  async function createDefaultProfile() {
    const authObj = window.auth || (typeof auth !== "undefined" ? auth : null);
    const user = authObj?.currentUser || await waitForFirebaseUser();
    const ref = await collectionRef(false);
    if (!ref || !user) return;
    const name = (user.displayName || "Main").slice(0, 20);
    // Deterministic ID + transaction prevents duplicate defaults across tabs/devices.
    const defaultRef = ref.doc("__default__");
    await ref.firestore.runTransaction(async transaction => {
      const existing = await transaction.get(defaultRef);
      if (existing.exists) return;
      transaction.set(defaultRef, {
        name,
        avatar: user.photoURL || DEFAULT_AVATARS[0],
        kids: false,
        watchlist: [],
        continueWatching: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        isDefault: true
      });
    });
    await loadProfiles();
  }

  function renderProfiles() {
    renderDrawerProfiles();
    if (!isProfilesPage()) {
      const selectorOnly = $("profile-selector");
      if (selectorOnly) selectorOnly.style.display = "none";
      return;
    }
    const selector = $("profile-selector");
    const container = $("profiles") || $("profiles-list");
    if (!container || !selector) return;
    container.innerHTML = "";
    state.profiles.forEach(profile => {
      const name = safeText(profile.name || "Profile");
      const avatar = safeText(profile.avatar || DEFAULT_AVATARS[0]);
      container.insertAdjacentHTML("beforeend", `
        <div class="profile-card cf-themed-profile" onclick="selectProfile('${profile.id}')">
          <img class="profile-avatar" src="${avatar}" alt="${name}">
          ${profile.kids ? '<span class="profile-kids-pill">KIDS</span>' : ''}
          ${profile.id === state.defaultProfileId ? '<span class="profile-default-pill"><i class="fa-solid fa-star"></i> DEFAULT</span>' : ''}
          ${state.manageMode ? `<div class="profile-manage-actions"><button class="mini-action" title="Edit" onclick="event.stopPropagation(); editProfile('${profile.id}')"><i class="fa-solid fa-pen"></i><span>Edit</span></button><button class="mini-action danger" title="Delete" onclick="event.stopPropagation(); deleteProfile('${profile.id}')"><i class="fa-solid fa-trash"></i><span>Delete</span></button><button class="mini-action gold" title="Set default" onclick="event.stopPropagation(); setDefaultProfile('${profile.id}')"><i class="fa-solid fa-star"></i><span>Default</span></button></div>` : ''}
          <div class="profile-name">${name}</div>
        </div>`);
    });
    if (state.profiles.length < MAX_PROFILES) {
      container.insertAdjacentHTML("beforeend", `<div class="profile-card" onclick="createProfile()"><div class="profile-avatar add-avatar"><i class="fa-solid fa-plus"></i></div><div class="profile-name">Add Profile</div></div>`);
    }
    selector.style.display = "flex";
  }

  async function hashProfilePin(pin) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const salt = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
    const data = new TextEncoder().encode(salt + ":" + pin);
    const digest = await crypto.subtle.digest("SHA-256", data);
    const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    return salt + ":" + hash;
  }

  async function verifyProfilePin(pin, stored) {
    try {
      const [salt, expected] = String(stored || "").split(":");
      if (!salt || !expected) return false;
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + pin));
      const actual = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
      return actual === expected;
    } catch (_) { return false; }
  }

  async function selectProfile(id, silent) {
    const targetProfile = state.profiles.find(profile => profile.id === id);
    if (!targetProfile) return;
    const previousProfileId = localStorage.getItem("cineflex_profile") || "";
    const activeProfile = state.profiles.find(profile => profile.id === previousProfileId);
    // A PIN on a Kids profile is the parent gate for leaving that profile.
    if (activeProfile?.kids && activeProfile.pinHash && activeProfile.id !== id) {
      const parentPin = window.prompt("Parent PIN required to leave this Kids profile:");
      if (parentPin === null) return;
      if (!/^\\d{4,6}$/.test(parentPin) || !(await verifyProfilePin(parentPin, activeProfile.pinHash))) {
        toast("Incorrect Parent PIN.");
        return;
      }
    }
    if (targetProfile.pinHash && targetProfile.id !== previousProfileId) {
      const enteredPin = window.prompt("Enter 4–6 digit Profile PIN to continue:");
      if (enteredPin === null) return;
      if (!/^\\d{4,6}$/.test(enteredPin) || !(await verifyProfilePin(enteredPin, targetProfile.pinHash))) {
        toast("Incorrect Profile PIN.");
        return;
      }
    }
    const isActualSwitch = previousProfileId !== id;

    // Firebase may fire auth callbacks more than once during login/session restore.
    // Do not announce a profile switch when the same profile is already active,
    // otherwise profile-personalization will keep reloading the homepage.
    if (isActualSwitch) {
      window.dispatchEvent(new CustomEvent("cineflex:before-profile-switch", { detail: { from: previousProfileId, to: id } }));
      localStorage.setItem("cineflex_profile", id);
    }

    window.CF_CURRENT_PROFILE = id;
    const selector = $("profile-selector");
    if (selector) selector.style.display = "none";
    renderDrawerProfiles();
    if (typeof window.loadUserData === "function") await window.loadUserData();
    if (typeof window.closeMenuDrawer === "function" && !silent) window.closeMenuDrawer();

    if (isActualSwitch) {
      window.dispatchEvent(new CustomEvent("cineflex:profile-switched", { detail: { from: previousProfileId, to: id } }));
    }

    if (isProfilesPage() && !silent) window.location.href = "index.html";
  }

  // Anime character avatar browser — powered by the public Jikan/MyAnimeList API.
  const animeAvatarState = { page: 1, query: "", loading: false, hasNext: true, items: [], mode: "popular" };
  function ensureAnimeAvatarControls() {
    const picker = $("avatarPicker");
    if (!picker || $("animeAvatarControls")) return;
    const controls = document.createElement("div");
    controls.id = "animeAvatarControls";
    controls.className = "anime-avatar-controls";
    controls.innerHTML = `
      <div class="anime-avatar-heading"><strong>ANIME CHARACTER AVATARS</strong><span>Popular characters + searchable anime database</span></div>
      <input id="animeAvatarSearch" type="search" placeholder="Search character or anime..." autocomplete="off" aria-label="Search anime characters">
      <div class="anime-avatar-featured" aria-label="Popular anime character searches">
        <button type="button" data-anime-query="Goku">Goku</button><button type="button" data-anime-query="Naruto Uzumaki">Naruto</button><button type="button" data-anime-query="Monkey D. Luffy">Luffy</button><button type="button" data-anime-query="Satoru Gojo">Gojo</button><button type="button" data-anime-query="Tanjiro Kamado">Tanjiro</button><button type="button" data-anime-query="Levi Ackerman">Levi</button><button type="button" data-anime-query="Saitama">Saitama</button><button type="button" data-anime-query="Kakashi Hatake">Kakashi</button><button type="button" data-anime-query="Roronoa Zoro">Zoro</button><button type="button" data-anime-query="Itachi Uchiha">Itachi</button><button type="button" data-anime-query="Nezuko Kamado">Nezuko</button><button type="button" data-anime-query="Sasuke Uchiha">Sasuke</button>
      </div>
      <div class="anime-avatar-actions"><button type="button" class="anime-avatar-tab active" data-mode="popular">Popular</button><button type="button" class="anime-avatar-tab" data-mode="search">Search results</button><button type="button" id="animeAvatarMore">Load more</button></div>
      <p id="animeAvatarStatus" role="status">Choose a popular character or load the gallery...</p>`;
    picker.parentNode.insertBefore(controls, picker);
    const search = controls.querySelector("#animeAvatarSearch");
    let debounce;
    search.addEventListener("input", () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        animeAvatarState.query = search.value.trim();
        animeAvatarState.mode = animeAvatarState.query ? "search" : "popular";
        animeAvatarState.page = 1;
        animeAvatarState.items = [];
        animeAvatarState.hasNext = true;
        updateAnimeAvatarTabs();
        loadAnimeAvatars(true);
      }, 350);
    });
    controls.querySelectorAll("[data-mode]").forEach(btn => btn.addEventListener("click", () => {
      animeAvatarState.mode = btn.dataset.mode;
      if (animeAvatarState.mode === "popular") {
        animeAvatarState.query = "";
        search.value = "";
      }
      animeAvatarState.page = 1;
      animeAvatarState.items = [];
      animeAvatarState.hasNext = true;
      updateAnimeAvatarTabs();
      loadAnimeAvatars(true);
    }));
    controls.querySelectorAll("[data-anime-query]").forEach(btn => btn.addEventListener("click", () => {
      animeAvatarState.query = btn.dataset.animeQuery;
      animeAvatarState.mode = "search";
      animeAvatarState.page = 1;
      animeAvatarState.items = [];
      animeAvatarState.hasNext = true;
      search.value = animeAvatarState.query;
      updateAnimeAvatarTabs();
      loadAnimeAvatars(true);
    }));
    controls.querySelector("#animeAvatarMore").addEventListener("click", () => loadAnimeAvatars(false));
  }
  function updateAnimeAvatarTabs() {
    document.querySelectorAll(".anime-avatar-tab").forEach(btn => btn.classList.toggle("active", btn.dataset.mode === animeAvatarState.mode));
  }
  async function loadAnimeAvatars(reset) {
    const picker = $("avatarPicker"), status = $("animeAvatarStatus"), more = $("animeAvatarMore");
    if (!picker || animeAvatarState.loading || (!animeAvatarState.hasNext && !reset)) return;
    animeAvatarState.loading = true;
    if (status) status.textContent = "Loading anime characters...";
    if (more) more.disabled = true;

    const query = animeAvatarState.query.trim();
    const page = animeAvatarState.page;
    const timeoutFetch = async (url, options = {}) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        const response = await fetch(url, { ...options, signal: controller.signal, headers: { "Accept": "application/json", ...(options.headers || {}) } });
        if (!response.ok) throw new Error("HTTP " + response.status);
        return await response.json();
      } finally { clearTimeout(timer); }
    };
    const mapJikan = payload => (payload.data || [])
      .filter(item => item.images?.webp?.image_url || item.images?.jpg?.image_url)
      .map(item => ({ id: "mal-" + item.mal_id, name: item.name || "Anime character", image: item.images?.webp?.image_url || item.images?.jpg?.image_url }));
    const mapKitsu = payload => (payload.data || [])
      .filter(item => item.attributes?.image?.original || item.attributes?.image?.large || item.attributes?.image?.small)
      .map(item => ({ id: "kitsu-" + item.id, name: item.attributes?.name || item.attributes?.slug || "Anime character", image: item.attributes?.image?.original || item.attributes?.image?.large || item.attributes?.image?.small }));

    try {
      let mapped = [];
      let hasNext = false;
      try {
        const endpoint = query
          ? "https://api.jikan.moe/v4/characters?q=" + encodeURIComponent(query) + "&page=" + page + "&limit=24"
          : "https://api.jikan.moe/v4/top/characters?page=" + page + "&limit=24";
        const payload = await timeoutFetch(endpoint);
        mapped = mapJikan(payload);
        hasNext = !!payload.pagination?.has_next_page;
      } catch (jikanError) {
        // Jikan can throttle requests; use Kitsu as a second public anime database.
        const endpoint = query
          ? "https://kitsu.io/api/edge/characters?filter[name]=" + encodeURIComponent(query) + "&page[limit]=20"
          : "https://kitsu.io/api/edge/characters?page[limit]=20&page[offset]=" + ((page - 1) * 20);
        const payload = await timeoutFetch(endpoint);
        mapped = mapKitsu(payload);
        hasNext = (payload.data || []).length >= 20;
      }
      animeAvatarState.items = reset ? mapped : animeAvatarState.items.concat(mapped.filter(x => !animeAvatarState.items.some(y => y.id === x.id)));
      animeAvatarState.hasNext = hasNext;
      animeAvatarState.page = page + 1;
      renderAvatarPicker();
      if (status) status.textContent = animeAvatarState.items.length
        ? animeAvatarState.items.length + " anime avatars loaded. Tap one to select."
        : "Walang nahanap na character. Subukan ang ibang pangalan.";
    } catch (error) {
      console.warn("CineFlex anime avatar loading failed:", error);
      animeAvatarState.hasNext = false;
      if (status) status.textContent = "Hindi maabot ang anime databases ngayon. Subukan ulit mamaya o gumamit muna ng built-in avatars.";
    } finally {
      animeAvatarState.loading = false;
      if (more) { more.disabled = !animeAvatarState.hasNext; more.textContent = animeAvatarState.hasNext ? "Load more" : "Try another search"; }
    }
  }

  const PROFILE_THEMES = {crimson:['#ff3155','#7f1029'],violet:['#c084fc','#4c1d95'],ocean:['#38bdf8','#075985'],emerald:['#34d399','#065f46'],gold:['#fbbf24','#92400e'],shadow:['#a1a1aa','#27272a']};
  function ensureProfileThemeControls() {
    const modal = $("addProfileModal"); if (!modal || $("profileThemePicker")) return;
    const section = document.createElement("div"); section.className = "profile-theme-section";
    section.innerHTML = '<div class="avatar-title">PROFILE THEME</div><p>Choose your profile glow and color identity.</p><div id="profileThemePicker" class="profile-theme-picker"></div>';
    const pin = modal.querySelector(".profile-pin-field"); if (pin) pin.insertAdjacentElement("afterend", section);
    Object.keys(PROFILE_THEMES).forEach(key => { const btn = document.createElement("button"); btn.type = "button"; btn.className = "profile-theme-choice"; btn.dataset.theme = key; btn.style.setProperty("--theme-a",PROFILE_THEMES[key][0]); btn.style.setProperty("--theme-b",PROFILE_THEMES[key][1]); btn.innerHTML = "<span></span><b>"+key.toUpperCase()+"</b>"; btn.addEventListener("click",()=>{state.selectedTheme=key;renderProfileThemePicker();}); $("profileThemePicker").appendChild(btn); });
  }
  function renderProfileThemePicker(){document.querySelectorAll(".profile-theme-choice").forEach(btn=>btn.classList.toggle("active",btn.dataset.theme===state.selectedTheme));}
  function renderAvatarPicker() {
    const picker = $("avatarPicker");
    const preview = $("selectedAvatarPreview");
    if (!picker || !preview) return;
    preview.src = state.selectedAvatar;
    ensureAnimeAvatarControls();
    const items = animeAvatarState.items;
    if (items.length) {
      picker.innerHTML = items.map(item => `<button type="button" class="avatar-choice anime-avatar-choice ${item.image === state.selectedAvatar ? 'active' : ''}" title="${safeText(item.name)}" onclick="chooseAvatar('${item.image}')"><img loading="lazy" src="${item.image}" alt="${safeText(item.name)}"><span>${safeText(item.name)}</span></button>`).join("");
    } else {
      picker.innerHTML = DEFAULT_AVATARS.map(src => `<button type="button" class="avatar-choice ${src === state.selectedAvatar ? 'active' : ''}" onclick="chooseAvatar('${src}')"><img src="${src}" alt="Avatar"></button>`).join("");
      if (!animeAvatarState.loading) loadAnimeAvatars(true);
    }
  }

  function openEditor(profile) {
    ensureModal();
    state.editingId = profile ? profile.id : null;
    state.selectedAvatar = profile?.avatar || DEFAULT_AVATARS[Math.min(state.profiles.length, DEFAULT_AVATARS.length - 1)]; state.selectedTheme = PROFILE_THEMES[profile?.profileTheme] ? profile.profileTheme : 'crimson';
    $("profileModalTitle").textContent = profile ? "Edit Profile" : "Add Profile";
    $("saveProfileBtn").textContent = profile ? "Save Changes" : "Create Profile";
    $("newProfileName").value = profile?.name || "";
    if ($("profilePin")) $("profilePin").value = "";
    if ($("profilePinHint")) $("profilePinHint").textContent = profile?.pinHash ? "May PIN na ang profile. Maglagay ng bago para palitan; iwanang blanko para panatilihin." : "Optional. 4–6 digits para i-lock ang profile at protektahan ang Kids profile.";
    $("kidsProfile").checked = !!profile?.kids;
    if ($("defaultProfile")) $("defaultProfile").checked = profile ? (profile.id === state.defaultProfileId || !!profile.isDefault) : false;
    $("kidsBadgePreview").classList.toggle("hidden", !$("kidsProfile").checked);
    ensureProfileThemeControls(); renderProfileThemePicker(); renderAvatarPicker();
    $("addProfileModal").classList.remove("hidden");
    $("addProfileModal").setAttribute("aria-hidden", "false");
    setTimeout(() => $("newProfileName")?.focus(), 50);
  }

  window.chooseAvatar = function (src) {
    state.selectedAvatar = src;
    renderAvatarPicker();
  };

  window.uploadProfileAvatar = async function (input) {
    const file = input?.files?.[0];
    if (!file) return;
    if (!file.type || !file.type.startsWith("image/")) {
      toast("Image file lang ang puwedeng i-upload.");
      input.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Maximum 5MB lang ang avatar image.");
      input.value = "";
      return;
    }
    const authObj = window.auth || (typeof auth !== "undefined" ? auth : null);
    const user = authObj?.currentUser || await waitForFirebaseUser(3000);
    if (!user) {
      toast("Mag-login muna bago mag-upload ng avatar.");
      input.value = "";
      return;
    }
    try {
      const storage = firebase.storage();
      const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = "users/" + user.uid + "/profile-avatars/" + Date.now() + "-" + Math.random().toString(36).slice(2) + "." + extension;
      const ref = storage.ref().child(path);
      toast("Uploading avatar...");
      const snapshot = await ref.put(file, { contentType: file.type });
      const url = await snapshot.ref.getDownloadURL();
      state.selectedAvatar = url;
      renderAvatarPicker();
      const status = $("animeAvatarStatus");
      if (status) status.textContent = "Custom avatar uploaded. Tap Save Changes to apply.";
      toast("Avatar uploaded. Pindutin ang Save Changes.");
    } catch (error) {
      console.error("CineFlex avatar upload error:", error);
      toast(error?.code === "storage/unauthorized"
        ? "Hindi pinapayagan ng Firebase Storage Rules ang upload. I-publish muna ang Storage Rules."
        : "Hindi na-upload ang avatar. Subukan ulit.");
    } finally {
      input.value = "";
    }
  };
  window.createProfile = async function () {
    try { window.closeMenuDrawer?.(); } catch(e) {}
    document.body.classList.remove('drawer-open');

    // Firebase Auth can need a moment to restore the mobile/PWA session.
    let activeUser = (window.auth || (typeof auth !== 'undefined' ? auth : null))?.currentUser || null;
    if (!activeUser) activeUser = await waitForFirebaseUser(2200);

    if (!activeUser) {
      const reopen = () => setTimeout(() => window.createProfile(), 250);
      if (typeof window.requireLogin === 'function') window.requireLogin(reopen);
      else if (typeof window.openLoginModal === 'function') window.openLoginModal();
      else toast('Mag-login muna para gumawa ng profile.');
      return;
    }

    if (state.profiles.length >= MAX_PROFILES) return toast("Maximum 5 profiles lang muna.");
    ensureModal();
    openEditor(null);
  };
  window.closeAddProfile = function () {
    const modal = $("addProfileModal");
    if (modal) {
      modal.classList.add("hidden");
      modal.setAttribute("aria-hidden", "true");
    }
  };
  window.saveProfile = async function () {
    const name = ($("newProfileName")?.value || "").trim().slice(0, 20);
    if (!name) return toast("Lagyan muna ng profile name.");
    const saveBtn = $("saveProfileBtn");
    const originalText = state.editingId ? "Save Changes" : "Create Profile";
    try {
      if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "Saving..."; }
      const ref = await collectionRef(true);
      if (!ref) return;
      const makeDefault = !!$("defaultProfile")?.checked;
      const pinValue = ($("profilePin")?.value || "").trim();
      if (pinValue && !/^\d{4,6}$/.test(pinValue)) return toast("Ang Profile PIN ay dapat 4–6 digits.");
      const payload = { name, avatar: state.selectedAvatar, kids: !!$("kidsProfile")?.checked, profileTheme: state.selectedTheme, updatedAt: Date.now(), isDefault: makeDefault };
      if (pinValue) payload.pinHash = await hashProfilePin(pinValue);
      else if (state.editingId) { const existing = state.profiles.find(p => p.id === state.editingId); if (existing?.pinHash) payload.pinHash = existing.pinHash; }
      if (makeDefault) {
        const snap = await ref.get();
        const jobs = [];
        snap.forEach(doc => jobs.push(ref.doc(doc.id).set({ isDefault: false }, { merge: true })));
        await Promise.all(jobs);
      }
      if (state.editingId) {
        await ref.doc(state.editingId).set(payload, { merge: true });
        if (makeDefault) {
          state.defaultProfileId = state.editingId;
          localStorage.setItem("cineflex_default_profile", state.editingId);
        }
        toast("Profile updated.");
      } else {
        const newDoc = await ref.add({ ...payload, watchlist: [], continueWatching: [], createdAt: Date.now() });
        if (makeDefault || state.profiles.length === 0) {
          state.defaultProfileId = newDoc.id;
          localStorage.setItem("cineflex_default_profile", newDoc.id);
          await ref.doc(newDoc.id).set({ isDefault: true }, { merge: true });
        }
        toast("Profile created.");
      }
      closeAddProfile();
      await loadProfiles();
    } catch (err) {
      console.error("CineFlex save profile error:", err);
      toast("Hindi na-save ang profile. Check Firebase rules o internet.");
    } finally {
      if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = originalText; }
    }
  };
  window.editProfile = function (id) {
    const profile = state.profiles.find(p => p.id === id);
    if (profile) openEditor(profile);
  };
  window.deleteProfile = async function (id) {
    const profile = state.profiles.find(p => p.id === id);
    if (!profile) return;
    if (state.profiles.length <= 1) return toast("Hindi puwedeng burahin ang huling profile.");
    const ok = confirm(`Delete profile "${profile.name || 'Profile'}"?

Mawawala ang profile data nito sa account mo.`);
    if (!ok) return;
    const ref = await collectionRef(true);
    if (!ref) return;
    await ref.doc(id).delete();
    if (localStorage.getItem("cineflex_profile") === id) localStorage.removeItem("cineflex_profile");
    if (state.defaultProfileId === id) {
      const nextProfile = state.profiles.find(p => p.id !== id);
      state.defaultProfileId = nextProfile?.id || "";
      if (state.defaultProfileId) {
        localStorage.setItem("cineflex_default_profile", state.defaultProfileId);
        await ref.doc(state.defaultProfileId).set({ isDefault: true }, { merge: true });
      } else {
        localStorage.removeItem("cineflex_default_profile");
      }
    }
    toast("Profile deleted.");
    await loadProfiles();
  };
  window.setDefaultProfile = async function (id) {
    const ref = await collectionRef(true);
    if (!ref) return;
    const snap = await ref.get();
    const jobs = [];
    snap.forEach(doc => jobs.push(ref.doc(doc.id).set({ isDefault: doc.id === id }, { merge: true })));
    await Promise.all(jobs);
    state.defaultProfileId = id;
    localStorage.setItem("cineflex_default_profile", id);
    toast("Default profile set.");
    await loadProfiles();
  };
  window.toggleManageProfiles = function () {
    state.manageMode = !state.manageMode;
    const manageBtn = $("manageProfilesBtn");
    if (manageBtn) manageBtn.innerHTML = state.manageMode ? '<i class="fa-solid fa-check"></i> Done' : '<i class="fa-solid fa-pen"></i> Manage Profiles';
    renderDrawerProfiles();
    renderProfiles();
  };
  window.selectProfile = selectProfile;
  window.loadProfiles = loadProfiles;

  document.addEventListener("change", (e) => {
    if (e.target && e.target.id === "kidsProfile") $("kidsBadgePreview")?.classList.toggle("hidden", !e.target.checked);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAddProfile();
    if (e.key === "Enter" && !$("addProfileModal")?.classList.contains("hidden")) saveProfile();
  });
  document.addEventListener("DOMContentLoaded", () => {
    ensureSelector();
    ensureDrawerProfiles();
    ensureModal();
    const applyProfileAuthState = (user) => { updateDrawerAccount(user); if (user) loadProfiles(); };
    window.addEventListener("cineflex-auth-state", event => applyProfileAuthState(event.detail && event.detail.user));
    window.addEventListener("cineflex-logout", () => applyProfileAuthState(null));
    if (window.cineflexAuthReady) applyProfileAuthState(window.currentUser || null);
    else loadProfiles();
  });

  // Reliable handler for all static and dynamically rendered Add Profile controls.
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('.drawer-add-profile, [data-cf-add-profile], .cf-add-profile-trigger');
    if (!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    window.createProfile();
  }, true);

  window.addEventListener('cineflex-membership-change', () => {
    updateDrawerAccount((window.auth && auth.currentUser) || null);
  });

  console.log("✅ CineFlex Profiles Management v15.2 Loaded");
})();
