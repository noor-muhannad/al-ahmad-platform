const STORAGE_KEY = "alAhmad.mvp.state";
const SESSION_TOKEN_KEY = "alAhmad.session.token";
const runtimeConfig = window.AL_AHMAD_CONFIG || {};
const sameOriginApi = /^https?:$/.test(window.location.protocol) ? window.location.origin : "";
// The local test API is only tried from a local test page, so real sign-ins never go to localhost.
const isLocalPreview = ["localhost", "127.0.0.1"].includes(window.location.hostname) && Boolean(window.location.port);
const API_TIMEOUT_MS = 15000;
const FRESH_LOCATION_MS = 60 * 1000;
const REPEAT_PRESS_MS = 2 * 60 * 1000;

const APP_CONFIG = {
  supportEmail: runtimeConfig.supportEmail || "support@alahmad.app",
  guidePhone: runtimeConfig.guidePhone || "",
  apiCandidates: runtimeConfig.apiBaseUrl
    ? [runtimeConfig.apiBaseUrl]
    : [sameOriginApi, ...(isLocalPreview ? ["http://localhost:8787", "http://127.0.0.1:8787"] : [])].filter(Boolean),
  hotelQuery: "Al Rasheed Hotel Baghdad Iraq",
  gatheringQuery: "Baghdad International Fair Iraq",
  privacyPolicyUrl: runtimeConfig.privacyPolicyUrl || "./privacy-policy.html"
};

const roles = {
  pilgrim: { ar: "حاج/معتمر", en: "Pilgrim" },
  contractor: { ar: "المتعهد", en: "Contractor" },
  maleGuide: { ar: "مرشد", en: "Male guide" },
  femaleGuide: { ar: "مرشدة", en: "Female guide" },
  admin: { ar: "مديرة المنصة", en: "Platform admin" }
};

const copy = {
  ar: {
    appName: "الأحمد",
    tagline: "رفيق رحلة آمن يعمل دون اتصال ويدعم الحجاج والفرق الميدانية.",
    login: "تسجيل الدخول",
    phone: "رقم الجوال",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    loginFailed: "اسم المستخدم أو كلمة المرور غير صحيحة.",
    accountLocked: "الحساب متوقف مؤقتاً بعد محاولات دخول متكررة.",
    signIn: "دخول",
    accounts: "الحسابات",
    createAccount: "إنشاء حساب",
    displayName: "الاسم الكامل",
    newPassword: "كلمة مرور جديدة",
    changePassword: "تغيير كلمة المرور",
    currentPassword: "كلمة المرور الحالية",
    assignedRole: "الدور المعيّن",
    accountCreated: "تم إنشاء الحساب.",
    accountUpdated: "تم تحديث الحساب.",
    generatePassword: "توليد باسورد عشوائي",
    active: "فعّال",
    inactive: "موقوف",
    language: "English",
    online: "متصل",
    serverOnline: "الخادم متصل",
    serverOffline: "عرض محلي",
    offline: "دون اتصال",
    offlineNote: "وضع دون اتصال: يتم حفظ الإجراءات محلياً وتجهيزها للمزامنة لاحقاً.",
    syncQueue: "طابور المزامنة",
    seniorMode: "وضع كبار السن",
    home: "الرئيسية",
    emergency: "الطوارئ",
    journey: "الرحلة",
    library: "المحتوى",
    profile: "الملف",
    dashboard: "البلاغات",
    groups: "الحملات",
    pilgrims: "الحجاج",
    comms: "الإعلانات",
    privacy: "الخصوصية",
    joinGroup: "انضمام لمجموعة",
    groupCode: "رمز الحملة",
    join: "انضمام",
    joined: "منضم",
    activeAlerts: "البلاغات النشطة",
    noAlerts: "لا توجد بلاغات نشطة حالياً.",
    lost: "أنا تائه",
    medical: "حالة طبية طارئة",
    createAlert: "إرسال بلاغ",
    alertStatus: "تتبع حالة البلاغ",
    callGuide: "اتصال بالمرشد",
    smsFallback: "إرسال SMS احتياطي",
    hotelNav: "اتجاهات الفندق",
    gatheringNav: "اتجاهات نقطة التجمع",
    navPlaceholder: "سيتم فتح الاتجاهات في تطبيق الخرائط على الجهاز.",
    announcements: "الإعلانات",
    markRead: "وضع كمقروء",
    read: "مقروء",
    schedules: "الجداول",
    rituals: "المناسك",
    prayers: "الأدعية",
    health: "الصحة",
    safety: "السلامة",
    locationConsent: "موافقة مشاركة الموقع",
    demoLocation: "موقع العرض",
    distanceFromMe: "المسافة عن موقعي",
    setLocation: "تحديد موقعي",
    locating: "جارٍ تحديد الموقع…",
    locationReady: "تم تحديد موقع الجهاز",
    locationUnavailable: "تعذر تحديد الموقع. يمكنك متابعة البلاغ بدون مشاركة الموقع.",
    support: "الدعم",
    privacyPolicy: "سياسة الخصوصية",
    dataSafety: "إدارة البيانات",
    allowLocation: "السماح بمشاركة الموقع",
    pauseLocation: "إيقاف مشاركة الموقع",
    deleteTrip: "حذف بيانات نهاية الرحلة",
    deleteNow: "حذف البيانات المحلية",
    deleteAccount: "حذف الحساب وبياناته",
    save: "حفظ",
    statusNext: "تحديث الحالة",
    resolve: "إنهاء البلاغ",
    manageGroup: "الحملة",
    messagesCenter: "مركز الرسائل",
    readiness: "جاهزية العرض",
    logout: "خروج",
    toastSaved: "تم الحفظ محلياً.",
    toastQueued: "تم تسجيل الإجراء محلياً كبديل احتياطي.",
    toastSynced: "تمت المزامنة بين الأجهزة.",
    deleted: "تم حذف بيانات الرحلة المحلية.",
    alertPending: "لم يصل البلاغ بعد. سنرسله تلقائياً عند عودة الشبكة. أبقِ التطبيق مفتوحاً أو اتصل بالمرشد.",
    alertSending: "جارٍ إرسال البلاغ…",
    alertSent: "وصل بلاغك إلى فريق الحملة.",
    alertRepeated: "بلاغك مسجّل. نحدّث موقعك الآن.",
    callPilgrim: "اتصال بالحاج",
    lastKnown: "آخر موقع معروف، وليس الحالي. عمره",
    pressedAt: "ضُغط الزر الساعة",
    noGuidePhone: "لم يُسجَّل رقم هاتف لفريق حملتك بعد.",
    unsentLogout: "لديك بلاغ لم يُرسل بعد. إذا خرجت فلن يُرسل. هل تريد الخروج؟"
  },
  en: {
    appName: "Al Ahmad",
    tagline: "A safe offline-first trip companion for pilgrims and field teams.",
    login: "Sign in",
    phone: "Mobile number",
    username: "Username",
    password: "Password",
    loginFailed: "The username or password is incorrect.",
    accountLocked: "This account is temporarily locked after repeated sign-in attempts.",
    signIn: "Sign in",
    accounts: "Accounts",
    createAccount: "Create account",
    displayName: "Full name",
    newPassword: "New password",
    changePassword: "Change password",
    currentPassword: "Current password",
    assignedRole: "Assigned role",
    accountCreated: "Account created.",
    accountUpdated: "Account updated.",
    generatePassword: "Generate random password",
    active: "Active",
    inactive: "Suspended",
    language: "العربية",
    online: "Online",
    serverOnline: "Server connected",
    serverOffline: "Local demo",
    offline: "Offline",
    offlineNote: "Offline mode: actions are saved locally and queued for later sync.",
    syncQueue: "Sync queue",
    seniorMode: "Senior mode",
    home: "Home",
    emergency: "Emergency",
    journey: "Journey",
    library: "Content",
    profile: "Profile",
    dashboard: "Alerts",
    groups: "Campaigns",
    pilgrims: "Pilgrims",
    comms: "Announcements",
    privacy: "Privacy",
    joinGroup: "Join group",
    groupCode: "Campaign code",
    join: "Join",
    joined: "Joined",
    activeAlerts: "Active alerts",
    noAlerts: "No active alerts right now.",
    lost: "I am lost",
    medical: "Medical emergency",
    createAlert: "Send alert",
    alertStatus: "Alert status tracking",
    callGuide: "Call guide",
    smsFallback: "Send SMS fallback",
    hotelNav: "Hotel directions",
    gatheringNav: "Gathering point directions",
    navPlaceholder: "Directions will open in the device maps app.",
    announcements: "Announcements",
    markRead: "Mark read",
    read: "Read",
    schedules: "Schedules",
    rituals: "Rituals",
    prayers: "Prayers",
    health: "Health",
    safety: "Safety",
    locationConsent: "Location sharing consent",
    demoLocation: "Demo location",
    distanceFromMe: "Distance from me",
    setLocation: "Set my location",
    locating: "Finding location…",
    locationReady: "Device location captured",
    locationUnavailable: "Location is unavailable. You can continue without sharing it.",
    support: "Support",
    privacyPolicy: "Privacy policy",
    dataSafety: "Data safety",
    allowLocation: "Allow location sharing",
    pauseLocation: "Pause location sharing",
    deleteTrip: "End-trip data deletion",
    deleteNow: "Delete local data",
    deleteAccount: "Delete account and data",
    save: "Save",
    statusNext: "Advance status",
    resolve: "Resolve alert",
    manageGroup: "Campaign",
    messagesCenter: "Message center",
    readiness: "Demo readiness",
    logout: "Sign out",
    toastSaved: "Saved locally.",
    toastQueued: "Action stored locally as fallback.",
    toastSynced: "Synced across devices.",
    deleted: "Local trip data deleted.",
    alertPending: "Not delivered yet. It will be sent automatically when the network returns. Keep the app open or call your guide.",
    alertSending: "Sending your alert…",
    alertSent: "Your alert reached the campaign team.",
    alertRepeated: "Your alert is registered. Updating your location now.",
    callPilgrim: "Call pilgrim",
    lastKnown: "Last known location, not the current one. Age:",
    pressedAt: "Button pressed at",
    noGuidePhone: "No phone number is registered for your campaign team yet.",
    unsentLogout: "You have an alert that has not been sent. It will not be sent if you sign out. Sign out?"
  }
};

const mock = {
  group: {
    code: "AH-145",
    ar: "حملة الأحمد 145",
    en: "Al Ahmad Group 145",
    hotel: { ar: "فندق الرشيد - بغداد", en: "Al Rasheed Hotel - Baghdad", lat: 33.3047, lng: 44.3891 },
    gathering: { ar: "نقطة التجمع - معرض بغداد الدولي", en: "Gathering point - Baghdad International Fair", lat: 33.3128, lng: 44.3596 }
  },
  pilgrims: [
    { id: "P-1001", ar: "أحمد علي", en: "Ahmed Ali", room: "1204", status: "ok", needs: "wheelchair" },
    { id: "P-1002", ar: "فاطمة حسن", en: "Fatima Hassan", room: "1208", status: "followup", needs: "medicine" },
    { id: "P-1003", ar: "مريم يوسف", en: "Maryam Youssef", room: "1210", status: "ok", needs: "none" }
  ],
  announcements: [
    { id: "A1", ar: "موعد التحرك إلى نقطة التجمع الساعة 4:30 مساءً.", en: "Departure to the gathering point is at 4:30 PM." },
    { id: "A2", ar: "يرجى حمل بطاقة المجموعة دائماً.", en: "Please carry your group card at all times." },
    { id: "A3", ar: "تم تحديث نقطة التجمع بعد صلاة العشاء.", en: "Gathering point updated after Isha prayer." }
  ],
  schedules: [
    { time: "04:30", ar: "التحرك إلى نقطة التجمع", en: "Depart to gathering point" },
    { time: "12:15", ar: "استراحة وغداء في الفندق", en: "Rest and lunch at hotel" },
    { time: "20:45", ar: "تجمع المساء ومراجعة التعليمات", en: "Evening gathering and briefing" }
  ],
  content: {
    rituals: {
      ar: ["الإحرام والنية", "الطواف والسعي", "التحلل وفق تعليمات الحملة"],
      en: ["Ihram and intention", "Tawaf and Sa'i", "Ending Ihram per group guidance"]
    },
    prayers: {
      ar: ["دعاء السفر", "أذكار الصباح والمساء", "أدعية الطواف والسعي"],
      en: ["Travel supplication", "Morning and evening remembrances", "Tawaf and Sa'i prayers"]
    },
    health: {
      ar: ["اشرب الماء بانتظام", "استخدم الكمامة في الازدحام", "أخبر المرشد عن الأدوية الضرورية"],
      en: ["Drink water regularly", "Use a mask in dense crowds", "Tell your guide about required medication"]
    },
    safety: {
      ar: ["لا تغادر المجموعة دون إبلاغ", "استخدم زر البلاغ عند الضياع", "احتفظ ببطارية كافية"],
      en: ["Do not leave the group without informing guides", "Use the alert button if lost", "Keep enough battery"]
    }
  },
  alertStages: {
    ar: ["تم استلام البلاغ", "تم إخطار المرشد", "تم إخطار المتعهد", "تمت المعالجة"],
    en: ["Alert received", "Guide notified", "Contractor notified", "Resolved"]
  }
};

