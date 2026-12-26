const STORAGE_KEY = "alAhmad.mvp.state";
const SESSION_TOKEN_KEY = "alAhmad.session.token";
const runtimeConfig = window.AL_AHMAD_CONFIG || {};
const sameOriginApi = /^https?:$/.test(window.location.protocol) ? window.location.origin : "";
// The local test API is only tried from a local test page, so real sign-ins never go to localhost.
const isLocalPreview = ["localhost", "127.0.0.1"].includes(window.location.hostname) && Boolean(window.location.port);
const API_TIMEOUT_MS = 15000;
const FRESH_LOCATION_MS = 60 * 1000;
// Saudi Red Crescent. Checked 2026-12-26: the authority asks people in the Makkah region to call 997.
const AMBULANCE = "997";
const OLD_PLACE_MS = 2 * 60 * 60 * 1000;
const REPEAT_PRESS_MS = 2 * 60 * 1000;
const PLACE_EVERY_MS = 5 * 60 * 1000;
const SYNC_MS = 8000;
const LIVE_SYNC_MS = 60 * 1000;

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
    offlineNote: "لا توجد شبكة. الأزرار تعمل، ونرسل بلاغك وحده عند عودتها.",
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
    hotel: "الفندق",
    gathering: "نقطة التجمع",
    nearestMedical: "أقرب نقطة طبية",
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
    alertPending: "لم يصل البلاغ بعد",
    alertPendingHint: "الشبكة ضعيفة. سنرسله وحده عندما تعود. ابقَ مكانك أو اتصل بالمرشد.",
    alertArrived: "وصل بلاغك",
    alertArrivedHint: "ابقَ مكانك. فريقك يعرف أنك تحتاج المساعدة.",
    alertNoPlace: "ابقَ مكانك واتصل بالمرشد. لم نستطع تحديد موقعك.",
    onTheWay: "في الطريق إليك",
    onTheWayHint: "ابقَ مكانك حتى يصل.",
    alertDone: "انتهى بلاغك. الحمد لله على سلامتك.",
    iAmComing: "أنا في الطريق",
    takeOver: "أذهب بدلاً منه",
    helpHint: "اضغط الزر وسيأتي إليك فريقك",
    stayHere: "ابقَ مكانك.",
    settings: "الإعدادات",
    voice: "الصوت العربي",
    on: "يعمل",
    off: "متوقف",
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
    offlineNote: "No network. The buttons still work, and your alert is sent when it returns.",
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
    hotel: "Hotel",
    gathering: "Gathering point",
    nearestMedical: "Nearest medical point",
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
    alertPending: "Not delivered yet",
    alertPendingHint: "The network is weak. It will be sent by itself when it returns. Stay where you are or call your guide.",
    alertArrived: "Your alert arrived",
    alertArrivedHint: "Stay where you are. Your team knows you need help.",
    alertNoPlace: "Stay where you are and call your guide. We could not find your location.",
    onTheWay: "is on the way to you",
    onTheWayHint: "Stay where you are until they arrive.",
    alertDone: "Your alert is closed. We are glad you are safe.",
    iAmComing: "I am on my way",
    takeOver: "Go instead",
    helpHint: "Press the button and your team will come",
    stayHere: "Stay where you are.",
    settings: "Settings",
    voice: "Voice",
    on: "On",
    off: "Off",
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
  medical: { version: 0, source: "", points: [] },
  mapTarget: "",
  groupMark: "",
  team: [],
  features: {},
  voice: true,
  notesOpen: false,
  placeSentAt: 0,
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
  const { authToken, accounts, campaigns, team, ...persisted } = state;
  // The session survives closing the app so the alert buttons still open offline.
  // The admin account is the exception: its session ends with the tab.
  const keep = state.role === "admin" ? sessionStorage : localStorage;
  const clear = state.role === "admin" ? localStorage : sessionStorage;
  clear.removeItem(SESSION_TOKEN_KEY);
  if (authToken) keep.setItem(SESSION_TOKEN_KEY, authToken);
  else keep.removeItem(SESSION_TOKEN_KEY);
  shareSessionWithWorker();
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...persisted, toast: "" }));
}

// The service worker may send this pilgrim's waiting alerts after the app is closed.
let sharedSession = null;

function shareSessionWithWorker() {
  if (!window.AlAhmadOutbox) return;
  const session = state.auth && state.authToken && state.role === "pilgrim" && state.apiBaseUrl
    ? { base: state.apiBaseUrl, token: state.authToken, username: state.username }
    : null;
  const key = JSON.stringify(session);
  if (key === sharedSession) return;
  sharedSession = key;
  window.AlAhmadOutbox.setSession(session).catch(() => {});
}

function isEditingForm() {
  const active = document.activeElement;
  const form = active?.closest?.("form");
  return Boolean(form && form.dataset.submitting !== "true" && ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName));
}

let toastCount = 0;