const demoLocations = {
  hotel: { ar: "فندق الرشيد - بغداد", en: "Al Rasheed Hotel - Baghdad", lat: 33.3047, lng: 44.3891 },
  gathering: { ar: "معرض بغداد الدولي", en: "Baghdad International Fair", lat: 33.3128, lng: 44.3596 },
  airport: { ar: "مطار بغداد الدولي", en: "Baghdad International Airport", lat: 33.2625, lng: 44.2346 },
  karbala: { ar: "كربلاء - مركز المدينة", en: "Karbala city center", lat: 32.6160, lng: 44.0249 },
  najaf: { ar: "النجف - مركز المدينة", en: "Najaf city center", lat: 32.0003, lng: 44.3354 }
};

function emptyProfile() {
  return {
    nameAr: "",
    nameEn: "",
    phone: "",
    passport: "",
    room: "",
    conditions: ""
  };
}

const defaultState = {
  auth: false,
  authToken: "",
  username: "",
  displayName: "",
  mustChangePassword: false,
  accounts: [],
  campaigns: [],
  campaign: null,
  campaignId: "",
  age: null,
  gender: "",
  illness: "",
  medications: "",
  phone: "",
  pushEnabled: false,
  lang: "ar",
  role: "pilgrim",
  screen: "home",
  online: navigator.onLine,
  syncQueue: 0,
  pendingActions: [],
  apiBaseUrl: "",
  serverOnline: false,
  lastSyncAt: "",
  geoLocation: null,
  locationStatus: "idle",
  senior: false,
  joinedGroup: false,
  locationConsent: true,
  reads: [],
  alerts: [],
  contacts: [],
  features: {},
  hasPassword: true,
  accountsTotal: 0,
  pilgrimsTotal: 0,
  toast: "",
  profile: emptyProfile()
};

let state = loadState();
if (new URLSearchParams(window.location.search).get("screen") === "dashboard" && ["contractor", "maleGuide", "femaleGuide"].includes(state.role)) {
  state.screen = "dashboard";
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    return {
      ...defaultState,
      ...saved,
      online: navigator.onLine,
      apiBaseUrl: "",
      authToken: localStorage.getItem(SESSION_TOKEN_KEY) || sessionStorage.getItem(SESSION_TOKEN_KEY) || "",
      pendingActions: Array.isArray(saved.pendingActions)
        ? saved.pendingActions.map((item) => ({ ...item, ownerUsername: item.ownerUsername || saved.username || "" }))
        : [],
      profile: { ...emptyProfile(), ...(saved.profile || {}) }
    };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  // Other people's records (accounts, campaigns) stay in memory only.
  const { authToken, accounts, campaigns, ...persisted } = state;
  // The session survives closing the app so the alert buttons still open offline.
  // The admin account is the exception: its session ends with the tab.
  const keep = state.role === "admin" ? sessionStorage : localStorage;
  const clear = state.role === "admin" ? localStorage : sessionStorage;
  clear.removeItem(SESSION_TOKEN_KEY);
  if (authToken) keep.setItem(SESSION_TOKEN_KEY, authToken);
  else keep.removeItem(SESSION_TOKEN_KEY);
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...persisted, toast: "" }));
}

function isEditingForm() {
  const active = document.activeElement;
  const form = active?.closest?.("form");
  return Boolean(form && form.dataset.submitting !== "true" && ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName));
}

function setState(next, toast) {
  state = { ...state, ...next, toast: toast || "" };
  saveState();
  if (!isEditingForm()) render();
  if (toast) {
    window.setTimeout(() => {
      state.toast = "";
      saveState();
      if (!isEditingForm()) render();
    }, 2200);
  }
}

function tr(key) {
  return copy[state.lang][key] || key;
}

function local(value) {
  if (typeof value === "string") return value;
  return value[state.lang] || value.en || value.ar || "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function generatePassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const values = new Uint32Array(14);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(values);
  } else {
    for (let index = 0; index < values.length; index += 1) {
      values[index] = Math.floor(Math.random() * 0x100000000);
    }
  }
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join("");
}

function isStaff() {
  return state.role !== "pilgrim";
}

function isAdmin() {
  return state.role === "admin";
}

async function apiRequest(path, options = {}) {
  const bases = state.apiBaseUrl ? [state.apiBaseUrl] : APP_CONFIG.apiCandidates;
  for (const base of bases) {
    try {
      const response = await fetch(`${base}${path}`, {
        ...options,
        // A stalled connection must not block the retry.
        signal: typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(API_TIMEOUT_MS) : undefined,
        headers: {
          "Content-Type": "application/json",
          ...(state.authToken ? { Authorization: `Bearer ${state.authToken}` } : {}),
          ...(options.headers || {})
        }
      });
      const payload = await response.json();
      if (response.status === 401 && !path.startsWith("/auth/")) {
        setState({ auth: false, authToken: "", screen: "home" }, tr("loginFailed"));
        return null;
      }
      if (!response.ok) return { ...payload, __httpStatus: response.status };
      if (!state.apiBaseUrl || !state.serverOnline) {
        state.apiBaseUrl = base;
        state.serverOnline = true;
        saveState();
      }
      return payload;
    } catch {
      // Try the next candidate, then fall back to local state.
    }
  }
  if (state.serverOnline) {
    state.serverOnline = false;
    saveState();
  }
  return null;
}

function isPushRole() {
  return ["contractor", "maleGuide", "femaleGuide"].includes(state.role);
}

let urgentAudioContext = null;
let urgentAlarmTimer = null;

function hasUnacknowledgedUrgentAlert() {
  return Boolean(
    state.auth &&
    isPushRole() &&
    state.alerts.some((alert) => !alert.resolved && Number(alert.stage) === 0)
  );
}

function stopUrgentAlarm() {
  if (urgentAlarmTimer) window.clearInterval(urgentAlarmTimer);
  urgentAlarmTimer = null;
}

function playUrgentAlarmPulse() {
  if (!urgentAudioContext || urgentAudioContext.state !== "running") return;

  const startAt = urgentAudioContext.currentTime;
  [880, 660].forEach((frequency, index) => {
    const oscillator = urgentAudioContext.createOscillator();
    const gain = urgentAudioContext.createGain();
    const toneStart = startAt + index * 0.34;
    const toneEnd = toneStart + 0.24;

    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(frequency, toneStart);
    gain.gain.setValueAtTime(0.0001, toneStart);
    gain.gain.exponentialRampToValueAtTime(0.14, toneStart + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, toneEnd);
    oscillator.connect(gain);
    gain.connect(urgentAudioContext.destination);
    oscillator.start(toneStart);
    oscillator.stop(toneEnd);
  });
}

function syncUrgentAlarm() {
  if (!hasUnacknowledgedUrgentAlert()) {
    stopUrgentAlarm();
    return;
  }
  if (!urgentAudioContext || urgentAudioContext.state !== "running" || urgentAlarmTimer) return;

  playUrgentAlarmPulse();
  urgentAlarmTimer = window.setInterval(playUrgentAlarmPulse, 1100);
}

function unlockUrgentAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!urgentAudioContext) urgentAudioContext = new AudioContextClass();
  if (urgentAudioContext.state === "suspended") {
    urgentAudioContext.resume().then(syncUrgentAlarm).catch(() => {});
    return;
  }
  syncUrgentAlarm();
}

function supportsPushNotifications() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function base64UrlBytes(value) {
  const padded = value.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function currentPushSubscription() {
  if (!supportsPushNotifications()) return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

async function registerPushSubscription(subscription) {
  const payload = await apiRequest("/push/subscription", {
    method: "POST",
    body: JSON.stringify(subscription.toJSON())
  });
  return Boolean(payload?.ok);
}

async function enablePushNotifications() {
  try {
    if (!supportsPushNotifications()) {
      setState({}, state.lang === "ar" ? "ثبّت التطبيق على الشاشة الرئيسية أولاً لتفعيل الإشعارات." : "Install the app on the Home Screen first to enable notifications.");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setState({ pushEnabled: false }, state.lang === "ar" ? "لم يتم السماح بإشعارات شاشة القفل." : "Lock Screen notifications were not allowed.");
      return;
    }
    const key = await apiRequest("/push/public-key");
    if (!key?.publicKey) {
      setState({ pushEnabled: false }, state.lang === "ar" ? "تعذر تفعيل الإشعارات الآن." : "Notifications could not be enabled right now.");
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlBytes(key.publicKey)
    });
    const registered = await registerPushSubscription(subscription);
    setState(
      { pushEnabled: registered },
      registered
        ? (state.lang === "ar" ? "تم تفعيل إشعارات شاشة القفل." : "Lock Screen notifications are enabled.")
        : (state.lang === "ar" ? "تعذر حفظ جهاز الإشعارات." : "The notification device could not be saved.")
    );
  } catch {
    setState({ pushEnabled: false }, state.lang === "ar" ? "تعذر تفعيل الإشعارات الآن." : "Notifications could not be enabled right now.");
  }
}

async function disablePushNotifications() {
  try {
    const subscription = await currentPushSubscription();
    if (subscription) {
      await apiRequest("/push/subscription", { method: "DELETE", body: JSON.stringify({ endpoint: subscription.endpoint }) });
      await subscription.unsubscribe();
    }
  } catch {
    // Local UI state still clears if the device is temporarily offline.
  }
  setState({ pushEnabled: false }, state.lang === "ar" ? "تم إيقاف إشعارات شاشة القفل." : "Lock Screen notifications are disabled.");
}

async function syncPushStatus() {
  if (!state.auth || !isPushRole() || !supportsPushNotifications() || Notification.permission !== "granted") return;
  const subscription = await currentPushSubscription();
  if (!subscription) return;
  const registered = await registerPushSubscription(subscription);
  if (registered && !state.pushEnabled) setState({ pushEnabled: true });
}

function ownPending(actions = state.pendingActions) {
  return actions.filter((item) => item.ownerUsername === state.username);
}

function isAlertPost(item) {
  return item.method === "POST" && item.path === "/alerts";
}

function setPending(pendingActions, toast) {
  setState({ pendingActions, syncQueue: ownPending(pendingActions).length, alerts: mergePendingAlerts(state.alerts, pendingActions) }, toast);
}

// Every alert and every read receipt is its own entry. Only a repeated change to the same record is combined.
function queueRemoteAction(method, path, body, toast = tr("toastQueued")) {
  const replaces = (item) => item.ownerUsername === state.username && item.method === method && item.path === path &&
    (method === "PUT" || path === "/profiles");
  const previous = state.pendingActions.find(replaces);
  setPending([...state.pendingActions.filter((item) => !replaces(item)), {
    id: randomId(),
    ownerUsername: state.username,
    method,
    path,
    body: method === "PUT" && previous ? { ...previous.body, ...body } : body,
    createdAt: new Date().toISOString()
  }], toast);
}

// Server alerts, plus alerts from this phone that the server does not have yet.
function mergePendingAlerts(alerts, pendingActions = state.pendingActions) {
  const own = ownPending(pendingActions);
  const waiting = own.filter(isAlertPost).map((item) => ({ ...item.body, ownerPhone: state.username, pending: true }));
  const waitingIds = new Set(waiting.map((alert) => alert.id));
  const patches = new Map(own.filter((item) => item.method === "PUT").map((item) => [item.path, item.body]));
  return [
    ...waiting,
    ...alerts
      .filter((alert) => !alert.pending && !waitingIds.has(alert.id))
      .map((alert) => ({ ...alert, ...patches.get(`/alerts/${encodeURIComponent(alert.id)}`) }))
  ];
}

let flushing = null;

function flushPendingActions() {
  if (!flushing) flushing = sendPendingActions().finally(() => { flushing = null; });
  return flushing;
}

async function sendPendingActions() {
  if (!state.authToken) return false;
  for (const item of ownPending()) {
    const result = await apiRequest(item.path, { method: item.method, body: JSON.stringify(item.body) });
    if (!result) break; // No connection: keep the order and try again on the next cycle.
    const status = result.__httpStatus;
    const refused = [400, 403, 404, 409].includes(status) && result.error !== "password_change_required";
    // An alert is never discarded. Other refused actions are, so they cannot fill the queue.
    if (status && (isAlertPost(item) || !refused)) continue;
    const remaining = state.pendingActions.filter((entry) => entry.id !== item.id);
    if (Array.isArray(result.alerts)) state.alerts = result.alerts;
    setPending(remaining, !status && isAlertPost(item) ? tr("alertSent") : "");
  }
  return ownPending().length === 0;
}

async function syncFromServer(silent = true) {
  await flushPendingActions();
  const syncingUser = state.username;
  const payload = await apiRequest("/state");
  if (!state.auth || state.username !== syncingUser) return false;
  if (!payload || payload.__httpStatus) {
    if (!silent) setState({ serverOnline: false }, tr("toastQueued"));
    return false;
  }
  if (payload.group) Object.assign(mock.group, payload.group);
  if (Array.isArray(payload.pilgrims)) mock.pilgrims = payload.pilgrims;
  if (Array.isArray(payload.announcements)) mock.announcements = payload.announcements;
  if (Array.isArray(payload.schedules)) mock.schedules = payload.schedules;
  const currentAccount = payload.currentAccount || {};
  setState(
    {
      alerts: mergePendingAlerts(payload.alerts || state.alerts),
      contacts: payload.contacts || [],
      features: payload.features || {},
      hasPassword: currentAccount.hasPassword ?? true,
      pilgrimsTotal: payload.pilgrimsTotal ?? mock.pilgrims.length,
      reads: payload.reads || state.reads,
      accounts: Array.isArray(payload.accounts) ? payload.accounts : state.accounts,
      campaigns: Array.isArray(payload.campaigns) ? payload.campaigns : state.campaigns,
      campaign: payload.campaign || null,
      username: currentAccount.username || state.username,
      displayName: currentAccount.displayName || state.displayName,
      role: currentAccount.role || state.role,
      campaignId: currentAccount.campaignId || "",
      age: currentAccount.age ?? null,
      gender: currentAccount.gender || "",
      illness: currentAccount.illness || "",
      medications: currentAccount.medications || "",
      phone: currentAccount.phone || "",
      joinedGroup: Boolean(payload.campaign),
      mustChangePassword: currentAccount.mustChangePassword ?? state.mustChangePassword,
      profile: payload.profile ? { ...emptyProfile(), ...payload.profile } : emptyProfile(),
      serverOnline: true,
      lastSyncAt: new Date().toISOString()
    },
    silent ? "" : tr("toastSynced")
  );
  return true;
}

async function updateAlertRemote(id, patch) {
  const path = `/alerts/${encodeURIComponent(id)}`;
  queueRemoteAction("PUT", path, patch, "");
  // A cycle that already started works from the older list, so run one more after it.
  if (flushing) await flushing;
  await flushPendingActions();
  return !ownPending().some((item) => item.path === path);
}

function randomId() {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function guidePhone() {
  return state.contacts[0]?.phone || APP_CONFIG.guidePhone;
}

function phoneUrl(scheme, phone, suffix = "") {
  return `${scheme}:${String(phone).replace(/[^+\d]/g, "")}${suffix}`;
}

function clockTime(value) {
  return new Date(value).toLocaleTimeString(state.lang === "ar" ? "ar" : "en", { hour: "numeric", minute: "2-digit", hour12: true });
}

// Ready-made text so the SMS is useful without any typing.
function smsBody() {
  const ar = state.lang === "ar";
  const own = state.alerts.find((alert) => !alert.resolved && alert.ownerPhone === state.username);
  const place = currentLocation() || own?.locationCoords;
  const name = state.displayName || state.username;
  const kind = own ? (own.type === "medical" ? tr("medical") : tr("lost")) : (ar ? "أحتاج المساعدة" : "I need help");
  const where = place
    ? `${ar ? "موقعي" : "My location"}${place.capturedAt ? ` (${clockTime(place.capturedAt)})` : ""}: https://maps.google.com/?q=${place.lat.toFixed(5)},${place.lng.toFixed(5)}`
    : (ar ? "الموقع غير متاح، اتصلوا بي." : "Location unavailable, please call me.");
  return `${kind}. ${ar ? "الاسم" : "Name"}: ${name}. ${where}`;
}

function openExternal(url) {
  window.location.href = url;
}

function mapsUrl(destination, fallbackQuery) {
  if (Number.isFinite(destination?.lat) && Number.isFinite(destination?.lng)) {
    return `https://maps.apple.com/?daddr=${destination.lat},${destination.lng}&dirflg=d`;
  }
  return `https://maps.apple.com/?q=${encodeURIComponent(fallbackQuery)}`;
}

function pilgrimDirectionsUrl(lat, lng, origin) {
  const params = new URLSearchParams({
    api: "1",
    destination: `${lat},${lng}`,
    travelmode: "driving",
    dir_action: "navigate"
  });
  if (origin) params.set("origin", `${origin.lat},${origin.lng}`);
  return `https://www.google.com/maps/dir/?${params}`;
}

function currentLocation() {
  return state.geoLocation;
}

function isFresh(location) {
  return Boolean(location?.capturedAt) && Date.now() - Date.parse(location.capturedAt) < FRESH_LOCATION_MS;
}

function readPosition(options) {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: Math.round(position.coords.accuracy),
        capturedAt: new Date(Math.min(position.timestamp || Date.now(), Date.now())).toISOString()
      }),
      () => resolve(null),
      options
    );
  });
}

async function locateDevice() {
  if (!state.locationConsent || !navigator.geolocation) {
    setState({ locationStatus: "unavailable" }, tr("locationUnavailable"));
    return null;
  }
  setState({ locationStatus: "locating" });
  // GPS first; indoors or in dense crowds fall back to the network position.
  const geoLocation = await readPosition({ enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }) ||
    await readPosition({ enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 });
  if (!state.locationConsent) return null;
  if (geoLocation) setState({ geoLocation, locationStatus: "ready" }, tr("locationReady"));
  else setState({ locationStatus: "unavailable" }, tr("locationUnavailable"));
  return geoLocation;
}

function distanceKm(a, b) {
  if (!a || !b) return null;
  const toRad = (value) => (value * Math.PI) / 180;
  const radius = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const hav =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return radius * 2 * Math.atan2(Math.sqrt(hav), Math.sqrt(1 - hav));
}

function distanceLabel(km) {
  if (km == null) return "";
  if (km < 1) {
    return state.lang === "ar" ? `${Math.round(km * 1000)} م` : `${Math.round(km * 1000)} m`;
  }
  return state.lang === "ar" ? `${km.toFixed(1)} كم` : `${km.toFixed(1)} km`;
}