function setState(next, toast) {
  const before = state.alerts;
  // A background refresh has no message of its own, so it leaves the one on screen until its time ends.
  state = { ...state, ...next, toast: toast || state.toast };
  if (next.alerts) noticeAlertChanges(before, state.alerts);
  saveState();
  if (!isEditingForm()) render();
  if (toast) {
    const shown = ++toastCount;
    window.setTimeout(() => {
      if (shown !== toastCount) return; // A newer message is on screen and gets its full time.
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

// Browsers drop "." and ".." from an address, so such a name is sent with a space that the server trims.
function accountPath(username) {
  return `/admin/accounts/${/^\.+$/.test(username) ? "%20" : ""}${encodeURIComponent(username)}`;
}

// The same rule as the server: any text, but not blank and not longer than 100 characters.
function accountNameError(displayName, username) {
  const blank = (value) => !/[^\s\p{Default_Ignorable_Code_Point}\p{Cc}]/u.test(value);
  if (blank(displayName)) return "display_name_required";
  if (displayName.trim().length > 100) return "display_name_too_long";
  if (username && blank(username)) return "username_required";
  if (username.trim().length > 100) return "username_too_long";
  return "";
}

function accountError(payload) {
  const ar = state.lang === "ar";
  const messages = {
    username_exists: ["اسم المستخدم مستخدم من قبل. اختاري اسماً آخر.", "That username is already taken. Choose another one."],
    username_required: ["اكتبي اسم المستخدم. لا يكفي أن يكون مسافات فقط.", "Enter a username. Spaces alone are not enough."],
    username_too_long: ["اسم المستخدم طويل. الحد الأقصى 100 حرف.", "The username is too long. The limit is 100 characters."],
    display_name_required: ["اكتبي الاسم الكامل. لا يكفي أن يكون مسافات فقط.", "Enter the full name. Spaces alone are not enough."],
    display_name_too_long: ["الاسم الكامل طويل. الحد الأقصى 100 حرف.", "The full name is too long. The limit is 100 characters."],
    invalid_age: ["العمر يجب أن يكون رقماً من 1 إلى 120.", "Age must be a number from 1 to 120."],
    invalid_campaign: ["الحملة المختارة غير موجودة. اختاري حملة أخرى.", "That campaign does not exist. Choose another one."],
    role_not_allowed: ["لا تملكين صلاحية إعطاء هذا الدور.", "You are not allowed to give this role."],
    cannot_restrict_current_admin: ["لا يمكن إيقاف حسابك أو تغيير دوره وأنتِ داخلة به.", "You cannot suspend or change the role of the account you are using."],
    not_found: ["هذا الحساب لم يعد موجوداً.", "That account no longer exists."]
  };
  if (!payload) return ar ? "لا يوجد اتصال بالخادم. حاولي مرة أخرى." : "No connection to the server. Try again.";
  if (payload.error === "weak_password") return weakPassword(payload);
  return messages[payload.error]?.[ar ? 0 : 1] || (ar ? "تعذر حفظ الحساب. حاولي مرة أخرى." : "Could not save the account. Try again.");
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
          // The server refuses an empty body that is announced as JSON, which made every delete fail.
          ...(options.body ? { "Content-Type": "application/json" } : {}),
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
  if (state.serverOnline) setState({ serverOnline: false }); // Shown at once: the pilgrim must know the alert is waiting.
  return null;
}

function isPushRole() {
  return (isAdmin() && Boolean(state.features.live)) || ["contractor", "maleGuide", "femaleGuide"].includes(state.role);
}

let urgentAudioContext = null;
let urgentAlarmTimer = null;

function hasUnacknowledgedUrgentAlert() {
  return Boolean(
    state.auth &&
    isPushRole() &&
    state.alerts.some(ringsForMe)
  );
}

// Everyone on the team sees every alert, but the alarm rings only for those asked to answer it now.
function ringsForMe(alert) {
  if (alert.resolved || alert.responder || Number(alert.stage) > 0) return false;
  if (alert.assigned) return alert.assigned.username === state.username;
  if (isAdmin()) return Boolean(alert.escalatedAt);
  return !(alert.audience === "women" && state.role === "maleGuide");
}

function speak(text) {
  if (!state.voice || !("speechSynthesis" in window)) return false;
  const language = state.lang === "ar" ? "ar" : "en";
  const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith(language));
  if (!voice) return false;
  const speech = new SpeechSynthesisUtterance(text);
  speech.voice = voice;
  speech.lang = voice.lang;
  speech.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(speech);
  return true;
}

// Recorded phrases play through the same audio that the first touch unlocked, so later ones are not blocked.
const clips = new Map();

async function playClip(name) {
  if (!state.voice || state.lang !== "ar" || !urgentAudioContext || !window.AL_AHMAD_VOICE?.includes(name)) return false;
  try {
    // The very first press opens the audio; give it a moment instead of missing the first phrase.
    if (urgentAudioContext.state === "suspended") await Promise.race([urgentAudioContext.resume(), new Promise((resolve) => setTimeout(resolve, 500))]);
    if (urgentAudioContext.state !== "running") return false;
    if (!clips.has(name)) {
      const response = await fetch(`./assets/voice/${name}.mp3`);
      if (!response.ok) return false;
      clips.set(name, await urgentAudioContext.decodeAudioData(await response.arrayBuffer()));
    }
    const source = urgentAudioContext.createBufferSource();
    source.buffer = clips.get(name);
    source.connect(urgentAudioContext.destination);
    currentClip?.stop();
    currentClip = source;
    source.start();
    return true;
  } catch {
    return false;
  }
}

let currentClip = null;

// Recorded voice first, then the phone's own voice, then a rising tone. Always a vibration.
async function tell(text, rhythm, clip) {
  navigator.vibrate?.(rhythm);
  if (await playClip(clip)) return;
  if (speak(text) || !state.voice || urgentAudioContext?.state !== "running") return;
  [523, 784].forEach((frequency, index) => {
    const tone = urgentAudioContext.createOscillator();
    const gain = urgentAudioContext.createGain();
    const start = urgentAudioContext.currentTime + index * 0.22;
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0.2, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
    tone.connect(gain).connect(urgentAudioContext.destination);
    tone.start(start);
    tone.stop(start + 0.4);
  });
}

function responderLabel(alert) {
  const role = local(roles[alert.responder.role] || "");
  return `${state.lang === "ar" && role && !role.startsWith("ال") ? `ال${role}` : role} ${alert.responder.name}`.trim();
}

const arrivals = new Set();

// The server decides the shortest password it accepts and says so when it refuses one.
function weakPassword({ min = 8 }) {
  return state.lang === "ar" ? `كلمة المرور قصيرة أو سهلة التخمين. اكتبي ${min} أحرف أو أرقام على الأقل.` : `That password is too short or too easy to guess. Use at least ${min} characters.`;
}

function noticeAlertChanges(before, after) {
  if (!state.auth) return;
  const known = new Map(before.map((alert) => [alert.id, alert]));
  for (const alert of after) {
    const old = known.get(alert.id);
    if (isStaff()) {
      if (!old && !alert.resolved) {
        arrivals.add(alert.id);
        window.setTimeout(() => arrivals.delete(alert.id), 3000);
      }
      continue;
    }
    if (alert.resolved && old && !old.resolved) tell(tr("alertDone"), [200], "done");
    else if (alert.responder && old && old.responder?.name !== alert.responder.name) tell(`${responderLabel(alert)} ${tr("onTheWay")}. ${tr("onTheWayHint")}`, [300, 120, 300], { maleGuide: "guide-coming", femaleGuide: "female-guide-coming" }[alert.responder.role] || "team-coming");
    else if (old?.pending && !alert.pending) tell(`${tr("alertArrived")}. ${tr("stayHere")}`, [200, 100, 200], "arrived");
  }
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
  if (method === "POST" && path === "/alerts") handToWorker(body);
  setPending([...state.pendingActions.filter((item) => !replaces(item)), {
    id: randomId(),
    ownerUsername: state.username,
    method,
    path,
    body: method === "PUT" && previous ? { ...previous.body, ...body } : body,
    createdAt: new Date().toISOString()
  }], toast);
}

async function handToWorker(body) {
  try {
    await window.AlAhmadOutbox?.save(state.username, body);
    const registration = await navigator.serviceWorker?.ready;
    await registration?.sync?.register("send-alerts");
  } catch {
    // Background sending is a bonus; the open app keeps trying by itself.
  }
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
let saidWaiting = "";

function flushPendingActions() {
  if (!flushing) flushing = sendPendingActions().finally(() => { flushing = null; });
  return flushing;
}

async function sendPendingActions() {
  if (!state.authToken) return false;
  for (const item of ownPending()) {
    const result = await apiRequest(item.path, { method: item.method, body: JSON.stringify(item.body) });
    if (!result) { // No connection: keep the order and try again on the next cycle.
      if (isAlertPost(item) && !isStaff() && saidWaiting !== item.body.id) {
        saidWaiting = item.body.id;
        tell(`${tr("alertPending")}. ${tr("alertPendingHint")}`, [100, 100, 100], "waiting");
      }
      break;
    }
    const status = result.__httpStatus;
    const refused = [400, 403, 404, 409].includes(status) && result.error !== "password_change_required";
    // An alert is never discarded. Other refused actions are, so they cannot fill the queue.
    if (status && (isAlertPost(item) || !refused)) continue;
    const remaining = state.pendingActions.filter((entry) => entry.id !== item.id);
    if (isAlertPost(item)) window.AlAhmadOutbox?.remove(item.body.id).catch(() => {});
    setState({
      pendingActions: remaining,
      syncQueue: ownPending(remaining).length,
      alerts: mergePendingAlerts(Array.isArray(result.alerts) ? result.alerts : state.alerts, remaining)
    });
  }
  return ownPending().length === 0;
}

async function syncFromServer(silent = true) {
  lastSyncStarted = Date.now();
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
      team: payload.team || [],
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
  connectLive();
  if ((payload.medicalVersion ?? state.medical.version) !== state.medical.version) loadMedicalPoints();
  return true;
}

// Live connection: alerts and answers arrive at once. If it drops, the regular refresh takes over.
let live = null;
let liveReady = false;
let liveRetryAt = 0;
let liveFailures = 0;
let lastSyncStarted = 0;

function connectLive() {
  if (live || !state.auth || !state.authToken || !state.features.live || !state.apiBaseUrl || typeof WebSocket === "undefined" || Date.now() < liveRetryAt) return;
  const url = new URL(`${state.apiBaseUrl}/live`, window.location.href);
  url.protocol = url.protocol.replace("http", "ws");
  const socket = new WebSocket(url);
  const token = state.authToken;
  live = socket;
  socket.onopen = () => socket.send(JSON.stringify({ token }));
  socket.onmessage = ({ data }) => {
    if (live !== socket) return;
    const message = JSON.parse(data);
    if (message.event === "ready") {
      liveReady = true;
      liveFailures = 0;
      syncFromServer(true); // Anything missed while disconnected.
    }
    if (message.event === "alert") receiveAlert(message.data);
    if (message.event === "place") receivePlace(message.data);
  };
  socket.onclose = () => {
    if (live !== socket) return;
    live = null;
    liveReady = false;
    liveFailures += 1;
    // Spread out, so thousands of phones do not return in the same second.
    liveRetryAt = Date.now() + Math.min(30000, 1000 * 2 ** liveFailures) * (0.5 + Math.random());
  };
}

function disconnectLive() {
  const socket = live;
  live = null;
  liveReady = false;
  liveFailures = 0;
  liveRetryAt = 0;
  socket?.close();
}

// Places may arrive many times a second for a large campaign, so the screen is redrawn at most once a second.
let placeRedraw = null;

function receivePlace({ username, place }) {
  const pilgrim = mock.pilgrims.find((item) => item.username === username);
  if (!pilgrim) return;
  pilgrim.lastPlace = place;
  placeRedraw ??= window.setTimeout(() => {
    placeRedraw = null;
    if (!isEditingForm()) render();
  }, 1000);
}

function receiveAlert(alert) {
  if (!alert?.id) return;
  setState({ alerts: mergePendingAlerts([alert, ...state.alerts.filter((item) => item.id !== alert.id)]) });
  if (isStaff() && !mock.pilgrims.some((pilgrim) => pilgrim.username === alert.ownerPhone)) syncFromServer(true);
}

// The team sees where the pilgrim last opened the app. The server keeps only the newest place.
async function sharePlace() {
  if (!state.auth || isStaff() || !state.features.live || !state.locationConsent || !navigator.geolocation || Date.now() - state.placeSentAt < PLACE_EVERY_MS) return;
  state.placeSentAt = Date.now();
  const place = await readPosition({ enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 });
  if (!place || !state.locationConsent || !state.auth) return;
  setState({ geoLocation: place, locationStatus: "ready" });
  const sent = await apiRequest("/place", { method: "POST", body: JSON.stringify({ locationCoords: place }) });
  if (!sent?.ok) state.placeSentAt = 0;
}

// The list changes once or twice a season, so it is fetched only when its version changes and kept on the phone.
async function loadMedicalPoints() {
  const list = await apiRequest("/places/medical");
  if (Array.isArray(list?.points)) setState({ medical: { version: list.version, source: list.source, points: list.points } });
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

function walkingUrl(lat, lng) {
  return `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination: `${lat},${lng}`, travelmode: "walking" })}`;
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
    return state.lang === "ar" ? `${Math.round(km * 1000)} م` : `${Math.round(km * 1000)} m`;
  }
  return state.lang === "ar" ? `${km.toFixed(1)} كم` : `${km.toFixed(1)} km`;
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
    placeSentAt: 0,
    joinedGroup: false,
    syncQueue: state.pendingActions.filter((item) => item.ownerUsername === payload.username).length,
    screen: role === "admin" ? "accounts" : role === "pilgrim" ? "home" : "dashboard"
  }, tr("toastSaved"));
  disconnectLive();
  await syncFromServer(true);
  if (state.screen === "accounts") await loadAccounts();
  await syncPushStatus();
  await sharePlace();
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

function icon(name) {
  const paths = window.AL_AHMAD_ICONS?.[name] || "";
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

function appShell(content) {
  const dir = state.lang === "ar" ? "rtl" : "ltr";
  document.documentElement.lang = state.lang;
  document.documentElement.dir = dir;
  const nav = state.auth ? bottomNav() : "";
  return `
    <div class="app-shell ${state.senior ? "senior" : ""} ${state.auth && !isStaff() ? "pilgrim" : ""}" dir="${dir}">
      ${topbar()}
      <main class="main">
        ${!state.online && !(ownPending().some(isAlertPost) && !isStaff()) ? `<div class="offline-banner">${icon("cloud-off")}<span>${tr("offlineNote")}</span></div>` : ""}
        ${runtimeConfig.trial ? `<div class="trial-banner">${state.lang === "ar" ? "نسخة تجريبية. لا تكتب معلومات حقيقية، ولا تعتمد عليها في حالة طارئة." : "Trial copy. Do not enter real information or rely on it in an emergency."}</div>` : ""}
        ${content}
      </main>
      <div class="toast" role="status">${state.toast ? `<span>${escapeHtml(state.toast)}</span>` : ""}</div>
      ${nav}
    </div>
  `;
}

function topbar() {
  const connected = state.online && state.serverOnline;
  return `
    <header class="topbar">
      <div class="brand-lockup">
        <div class="logo"><img src="./assets/app-icon-192.png" alt="" width="44" height="44" /></div>
        <div>
          <div class="brand-title">${tr("appName")}</div>
          ${state.auth ? `<div class="brand-person">${escapeHtml(state.displayName || state.username)}${isStaff() ? `، ${local(roles[state.role])}` : ""}</div>` : ""}
        </div>
      </div>
      ${state.auth
        ? `<button class="link-state ${connected ? "on" : ""}" data-action="sync-server"><span class="link-dot"></span>${connected ? tr("online") : tr("offline")}</button>`
        : `<button class="pill" data-action="toggle-lang">${icon("language")} ${tr("language")}</button>`}
    </header>
  `;
}

function settingsPanel() {
  const row = (action, name, label, value) => `<button class="setting" data-action="${action}">${icon(name)}<span>${label}</span><strong>${value}</strong></button>`;
  return `
    <section class="panel">
      <h2>${tr("settings")}</h2>
      ${row("toggle-senior", "zoom-in", tr("seniorMode"), state.senior ? tr("on") : tr("off"))}
      ${isStaff() ? "" : row("toggle-voice", "volume", tr("voice"), state.voice ? tr("on") : tr("off"))}
      ${row("toggle-lang", "language", state.lang === "ar" ? "اللغة" : "Language", tr("language"))}
      ${row("logout", "logout", tr("logout"), "")}
    </section>
  `;
}

function bottomNav() {
  const pilgrimTabs = [
    ["home", "home", tr("home")],
    ["journey", "route", tr("journey")],
    ["library", "book", tr("library")],
    ["profile", "user", tr("profile")]
  ];
  const staffTabs = [
    ["dashboard", "bell-ringing", tr("dashboard")],
    ["groups", "building", tr("groups")],
    ["pilgrims", "users", tr("pilgrims")],
    ["comms", "speakerphone", tr("comms")],
    ["privacy", "shield-lock", tr("privacy")]
  ];
  if (managesAccounts() && !isAdmin()) staffTabs.splice(1, 0, ["accounts", "user-plus", tr("accounts")]);
  const tabs = isAdmin() ? [["accounts", "user-plus", tr("accounts")], ...staffTabs] : isStaff() ? staffTabs : pilgrimTabs;
  const waiting = isStaff() ? state.alerts.filter(ringsForMe).length : 0;
  return `
    <nav class="bottom-nav" style="grid-template-columns: repeat(${tabs.length}, minmax(0, 1fr))" aria-label="Main">
      ${tabs
        .map(([screen, name, label]) => `<button class="tab ${state.screen === screen ? "active" : ""}" data-action="screen" data-screen="${screen}" ${state.screen === screen ? 'aria-current="page"' : ""}>${icon(name)}<span>${label}</span>${screen === "dashboard" && waiting ? `<b class="tab-count">${waiting}</b>` : ""}</button>`)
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
        <input class="input" id="username" type="text" autocomplete="username" maxlength="100" value="${escapeHtml(state.username)}" required />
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

const SENDING_MS = 6000;
let shownStep = "";

function alertStep(alert) {
  if (alert.pending) return state.online && state.serverOnline && Date.now() - Date.parse(alert.createdAt) < SENDING_MS ? "sending" : "waiting";
  return alert.responder || alert.stage > 0 ? "coming" : "arrived";
}

function renderHome() {
  const own = state.alerts.filter((alert) => !alert.resolved);
  const current = own[0];
  const missing = (type) => !own.some((alert) => alert.type === type);
  const notes = `
    <form data-form="alert-notes" class="notes">
      ${state.notesOpen
        ? `<label><span class="label">${state.lang === "ar" ? "ملاحظة تصل مع البلاغ" : "Note sent with the alert"}</span><textarea class="textarea" id="alertNotes" placeholder="${state.lang === "ar" ? "مثال: أنا قرب بوابة 79" : "Example: I am near Gate 79"}"></textarea></label>`
        : `<button class="text-button" type="button" data-action="open-notes">${state.lang === "ar" ? "إضافة ملاحظة قبل الإرسال" : "Add a note before sending"}</button>`}
    </form>`;
  const medical = `<button class="medical-button" data-action="create-alert" data-type="medical">${icon("heartbeat")}<span>${tr("medical")}</span></button>`;
  if (!current) {
    shownStep = "";
    return `
      <section class="call">
        <button class="lost-button" data-action="create-alert" data-type="lost"><span>${tr("lost")}</span></button>
        <p class="call-hint">${tr("helpHint")}</p>
        ${medical}
        ${notes}
      </section>
    `;
  }
  return `
    <section class="call">
      ${progressView(current)}
      ${own.some((alert) => alert.type === "medical") ? `${ambulanceButton("danger full")}${nearestMedicalPanel()}` : ""}
      <div class="call-actions">${contactButtons("secondary")}</div>
      ${missing("medical") ? medical : ""}
      ${missing("lost") ? `<button class="danger full" data-action="create-alert" data-type="lost">${tr("lost")}</button>` : ""}
    </section>
  `;
}

function progressView(alert) {
  const step = alertStep(alert);
  const views = {
    sending: ["send", tr("alertSending"), ""],
    waiting: ["cloud-off", tr("alertPending"), tr("alertPendingHint")],
    arrived: ["check", tr("alertArrived"), alert.locationCoords || state.locationStatus === "locating" ? tr("alertArrivedHint") : tr("alertNoPlace")],
    coming: ["walk", alert.responder ? `${responderLabel(alert)} ${tr("onTheWay")}` : (state.lang === "ar" ? "فريقك استلم البلاغ" : "Your team has your alert"), tr("onTheWayHint")]
  };
  const [name, title, hint] = views[step];
  const key = `${alert.id}:${step}:${alert.responder?.name || ""}`;
  const entering = key !== shownStep;
  shownStep = key;
  const reached = { sending: 0, waiting: 0, arrived: 1, coming: 2 }[step];
  const labels = state.lang === "ar" ? ["أُرسل", "وصل", "في الطريق"] : ["Sent", "Arrived", "On the way"];
  return `
    <div class="progress ${step} ${entering ? "entering" : ""}">
      <p class="progress-type">${alert.type === "medical" ? tr("medical") : tr("lost")}</p>
      <div class="progress-mark">${icon(name)}</div>
      <h1>${escapeHtml(title)}</h1>
      ${hint ? `<p>${hint}</p>` : ""}
      <ol class="steps">${labels.map((label, index) => `<li class="${index < reached || (index === reached && reached > 0) ? "done" : ""}" ${index === reached ? 'aria-current="step"' : ""}>${label}</li>`).join("")}</ol>
    </div>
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

// Unanswered first, medical before lost, then whoever has waited longest.
function byUrgency(a, b) {
  const answered = (alert) => Number(Boolean(alert.responder) || alert.stage > 0);
  return answered(a) - answered(b) || Number(b.type === "medical") - Number(a.type === "medical") || Date.parse(a.createdAt) - Date.parse(b.createdAt);
}

function alertsPanel() {
  const active = state.alerts.filter((alert) => !alert.resolved).sort(byUrgency);
  return `
    <section class="section stack">
      ${active.length ? active.map(alertCard).join("") : `<div class="empty">${tr("noAlerts")}</div>`}
    </section>
  `;
}

function waitingLabel(since) {
  const seconds = Math.max(0, Math.floor((Date.now() - Date.parse(since)) / 1000));
  const two = (value) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  return `${hours ? `${hours}:` : ""}${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
}

function alertCard(alert) {
  const ar = state.lang === "ar";
  const km = alert.locationCoords ? distanceKm(currentLocation(), alert.locationCoords) : null;
  const pilgrim = mock.pilgrims.find((item) => item.username === alert.ownerPhone);
  const pressed = alert.pressedAt || "";
  const since = pressed && Date.parse(pressed) < Date.parse(alert.createdAt) ? pressed : alert.createdAt;
  const locationAge = alert.locationCoords?.capturedAt ? Date.parse(since) - Date.parse(alert.locationCoords.capturedAt) : 0;
  const deliveredLate = pressed && Date.parse(alert.createdAt) - Date.parse(pressed) > REPEAT_PRESS_MS;
  const answered = Boolean(alert.responder) || alert.stage > 0;
  const mine = alert.responder?.name === state.displayName && alert.responder?.role === state.role;
  const forMe = alert.assigned?.username === state.username;
  const id = escapeHtml(alert.id);
  const tags = [
    alert.escalatedAt && !answered ? `<span class="chip danger">${ar ? "لم يستلمه أحد" : "Nobody answered"}</span>` : "",
    alert.assigned ? `<span class="chip warn">${ar ? "مكلَّف" : "Assigned"}: ${escapeHtml(alert.assigned.name)}${ar ? "، بانتظار رده" : ", waiting for the answer"}</span>` : "",
    alert.audience === "women" && !answered && !alert.assigned ? `<span class="chip">${ar ? "عند المرشدة أولاً" : "With the female guide first"}</span>` : "",
    alert.reportedBy ? `<span class="chip">${ar ? "بلّغ عنه" : "Reported by"} ${escapeHtml(alert.reportedBy)}</span>` : "",
    locationAge > REPEAT_PRESS_MS ? `<span class="chip warn">${tr("lastKnown")} ${durationLabel(locationAge)}</span>` : "",
    alert.locationCoords ? "" : `<span class="chip warn">${ar ? "بلا موقع" : "No location"}</span>`,
    deliveredLate ? `<span class="chip warn">${tr("pressedAt")} ${clockTime(pressed)}</span>` : "",
    km == null ? "" : `<span class="chip">${icon("map-pin")}${distanceLabel(km)}</span>`
  ].join("");
  const facts = pilgrim ? [
    pilgrim.age ? `${ar ? "العمر" : "Age"} ${pilgrim.age}` : "",
    pilgrim.illness ? `${ar ? "المرض" : "Illness"}: ${escapeHtml(pilgrim.illness)}` : "",
    pilgrim.medications ? `${ar ? "الأدوية" : "Medications"}: ${escapeHtml(pilgrim.medications)}` : ""
  ].filter(Boolean) : [];
  return `
    <article class="alert-card ${alert.type === "medical" ? "medical" : "lost"} ${answered ? "answered" : ""} ${arrivals.has(alert.id) ? "arriving" : ""}">
      <header>
        ${icon(alert.type === "medical" ? "heartbeat" : "map-pin")}
        <strong>${alert.type === "medical" ? tr("medical") : (ar ? "حاج تائه" : "Lost pilgrim")}</strong>
        ${answered ? "" : `<span class="waiting">${ar ? "ينتظر" : "Waiting"} <time dir="ltr" data-since="${escapeHtml(since)}">${waitingLabel(since)}</time></span>`}
      </header>
      <h2>${escapeHtml(alert.person)}</h2>
      ${answered ? `<p class="answered-by">${icon("walk")}${alert.responder ? `${escapeHtml(responderLabel(alert))} ${ar ? "في الطريق إليه" : "is on the way"}` : (ar ? "استلم الفريق البلاغ" : "The team has this alert")}</p>` : ""}
      ${facts.length ? `<p>${facts.join("، ")}</p>` : ""}
      ${alert.notes ? `<p>${ar ? "ملاحظة" : "Note"}: ${escapeHtml(alert.notes)}</p>` : ""}
      ${tags ? `<div class="tags">${tags}</div>` : ""}
      <div class="alert-actions">
        ${!answered || forMe ? `<button class="primary" data-action="accept-alert" data-id="${id}">${icon("walk")}${tr("iAmComing")}</button>` : ""}
        ${alert.locationCoords ? `<button class="${answered ? "primary" : "secondary"}" data-action="open-alert-map" data-lat="${alert.locationCoords.lat}" data-lng="${alert.locationCoords.lng}">${icon("navigation")}${ar ? "الطريق إليه" : "Route"}</button>` : ""}
        ${pilgrim?.phone ? `<button class="secondary" data-action="call-pilgrim" data-phone="${escapeHtml(pilgrim.phone)}">${icon("phone")}${tr("callPilgrim")}</button>` : ""}
        ${alert.responder && !mine && !forMe && state.features.live ? `<button class="ghost" data-action="accept-alert" data-take-over="true" data-id="${id}">${tr("takeOver")}</button>` : ""}
        <button class="ghost" data-action="resolve-alert" data-id="${id}">${icon("check")}${tr("resolve")}</button>
        ${alert.type === "medical" ? ambulanceButton("secondary") : ""}
      </div>
      ${assignForm(alert)}
    </article>
  `;
}

function ambulanceButton(style) {
  return `<button class="${style} ambulance" data-action="call-ambulance">${icon("phone")}${state.lang === "ar" ? "الإسعاف" : "Ambulance"} ${AMBULANCE}</button>`;
}

function assignForm(alert) {
  if (!state.features.assign || !["contractor", "admin"].includes(state.role)) return "";
  const ar = state.lang === "ar";
  const busy = (member) => state.alerts.filter((item) => !item.resolved && item.responder?.name === member.name && item.responder.role === member.role).length;
  const members = state.team.filter((member) => member.campaignId === alert.campaignId && member.username !== state.username &&
    !(alert.responder?.name === member.name && alert.responder.role === member.role));
  if (!members.length) return "";
  return `
    <form class="assign" data-form="assign-alert">
      <input type="hidden" name="id" value="${escapeHtml(alert.id)}" />
      <select class="select" name="username" required aria-label="${ar ? "تكليف" : "Assign"}">
        <option value="">${ar ? "تكليف شخص…" : "Assign someone…"}</option>
        ${members.map((member) => `<option value="${escapeHtml(member.username)}">${escapeHtml(member.name)}، ${local(roles[member.role])}${busy(member) ? ` (${ar ? "عنده" : "has"} ${busy(member)})` : ""}</option>`).join("")}
      </select>
      <button class="secondary" type="submit">${ar ? "تكليف" : "Assign"}</button>
    </form>
  `;
}

function reportPanel() {
  if (!state.features.live || !mock.pilgrims.length) return "";
  const ar = state.lang === "ar";
  return `
    <section class="section panel">
      <h2>${ar ? "بلاغ عن حاج" : "Report for a pilgrim"}</h2>
      <p class="muted">${ar ? "لحاج ليس معه هاتف أو لا يستطيع استخدامه." : "For a pilgrim who has no phone or cannot use it."}</p>
      <form class="stack" data-form="report-alert">
        <label><span class="label">${ar ? "اسم الحاج" : "Pilgrim"}</span>
          <select class="select" name="pilgrim" required><option value="">${ar ? "اختر الحاج" : "Choose a pilgrim"}</option>${mock.pilgrims.map((p) => `<option value="${escapeHtml(p.username)}">${escapeHtml(local(p))}</option>`).join("")}</select></label>
        <label><span class="label">${ar ? "الحالة" : "Type"}</span>
          <select class="select" name="type"><option value="lost">${ar ? "حاج تائه" : "Lost"}</option><option value="medical">${tr("medical")}</option></select></label>
        <label><span class="label">${ar ? "ملاحظة: أين شوهد آخر مرة؟" : "Note: where was the pilgrim last seen?"}</span><input class="input" name="notes" maxlength="500" /></label>
        <label class="toggle-row"><input name="beside" type="checkbox" /><span>${ar ? "الحاج بقربي، أرسل موقعي" : "The pilgrim is beside me, send my location"}</span></label>
        <button class="danger" type="submit">${ar ? "إرسال البلاغ إلى الفريق" : "Send to the team"}</button>
      </form>
    </section>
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
        <button class="${style}" data-action="fallback-call">${icon("phone")}${tr("callGuide")}</button>
        <button class="${style}" data-action="fallback-sms">${icon("message")}${tr("smsFallback")}</button>
  `;
}

// ---- Map: drawn from the shapes in sites.js, in metres around the middle of the area.
const MAP_CENTRE = { lat: 21.385, lng: 39.905 };
const LNG_METRES = 111320 * Math.cos((MAP_CENTRE.lat * Math.PI) / 180);
let mapBox = null; // The visible part: x, y and width in metres.
let mapKey = "";

function mapPoint(place) {
  return { x: (place.lng - MAP_CENTRE.lng) * LNG_METRES, y: (MAP_CENTRE.lat - place.lat) * 110574 };
}

function mapPlaces() {
  const places = (window.AL_AHMAD_SITES || []).map((site) => ({ ...site, name: local(site), kind: "site" }));
  const campaign = state.campaign;
  if (campaign?.gatheringCoords) places.unshift({ id: "gathering", name: tr("gathering"), detail: campaign.gathering, kind: "gathering", ...campaign.gatheringCoords });
  if (campaign?.hotelCoords) places.unshift({ id: "hotel", name: tr("hotel"), detail: campaign.hotel, kind: "hotel", ...campaign.hotelCoords });
  const near = nearestMedical();
  if (near) places.push({ ...near, id: "medical", name: tr("nearestMedical"), detail: near.name, kind: "medical" });
  return places;
}

function nearestMedical(from = currentLocation()) {
  if (!from || !state.medical.points.length) return null;
  return state.medical.points.map((point) => ({ ...point, km: distanceKm(from, point) })).sort((a, b) => a.km - b.km)[0];
}

function heading(from, to) {
  const a = mapPoint(from);
  const b = mapPoint(to);
  return (Math.atan2(b.x - a.x, a.y - b.y) * 180) / Math.PI;
}

function compassName(degrees) {
  const names = state.lang === "ar"
    ? ["الشمال", "الشمال الشرقي", "الشرق", "الجنوب الشرقي", "الجنوب", "الجنوب الغربي", "الغرب", "الشمال الغربي"]
    : ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
  return names[Math.round(((degrees + 360) % 360) / 45) % 8];
}

const MAP_RATIO = 0.8;

function fitMap(points) {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const width = Math.max(1200, (Math.max(...xs) - Math.min(...xs)) * 1.45, ((Math.max(...ys) - Math.min(...ys)) * 1.6) / MAP_RATIO);
  return { x: (Math.max(...xs) + Math.min(...xs)) / 2 - width / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 - (width * MAP_RATIO) / 2, width };
}

function mapPanel() {
  const places = mapPlaces();
  if (!places.length) return "";
  const ar = state.lang === "ar";
  const me = currentLocation();
  const target = places.find((place) => place.id === state.mapTarget);
  // Someone at home in another country still sees the holy sites, not half of Asia.
  const nearby = me && distanceKm(me, MAP_CENTRE) < 60;
  const key = `${target?.id || ""}:${Boolean(nearby)}:${state.campaign?.id || ""}`;
  if (!mapBox || key !== mapKey) {
    mapKey = key;
    mapBox = fitMap((target ? [target, ...(nearby ? [me] : [])] : places).map(mapPoint));
  }
  const scale = mapBox.width / 340; // Metres per point on a small phone: keeps names readable at every zoom.
  const areas = places.filter((place) => place.area).map((place) =>
    `<polygon class="map-area ${place.id}" points="${place.area.map(([lat, lng]) => { const p = mapPoint({ lat, lng }); return `${p.x.toFixed(0)},${p.y.toFixed(0)}`; }).join(" ")}" />`).join("");
  const line = nearby && target ? (() => { const a = mapPoint(me); const b = mapPoint(target); return `<line class="map-line" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke-width="${4 * scale}" stroke-dasharray="${10 * scale} ${8 * scale}" />`; })() : "";
  // A name is drawn only where it does not cover one already drawn. The list below the map always has them all.
  const taken = [];
  const label = (place, dy, size) => {
    const p = mapPoint(place);
    const half = (place.name.length * size * 0.52) / 2;
    const box = { x: p.x / scale - half, y: p.y / scale + dy - size, w: half * 2, h: size * 1.3 };
    if (taken.some((other) => box.x < other.x + other.w && other.x < box.x + box.w && box.y < other.y + other.h && other.y < box.y + box.h)) return "";
    taken.push(box);
    return `<text y="${dy}">${escapeHtml(place.name)}</text>`;
  };
  const here = nearby ? { ...me, name: ar ? "أنت هنا" : "You are here" } : null;
  const ownLabel = here ? label(here, -16, 15) : "";
  const names = new Map([...places].sort((a, b) => Number(b.id === target?.id) - Number(a.id === target?.id))
    .map((place) => [place.id, label(place, place.kind === "site" ? -12 : 33, place.id === target?.id ? 18 : 15)]));
  const marker = (place) => {
    const p = mapPoint(place);
    const chosen = place.id === state.mapTarget;
    const symbol = { hotel: "building", gathering: "users", medical: "heartbeat" }[place.kind];
    return `<g class="map-mark ${place.kind} ${chosen ? "chosen" : ""}" data-action="map-target" data-place="${escapeHtml(place.id)}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${scale.toFixed(3)})">
      <circle r="${symbol ? 15 : 6}" />${symbol ? `<g class="map-symbol" transform="translate(-10 -10) scale(0.84)">${window.AL_AHMAD_ICONS?.[symbol] || ""}</g>` : ""}${names.get(place.id)}</g>`;
  };
  const own = nearby ? (() => { const p = mapPoint(me); return `<g class="map-me" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${scale.toFixed(3)})"><circle class="halo" r="20" /><circle r="9" />${ownLabel}</g>`; })() : "";
  const km = me && target ? distanceKm(me, target) : null;
  return `
    <section class="panel stack map-panel">
      <div class="map-frame">
        <svg class="map" viewBox="${mapBox.x.toFixed(0)} ${mapBox.y.toFixed(0)} ${mapBox.width.toFixed(0)} ${(mapBox.width * MAP_RATIO).toFixed(0)}" role="img" aria-label="${ar ? "خريطة المشاعر" : "Map of the holy sites"}">
          ${areas}${line}${places.filter((place) => place.id !== target?.id).map(marker).join("")}${target ? marker(target) : ""}${own}
        </svg>
        <div class="map-buttons">
          <button data-action="map-zoom" data-by="0.6" aria-label="${ar ? "تكبير" : "Zoom in"}">+</button>
          <button data-action="map-zoom" data-by="1.67" aria-label="${ar ? "تصغير" : "Zoom out"}">−</button>
        </div>
      </div>
      ${target ? `
        <div class="map-answer">
          ${nearby ? `<svg class="map-arrow" viewBox="-20 -20 40 40" aria-hidden="true"><path transform="rotate(${heading(me, target).toFixed(0)})" d="M0 -17 L12 13 L0 6 L-12 13 Z" /></svg>` : ""}
          <div>
            <strong>${escapeHtml(target.name)}${target.detail ? `: ${escapeHtml(target.detail)}` : ""}</strong>
            ${km == null ? `<p>${ar ? "حدد موقعك لتعرف المسافة." : "Set your location to see the distance."}</p>` : `<p>${ar ? "يبعد" : ""} ${distanceLabel(km)}${nearby ? ` ${ar ? "باتجاه" : "to the"} ${compassName(heading(me, target))}` : ""}</p>`}
          </div>
        </div>
        ${nearby && km != null ? `<p class="muted">${ar ? "المسافة بخط مستقيم، والطريق الحقيقي أطول. الأعلى في الخريطة هو الشمال." : "Straight-line distance; the real way is longer. North is at the top."}</p>` : ""}
        <button class="primary full" data-action="map-route" data-lat="${target.lat}" data-lng="${target.lng}">${icon("navigation")}${ar ? "افتح الطريق (يحتاج شبكة)" : "Open directions (needs a network)"}</button>` : ""}
      ${me ? "" : `<button class="secondary full" data-action="set-location" ${state.locationStatus === "locating" ? "disabled" : ""}>${icon("map-pin")}${state.locationStatus === "locating" ? tr("locating") : tr("setLocation")}</button>`}
      <div class="map-list">
        ${places.map((place) => `<button class="${place.id === target?.id ? "chosen" : ""}" data-action="map-target" data-place="${escapeHtml(place.id)}"><span>${escapeHtml(place.name)}</span>${nearby ? `<strong>${distanceLabel(distanceKm(me, place))}</strong>` : ""}</button>`).join("")}
      </div>
      <p class="map-credit">© OpenStreetMap</p>
    </section>
  `;
}

// ---- The team's map: open alerts, and where each pilgrim last opened the app.
function groupMarks() {
  const alerts = state.alerts.filter((alert) => !alert.resolved && alert.locationCoords);
  const alerted = new Set(alerts.map((alert) => alert.ownerPhone));
  return [
    ...mock.pilgrims.filter((pilgrim) => pilgrim.lastPlace && !alerted.has(pilgrim.username)).map((pilgrim) => ({
      id: `p:${pilgrim.username}`, name: local(pilgrim), phone: pilgrim.phone, ...pilgrim.lastPlace,
      kind: Date.now() - Date.parse(pilgrim.lastPlace.capturedAt) > OLD_PLACE_MS ? "old" : "recent"
    })),
    ...alerts.map((alert) => ({
      id: `a:${alert.id}`, name: alert.person, phone: mock.pilgrims.find((pilgrim) => pilgrim.username === alert.ownerPhone)?.phone,
      ...alert.locationCoords, alert, kind: alert.responder || alert.stage > 0 ? "helped" : alert.type
    }))
  ];
}

// Pilgrims standing close together become one circle with a number. Alerts are never hidden inside one.
function clusterMarks(marks, scale) {
  const reach = 32 * scale; // Two circles closer than this would cover each other.
  const alone = [];
  let bundles = [];
  for (const mark of marks) {
    const item = { ...mark, point: mapPoint(mark) };
    if (mark.alert || mark.id === state.groupMark) alone.push(item);
    else bundles.push({ marks: [item], point: item.point });
  }
  // Joining two bundles moves their middle, so repeat until nothing touches.
  for (let joined = true; joined;) {
    joined = false;
    const next = [];
    for (const bundle of bundles) {
      const near = next.find((other) => Math.hypot(other.point.x - bundle.point.x, other.point.y - bundle.point.y) < reach);
      if (!near) { next.push(bundle); continue; }
      const [a, b] = [near.marks.length, bundle.marks.length];
      near.point = { x: (near.point.x * a + bundle.point.x * b) / (a + b), y: (near.point.y * a + bundle.point.y * b) / (a + b) };
      near.marks = near.marks.concat(bundle.marks);
      joined = true;
    }
    bundles = next;
  }
  return [
    ...bundles.map(({ marks: list, point }) => list.length === 1 ? list[0]
      : { id: "", count: list.length, kind: list.some((mark) => mark.kind === "recent") ? "recent" : "old", point }),
    ...alone
  ];
}

function groupMapPanel() {
  if (!state.features.live) return "";
  const ar = state.lang === "ar";
  const marks = groupMarks().filter((mark) => distanceKm(mark, MAP_CENTRE) < 60);
  const sites = window.AL_AHMAD_SITES || [];
  const known = mapPlaces().filter((place) => place.kind === "hotel" || place.kind === "gathering");
  const key = `group:${state.campaign?.id || ""}:${marks.length > 0}`;
  if (!mapBox || key !== mapKey) {
    mapKey = key;
    mapBox = fitMap((marks.length ? marks : sites).map(mapPoint));
  }
  const scale = mapBox.width / 340;
  const at = (point) => `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)}) scale(${scale.toFixed(3)})`;
  const chosen = marks.find((mark) => mark.id === state.groupMark);
  const placed = marks.filter((mark) => !mark.alert).length;
  const total = state.pilgrimsTotal || mock.pilgrims.length;
  const missing = total - new Set([...mock.pilgrims.filter((pilgrim) => pilgrim.lastPlace).map((pilgrim) => pilgrim.username), ...marks.filter((mark) => mark.alert).map((mark) => mark.alert.ownerPhone)]).size;
  const key_ = (kind, text) => `<span><i class="key ${kind}"></i>${text}</span>`;
  return `
    <section class="section panel stack map-panel">
      <h2>${ar ? "خريطة المجموعة" : "Group map"}</h2>
      <div class="map-frame">
        <svg class="map" viewBox="${mapBox.x.toFixed(0)} ${mapBox.y.toFixed(0)} ${mapBox.width.toFixed(0)} ${(mapBox.width * MAP_RATIO).toFixed(0)}" role="img" aria-label="${ar ? `${marks.length - placed} بلاغات و${placed} حجاج على الخريطة` : `${marks.length - placed} alerts and ${placed} pilgrims on the map`}">
          ${sites.filter((site) => site.area).map((site) => `<polygon class="map-area ${site.id}" points="${site.area.map(([lat, lng]) => { const p = mapPoint({ lat, lng }); return `${p.x.toFixed(0)},${p.y.toFixed(0)}`; }).join(" ")}" />`).join("")}
          ${sites.map((site) => `<g class="map-site" transform="${at(mapPoint(site))}"><text>${escapeHtml(local(site))}</text></g>`).join("")}
          ${known.map((place) => `<g class="map-mark ${place.kind}" transform="${at(mapPoint(place))}"><circle r="12" /><g class="map-symbol" transform="translate(-8 -8) scale(0.67)">${window.AL_AHMAD_ICONS?.[place.kind === "hotel" ? "building" : "users"] || ""}</g></g>`).join("")}
          ${clusterMarks(marks, scale).map((mark) => `<g class="group-mark ${mark.kind} ${mark.id && mark.id === state.groupMark ? "chosen" : ""}" data-action="group-mark" data-mark="${escapeHtml(mark.id)}" data-x="${mark.point.x.toFixed(0)}" data-y="${mark.point.y.toFixed(0)}" transform="${at(mark.point)}">
            ${mark.alert && mark.kind !== "helped" ? '<circle class="wave" r="13" />' : ""}<circle r="${mark.count ? 15 : mark.alert ? 13 : 8}" />${mark.count ? `<text class="count" y="5">${mark.count}</text>` : ""}</g>`).join("")}
        </svg>
        <div class="map-buttons">
          <button data-action="map-zoom" data-by="0.6" aria-label="${ar ? "تكبير" : "Zoom in"}">+</button>
          <button data-action="map-zoom" data-by="1.67" aria-label="${ar ? "تصغير" : "Zoom out"}">−</button>
          <button data-action="map-reset" aria-label="${ar ? "إظهار الكل" : "Show everyone"}">${icon("users")}</button>
        </div>
      </div>
      ${chosen ? `
        <div class="chosen-mark">
          <div><strong>${escapeHtml(chosen.name)}</strong><div>${ar ? "آخر موقع قبل" : "Last place"} ${chosen.capturedAt ? durationLabel(Math.max(0, Date.now() - Date.parse(chosen.capturedAt))) : "-"}${ar ? "" : " ago"}</div></div>
          ${chosen.phone ? `<button class="secondary" data-action="call-pilgrim" data-phone="${escapeHtml(chosen.phone)}">${icon("phone")}${ar ? "اتصال" : "Call"}</button>` : ""}
          <button class="secondary" data-action="map-route" data-lat="${chosen.lat}" data-lng="${chosen.lng}">${icon("navigation")}${ar ? "الطريق إليه" : "Route"}</button>
        </div>` : ""}
      <div class="map-key">
        ${key_("medical", tr("medical"))}${key_("lost", ar ? "تائه" : "Lost")}${key_("helped", ar ? "في الطريق إليه" : "Being helped")}${key_("recent", ar ? "خلال ساعتين" : "Within 2 hours")}${key_("old", ar ? "أقدم" : "Older")}
      </div>
      <p class="muted">${ar ? "النقطة هي آخر مكان فتح فيه الحاج التطبيق، وقد يكون تحرك بعده." : "A dot is where the pilgrim last opened the app; they may have moved since."}${missing > 0 ? (ar ? ` بلا موقع: ${missing} من ${total}.` : ` No place: ${missing} of ${total}.`) : ""}</p>
      <p class="map-credit">© OpenStreetMap</p>
    </section>
  `;
}

let mapDrag = null;

document.addEventListener("pointerdown", (event) => {
  const svg = event.target.closest?.("svg.map");
  if (svg) mapDrag = { svg, x: event.clientX, y: event.clientY, scale: mapBox.width / svg.clientWidth, moved: false };
});
document.addEventListener("pointermove", (event) => {
  if (!mapDrag) return;
  const dx = event.clientX - mapDrag.x;
  const dy = event.clientY - mapDrag.y;
  if (!mapDrag.moved && Math.hypot(dx, dy) < 8) return;
  mapDrag.moved = true;
  mapDrag.box = { ...mapBox, x: mapBox.x - dx * mapDrag.scale, y: mapBox.y - dy * mapDrag.scale };
  mapDrag.svg.setAttribute("viewBox", `${mapDrag.box.x} ${mapDrag.box.y} ${mapBox.width} ${mapBox.width * MAP_RATIO}`);
});
for (const name of ["pointerup", "pointercancel"]) document.addEventListener(name, () => {
  if (mapDrag?.box) {
    mapBox = mapDrag.box;
    mapDraggedAt = Date.now();
  }
  mapDrag = null;
});
let mapDraggedAt = 0;

function nearestMedicalPanel() {
  const near = nearestMedical();
  if (!near) return "";
  const ar = state.lang === "ar";
  return `
    <div class="nearest-medical">
      ${icon("heartbeat")}
      <div><strong>${ar ? "أقرب نقطة طبية" : "Nearest medical point"}</strong><div>${escapeHtml(near.name)}، ${distanceLabel(near.km)}</div></div>
      <button class="secondary" data-action="show-medical">${ar ? "على الخريطة" : "On the map"}</button>
    </div>
  `;
}

// Accepts "21.42, 39.82" or a full Google Maps address that contains the place.
function parsePlace(value) {
  let text = String(value || "").trim();
  try { text = decodeURIComponent(text); } catch { /* A lone % sign: read it as it is. */ }
  if (!text) return { lat: "", lng: "" };
  const match = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || text.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
  return match ? { lat: Number(match[1]), lng: Number(match[2]) } : null;
}

function placeField(name, label, coords) {
  const ar = state.lang === "ar";
  return `<label><span class="label">${label}</span><input class="input" name="${name}" dir="ltr" value="${coords ? `${coords.lat}, ${coords.lng}` : ""}" placeholder="21.4225, 39.8262" />
    <button class="text-button" type="button" data-action="fill-place">${ar ? "أنا هناك الآن، استخدم موقعي" : "I am there now, use my location"}</button></label>`;
}

function medicalPointsPanel() {
  if (!state.features.medicalPoints) return "";
  const ar = state.lang === "ar";
  return `
    <section class="section panel stack">
      <h2>${ar ? "النقاط الطبية" : "Medical points"}</h2>
      <p class="muted">${state.medical.points.length
        ? `${ar ? "المسجّل الآن" : "Registered"}: ${state.medical.points.length}. ${ar ? "المصدر" : "Source"}: ${escapeHtml(state.medical.source)}`
        : (ar ? "لم تُضف نقاط بعد، فلا يظهر للحاج «أقرب نقطة طبية»." : "None yet, so pilgrims do not see the nearest medical point.")}</p>
      <form class="stack" data-form="medical-points">
        <label><span class="label">${ar ? "كل نقطة في سطر: الاسم، ثم الموقع" : "One per line: name, then place"}</span><textarea class="textarea" name="points" rows="6" placeholder="مركز صحي منى 1, 21.4150, 39.8900" required></textarea></label>
        <label><span class="label">${ar ? "المصدر والموسم" : "Source and season"}</span><input class="input" name="source" maxlength="200" required /></label>
        <button class="primary" type="submit">${ar ? "استبدال القائمة" : "Replace the list"}</button>
      </form>
    </section>
  `;
}

function renderJourney() {
  if (!state.campaign) return `${mapPanel()}${groupJoinPanel()}${schedulePanel()}${announcementsPanel()}`;
  return `
    ${mapPanel()}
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
    ${groupJoinPanel()}
    ${schedulePanel()}
    ${announcementsPanel()}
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
    ${settingsPanel()}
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
    ${locationPanel()}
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
  const waiting = active.filter((alert) => !alert.responder && !alert.stage).length;
  const ar = state.lang === "ar";
  const enabled = supportsPushNotifications() && Notification.permission === "granted" && state.pushEnabled;
  return `
    <section class="board-head">
      <h1 class="screen-title">${tr("dashboard")}</h1>
      <p>${waiting ? (ar ? `${waiting} بانتظار الرد` : `${waiting} waiting for an answer`) : (ar ? "لا أحد ينتظر الآن" : "Nobody is waiting")}${active.length - waiting ? (ar ? `، و${active.length - waiting} في الطريق إليهم` : `, ${active.length - waiting} being helped`) : ""}</p>
    </section>
    ${enabled ? "" : pushNotificationPanel()}
    ${alertsPanel()}
    ${groupMapPanel()}
    ${reportPanel()}
    ${locationPanel()}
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
            ${placeField("hotelPlace", state.lang === "ar" ? "موقع الفندق على الخريطة" : "Hotel on the map", null)}
            ${placeField("gatheringPlace", state.lang === "ar" ? "موقع نقطة التجمع على الخريطة" : "Gathering point on the map", null)}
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
              ${placeField("hotelPlace", state.lang === "ar" ? "موقع الفندق على الخريطة" : "Hotel on the map", campaign.hotelCoords)}
              ${placeField("gatheringPlace", state.lang === "ar" ? "موقع نقطة التجمع على الخريطة" : "Gathering point on the map", campaign.gatheringCoords)}
              <label class="toggle-row"><input name="active" type="checkbox" ${campaign.active ? "checked" : ""} /><span>${tr("active")}</span></label>
            </div>
            <div class="status-row">
              <button class="secondary" type="submit">${tr("save")}</button>
              <button class="danger" type="button" data-action="delete-campaign" data-campaign-id="${escapeHtml(campaign.id)}">${state.lang === "ar" ? "حذف الحملة" : "Delete campaign"}</button>
            </div>
          </form>
        `).join("") || `<div class="empty">${state.lang === "ar" ? "لا توجد حملات بعد." : "No campaigns yet."}</div>`}
      </section>
      ${medicalPointsPanel()}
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
          const latestLocation = [p.lastPlace, state.alerts.find((alert) => alert.ownerPhone === p.username && alert.locationCoords)?.locationCoords]
            .filter(Boolean).sort((a, b) => Date.parse(b.capturedAt || 0) - Date.parse(a.capturedAt || 0))[0];
          return `<article class="card stack">
          <div class="split-row">
          <div>
            <strong>${escapeHtml(local(p))}</strong>
            <div class="muted">${escapeHtml(p.id)} · ${state.lang === "ar" ? "غرفة" : "Room"} ${escapeHtml(p.room)}</div>
            <div class="muted">${state.lang === "ar" ? "العمر" : "Age"}: ${p.age ?? "-"} · ${state.lang === "ar" ? "الجنس" : "Gender"}: ${escapeHtml(p.gender || "-")}</div>
            <div class="muted">${state.lang === "ar" ? "المرض" : "Illness"}: ${escapeHtml(p.illness || "-")}</div>
            <div class="muted">${state.lang === "ar" ? "الأدوية" : "Medications"}: ${escapeHtml(p.medications || "-")}</div>
            ${p.phone ? `<div class="muted">${tr("phone")}: ${escapeHtml(p.phone)}</div>` : ""}
            ${latestLocation?.capturedAt ? `<div class="muted">${state.lang === "ar" ? "آخر موقع قبل" : "Last seen"} ${durationLabel(Date.now() - Date.parse(latestLocation.capturedAt))}</div>` : ""}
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
        <label><span class="label">${tr("newPassword")}</span><input class="input" name="newPassword" type="password" autocomplete="new-password" minlength="4" maxlength="128" required /></label>
        <label><span class="label">${state.lang === "ar" ? "تأكيد كلمة المرور" : "Confirm password"}</span><input class="input" name="confirmPassword" type="password" autocomplete="new-password" minlength="4" maxlength="128" required /></label>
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
          <label><span class="label">${tr("username")}${pilgrimOptional}</span><input class="input" name="username" autocomplete="off" maxlength="100" ${pilgrimOptional ? "" : "required"} /></label>
          <label><span class="label">${tr("phone")}</span><input class="input" name="phone" type="tel" maxlength="30" inputmode="tel" /></label>
          <label>
            <span class="label">${tr("password")}${pilgrimOptional}</span>
            <div class="password-controls">
              <input class="input" name="password" type="text" autocomplete="new-password" minlength="4" maxlength="128" ${pilgrimOptional ? "" : "required"} />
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
                <input class="input" name="password" type="text" autocomplete="new-password" minlength="4" maxlength="128" placeholder="${state.lang === "ar" ? "اتركيه فارغاً إذا ما تريدين تغييره" : "Leave blank to keep it"}" />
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
  return `<section class="panel"><h1 class="screen-title">${tr("privacy")}</h1></section>${settingsPanel()}${pushNotificationPanel()}${passwordChangePanel(false)}${privacyPanel()}${privacyPolicyPanel()}${readinessPanel()}`;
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
  if (!isStaff() && !["home", "journey", "library", "profile"].includes(state.screen)) {
    state.screen = "home";
  }
  const screens = {
    home: renderHome,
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
    setState({ screen: "home" }, tr("alertRepeated"));
  } else {
    state.screen = "home";
    state.notesOpen = false;
    tell(tr("alertSending"), [150], "sending");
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
    }, "");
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
  if (action === "map-target" || action === "show-medical") {
    if (Date.now() - mapDraggedAt < 300) return; // The end of a drag is not a press.
    const place = action === "show-medical" ? "medical" : target.dataset.place;
    setState({ screen: "journey", mapTarget: state.mapTarget === place && action !== "show-medical" ? "" : place });
    if (action === "show-medical") window.scrollTo?.(0, 0);
    if (!isFresh(currentLocation()) && state.locationConsent) await locateDevice();
  }
  if (action === "map-zoom" && mapBox) {
    const width = Math.min(60000, Math.max(300, mapBox.width * Number(target.dataset.by)));
    mapBox = { x: mapBox.x + (mapBox.width - width) / 2, y: mapBox.y + ((mapBox.width - width) * MAP_RATIO) / 2, width };
    render();
  }
  if (action === "call-ambulance" && runtimeConfig.trial) {
    setState({}, state.lang === "ar" ? "نسخة تجريبية: لا يتصل الزر بالإسعاف هنا." : "Trial copy: this button does not call the ambulance.");
    return;
  }
  if (action === "call-ambulance") openExternal(phoneUrl("tel", AMBULANCE));
  if (action === "map-reset") {
    mapBox = null;
    setState({ groupMark: "" });
  }
  if (action === "group-mark") {
    if (Date.now() - mapDraggedAt < 300) return;
    if (target.dataset.mark) setState({ groupMark: state.groupMark === target.dataset.mark ? "" : target.dataset.mark });
    else if (mapBox) {
      const width = Math.max(300, mapBox.width * 0.4);
      mapBox = { x: Number(target.dataset.x) - width / 2, y: Number(target.dataset.y) - (width * MAP_RATIO) / 2, width };
      render();
    }
  }
  if (action === "map-route") openExternal(walkingUrl(Number(target.dataset.lat), Number(target.dataset.lng)));
  if (action === "fill-place") {
    const input = target.closest("label").querySelector("input");
    const place = await locateDevice();
    if (place) input.value = `${place.lat.toFixed(6)}, ${place.lng.toFixed(6)}`;
  }
  if (action === "toggle-voice") {
    setState({ voice: !state.voice });
    if (state.voice) tell(tr("alertArrived"), [100], "arrived");
  }
  if (action === "open-notes") {
    setState({ notesOpen: true });
    document.getElementById("alertNotes")?.focus();
  }
  if (action === "accept-alert") {
    const id = target.dataset.id;
    if (!state.features.live) {
      setState({ alerts: state.alerts.map((alert) => (alert.id === id ? { ...alert, stage: Math.max(1, alert.stage) } : alert)) });
      await updateAlertRemote(id, { stage: 1 });
      return;
    }
    // Not queued offline: the pilgrim must never be told someone is coming when that is hours old.
    target.disabled = true;
    const payload = await apiRequest(`/alerts/${encodeURIComponent(id)}/accept`, { method: "POST", body: JSON.stringify({ takeOver: target.dataset.takeOver === "true" }) });
    target.disabled = false;
    if (payload?.alert) receiveAlert(payload.alert);
    if (!payload?.ok) {
      setState({}, payload?.error === "already_accepted"
        ? (state.lang === "ar" ? "سبقك زميل واستلم البلاغ." : "A colleague already took this alert.")
        : payload?.error === "already_resolved"
          ? (state.lang === "ar" ? "انتهى هذا البلاغ." : "This alert is closed.")
          : (state.lang === "ar" ? "لم يصل ردك. تحقق من الشبكة واضغط مرة ثانية." : "Your answer was not sent. Check the network and press again."));
    }
  }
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
    const payload = await apiRequest(`${accountPath(target.dataset.username)}/card`, { method: "POST", body: JSON.stringify({ lost }) });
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
    disconnectLive();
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
    const payload = await apiRequest(accountPath(username), { method: "DELETE" });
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
  if (action === "create-alert") await createAlert(target.dataset.type);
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
    if (!locationConsent && state.features.live && !isStaff()) apiRequest("/place", { method: "DELETE" });
    state.placeSentAt = 0;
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
    state = { ...defaultState };
    setState({}, tr("deleted"));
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

  if (form.dataset.form === "assign-alert") {
    const data = new FormData(form);
    const payload = await apiRequest(`/alerts/${encodeURIComponent(data.get("id"))}/assign`, { method: "POST", body: JSON.stringify({ username: data.get("username") }) });
    form.dataset.submitting = "false";
    form.dataset.discardDraft = "true";
    document.activeElement?.blur?.();
    if (payload?.alert) receiveAlert(payload.alert);
    setState({}, payload?.ok
      ? (state.lang === "ar" ? "وصل التكليف. إذا لم يرد خلال دقيقتين يذهب البلاغ إلى الجميع." : "Assigned. Without an answer in two minutes the alert goes to everyone.")
      : payload?.alert
        ? (state.lang === "ar" ? "تغيّرت حالة البلاغ، راجعه الآن." : "The alert has changed. Check it again.")
        : (state.lang === "ar" ? "لم يصل التكليف. تحقق من الشبكة وحاول مرة ثانية." : "Not assigned. Check the network and try again."));
  }

  if (form.dataset.form === "report-alert") {
    const data = new FormData(form);
    const report = {
      id: form.dataset.reportId || (form.dataset.reportId = `AL-${randomId()}`), // The same report sent twice stays one alert.
      pilgrim: data.get("pilgrim"), type: data.get("type"), notes: data.get("notes"), createdAt: new Date().toISOString()
    };
    if (data.get("beside") === "on") report.locationCoords = await locateDevice();
    const payload = await apiRequest("/alerts/report", { method: "POST", body: JSON.stringify(report) });
    form.dataset.submitting = "false";
    if (!payload?.alerts) {
      setState({}, state.lang === "ar" ? "لم يُرسل البلاغ. تحقق من الشبكة واضغط مرة ثانية." : "The report was not sent. Check the network and press again.");
      return;
    }
    form.dataset.discardDraft = "true";
    document.activeElement?.blur?.();
    form.reset();
    delete form.dataset.reportId;
    setState({ alerts: payload.alerts }, state.lang === "ar" ? "وصل البلاغ إلى الفريق." : "The team has the report.");
    window.scrollTo?.(0, 0);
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
        ? weakPassword(payload)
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
    const nameError = accountNameError(data.get("displayName"), data.get("username"));
    if (nameError) {
      setState({}, accountError({ error: nameError }));
      return;
    }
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
      setState({}, accountError(payload));
      return;
    }
    form.reset();
    showAccounts(payload, tr("accountCreated"));
  }

  if (form.dataset.form === "update-account") {
    const data = new FormData(form);
    const username = form.dataset.username;
    const nameError = accountNameError(data.get("displayName"), "");
    if (nameError) {
      setState({}, accountError({ error: nameError }));
      return;
    }
    const payload = await apiRequest(accountPath(username), {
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
      setState({}, accountError(payload));
      return;
    }
    form.dataset.discardDraft = "true";
    showAccounts(payload, tr("accountUpdated"));
  }

  if (form.dataset.form === "medical-points") {
    const data = new FormData(form);
    const lines = String(data.get("points") || "").split("\n").map((line) => line.trim()).filter(Boolean);
    const points = lines.map((line) => {
      const place = parsePlace(line);
      const name = line.replace(/https?:\S+/, "").replace(/-?\d{1,3}\.\d+/g, "").replace(/[،,;|\s]+$/, "").trim();
      return place?.lat && name ? { name, ...place } : null;
    });
    const wrong = points.findIndex((point) => !point || distanceKm(point, MAP_CENTRE) > 60);
    if (!lines.length || wrong >= 0) {
      setState({}, state.lang === "ar" ? `راجعي السطر ${wrong + 1}: يحتاج اسماً وموقعاً داخل مكة والمشاعر.` : `Check line ${wrong + 1}: it needs a name and a place in Makkah or the holy sites.`);
      return;
    }
    if (!confirm(state.lang === "ar" ? `استبدال القائمة الحالية (${state.medical.points.length}) بقائمة من ${points.length} نقطة؟` : `Replace the current list (${state.medical.points.length}) with ${points.length} points?`)) return;
    const payload = await apiRequest("/admin/medical-points", { method: "PUT", body: JSON.stringify({ points, source: data.get("source") }) });
    if (!payload?.ok) {
      setState({}, state.lang === "ar" ? "لم تُحفظ النقاط. حاولي مرة ثانية." : "The points were not saved. Try again.");
      return;
    }
    form.dataset.discardDraft = "true";
    form.reset();
    await loadMedicalPoints();
  }

  const campaignPlaces = {};
  if (["create-campaign", "update-campaign"].includes(form.dataset.form)) {
    const data = new FormData(form);
    for (const kind of ["hotel", "gathering"]) {
      const place = parsePlace(data.get(`${kind}Place`));
      if (!place) {
        setState({}, state.lang === "ar" ? "لم أفهم الموقع. اكتبيه هكذا: 21.4225, 39.8262" : "Place not understood. Write it like this: 21.4225, 39.8262");
        return;
      }
      campaignPlaces[`${kind}Latitude`] = place.lat;
      campaignPlaces[`${kind}Longitude`] = place.lng;
    }
  }

  if (form.dataset.form === "create-campaign") {
    const data = new FormData(form);
    const payload = await apiRequest("/admin/campaigns", {
      method: "POST",
      body: JSON.stringify({
        name: data.get("name"),
        code: data.get("code"),
        hotel: data.get("hotel"),
        ...campaignPlaces,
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
        ...campaignPlaces,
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

let renderedHtml = "";

function render() {
  const drafts = captureFormDrafts();
  const html = renderScreen();
  // An unchanged screen is left alone: motion is not restarted and cheap phones do less work.
  if (html === renderedHtml) {
    syncUrgentAlarm();
    return;
  }
  renderedHtml = html;
  document.getElementById("app").innerHTML = html;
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
if (state.auth) syncFromServer(true).then(() => { if (state.screen === "accounts") loadAccounts(); return sharePlace(); });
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
  if (!state.auth) return;
  connectLive();
  if (!liveReady || ownPending().length || Date.now() - lastSyncStarted > LIVE_SYNC_MS) syncFromServer(true);
}, SYNC_MS);

window.setInterval(() => {
  document.querySelectorAll("[data-since]").forEach((element) => { element.textContent = waitingLabel(element.dataset.since); });
}, 1000);

// Phones pause apps in the background, so catch up the moment the pilgrim or guide returns.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !state.auth) return;
  liveRetryAt = 0;
  syncFromServer(true).then(sharePlace);
});