function locationPanel() {
  const location = currentLocation();
  const status = state.locationStatus === "locating"
    ? tr("locating")
    : location
      ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)} · ±${location.accuracy || 0} m${location.capturedAt ? ` · ${clockTime(location.capturedAt)}` : ""}`
      : tr("locationUnavailable");
  return `
    <section class="panel stack">
      <div class="split-row">
        <div>
          <h2>${state.lang === "ar" ? "موقع الجهاز" : "Device location"}</h2>
          <div class="muted">${status}</div>
        </div>
        <span class="chip ${location ? "ok" : "warn"}">${location ? tr("locationReady") : tr("locationConsent")}</span>
      </div>
      <button class="secondary" data-action="set-location" ${state.locationStatus === "locating" ? "disabled" : ""}>${tr("setLocation")}</button>
    </section>
  `;
}

let cardCode = "";
let cardSheet = null;
let accountQuery = "";

function readCardLink() {
  const code = new URLSearchParams(window.location.hash?.slice(1) || "").get("card");
  if (!code) return;
  cardCode = code;
  // The code signs a pilgrim in, so it does not stay in the address bar or the history.
  window.history?.replaceState?.(null, "", window.location.pathname);
  signInWithCard();
}

let cardSignIn = null;

function signInWithCard() {
  if (!cardCode || cardSignIn) return cardSignIn;
  cardSignIn = (async () => {
    if (state.auth && isStaff() && !confirm(state.lang === "ar" ? "ستخرج من حسابك وتدخل بحساب الحاج صاحب البطاقة. هل تريد المتابعة؟" : "You will be signed out and signed in as the pilgrim on this card. Continue?")) {
      cardCode = "";
      return;
    }
    const payload = await apiRequest("/auth/card", { method: "POST", body: JSON.stringify({ card: cardCode }) });
    if (!payload) {
      setState({}, state.lang === "ar" ? "لا توجد شبكة. سندخل بالبطاقة تلقائياً عند عودتها." : "No network. The card will sign you in when it returns.");
      return;
    }
    if (payload.token) {
      cardCode = "";
      await startSession(payload);
    } else if (payload.__httpStatus !== 429 && payload.__httpStatus < 500) {
      cardCode = "";
      if (!state.auth) setState({}, state.lang === "ar" ? "هذه البطاقة لم تعد صالحة. اطلب بطاقة جديدة من المتعهد." : "This card is no longer valid. Ask your organizer for a new one.");
    }
  })().finally(() => { cardSignIn = null; });
  return cardSignIn;
}

async function startSession(payload) {
  const role = payload.role || "pilgrim";
  setState({
    auth: true,
    authToken: payload.token,
    username: payload.username,
    displayName: payload.displayName || payload.username,
    role,
    mustChangePassword: Boolean(payload.mustChangePassword),
    accounts: [],
    campaigns: [],
    campaign: null,
    campaignId: "",
    age: null,
    gender: "",
    illness: "",
    medications: "",
    phone: "",
    profile: emptyProfile(),
    reads: [],
    alerts: [],
    contacts: [],
    geoLocation: null,
    joinedGroup: false,
    syncQueue: state.pendingActions.filter((item) => item.ownerUsername === payload.username).length,
    screen: role === "admin" ? "accounts" : role === "pilgrim" ? "home" : "dashboard"
  }, tr("toastSaved"));
  await syncFromServer(true);
  if (state.screen === "accounts") await loadAccounts();
  await syncPushStatus();
}

function managesAccounts() {
  return isAdmin() || (state.role === "contractor" && Boolean(state.features.cards));
}

// The new server sends accounts in pages; version 14 sends the whole list with the state.
async function loadAccounts(more = false) {
  if (!managesAccounts() || !state.features.pagedAccounts) return;
  const offset = more ? state.accounts.length : 0;
  const payload = await apiRequest(`/admin/accounts?${new URLSearchParams({ q: accountQuery, offset: String(offset) })}`);
  if (payload?.accounts) setState({ accounts: more ? [...state.accounts, ...payload.accounts] : payload.accounts, accountsTotal: payload.total });
}

function showAccounts(payload, toast) {
  if (!state.features.pagedAccounts) return setState({ accounts: payload.accounts || [] }, toast);
  setState({}, toast);
  return loadAccounts();
}

function cardPanel() {
  if (!cardSheet) return "";
  const ar = state.lang === "ar";
  return `
    <section class="panel stack card-sheet">
      <h2>${escapeHtml(cardSheet.name)}</h2>
      <div class="grid">
        <figure class="print-card">
          <strong>${ar ? "بطاقة الدخول" : "Sign-in card"}</strong>
          <img src="${escapeHtml(cardSheet.cardQr)}" alt="" />
          <figcaption>${ar ? "افتح كاميرا الهاتف ووجّهها إلى الرمز. احتفظ بالبطاقة ولا تعطها لأحد." : "Point your phone camera at the code. Keep this card private."}</figcaption>
        </figure>
        <figure class="print-card">
          <strong>${ar ? "سوار الحاج" : "Wristband"}</strong>
          <img src="${escapeHtml(cardSheet.wristbandQr)}" alt="" />
          <figcaption>${ar ? "إذا وجدت هذا الحاج تائهاً، امسح الرمز واتصل بفريقه." : "If you find this pilgrim lost, scan the code to call their team."}<br /><span dir="ltr">Lost pilgrim? Scan to call the guide.</span></figcaption>
        </figure>
      </div>
      <div class="status-row no-print">
        <button class="primary" data-action="print-card">${ar ? "طباعة" : "Print"}</button>
        <button class="secondary" data-action="close-card">${ar ? "إغلاق" : "Close"}</button>
      </div>
      <p class="muted no-print">${ar ? "اطبعيها الآن. رمز الدخول لا يظهر مرة ثانية، ويمكن إصدار بطاقة جديدة في أي وقت." : "Print it now. The sign-in code is not shown again, but you can issue a new card at any time."}</p>
    </section>
  `;
}

function appShell(content) {
  const dir = state.lang === "ar" ? "rtl" : "ltr";
  document.documentElement.lang = state.lang;
  document.documentElement.dir = dir;
  const nav = state.auth ? bottomNav() : "";
  return `
    <div class="app-shell ${state.senior ? "senior" : ""}" dir="${dir}">
      ${topbar()}
      <main class="main">
        ${!state.online ? `<div class="offline-banner">${tr("offlineNote")} · ${tr("syncQueue")}: ${state.syncQueue}</div>` : ""}
        ${state.toast ? `<div class="offline-banner">${escapeHtml(state.toast)}</div>` : ""}
        ${content}
      </main>
      ${nav}
    </div>
  `;
}

function topbar() {
  return `
    <header class="topbar">
      <div class="brand-row">
        <div class="brand-lockup">
          <div class="logo"><img src="./assets/app-icon.png" alt="" /></div>
          <div>
            <div class="brand-title">${tr("appName")}</div>
          </div>
        </div>
        <button class="pill" data-action="toggle-lang">${tr("language")}</button>
      </div>
      ${state.auth ? `
        <div class="toolbar" aria-label="${tr("assignedRole")}">
          <span class="pill">${escapeHtml(state.displayName || state.username)}</span>
          <span class="pill active">${local(roles[state.role])}</span>
          <span class="pill ${state.online ? "active" : ""}">${state.online ? tr("online") : tr("offline")}</span>
          <button class="pill ${state.serverOnline ? "active" : ""}" data-action="sync-server">${state.serverOnline ? tr("serverOnline") : tr("serverOffline")}</button>
          <button class="pill ${state.senior ? "active" : ""}" data-action="toggle-senior">${tr("seniorMode")}</button>
          <button class="pill" data-action="logout">${tr("logout")}</button>
        </div>
      ` : ""}
    </header>
  `;
}

function bottomNav() {
  const pilgrimTabs = [
    ["home", "⌂", tr("home")],
    ["emergency", "!", tr("emergency")],
    ["journey", "⇢", tr("journey")],
    ["library", "☰", tr("library")],
    ["profile", "○", tr("profile")]
  ];
  const staffTabs = [
    ["dashboard", "!", tr("dashboard")],
    ["groups", "▦", tr("groups")],
    ["pilgrims", "☷", tr("pilgrims")],
    ["comms", "◉", tr("comms")],
    ["privacy", "○", tr("privacy")]
  ];
  if (managesAccounts()) staffTabs.splice(1, 0, ["accounts", "＋", tr("accounts")]);
  const adminTabs = [
    ["accounts", "▦", tr("accounts")],
    ["dashboard", "!", tr("dashboard")],
    ["groups", "⌂", tr("groups")],
    ["pilgrims", "☷", tr("pilgrims")],
    ["comms", "◉", tr("comms")],
    ["privacy", "○", tr("privacy")]
  ];
  const tabs = isAdmin() ? adminTabs : isStaff() ? staffTabs : pilgrimTabs;
  return `
    <nav class="bottom-nav ${tabs.length > 5 ? "admin-nav" : ""}" aria-label="Main">
      ${tabs
        .map(([screen, icon, label]) => `<button class="tab ${state.screen === screen ? "active" : ""}" data-action="screen" data-screen="${screen}"><strong>${icon}</strong><span>${label}</span></button>`)
        .join("")}
    </nav>
  `;
}

function renderLogin() {
  return appShell(`
    <section class="hero">
      <h1>${tr("appName")}</h1>
      <p>${tr("tagline")}</p>
    </section>
    <form class="form-panel stack" data-form="login">
      <h2>${tr("login")}</h2>
      <label>
        <span class="label">${tr("username")}</span>
        <input class="input" id="username" type="text" autocomplete="username" maxlength="60" value="${escapeHtml(state.username)}" required />
      </label>
      <label>
        <span class="label">${tr("password")}</span>
        <input class="input" id="password" type="password" inputmode="text" autocomplete="current-password" minlength="4" maxlength="128" required />
      </label>
      <button class="primary full" type="submit">${tr("signIn")}</button>
      <p class="muted small">${state.lang === "ar" ? "الحاج يدخل بمسح بطاقته بكاميرا الهاتف، دون اسم أو كلمة مرور." : "Pilgrims sign in by scanning their card with the phone camera. No name or password needed."}</p>
    </form>
  `);
}

function renderHome() {
  return `
    <section class="grid">
      <button class="danger full alert-button" data-action="quick-alert" data-type="lost">${tr("lost")}</button>
      <button class="danger full alert-button" data-action="quick-alert" data-type="medical">${tr("medical")}</button>
    </section>
    ${alertsPanel()}
    <section class="hero section">
      <h1>${tr("appName")}</h1>
      <p>${tr("tagline")}</p>
    </section>
    ${locationPanel()}
    ${groupJoinPanel()}
    ${announcementsPanel(true)}
    ${schedulePanel()}
  `;
}

function groupJoinPanel() {
  if (!state.campaign) {
    return `<section class="panel stack"><h2>${state.lang === "ar" ? "الحملة" : "Campaign"}</h2><div class="empty">${state.lang === "ar" ? "لم يتم ربط حسابك بحملة بعد. راجع مديرة المنصة." : "Your account has not been assigned to a campaign yet."}</div></section>`;
  }
  return `
    <section class="panel stack">
      <div class="split-row">
        <div>
          <h2>${state.lang === "ar" ? "حملتي" : "My campaign"}</h2>
          <div class="muted">${escapeHtml(state.campaign.name)} · ${escapeHtml(state.campaign.code)}</div>
        </div>
        <span class="chip ok">${tr("joined")}</span>
      </div>
      <div class="muted">${escapeHtml(state.campaign.hotel || "")} ${state.campaign.gathering ? `· ${escapeHtml(state.campaign.gathering)}` : ""}</div>
    </section>
  `;
}

function alertsPanel() {
  const active = state.alerts.filter((alert) => !alert.resolved);
  return `
    <section class="section stack">
      <h2>${tr("activeAlerts")}</h2>
      ${active.length ? active.map(alertCard).join("") : `<div class="empty">${tr("noAlerts")}</div>`}
    </section>
  `;
}

function alertCard(alert) {
  const stages = mock.alertStages[state.lang];
  const km = alert.locationCoords ? distanceKm(currentLocation(), alert.locationCoords) : null;
  const pilgrim = mock.pilgrims.find((item) => item.username === alert.ownerPhone);
  const pressed = alert.pressedAt || (alert.pending ? alert.createdAt : "");
  const locationAge = alert.locationCoords?.capturedAt && pressed ? Date.parse(pressed) - Date.parse(alert.locationCoords.capturedAt) : 0;
  const deliveredLate = !alert.pending && pressed && Date.parse(alert.createdAt) - Date.parse(pressed) > REPEAT_PRESS_MS;
  return `
    <article class="alert-card ${alert.type === "medical" ? "medical" : ""}">
      <div class="split-row">
        <div>
          <strong>${alert.type === "medical" ? tr("medical") : tr("lost")}</strong>
          <div class="muted small">${escapeHtml(alert.person)} · ${new Date(alert.createdAt).toLocaleString(state.lang === "ar" ? "ar" : "en")}</div>
          <div class="muted small">${escapeHtml(alert.location)}</div>
          ${locationAge > REPEAT_PRESS_MS ? `<div class="chip warn">${tr("lastKnown")} ${durationLabel(locationAge)}</div>` : ""}
          ${deliveredLate ? `<div class="chip warn">${tr("pressedAt")} ${clockTime(pressed)}</div>` : ""}
          ${isStaff() && pilgrim ? `<div class="muted small">${state.lang === "ar" ? "العمر" : "Age"}: ${pilgrim.age ?? "-"} · ${state.lang === "ar" ? "المرض" : "Illness"}: ${escapeHtml(pilgrim.illness || "-")} · ${state.lang === "ar" ? "الأدوية" : "Medications"}: ${escapeHtml(pilgrim.medications || "-")}</div>` : ""}
          ${isStaff() && pilgrim?.phone ? `<div class="muted small">${tr("phone")}: ${escapeHtml(pilgrim.phone)}</div>` : ""}
          ${km == null ? "" : `<div class="chip warn">${tr("distanceFromMe")}: ${distanceLabel(km)}</div>`}
        </div>
        ${alert.pending ? "" : `<span class="chip danger">${stages[alert.stage]}</span>`}
      </div>
      ${alert.pending ? `<div class="offline-banner" role="alert">${tr("alertPending")}</div>` : `<div class="timeline">
        ${stages
          .map((stage, index) => `<div class="timeline-item ${index <= alert.stage ? "done" : ""}"><span class="dot"></span><span>${stage}</span></div>`)
          .join("")}
      </div>`}
      <div class="status-row">
        ${isStaff() && alert.stage < stages.length - 1 ? `<button class="secondary" data-action="advance-alert" data-id="${escapeHtml(alert.id)}">${tr("statusNext")}</button>` : ""}
        ${isStaff() ? `<button class="primary" data-action="resolve-alert" data-id="${escapeHtml(alert.id)}">${tr("resolve")}</button>` : ""}
        ${isStaff() && alert.locationCoords ? `<button class="secondary" data-action="open-alert-map" data-lat="${alert.locationCoords.lat}" data-lng="${alert.locationCoords.lng}">${state.lang === "ar" ? "فتح مسار الوصول إلى الحاج" : "Open route to pilgrim"}</button>` : ""}
        ${isStaff()
          ? (pilgrim?.phone ? `<button class="ghost" data-action="call-pilgrim" data-phone="${escapeHtml(pilgrim.phone)}">${tr("callPilgrim")}</button>` : "")
          : contactButtons("ghost")}
      </div>
    </article>
  `;
}

function durationLabel(milliseconds) {
  const minutes = Math.round(milliseconds / 60000);
  const ar = state.lang === "ar";
  if (minutes < 60) return `${minutes} ${ar ? "دقيقة" : "min"}`;
  return `${Math.round(minutes / 60)} ${ar ? "ساعة" : "h"}`;
}

function contactButtons(style) {
  if (!guidePhone()) return `<div class="muted">${tr("noGuidePhone")}</div>`;
  return `
        <button class="${style}" data-action="fallback-call">${tr("callGuide")}</button>
        <button class="${style}" data-action="fallback-sms">${tr("smsFallback")}</button>
  `;
}

function renderEmergency() {
  return `
    ${state.alerts.some((alert) => !alert.resolved) ? alertsPanel() : ""}
    <section class="panel stack">
      <h1 class="screen-title">${tr("emergency")}</h1>
      <p class="muted">${tr("alertStatus")}</p>
      <form data-form="alert-notes"><label>
        <span class="label">${state.lang === "ar" ? "ملاحظات اختيارية" : "Optional notes"}</span>
        <textarea class="textarea" id="alertNotes" placeholder="${state.lang === "ar" ? "مثال: أنا قرب بوابة 79" : "Example: I am near Gate 79"}"></textarea>
      </label></form>
      <div class="grid">
        <button class="danger alert-button" data-action="create-alert" data-type="lost">${tr("lost")}</button>
        <button class="danger alert-button" data-action="create-alert" data-type="medical">${tr("medical")}</button>
      </div>
      <div class="grid">
        ${contactButtons("ghost")}
      </div>
    </section>
  `;
}

function renderJourney() {
  if (!state.campaign) return `${groupJoinPanel()}${schedulePanel()}`;
  return `
    <section class="panel stack">
      <h1 class="screen-title">${tr("journey")}</h1>
      <div class="card stack">
        <strong>${tr("hotelNav")}</strong>
        <div>${escapeHtml(state.campaign.hotel || "-")}</div>
        <p class="muted">${tr("navPlaceholder")}</p>
        <button class="secondary" data-action="open-map" data-map="hotel">${tr("hotelNav")}</button>
      </div>
      <div class="card stack">
        <strong>${tr("gatheringNav")}</strong>
        <div>${escapeHtml(state.campaign.gathering || "-")}</div>
        <p class="muted">${tr("navPlaceholder")}</p>
        <button class="secondary" data-action="open-map" data-map="gathering">${tr("gatheringNav")}</button>
      </div>
    </section>
    ${schedulePanel()}
  `;
}

function schedulePanel() {
  return `
    <section class="section stack">
      <h2>${tr("schedules")}</h2>
      ${mock.schedules
        .map((item) => `<div class="card split-row"><strong>${escapeHtml(item.time)}</strong><span>${escapeHtml(local(item))}</span></div>`)
        .join("")}
    </section>
  `;
}

function announcementsPanel(compact = false) {
  const items = compact ? mock.announcements.slice(0, 2) : mock.announcements;
  return `
    <section class="section stack">
      <h2>${tr("announcements")}</h2>
      ${items
        .map((item) => {
          const read = state.reads.includes(item.id);
          return `<article class="card">
            <div class="split-row">
              <div>${escapeHtml(local(item))}</div>
              <span class="chip ${read ? "ok" : "warn"}">${read ? tr("read") : "New"}</span>
            </div>
            <button class="mini-button" data-action="mark-read" data-id="${escapeHtml(item.id)}">${tr("markRead")}</button>
          </article>`;
        })
        .join("")}
    </section>
  `;
}

function renderLibrary() {
  const sections = [
    ["rituals", tr("rituals")],
    ["prayers", tr("prayers")],
    ["health", tr("health")],
    ["safety", tr("safety")]
  ];
  return `
    <section class="panel">
      <h1 class="screen-title">${tr("library")}</h1>
    </section>
    <section class="section grid">
      ${sections
        .map(([key, title]) => `<article class="card">
          <h2>${title}</h2>
          <ul>${mock.content[key][state.lang].map((item) => `<li>${item}</li>`).join("")}</ul>
        </article>`)
        .join("")}
    </section>
  `;
}

function renderProfile() {
  return `
    <section class="panel stack">
      <h1 class="screen-title">${tr("profile")}</h1>
      <div class="card stack">
        <strong>${escapeHtml(state.displayName || state.username)}</strong>
        <div class="muted">${state.lang === "ar" ? "الحملة" : "Campaign"}: ${escapeHtml(state.campaign?.name || (state.lang === "ar" ? "غير معيّنة" : "Not assigned"))}</div>
        <div class="grid compact-grid">
          <div><span class="label">${state.lang === "ar" ? "العمر" : "Age"}</span><div>${state.age ?? "-"}</div></div>
          <div><span class="label">${state.lang === "ar" ? "الجنس" : "Gender"}</span><div>${escapeHtml(state.gender === "male" ? (state.lang === "ar" ? "ذكر" : "Male") : state.gender === "female" ? (state.lang === "ar" ? "أنثى" : "Female") : "-")}</div></div>
          <div><span class="label">${state.lang === "ar" ? "المرض" : "Illness"}</span><div>${escapeHtml(state.illness || "-")}</div></div>
          <div><span class="label">${state.lang === "ar" ? "الأدوية" : "Medications"}</span><div>${escapeHtml(state.medications || "-")}</div></div>
        </div>
      </div>
      <form class="stack" data-form="profile">
        <label><span class="label">${state.lang === "ar" ? "الاسم" : "Name"}</span><input class="input" id="profileName" value="${escapeHtml(state.lang === "ar" ? state.profile.nameAr : state.profile.nameEn)}" /></label>
        <label><span class="label">${tr("phone")}</span><input class="input" id="profilePhone" value="${escapeHtml(state.profile.phone)}" /></label>
        <label><span class="label">${state.lang === "ar" ? "الجواز" : "Passport"}</span><input class="input" id="profilePassport" value="${escapeHtml(state.profile.passport)}" /></label>
        <label><span class="label">${state.lang === "ar" ? "الغرفة" : "Room"}</span><input class="input" id="profileRoom" value="${escapeHtml(state.profile.room)}" /></label>
        <label><span class="label">${state.lang === "ar" ? "ملاحظات صحية" : "Health notes"}</span><textarea class="textarea" id="profileConditions">${escapeHtml(state.profile.conditions)}</textarea></label>
        <button class="primary" type="submit">${tr("save")}</button>
      </form>
    </section>
    ${state.hasPassword ? passwordChangePanel(false) : ""}
    ${privacyPanel()}
  `;
}

function privacyPanel() {
  return `
    <section class="section stack">
      <h2>${tr("privacy")}</h2>
      <div class="card stack">
        <strong>${tr("locationConsent")}</strong>
        <p class="muted">${state.lang === "ar" ? "تستخدم مشاركة الموقع فقط أثناء الرحلة ولمساعدة المرشد عند البلاغات." : "Location sharing is used only during the trip and to help guides during alerts."}</p>
        <button class="${state.locationConsent ? "secondary" : "primary"}" data-action="toggle-location">${state.locationConsent ? tr("pauseLocation") : tr("allowLocation")}</button>
      </div>
      <div class="card stack">
        <strong>${tr("privacyPolicy")}</strong>
        <p class="muted">${state.lang === "ar" ? "يعرض التطبيق سياسة الخصوصية داخل التطبيق، ويجب رفع نسخة عامة على موقع قبل النشر في المتاجر." : "The app includes an in-app privacy policy, and a public hosted copy is required before store submission."}</p>
        <button class="secondary" data-action="privacy-policy">${tr("privacyPolicy")}</button>
      </div>
      <div class="card stack">
        <strong>${tr("support")}</strong>
        <p class="muted">${APP_CONFIG.supportEmail}</p>
        <button class="secondary" data-action="support-email">${tr("support")}</button>
      </div>
      ${isAdmin() ? "" : `<div class="card stack">
        <strong>${tr("deleteTrip")}</strong>
        <p class="muted">${state.lang === "ar" ? "يحذف الحساب والملف والبلاغات والقراءات من الخادم، ثم يمسح النسخة المحلية من هذا الجهاز." : "This deletes the account, profile, alerts, and reads from the server, then clears this device."}</p>
        <button class="danger" data-action="delete-data">${tr("deleteAccount")}</button>
      </div>`}
    </section>
  `;
}

function renderDashboard() {
  const active = state.alerts.filter((alert) => !alert.resolved);
  return `
    <section class="panel stack">
      <h1 class="screen-title">${tr("dashboard")}</h1>
      <div class="grid">
        <div class="card"><strong>${active.length}</strong><div class="muted">${tr("activeAlerts")}</div></div>
        <div class="card"><strong>${state.pilgrimsTotal || mock.pilgrims.length}</strong><div class="muted">${tr("pilgrims")}</div></div>
        <div class="card"><strong>${state.syncQueue}</strong><div class="muted">${tr("syncQueue")}</div></div>
      </div>
    </section>
    ${pushNotificationPanel()}
    ${locationPanel()}
    ${alertsPanel()}
    <section class="section grid">
      ${contactButtons("secondary")}
    </section>
  `;
}

function pushNotificationPanel() {
  if (!isPushRole()) return "";
  const supported = supportsPushNotifications();
  const enabled = supported && Notification.permission === "granted" && state.pushEnabled;
  return `
    <section class="section panel stack">
      <div class="split-row">
        <div>
          <h2>${state.lang === "ar" ? "إشعارات شاشة القفل" : "Lock Screen notifications"}</h2>
          <div class="muted">${enabled
            ? (state.lang === "ar" ? "مفعّلة للتوهان والعارض الصحي" : "Enabled for lost and medical alerts")
            : (state.lang === "ar" ? "فعّلها لاستلام التنبيهات العاجلة" : "Enable urgent alert notifications")}</div>
        </div>
        <span class="chip ${enabled ? "ok" : "warn"}">${enabled ? tr("active") : tr("inactive")}</span>
      </div>
      <button class="${enabled ? "secondary" : "primary"}" data-action="${enabled ? "disable-push" : "enable-push"}">${enabled
        ? (state.lang === "ar" ? "إيقاف الإشعارات" : "Disable notifications")
        : (state.lang === "ar" ? "تفعيل الإشعارات" : "Enable notifications")}</button>
    </section>
  `;
}

function renderGroups() {
  if (isAdmin()) {
    return `
      <section class="panel stack">
        <div class="split-row">
          <div><h1 class="screen-title">${state.lang === "ar" ? "إدارة الحملات" : "Campaign management"}</h1><p class="muted">${state.lang === "ar" ? "أنشئي الحملات ثم اربطي الحسابات بها من شاشة الحسابات." : "Create campaigns, then assign accounts from the accounts screen."}</p></div>
          <span class="chip ok">${state.campaigns.length}</span>
        </div>
        <form class="stack" data-form="create-campaign">
          <h2>${state.lang === "ar" ? "إنشاء حملة" : "Create campaign"}</h2>
          <div class="grid">
            <label><span class="label">${state.lang === "ar" ? "اسم الحملة" : "Campaign name"}</span><input class="input" name="name" maxlength="120" required /></label>
            <label><span class="label">${tr("groupCode")}</span><input class="input" name="code" maxlength="30" placeholder="AH-2026" required /></label>
            <label><span class="label">${state.lang === "ar" ? "الفندق" : "Hotel"}</span><input class="input" name="hotel" maxlength="200" /></label>
            <label><span class="label">${state.lang === "ar" ? "نقطة التجمع" : "Gathering point"}</span><input class="input" name="gathering" maxlength="200" /></label>
          </div>
          <button class="primary" type="submit">${state.lang === "ar" ? "إنشاء الحملة" : "Create campaign"}</button>
        </form>
      </section>
      <section class="section stack">
        ${state.campaigns.map((campaign) => `
          <form class="card stack" data-form="update-campaign" data-campaign-id="${escapeHtml(campaign.id)}">
            <div class="split-row">
              <div><strong>${escapeHtml(campaign.name)}</strong><div class="muted">${escapeHtml(campaign.code)}</div></div>
              <span class="chip ${campaign.active ? "ok" : "danger"}">${campaign.active ? tr("active") : tr("inactive")}</span>
            </div>
            <div class="grid">
              <label><span class="label">${state.lang === "ar" ? "اسم الحملة" : "Campaign name"}</span><input class="input" name="name" maxlength="120" value="${escapeHtml(campaign.name)}" required /></label>
              <label><span class="label">${tr("groupCode")}</span><input class="input" name="code" maxlength="30" value="${escapeHtml(campaign.code)}" required /></label>
              <label><span class="label">${state.lang === "ar" ? "الفندق" : "Hotel"}</span><input class="input" name="hotel" maxlength="200" value="${escapeHtml(campaign.hotel || "")}" /></label>
              <label><span class="label">${state.lang === "ar" ? "نقطة التجمع" : "Gathering point"}</span><input class="input" name="gathering" maxlength="200" value="${escapeHtml(campaign.gathering || "")}" /></label>
              <label class="toggle-row"><input name="active" type="checkbox" ${campaign.active ? "checked" : ""} /><span>${tr("active")}</span></label>
            </div>
            <div class="status-row">
              <button class="secondary" type="submit">${tr("save")}</button>
              <button class="danger" type="button" data-action="delete-campaign" data-campaign-id="${escapeHtml(campaign.id)}">${state.lang === "ar" ? "حذف الحملة" : "Delete campaign"}</button>
            </div>
          </form>
        `).join("") || `<div class="empty">${state.lang === "ar" ? "لا توجد حملات بعد." : "No campaigns yet."}</div>`}
      </section>
    `;
  }

  if (!state.campaign) return groupJoinPanel();
  return `
    <section class="panel stack">
      <h1 class="screen-title">${tr("manageGroup")}</h1>
      <div class="card">
        <strong>${escapeHtml(state.campaign.name)}</strong>
        <div class="muted">${tr("groupCode")}: ${escapeHtml(state.campaign.code)}</div>
        <div class="muted">${escapeHtml(state.campaign.hotel || "-")} · ${escapeHtml(state.campaign.gathering || "-")}</div>
      </div>
      <div class="grid">
        <button class="secondary" data-action="open-map" data-map="hotel">${tr("hotelNav")}</button>
        <button class="secondary" data-action="open-map" data-map="gathering">${tr("gatheringNav")}</button>
      </div>
    </section>
    ${schedulePanel()}
  `;
}

function renderPilgrims() {
  return `
    <section class="panel stack">
      <h1 class="screen-title">${tr("pilgrims")}</h1>
      ${state.pilgrimsTotal > mock.pilgrims.length ? `<p class="muted">${state.lang === "ar" ? `يظهر ${mock.pilgrims.length} من ${state.pilgrimsTotal}. ابحثي عن الباقين في شاشة الحسابات.` : `Showing ${mock.pilgrims.length} of ${state.pilgrimsTotal}. Search the accounts screen for the rest.`}</p>` : ""}
      ${mock.pilgrims
        .map((p) => {
          const latestLocation = state.alerts.find((alert) => alert.ownerPhone === p.username && alert.locationCoords)?.locationCoords;
          return `<article class="card stack">
          <div class="split-row">
          <div>
            <strong>${escapeHtml(local(p))}</strong>
            <div class="muted">${escapeHtml(p.id)} · ${state.lang === "ar" ? "غرفة" : "Room"} ${escapeHtml(p.room)}</div>
            <div class="muted">${state.lang === "ar" ? "العمر" : "Age"}: ${p.age ?? "-"} · ${state.lang === "ar" ? "الجنس" : "Gender"}: ${escapeHtml(p.gender || "-")}</div>
            <div class="muted">${state.lang === "ar" ? "المرض" : "Illness"}: ${escapeHtml(p.illness || "-")}</div>
            <div class="muted">${state.lang === "ar" ? "الأدوية" : "Medications"}: ${escapeHtml(p.medications || "-")}</div>
            ${p.phone ? `<div class="muted">${tr("phone")}: ${escapeHtml(p.phone)}</div>` : ""}
          </div>
          ${latestLocation ? `<button class="secondary" data-action="open-alert-map" data-lat="${latestLocation.lat}" data-lng="${latestLocation.lng}">${state.lang === "ar" ? "فتح مسار الوصول إلى الحاج" : "Open route to pilgrim"}</button>` : ""}
          </div>
        </article>`;
        })
        .join("")}
    </section>
  `;
}

function renderComms() {
  return `${announcementsPanel(false)}${schedulePanel()}<section class="section panel"><h2>${tr("messagesCenter")}</h2><p class="muted">${state.lang === "ar" ? "تعرض هذه الشاشة رسائل الحملة والجداول مع تتبع القراءة والمزامنة بين أجهزة الفريق." : "This screen shows campaign messages and schedules with read tracking and team-device synchronization."}</p></section>`;
}

function roleOptions(selected) {
  return Object.entries(roles)
    .filter(([value]) => isAdmin() || ["pilgrim", "maleGuide", "femaleGuide"].includes(value))
    .map(([value, label]) => `<option value="${value}" ${selected === value ? "selected" : ""}>${local(label)}</option>`)
    .join("");
}

function campaignOptions(selected = "") {
  const empty = `<option value="">${state.lang === "ar" ? "بدون حملة" : "No campaign"}</option>`;
  return empty + state.campaigns
    .map((campaign) => `<option value="${escapeHtml(campaign.id)}" ${selected === campaign.id ? "selected" : ""}>${escapeHtml(campaign.name)} · ${escapeHtml(campaign.code)}</option>`)
    .join("");
}

function genderOptions(selected = "") {
  const options = [
    ["", state.lang === "ar" ? "غير محدد" : "Not specified"],
    ["male", state.lang === "ar" ? "ذكر" : "Male"],
    ["female", state.lang === "ar" ? "أنثى" : "Female"]
  ];
  return options.map(([value, label]) => `<option value="${value}" ${selected === value ? "selected" : ""}>${label}</option>`).join("");
}

function passwordChangePanel(required = false) {
  return `
    <section class="panel stack">
      <div class="split-row">
        <h1 class="screen-title">${tr("changePassword")}</h1>
        ${required ? `<span class="chip warn">${state.lang === "ar" ? "مطلوب عند أول دخول" : "Required on first sign-in"}</span>` : ""}
      </div>
      <form class="stack" data-form="change-password">
        <label><span class="label">${tr("currentPassword")}</span><input class="input" name="currentPassword" type="password" autocomplete="current-password" minlength="4" maxlength="128" required /></label>
        <label><span class="label">${tr("newPassword")}</span><input class="input" name="newPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required /></label>
        <label><span class="label">${state.lang === "ar" ? "تأكيد كلمة المرور" : "Confirm password"}</span><input class="input" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required /></label>
        <button class="primary" type="submit">${tr("changePassword")}</button>
      </form>
    </section>
  `;
}

function renderAccounts() {
  const paged = Boolean(state.features.pagedAccounts);
  const pilgrimOptional = state.features.cards ? (state.lang === "ar" ? " (اختياري للحاج)" : " (optional for pilgrims)") : "";
  const campaignField = (selected) => isAdmin()
    ? `<label><span class="label">${state.lang === "ar" ? "الحملة" : "Campaign"}</span><select class="select" name="campaignId">${campaignOptions(selected)}</select></label>`
    : "";
  return `
    ${cardPanel()}
    <section class="panel stack">
      <div class="split-row">
        <div><h1 class="screen-title">${tr("accounts")}</h1><p class="muted">${state.lang === "ar" ? "إنتِ تنشئين اسم الدخول والباسورد وتحددين الدور." : "Create each login and assign its role here."}</p></div>
        <span class="chip ok">${paged ? state.accountsTotal : state.accounts.length}</span>
      </div>
      <form class="stack" data-form="create-account">
        <h2>${tr("createAccount")}</h2>
        <div class="grid">
          <label><span class="label">${tr("displayName")}</span><input class="input" name="displayName" maxlength="100" required /></label>
          <label><span class="label">${tr("username")}${pilgrimOptional}</span><input class="input" name="username" autocomplete="off" minlength="3" maxlength="60" ${pilgrimOptional ? "" : "required"} /></label>
          <label><span class="label">${tr("phone")}</span><input class="input" name="phone" type="tel" maxlength="30" inputmode="tel" /></label>
          <label>
            <span class="label">${tr("password")}${pilgrimOptional}</span>
            <div class="password-controls">
              <input class="input" name="password" type="text" autocomplete="new-password" minlength="8" maxlength="128" ${pilgrimOptional ? "" : "required"} />
              <button class="secondary generate-button" type="button" data-action="generate-password" title="${tr("generatePassword")}">↻ <span>${tr("generatePassword")}</span></button>
            </div>
          </label>
          <label><span class="label">${tr("assignedRole")}</span><select class="select" name="role">${roleOptions("pilgrim")}</select></label>
          ${campaignField("")}
          <label><span class="label">${state.lang === "ar" ? "العمر (اختياري)" : "Age (optional)"}</span><input class="input" name="age" type="number" min="1" max="120" /></label>
          <label><span class="label">${state.lang === "ar" ? "الجنس (اختياري)" : "Gender (optional)"}</span><select class="select" name="gender">${genderOptions("")}</select></label>
          <label><span class="label">${state.lang === "ar" ? "المرض (اختياري)" : "Illness (optional)"}</span><input class="input" name="illness" maxlength="500" /></label>
          <label><span class="label">${state.lang === "ar" ? "الأدوية (اختياري)" : "Medications (optional)"}</span><input class="input" name="medications" maxlength="500" /></label>
        </div>
        <button class="primary" type="submit">${tr("createAccount")}</button>
      </form>
    </section>
    <section class="section stack">
      ${paged ? `<form class="row" data-form="search-accounts"><input class="input" name="q" type="search" value="${escapeHtml(accountQuery)}" placeholder="${state.lang === "ar" ? "ابحثي بالاسم أو الهاتف" : "Search by name or phone"}" /><button class="secondary" type="submit">${state.lang === "ar" ? "بحث" : "Search"}</button></form>` : ""}
      ${state.accounts.map((account) => `
        <form class="card stack account-row" data-form="update-account" data-username="${escapeHtml(account.username)}">
          <div class="split-row">
            <div><strong>${escapeHtml(account.displayName)}</strong><div class="muted small">@${escapeHtml(account.username)}</div></div>
            <span class="chip ${account.active ? "ok" : "danger"}">${account.active ? tr("active") : tr("inactive")}</span>
          </div>
          <div class="grid">
            <label><span class="label">${tr("displayName")}</span><input class="input" name="displayName" maxlength="100" value="${escapeHtml(account.displayName)}" required /></label>
            <label><span class="label">${tr("phone")}</span><input class="input" name="phone" type="tel" maxlength="30" inputmode="tel" value="${escapeHtml(account.phone || "")}" /></label>
            <label><span class="label">${tr("assignedRole")}</span><select class="select" name="role">${roleOptions(account.role)}</select></label>
            ${campaignField(account.campaignId || "")}
            <label><span class="label">${state.lang === "ar" ? "العمر" : "Age"}</span><input class="input" name="age" type="number" min="1" max="120" value="${account.age ?? ""}" /></label>
            <label><span class="label">${state.lang === "ar" ? "الجنس" : "Gender"}</span><select class="select" name="gender">${genderOptions(account.gender || "")}</select></label>
            <label><span class="label">${state.lang === "ar" ? "المرض" : "Illness"}</span><input class="input" name="illness" maxlength="500" value="${escapeHtml(account.illness || "")}" /></label>
            <label><span class="label">${state.lang === "ar" ? "الأدوية" : "Medications"}</span><input class="input" name="medications" maxlength="500" value="${escapeHtml(account.medications || "")}" /></label>
            <label>
              <span class="label">${tr("newPassword")}</span>
              <div class="password-controls">
                <input class="input" name="password" type="text" autocomplete="new-password" minlength="8" maxlength="128" placeholder="${state.lang === "ar" ? "اتركيه فارغاً إذا ما تريدين تغييره" : "Leave blank to keep it"}" />
                <button class="secondary generate-button" type="button" data-action="generate-password" title="${tr("generatePassword")}">↻ <span>${tr("generatePassword")}</span></button>
              </div>
            </label>
            <label class="toggle-row"><input name="active" type="checkbox" ${account.active ? "checked" : ""} /><span>${tr("active")}</span></label>
          </div>
          <div class="status-row">
            <button class="secondary" type="submit">${tr("save")}</button>
            ${state.features.cards && account.role === "pilgrim" && account.active ? `
              <button class="primary" type="button" data-action="issue-card" data-username="${escapeHtml(account.username)}">${account.hasCard ? (state.lang === "ar" ? "بطاقة جديدة" : "New card") : (state.lang === "ar" ? "إصدار بطاقة وسوار" : "Issue card and wristband")}</button>
              ${account.hasCard ? `<button class="ghost" type="button" data-action="lost-card" data-username="${escapeHtml(account.username)}">${state.lang === "ar" ? "البطاقة ضاعت" : "Card was lost"}</button>` : ""}
            ` : ""}
            ${account.username === state.username ? "" : `<button class="danger" type="button" data-action="delete-account" data-username="${escapeHtml(account.username)}">${state.lang === "ar" ? "حذف الحساب" : "Delete account"}</button>`}
          </div>
        </form>
      `).join("") || `<div class="empty">${state.lang === "ar" ? "لا توجد حسابات." : "No accounts yet."}</div>`}
      ${paged && state.accounts.length < state.accountsTotal ? `<button class="secondary full" data-action="more-accounts">${state.lang === "ar" ? "عرض المزيد" : "Show more"}</button>` : ""}
    </section>
    ${passwordChangePanel(false)}
  `;
}

function renderPrivacy() {
  return `<section class="panel"><h1 class="screen-title">${tr("privacy")}</h1></section>${passwordChangePanel(false)}${privacyPanel()}${privacyPolicyPanel()}${readinessPanel()}`;
}

function readinessPanel() {
  const items =
    state.lang === "ar"
      ? ["دخول باسم مستخدم وكلمة مرور مشفّرة", "حسابات وأدوار تديرها مديرة المنصة", "بلاغات ضياع وطوارئ مع موقع الجهاز وتتبع الحالة", "مزامنة تلقائية مع طابور آمن عند انقطاع الشبكة", "خصوصية وموافقة موقع وحذف كامل للحساب"]
      : ["Encrypted username and password sign-in", "Admin-managed accounts and roles", "Lost and medical alerts with device location and status tracking", "Automatic sync with an offline action queue", "Location consent and complete account deletion"];
  return `<section class="section panel"><h2>${tr("readiness")}</h2><ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul></section>`;
}

function privacyPolicyPanel() {
  const items =
    state.lang === "ar"
      ? [
          "يجمع التطبيق بيانات الملف الشخصي ورقم الجوال وبيانات الرحلة عند تفعيلها.",
          "مشاركة الموقع اختيارية وتستخدم للمساعدة في البلاغات أثناء الرحلة.",
          "يمكن حذف بيانات الرحلة المحلية من شاشة الخصوصية.",
          "قبل النشر يجب استبدال بيانات الدعم والشركة في سياسة الخصوصية."
        ]
      : [
          "The app collects profile, mobile number, and trip data when enabled.",
          "Location sharing is optional and used to assist alerts during the trip.",
          "Local trip data can be deleted from the privacy screen.",
          "Before publishing, replace support and company details in the privacy policy."
        ];
  return `<section class="section panel"><h2>${tr("dataSafety")}</h2><ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul></section>`;
}

function renderScreen() {
  if (!state.auth) return renderLogin();
  if (state.mustChangePassword) return appShell(passwordChangePanel(true));
  if (isAdmin() && !["accounts", "dashboard", "groups", "pilgrims", "comms", "privacy"].includes(state.screen)) {
    state.screen = "accounts";
  }
  if (isStaff() && !isAdmin() && !["dashboard", "groups", "pilgrims", "comms", "privacy", ...(managesAccounts() ? ["accounts"] : [])].includes(state.screen)) {
    state.screen = "dashboard";
  }
  if (!isStaff() && !["home", "emergency", "journey", "library", "profile"].includes(state.screen)) {
    state.screen = "home";
  }
  const screens = {
    home: renderHome,
    emergency: renderEmergency,
    journey: renderJourney,
    library: renderLibrary,
    profile: renderProfile,
    dashboard: renderDashboard,
    groups: renderGroups,
    pilgrims: renderPilgrims,
    comms: renderComms,
    privacy: renderPrivacy,
    accounts: renderAccounts
  };
  return appShell(screens[state.screen]());
}

async function createAlert(type) {
  const notesForm = document.querySelector('[data-form="alert-notes"]');
  const notes = document.getElementById("alertNotes")?.value || "";
  if (notesForm) notesForm.dataset.discardDraft = "true";
  document.activeElement?.blur?.();
  const location = state.locationConsent ? currentLocation() : null;
  const repeated = state.alerts.find((alert) =>
    alert.type === type && !alert.resolved && alert.ownerPhone === state.username &&
    Date.now() - Date.parse(alert.pressedAt || alert.createdAt) < REPEAT_PRESS_MS);
  const id = repeated?.id || `AL-${randomId()}`;
  if (repeated) {
    setState({ screen: "emergency" }, tr("alertRepeated"));
  } else {
    state.screen = "emergency";
    // Saved on the phone first, then sent at once. It never waits for GPS.
    queueRemoteAction("POST", "/alerts", {
      id,
      type,
      person: state.displayName || state.username,
      notes,
      stage: 0,
      resolved: false,
      location: location
        ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`
        : state.lang === "ar"
          ? "الموقع غير متاح بعد"
          : "Location not available yet",
      locationCoords: location ? { ...location } : null,
      createdAt: new Date().toISOString()
    }, tr("alertSending"));
  }
  window.scrollTo?.(0, 0);
  const sending = flushPendingActions();
  if (state.locationConsent) {
    const fresh = await locateDevice();
    if (fresh) await updateAlertLocation(id, fresh);
  }
  await sending;
}

async function updateAlertLocation(id, location) {
  // Wait for a send that is under way; it may already be carrying this alert.
  if (flushing) await flushing;
  const locationCoords = { ...location };
  const label = `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`;
  if (state.pendingActions.some((item) => isAlertPost(item) && item.body.id === id)) {
    setPending(state.pendingActions.map((item) => isAlertPost(item) && item.body.id === id
      ? { ...item, body: { ...item.body, locationCoords, location: label } }
      : item), "");
    await flushPendingActions();
    return;
  }
  await updateAlertRemote(id, { locationCoords, location: label });
}

async function handleClick(event) {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;

  if (action === "toggle-lang") setState({ lang: state.lang === "ar" ? "en" : "ar" });
  if (action === "toggle-senior") setState({ senior: !state.senior });
  if (action === "set-location") await locateDevice();
  if (action === "screen") {
    setState({ screen: target.dataset.screen });
    window.scrollTo?.(0, 0);
    if (state.screen === "accounts") await loadAccounts();
  }
  if (action === "sync-server") syncFromServer(false);
  if (action === "enable-push") await enablePushNotifications();
  if (action === "disable-push") await disablePushNotifications();
  if (action === "generate-password") {
    const input = target.closest("form")?.querySelector('input[name="password"]');
    if (input) {
      input.value = generatePassword();
      input.focus();
      input.select();
    }
  }
  if (action === "more-accounts") await loadAccounts(true);
  if (action === "print-card") window.print();
  if (action === "close-card") {
    cardSheet = null;
    render();
  }
  if (action === "issue-card" || action === "lost-card") {
    const lost = action === "lost-card";
    const replacing = target.textContent.trim() !== (state.lang === "ar" ? "إصدار بطاقة وسوار" : "Issue card and wristband");
    const question = lost
      ? (state.lang === "ar" ? "سنلغي البطاقة القديمة ونخرج هاتف الحاج من التطبيق. لن يعمل زر «أنا تائه» لديه حتى يمسح البطاقة الجديدة. متابعة؟" : "The old card stops working and the pilgrim's phone is signed out. The lost button will not work until the new card is scanned. Continue?")
      : (state.lang === "ar" ? "ستتوقف البطاقة القديمة ويبقى هاتف الحاج داخل التطبيق. متابعة؟" : "The old card stops working. The pilgrim's phone stays signed in. Continue?");
    if (replacing && !confirm(question)) return;
    const payload = await apiRequest(`/admin/accounts/${encodeURIComponent(target.dataset.username)}/card`, { method: "POST", body: JSON.stringify({ lost }) });
    if (payload?.cardQr) {
      cardSheet = payload;
      await loadAccounts();
      render();
      window.scrollTo?.(0, 0);
    } else setState({}, state.lang === "ar" ? "تعذر إصدار البطاقة." : "Could not issue the card.");
  }
  if (action === "logout") {
    if (ownPending().some(isAlertPost) && !confirm(tr("unsentLogout"))) return;
    if (isPushRole()) await disablePushNotifications();
    if (state.features.cards) await apiRequest("/auth/logout", { method: "POST", body: "{}" });
    cardSheet = null;
    setState({
    auth: false,
    authToken: "",
    username: "",
    displayName: "",
    role: "pilgrim",
    mustChangePassword: false,
    accounts: [],
    campaigns: [],
    campaign: null,
    campaignId: "",
    age: null,
    gender: "",
    illness: "",
    medications: "",
    phone: "",
    profile: emptyProfile(),
    pushEnabled: false,
    reads: [],
    alerts: [],
    contacts: [],
    geoLocation: null,
    joinedGroup: false,
    syncQueue: 0,
    screen: "home"
    });
  }
  if (action === "delete-account") {
    const username = target.dataset.username;
    const ok = confirm(state.lang === "ar" ? `حذف حساب ${username} وجميع بياناته نهائياً؟` : `Permanently delete ${username} and all account data?`);
    if (!ok) return;
    const payload = await apiRequest(`/admin/accounts/${encodeURIComponent(username)}`, { method: "DELETE" });
    if (payload?.ok) showAccounts(payload, state.lang === "ar" ? "تم حذف الحساب." : "Account deleted.");
    else setState({}, state.lang === "ar" ? "تعذر حذف الحساب." : "Could not delete the account.");
  }
  if (action === "delete-campaign") {
    const campaignId = target.dataset.campaignId;
    const campaign = state.campaigns.find((item) => item.id === campaignId);
    const ok = confirm(state.lang === "ar" ? `حذف حملة ${campaign?.name || ""}؟ سيتم فك ربط حساباتها.` : `Delete ${campaign?.name || "this campaign"}? Its accounts will be unassigned.`);
    if (!ok) return;
    const payload = await apiRequest(`/admin/campaigns/${encodeURIComponent(campaignId)}`, { method: "DELETE" });
    if (payload?.ok) setState({ campaigns: payload.campaigns || [], accounts: payload.accounts || state.accounts }, state.lang === "ar" ? "تم حذف الحملة." : "Campaign deleted.");
    else setState({}, state.lang === "ar" ? "تعذر حذف الحملة." : "Could not delete the campaign.");
  }
  if (action === "quick-alert" || action === "create-alert") await createAlert(target.dataset.type);
  if (action === "advance-alert") {
    let patch = {};
    const alerts = state.alerts.map((alert) => {
      if (alert.id !== target.dataset.id) return alert;
      patch = { stage: Math.min(alert.stage + 1, mock.alertStages.en.length - 1) };
      return { ...alert, ...patch };
    });
    setState({ alerts }, tr("toastSaved"));
    updateAlertRemote(target.dataset.id, patch);
  }
  if (action === "resolve-alert") {
    const patch = { stage: mock.alertStages.en.length - 1, resolved: true };
    const alerts = state.alerts.map((alert) => (alert.id === target.dataset.id ? { ...alert, ...patch } : alert));
    setState({ alerts }, tr("toastSaved"));
    updateAlertRemote(target.dataset.id, patch);
  }
  if (action === "fallback-call") openExternal(phoneUrl("tel", guidePhone()));
  if (action === "fallback-sms") openExternal(phoneUrl("sms", guidePhone(), `?&body=${encodeURIComponent(smsBody())}`));
  if (action === "call-pilgrim") openExternal(phoneUrl("tel", target.dataset.phone));
  if (action === "open-map") {
    const destination = target.dataset.map === "hotel" ? mock.group.hotel : mock.group.gathering;
    const query = target.dataset.map === "hotel"
      ? state.campaign?.hotel || APP_CONFIG.hotelQuery
      : state.campaign?.gathering || APP_CONFIG.gatheringQuery;
    openExternal(mapsUrl(destination, query));
  }
  if (action === "open-alert-map") {
    const lat = Number(target.dataset.lat);
    const lng = Number(target.dataset.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const origin = isFresh(currentLocation()) ? currentLocation() : await locateDevice();
      openExternal(pilgrimDirectionsUrl(lat, lng, origin));
    }
  }
  if (action === "privacy-policy") openExternal(APP_CONFIG.privacyPolicyUrl);
  if (action === "support-email") openExternal(`mailto:${APP_CONFIG.supportEmail}?subject=${encodeURIComponent("Al Ahmad support")}`);
  if (action === "mark-read") {
    const reads = Array.from(new Set([...state.reads, target.dataset.id]));
    setState({ reads }, tr("toastSaved"));
    const payload = await apiRequest("/reads", { method: "POST", body: JSON.stringify({ id: target.dataset.id }) });
    if (!payload || payload.__httpStatus) queueRemoteAction("POST", "/reads", { id: target.dataset.id });
  }
  if (action === "toggle-location") {
    const locationConsent = !state.locationConsent;
    setState({ locationConsent, ...(locationConsent ? {} : { geoLocation: null, locationStatus: "idle" }) }, tr("toastSaved"));
  }
  if (action === "delete-data") {
    const ok = confirm(state.lang === "ar" ? "هل تريد حذف الحساب وجميع بياناته نهائياً؟" : "Permanently delete the account and all of its data?");
    if (!ok) return;
    const deleted = await apiRequest("/account", { method: "DELETE" });
    if (!deleted?.ok) {
      setState({}, state.lang === "ar" ? "تعذر حذف الحساب من الخادم. حاول مجدداً عند توفر الاتصال." : "Could not delete the server account. Try again when connected.");
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    state = { ...defaultState, toast: tr("deleted") };
    render();
  }
}

async function handleSubmit(event) {
  const form = event.target.closest("form");
  if (!form) return;
  event.preventDefault();
  form.dataset.submitting = "true";

  if (form.dataset.form === "login") {
    const username = document.getElementById("username")?.value.trim() || "";
    const payload = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password: document.getElementById("password")?.value || "" })
    });
    if (!payload?.ok || !payload.token) {
      setState({ username }, payload?.error === "account_locked" ? tr("accountLocked") : tr("loginFailed"));
      return;
    }
    await startSession({ ...payload, username: payload.username || username });
  }

  if (form.dataset.form === "search-accounts") {
    accountQuery = String(new FormData(form).get("q") || "").trim();
    await loadAccounts();
  }

  if (form.dataset.form === "change-password") {
    const data = new FormData(form);
    const currentPassword = String(data.get("currentPassword") || "");
    const newPassword = String(data.get("newPassword") || "");
    const confirmPassword = String(data.get("confirmPassword") || "");
    if (newPassword !== confirmPassword) {
      setState({}, state.lang === "ar" ? "تأكيد كلمة المرور غير مطابق." : "Password confirmation does not match.");
      return;
    }
    const payload = await apiRequest("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword })
    });
    if (!payload?.ok) {
      const message = payload?.error === "weak_password"
        ? (state.lang === "ar" ? "كلمة المرور يجب أن تكون 8 أحرف على الأقل وغير شائعة." : "Password must have at least 8 characters and not be a common one.")
        : (state.lang === "ar" ? "كلمة المرور الحالية غير صحيحة." : "Current password is incorrect.");
      setState({}, message);
      return;
    }
    form.reset();
    if (payload.token) state.authToken = payload.token;
    setState({ mustChangePassword: false, screen: isAdmin() ? "accounts" : isStaff() ? "dashboard" : "home" }, state.lang === "ar" ? "تم تغيير كلمة المرور." : "Password changed.");
  }

  if (form.dataset.form === "create-account") {
    const data = new FormData(form);
    const payload = await apiRequest("/admin/accounts", {
      method: "POST",
      body: JSON.stringify({
        displayName: data.get("displayName"),
        username: data.get("username"),
        phone: data.get("phone"),
        password: data.get("password"),
        role: data.get("role"),
        campaignId: data.get("campaignId") ?? undefined,
        age: data.get("age"),
        gender: data.get("gender"),
        illness: data.get("illness"),
        medications: data.get("medications")
      })
    });
    if (!payload?.ok) {
      const message = payload?.error === "username_exists"
        ? (state.lang === "ar" ? "اسم المستخدم موجود مسبقاً." : "That username already exists.")
        : (state.lang === "ar" ? "تحققي من الاسم والباسورد؛ الباسورد 8 أحرف على الأقل." : "Check the details; passwords need at least 8 characters.");
      setState({}, message);
      return;
    }
    form.reset();
    showAccounts(payload, tr("accountCreated"));
  }

  if (form.dataset.form === "update-account") {
    const data = new FormData(form);
    const username = form.dataset.username;
    const payload = await apiRequest(`/admin/accounts/${encodeURIComponent(username)}`, {
      method: "PUT",
      body: JSON.stringify({
        displayName: data.get("displayName"),
        phone: data.get("phone"),
        role: data.get("role"),
        campaignId: data.get("campaignId") ?? undefined,
        age: data.get("age"),
        gender: data.get("gender"),
        illness: data.get("illness"),
        medications: data.get("medications"),
        password: data.get("password") || undefined,
        active: data.get("active") === "on"
      })
    });
    if (!payload?.ok) {
      setState({}, state.lang === "ar" ? "تعذر تحديث الحساب. الباسورد الجديد يجب أن يكون 8 أحرف على الأقل." : "Could not update the account. New passwords need at least 8 characters.");
      return;
    }
    form.dataset.discardDraft = "true";
    showAccounts(payload, tr("accountUpdated"));
  }

  if (form.dataset.form === "create-campaign") {
    const data = new FormData(form);
    const payload = await apiRequest("/admin/campaigns", {
      method: "POST",
      body: JSON.stringify({
        name: data.get("name"),
        code: data.get("code"),
        hotel: data.get("hotel"),
        gathering: data.get("gathering")
      })
    });
    if (!payload?.ok) {
      const message = payload?.error === "campaign_code_exists"
        ? (state.lang === "ar" ? "رمز الحملة مستخدم مسبقاً." : "That campaign code already exists.")
        : (state.lang === "ar" ? "تحققي من اسم الحملة ورمزها." : "Check the campaign name and code.");
      setState({}, message);
      return;
    }
    form.reset();
    setState({ campaigns: payload.campaigns || [] }, state.lang === "ar" ? "تم إنشاء الحملة." : "Campaign created.");
  }

  if (form.dataset.form === "update-campaign") {
    const data = new FormData(form);
    const campaignId = form.dataset.campaignId;
    const payload = await apiRequest(`/admin/campaigns/${encodeURIComponent(campaignId)}`, {
      method: "PUT",
      body: JSON.stringify({
        name: data.get("name"),
        code: data.get("code"),
        hotel: data.get("hotel"),
        gathering: data.get("gathering"),
        active: data.get("active") === "on"
      })
    });
    if (!payload?.ok) {
      setState({}, state.lang === "ar" ? "تعذر تحديث الحملة؛ تحققي من الرمز." : "Could not update the campaign; check its code.");
      return;
    }
    form.dataset.discardDraft = "true";
    setState({ campaigns: payload.campaigns || [] }, state.lang === "ar" ? "تم تحديث الحملة." : "Campaign updated.");
  }

  if (form.dataset.form === "join-group") {
    const code = document.getElementById("groupCode")?.value.trim().toUpperCase();
    const payload = await apiRequest("/join-group", { method: "POST", body: JSON.stringify({ code }) });
    if (payload?.ok) setState({ joinedGroup: true }, tr("toastSaved"));
    else if (!state.online) queueRemoteAction("POST", "/join-group", { code });
    else setState({ joinedGroup: false }, state.lang === "ar" ? "رمز المجموعة غير صحيح." : "Invalid group code.");
  }

  if (form.dataset.form === "profile") {
    const name = document.getElementById("profileName")?.value || "";
    const profile = {
      ...state.profile,
      [state.lang === "ar" ? "nameAr" : "nameEn"]: name,
      phone: document.getElementById("profilePhone")?.value || state.profile.phone,
      passport: document.getElementById("profilePassport")?.value || state.profile.passport,
      room: document.getElementById("profileRoom")?.value || state.profile.room,
      conditions: document.getElementById("profileConditions")?.value || ""
    };
    setState({ profile }, tr("toastSaved"));
    const payload = await apiRequest("/profiles", { method: "POST", body: JSON.stringify(profile) });
    if (!payload || payload.__httpStatus) queueRemoteAction("POST", "/profiles", profile);
  }
}

function formDraftKey(form, index) {
  return `${form.dataset.form || form.id || "form"}:${form.dataset.username || form.dataset.campaignId || index}`;
}

function draftControls(form) {
  return Array.from(form.elements).filter((control) =>
    ["INPUT", "SELECT", "TEXTAREA"].includes(control.tagName) && control.type !== "file"
  );
}

function captureFormDrafts() {
  const drafts = new Map();
  const activeElement = document.activeElement;

  document.querySelectorAll("form").forEach((form, index) => {
    if (form.dataset.discardDraft === "true") return;
    const controls = draftControls(form);
    const activeIndex = controls.indexOf(activeElement);
    drafts.set(formDraftKey(form, index), {
      controls: controls.map((control) => ({
        value: control.value,
        checked: "checked" in control ? control.checked : undefined
      })),
      activeIndex,
      selectionStart: activeIndex >= 0 ? activeElement.selectionStart : null,
      selectionEnd: activeIndex >= 0 ? activeElement.selectionEnd : null
    });
  });

  return drafts;
}

function restoreFormDrafts(drafts) {
  document.querySelectorAll("form").forEach((form, index) => {
    const draft = drafts.get(formDraftKey(form, index));
    if (!draft) return;
    const controls = draftControls(form);
    controls.forEach((control, controlIndex) => {
      const saved = draft.controls[controlIndex];
      if (!saved) return;
      control.value = saved.value;
      if (saved.checked !== undefined) control.checked = saved.checked;
    });

    const activeControl = controls[draft.activeIndex];
    if (!activeControl) return;
    try {
      activeControl.focus({ preventScroll: true });
      if (draft.selectionStart !== null && typeof activeControl.setSelectionRange === "function") {
        activeControl.setSelectionRange(draft.selectionStart, draft.selectionEnd);
      }
    } catch {
      activeControl.focus();
    }
  });
}

function render() {
  const drafts = captureFormDrafts();
  document.getElementById("app").innerHTML = renderScreen();
  restoreFormDrafts(drafts);
  syncUrgentAlarm();
}

// Always open at the top, where the lost button is.
if (window.history) window.history.scrollRestoration = "manual";
document.addEventListener("pointerdown", unlockUrgentAudio, { passive: true });
document.addEventListener("click", handleClick);
document.addEventListener("submit", handleSubmit);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./service-worker.js").catch(() => {});
}

if (state.auth && !state.authToken) state.auth = false;
render();
readCardLink();
if (state.auth) syncFromServer(true).then(() => { if (state.screen === "accounts") loadAccounts(); });
window.addEventListener("hashchange", readCardLink);
syncPushStatus();

window.addEventListener("online", async () => {
  setState({ online: true });
  if (state.auth) await syncFromServer(true);
  await syncPushStatus();
});

window.addEventListener("offline", () => setState({ online: false, serverOnline: false }));

window.setInterval(() => {
  // Keep trying after a failed request: phones often report "online" on a dead network.
  if (cardCode) signInWithCard();
  if (state.auth) syncFromServer(true);
}, 8000);
