let initializeApp, getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, arrayUnion;

const FIREBASE_CONFIG = {
    apiKey: "AIzaSyBW99_u7ElTAOgSGlMZfYnDMj6jqAcYoXQ",
    authDomain: "nearshelf-067.firebaseapp.com",
    projectId: "nearshelf-067",
    storageBucket: "nearshelf-067.firebasestorage.app",
    messagingSenderId: "5459999467",
    appId: "1:5459999467:web:e0bb5815b95e8ce1b11cae",
    measurementId: "G-HGQXM8ZMTV"
};

const STORAGE_NS = `${FIREBASE_CONFIG.projectId}_`;

const params = new URLSearchParams(window.location.search);
let storeId = sanitizeStoreId(params.get("store") || "");

const SHOP_TYPES = ["general", "kirana", "pharmacy", "stationery", "others"];
const SHOP_TYPE_LABELS = {
    general: { en: "General Store", te: "జనరల్ స్టోర్" },
    kirana: { en: "Kirana / Grocery", te: "కిరాణా" },
    pharmacy: { en: "Medical / Pharmacy", te: "మెడికల్ షాప్" },
    stationery: { en: "Stationery", te: "స్టేషనరీ" },
    others: { en: "Others", te: "ఇతరములు" }
};

const UNIT_TE = {
    kg: "కిలో",
    "half kg": "అర కిలో",
    g: "గ్రాములు",
    L: "లీటర్",
    packet: "ప్యాకెట్",
    piece: "ముక్క",
    strip: "స్ట్రిప్",
    bottle: "బాటిల్",
    box: "బాక్స్",
    pack: "ప్యాక్",
    set: "సెట్"
};

const UNITS = Object.keys(UNIT_TE);

const FULFILLMENT_MODES = ["delivery_and_pickup", "delivery_only", "pickup_only"];
const CUSTOMER_PROFILE_KEY = `${STORAGE_NS}kirana_customer_profile_v2`;
const AUTH_SESSION_KEY = `${STORAGE_NS}kirana_auth_session_v1`;
const LOCAL_CUSTOMERS_KEY = `${STORAGE_NS}kirana_local_customers_v1`;
const CUSTOMER_ORDERS_KEY = `${STORAGE_NS}kirana_my_orders_v1`;
const LANG_KEY = `${STORAGE_NS}kirana_lang_v1`;

const I18N = {
    en: {
        merchantNav: ["Dashboard", "Products", "Customer Orders", "Dues (Khata)", "Restock List", "Bulk Orders", "Shop Settings", "Log Out"],
        staffNav: ["Dashboard", "Products", "Customer Orders", "Dues (Khata)", "Restock List", "Bulk Orders", "Log Out"],
        customerNav: ["Nearby Stores", "Shop Catalog", "My Cart", "My Orders", "Check My Dues", "Suggest Item", "My Name & Address", "Log Out"],
        merchantBadge: "Merchant",
        staffBadge: "Staff (Can Add Restock & Dues)",
        customerBadge: "Customer",
        selectRole: "Sign In",
        restock: "+ Restock",
        ideas: "New Product Ideas"
    },
    te: {
        merchantNav: ["డాష్‌బోర్డ్", "వస్తువులు", "కస్టమర్ ఆర్డర్లు", "బాకీలు (ఖాతా)", "రీస్టాక్ జాబితా", "బల్క్ ఆర్డర్లు", "షాప్ వివరాలు", "లాగ్ అవుట్"],
        staffNav: ["డాష్‌బోర్డ్", "వస్తువులు", "కస్టమర్ ఆర్డర్లు", "బాకీలు (ఖాతా)", "రీస్టాక్ జాబితా", "బల్క్ ఆర్డర్లు", "లాగ్ అవుట్"],
        customerNav: ["దగ్గరలోని షాపులు", "వస్తువుల జాబితా", "నా కార్ట్", "నా ఆర్డర్లు", "నా బాకీ వివరాలు", "కొత్త వస్తువు సూచన", "నా పేరు & చిరునామా", "లాగ్ అవుట్"],
        merchantBadge: "వ్యాపారి",
        staffBadge: "సిబ్బంది (రీస్టాక్ & బాకీలు జోడించవచ్చు)",
        customerBadge: "కస్టమర్",
        selectRole: "లాగిన్",
        restock: "+ రీస్టాక్",
        ideas: "కొత్త వస్తువుల సూచనలు"
    }
};

function sanitizeStoreId(raw) {
    return String(raw || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "_");
}

function sanitizeUserId(raw) {
    return String(raw || "").trim().toLowerCase().replace(/[^a-z0-9_@.-]/g, "_");
}

function normalizePhone(raw) {
    return String(raw || "").replace(/\D/g, "");
}

function loadSavedLang() {
    try {
        const saved = localStorage.getItem(LANG_KEY);
        return saved === "te" || saved === "en" ? saved : "en";
    } catch {
        return "en";
    }
}

function saveLang(nextLang) {
    lang = nextLang === "te" ? "te" : "en";
    try {
        localStorage.setItem(LANG_KEY, lang);
    } catch {}
}

function shopTypeBadge(type, isTe) {
    const key = SHOP_TYPES.includes(type) ? type : "general";
    return isTe ? SHOP_TYPE_LABELS[key].te : SHOP_TYPE_LABELS[key].en;
}

const CATEGORY_UNITS = {
    general: ["kg", "half kg", "g", "L", "packet", "piece", "bottle", "box", "pack", "set"],
    kirana: ["kg", "half kg", "g", "L", "packet", "piece", "bottle", "box", "pack"],
    pharmacy: ["strip", "bottle", "packet", "piece", "box", "pack", "g"],
    stationery: ["piece", "pack", "box", "set", "bottle"],
    others: UNITS
};

const CATEGORY_HINTS = {
    general: { info: "Fresh stock", infoTe: "కొత్త స్టాక్", qty: "500g, 1 pack" },
    kirana: { info: "Freshly ground", infoTe: "తాజాగా ఆడించినది", qty: "500g, 1 packet" },
    pharmacy: { info: "For cold", infoTe: "జలుబు కోసం", qty: "10 tablets, 100ml" },
    stationery: { info: "200 pages, ruled", infoTe: "200 పేజీలు, రూల్డ్", qty: "1, set of 5" },
    others: { info: "Short note", infoTe: "చిన్న గమనిక", qty: "1" }
};

function categoryHints() {
    return CATEGORY_HINTS[state.shopType] || CATEGORY_HINTS.general;
}

function unitOptions(current) {
    const units = [...(CATEGORY_UNITS[state.shopType] || UNITS)];
    if (current && !units.includes(current)) units.push(current); // keep an existing product's unit
    return units.map((u) => `<option value="${u}" ${current === u ? "selected" : ""}>${u}</option>`).join("");
}

function loadCustomerProfile() {
    try {
        const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return {
            userId: typeof parsed.userId === "string" ? parsed.userId.trim() : "",
            name: typeof parsed.name === "string" ? parsed.name.trim() : "",
            phone: typeof parsed.phone === "string" ? parsed.phone.trim() : "",
            address: typeof parsed.address === "string" ? parsed.address.trim() : ""
        };
    } catch {
        return { userId: "", name: "", phone: "", address: "" };
    }
}

function saveCustomerProfile(next) {
    customerProfile = {
        userId: (next.userId ?? customerProfile.userId).trim(),
        name: (next.name ?? customerProfile.name).trim(),
        phone: (next.phone ?? customerProfile.phone).trim(),
        address: (next.address ?? customerProfile.address).trim()
    };
    localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(customerProfile));
    if (customerProfile.phone) {
        dueLookupPhone = customerProfile.phone;
    }
}

function saveAuthSession(session) {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

function loadAuthSession() {
    try {
        const raw = localStorage.getItem(AUTH_SESSION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.role === "customer" || parsed.role === "merchant" || parsed.role === "staff") && parsed.userId) {
            return parsed;
        }
        return null;
    } catch {
        return null;
    }
}

function clearAuthSession() {
    localStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem("kirana_auth_session_v1");
}

function getLocalCustomers() {
    try {
        return JSON.parse(localStorage.getItem(LOCAL_CUSTOMERS_KEY) || "{}");
    } catch {
        return {};
    }
}

function saveLocalCustomer(userId, record) {
    const all = getLocalCustomers();
    all[userId] = record;
    localStorage.setItem(LOCAL_CUSTOMERS_KEY, JSON.stringify(all));
}

function loadMyOrders() {
    try {
        const raw = localStorage.getItem(CUSTOMER_ORDERS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveMyOrder(order) {
    const existing = loadMyOrders();
    existing.unshift(order);
    localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(existing.slice(0, 50)));
}

const CATEGORY_STARTERS = {
    pharmacy: {
        products: [
            { id: "m1", name: "Paracetamol 500mg", te: "పారాసిటమాల్ 500mg", price: 25, qty: "15", unit: "strip" },
            { id: "m2", name: "ORS Electrolyte Powder", te: "ఓఆర్ఎస్ పౌడర్", price: 22, qty: "1", unit: "packet" },
            { id: "m3", name: "Antiseptic Liquid", te: "యాంటిసెప్టిక్ లిక్విడ్", price: 68, qty: "100ml", unit: "bottle" },
            { id: "m4", name: "Cotton Roll", te: "దూది రోల్", price: 35, qty: "1", unit: "pack" }
        ],
        ideas: [
            { name: "Digital Thermometer", te: "డిజిటల్ థర్మామీటర్", price: 180, unit: "piece" },
            { name: "Bandage Roll", te: "బ్యాండేజ్ రోల్", price: 30, unit: "piece" }
        ]
    },
    stationery: {
        products: [
            { id: "s1", name: "Ruled Notebook 200p", te: "రూల్డ్ నోట్‌బుక్ 200 పేజీలు", price: 65, qty: "1", unit: "piece" },
            { id: "s2", name: "Blue Ballpoint Pens", te: "బ్లూ బాల్ పెన్నులు", price: 50, qty: "5", unit: "pack" },
            { id: "s3", name: "Geometry Box", te: "జామెట్రీ బాక్స్", price: 120, qty: "1", unit: "box" },
            { id: "s4", name: "A4 Copier Sheets", te: "A4 జిరాక్స్ పేపర్లు", price: 260, qty: "500", unit: "pack" }
        ],
        ideas: [
            { name: "Scientific Calculator", te: "సైంటిఫిక్ క్యాలిక్యులేటర్", price: 850, unit: "piece" },
            { name: "Highlighter Set", te: "హైలైటర్ సెట్", price: 110, unit: "set" }
        ]
    }
};

function createDefaultSeed(id, shopType = "general") {
    const cleanId = sanitizeStoreId(id);
    const normalizedType = SHOP_TYPES.includes(shopType) ? shopType : "general";
    const starter = CATEGORY_STARTERS[normalizedType];

    const base = {
        shopName: cleanId ? cleanId.replace(/_/g, " ") : "Store",
        shopType: normalizedType,
        area: "",
        pincode: "",
        pin: "1234",
        staffPin: "0000",
        lat: null,
        lng: null,
        deliveryRadiusKm: 5,
        fulfillmentMode: "delivery_and_pickup",
        products: [
            { id: "p1", name: "Sona Masoori Rice", te: "సోనా మసూరి బియ్యం", price: 62, qty: "", unit: "kg" },
            { id: "p2", name: "Toor Dal", te: "కంది పప్పు", price: 155, qty: "", unit: "kg" },
            { id: "p3", name: "Sunflower Oil", te: "సన్‌ఫ్లవర్ నూనె", price: 138, qty: "", unit: "L" },
            { id: "p4", name: "Sugar", te: "పంచదార", price: 44, qty: "", unit: "kg" },
            { id: "p5", name: "Milk", te: "పాలు", price: 30, qty: "", unit: "packet" }
        ],
        dues: [],
        restock: [],
        bulk: [],
        requests: [],
        ideas: [
            { name: "Ragi Flour", te: "రాగి పిండి", price: 70, unit: "kg" },
            { name: "Jaggery Powder", te: "బెల్లం పొడి", price: 95, unit: "kg" }
        ],
        updates: ["Store initialized"]
    };

    if (!starter) return base;

    return {
        ...base,
        products: starter.products.map(p => ({ ...p })),
        ideas: starter.ideas.map(i => ({ ...i }))
    };
}

function fulfillmentBadge(mode, isTe) {
    if (mode === "delivery_only") {
        return { cls: "badge-delivery", text: isTe ? "డోర్‌స్టెప్ డెలివరీ మాత్రమే" : "Delivery Only" };
    }
    if (mode === "pickup_only") {
        return { cls: "badge-pickup", text: isTe ? "షాప్ పికప్ మాత్రమే" : "Pickup Only" };
    }
    return { cls: "badge-delivery", text: isTe ? "డెలివరీ & పికప్" : "Delivery & Pickup" };
}

function fulfillmentSpeech(mode) {
    if (mode === "delivery_only") {
        return { en: "doorstep delivery only", te: "డోర్‌స్టెప్ డెలివరీ మాత్రమే" };
    }
    if (mode === "pickup_only") {
        return { en: "store pickup only", te: "షాప్ పికప్ మాత్రమే" };
    }
    return { en: "delivery and pickup available", te: "డెలివరీ మరియు పికప్ అందుబాటులో ఉన్నాయి" };
}

let db = null;
let storeRef = null;
let unsubscribeStore = null;
let state = loadLocalState(storeId);
let customerProfile = loadCustomerProfile();
let currentUserId = "";
let role = null;
let route = "welcome";
let navStack = [];
let isPopStateNav = false;
let authTab = "customer";
let customerAuthMode = "login";
let authError = "";
let authBusy = false;
let prevCustomerRoute = "stores";
let lang = loadSavedLang();
let syncLabel = "Local cache";
let isRemoteUpdate = false;
let syncTimer = null;

let allStores = [];
let storesLoading = false;
let storeSearch = "";
let userCoords = null;
let geoStatus = "";

let cart = [];
let searchQuery = "";
let dueLookupPhone = customerProfile.phone || "";
let editModal = null;

function storageKeyFor(id) {
    return `${STORAGE_NS}kirana_state_${id}_v5`;
}

function normalizeState(raw, id = storeId) {
    const inferredType = raw && SHOP_TYPES.includes(raw.shopType) ? raw.shopType : "general";
    const base = createDefaultSeed(id, inferredType);
    if (!raw || typeof raw !== "object") return base;
    return {
        shopName: typeof raw.shopName === "string" && raw.shopName.trim() ? raw.shopName.trim() : base.shopName,
        shopType: inferredType,
        area: typeof raw.area === "string" ? raw.area : base.area,
        pincode: typeof raw.pincode === "string" ? raw.pincode : base.pincode,
        pin: typeof raw.pin === "string" && raw.pin.trim() ? raw.pin.trim() : "1234",
        staffPin: typeof raw.staffPin === "string" && raw.staffPin.trim() ? raw.staffPin.trim() : "0000",
        lat: typeof raw.lat === "number" ? raw.lat : base.lat,
        lng: typeof raw.lng === "number" ? raw.lng : base.lng,
        deliveryRadiusKm: Number(raw.deliveryRadiusKm) > 0 ? Number(raw.deliveryRadiusKm) : 5,
        fulfillmentMode: FULFILLMENT_MODES.includes(raw.fulfillmentMode)
            ? raw.fulfillmentMode
            : "delivery_and_pickup",
        products: Array.isArray(raw.products) ? raw.products : base.products,
        dues: Array.isArray(raw.dues) ? raw.dues : base.dues,
        restock: Array.isArray(raw.restock) ? raw.restock : base.restock,
        bulk: Array.isArray(raw.bulk) ? raw.bulk : base.bulk,
        requests: Array.isArray(raw.requests) ? raw.requests : [],
        ideas: Array.isArray(raw.ideas) ? raw.ideas : base.ideas,
        updates: Array.isArray(raw.updates) ? raw.updates.slice(0, 8) : base.updates
    };
}

function loadLocalState(id) {
    if (!id) return createDefaultSeed("");
    try {
        const raw = localStorage.getItem(storageKeyFor(id));
        return raw ? normalizeState(JSON.parse(raw), id) : createDefaultSeed(id);
    } catch {
        return createDefaultSeed(id);
    }
}

function updateSyncStatusText(nextText) {
    syncLabel = nextText;
    const el = document.querySelector(".sync-status span");
    if (el) {
        el.innerHTML = `${syncLabel} • <strong>${escAttr(state.shopName)}</strong>${state.area ? ` (${escAttr(state.area)})` : ""}`;
    }
}

// Customers add one entry; writing the whole store could overwrite the merchant's data
function sendCustomerEntry(field, entry) {
    localStorage.setItem(storageKeyFor(storeId), JSON.stringify(state));
    if (!storeRef) return Promise.reject(new Error("offline"));
    return setDoc(storeRef, { [field]: arrayUnion(entry), updatedAt: Date.now() }, { merge: true });
}

function saveState() {
    if (role === "customer") return;
    if (!canEditStore() && !canAddRestockOrDue() && role !== "customer") return;
    if (storeId) {
        localStorage.setItem(storageKeyFor(storeId), JSON.stringify(state));
    }
    if (!storeRef || isRemoteUpdate) return;
    updateSyncStatusText(lang === "te" ? "సింక్ అవుతోంది..." : "Syncing...");
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
        setDoc(storeRef, { ...state, updatedAt: Date.now() }, { merge: true })
            .then(() => updateSyncStatusText(lang === "te" ? "లైవ్ సింక్" : "Live sync"))
            .catch(() => updateSyncStatusText(lang === "te" ? "ఆఫ్‌లైన్ (స్థానికంగా సేవ్ అయింది)" : "Offline (saved locally)"));
    }, 150);
}

async function wipeBrowserStorageSilent(dbInstance = db) {
    if (syncTimer) {
        clearTimeout(syncTimer);
        syncTimer = null;
    }
    if (unsubscribeStore) {
        unsubscribeStore();
        unsubscribeStore = null;
    }

    Object.keys(localStorage)
        .filter((key) => key.startsWith("kirana_") || key.startsWith("nearshelf_") || key.includes("_kirana_"))
        .forEach((key) => localStorage.removeItem(key));

    try { sessionStorage.clear(); } catch {}

    if ("caches" in window) {
        try {
            const names = await caches.keys();
            await Promise.all(names.map((name) => caches.delete(name)));
        } catch {}
    }

    if (dbInstance) {
        try {
            const { terminate, clearIndexedDbPersistence } =
                await import("https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js");
            await terminate(dbInstance);
            await clearIndexedDbPersistence(dbInstance);
        } catch {}
    }
}

function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isMerchant() { return role === "merchant"; }
function isStaff() { return role === "staff"; }
function isStoreMember() { return role === "merchant" || role === "staff"; }
function canEditStore() { return role === "merchant"; }
function canAddRestockOrDue() { return role === "merchant" || role === "staff"; }

function homeRouteForRole() {
    if (isStoreMember()) return "dashboard";
    if (role === "customer") return "stores";
    return "welcome";
}

function syncHistoryForRoute(nextRoute, replace = false) {
    if (isPopStateNav) return;
    const url = new URL(window.location.href);
    const stateObj = { nearShelfRoute: nextRoute, storeId };
    if (replace) {
        history.replaceState(stateObj, "", url);
    } else {
        history.pushState(stateObj, "", url);
    }
}

function navigateTo(nextRoute, { replace = false } = {}) {
    if (!replace && route && route !== nextRoute) {
        navStack.push(route);
    }
    route = nextRoute;
    authError = "";
    syncHistoryForRoute(nextRoute, replace);
    if (nextRoute === "stores" && !isStoreMember()) loadNearbyStores();
    render();
}

window.addEventListener("popstate", (event) => {
    const drawer = document.getElementById("drawer");
    if (drawer?.classList.contains("open")) {
        drawer.classList.remove("open");
        syncHistoryForRoute(route, true);
        return;
    }
    if (editModal) {
        editModal = null;
        syncHistoryForRoute(route, true);
        render();
        return;
    }

    isPopStateNav = true;
    const target = event.state?.nearShelfRoute || navStack.pop() || homeRouteForRole();
    if (target === route) {
        const fallback = homeRouteForRole();
        route = route === fallback ? "welcome" : fallback;
    } else {
        route = target;
    }
    authError = "";
    if (route === "stores" && !isStoreMember()) loadNearbyStores();
    render();
    isPopStateNav = false;
});

function setAuthTab(tab) {
    authTab = tab;
    authError = "";
    render();
}

function setCustomerAuthMode(mode) {
    customerAuthMode = mode;
    authError = "";
    render();
}

async function handleCustomerAuth(e) {
    e.preventDefault();
    const f = e.target;
    const userId = sanitizeUserId(f.userId.value);
    const password = f.password.value.trim();

    if (!userId || !password) {
        authError = lang === "te" ? "ID మరియు పాస్‌వర్డ్ నమోదు చేయండి." : "Please enter both ID and password.";
        render();
        return;
    }

    authBusy = true;
    authError = "";
    render();

    try {
        if (customerAuthMode === "signup") {
            const name = f.name.value.trim();
            const phone = f.phone.value.trim();
            const address = f.address.value.trim();

            if (!name) {
                authBusy = false;
                authError = lang === "te" ? "మీ పేరు నమోదు చేయండి." : "Please enter your name.";
                render();
                return;
            }

            const localAll = getLocalCustomers();
            if (localAll[userId]) {
                authBusy = false;
                authError = lang === "te" ? "ఈ ID ఇప్పటికే ఉంది." : "This ID already exists locally.";
                render();
                return;
            }

            let savedCloud = false;
            if (db) {
                try {
                    const custRef = doc(db, "kirana_customers", userId);
                    const snap = await getDoc(custRef);
                    if (snap.exists()) {
                        authBusy = false;
                        authError = lang === "te" ? "ఈ ID ఇప్పటికే వాడుకలో ఉంది. వేరే ID ఇవ్వండి." : "This ID is already taken. Try another ID or Sign In.";
                        render();
                        return;
                    }
                    await setDoc(custRef, { userId, password, name, phone, address, createdAt: Date.now() });
                    savedCloud = true;
                } catch {
                    savedCloud = false;
                }
            }

            const record = { userId, password, name, phone, address };
            saveLocalCustomer(userId, record);
            saveCustomerProfile({ userId, name, phone, address });
            currentUserId = userId;
            role = "customer";
            navStack = [];
            saveAuthSession({ role: "customer", userId });
            authBusy = false;
            if (!savedCloud && db) {
                alert(lang === "te" ? "ఇంటర్నెట్ లేదు; ఖాతా స్థానికంగా సేవ్ అయింది." : "Offline: account saved locally and will sync when online.");
            }
            navigateTo("stores", { replace: true });
            return;
        }

        let account = null;
        if (db) {
            try {
                const custRef = doc(db, "kirana_customers", userId);
                const snap = await getDoc(custRef);
                if (snap.exists()) {
                    account = snap.data();
                    saveLocalCustomer(userId, account);
                }
            } catch {}
        }
        if (!account) {
            account = getLocalCustomers()[userId] || null;
        }

        if (!account || account.password !== password) {
            authBusy = false;
            authError = lang === "te" ? "తప్పు కస్టమర్ ID లేదా పాస్‌వర్డ్." : "Invalid Customer ID or password.";
            render();
            return;
        }

        saveCustomerProfile({
            userId,
            name: account.name || userId,
            phone: account.phone || "",
            address: account.address || ""
        });
        currentUserId = userId;
        role = "customer";
        navStack = [];
        saveAuthSession({ role: "customer", userId });
        authBusy = false;
        navigateTo("stores", { replace: true });
    } catch (err) {
        authBusy = false;
        authError = lang === "te" ? "లాగిన్ లోపం. మళ్ళీ ప్రయత్నించండి." : `Sign in failed: ${err.message}`;
        render();
    }
}

async function handleStoreMemberLogin(e, targetRole) {
    e.preventDefault();
    const f = e.target;
    const rawStore = f.storeCode.value.trim();
    const password = f.password.value.trim();

    if (!rawStore || !password) {
        authError = lang === "te" ? "షాప్ కోడ్ మరియు పాస్‌వర్డ్ నమోదు చేయండి." : "Enter Store Code and Password.";
        render();
        return;
    }

    authBusy = true;
    authError = "";
    render();

    const targetId = sanitizeStoreId(rawStore);
    try {
        let storeData = null;
        if (db) {
            try {
                const snap = await getDoc(doc(db, "kirana", targetId));
                if (snap.exists()) {
                    storeData = normalizeState(snap.data(), targetId);
                    localStorage.setItem(storageKeyFor(targetId), JSON.stringify(storeData));
                }
            } catch {}
        }
        if (!storeData) {
            const localRaw = localStorage.getItem(storageKeyFor(targetId));
            if (localRaw) {
                storeData = normalizeState(JSON.parse(localRaw), targetId);
            }
        }

        if (!storeData) {
            authBusy = false;
            authError = lang === "te" ? "ఈ షాప్ కోడ్ కనబడలేదు." : "Store Code not found.";
            render();
            return;
        }

        const expectedPassword = targetRole === "staff"
            ? (storeData.staffPin || "0000")
            : (storeData.pin || "1234");

        if (password !== expectedPassword) {
            authBusy = false;
            authError = targetRole === "staff"
                ? (lang === "te" ? "తప్పు స్టాఫ్ పాస్‌వర్డ్ / PIN." : "Incorrect Staff Password / PIN.")
                : (lang === "te" ? "తప్పు వ్యాపారి పాస్‌వర్డ్ / PIN." : "Incorrect Merchant Password / PIN.");
            render();
            return;
        }

        storeId = targetId;
        state = storeData;
        const url = new URL(window.location.href);
        url.searchParams.set("store", storeId);
        window.history.replaceState({}, "", url);

        if (db) await connectStoreDoc(storeId);

        currentUserId = storeId;
        role = targetRole;
        navStack = [];
        saveAuthSession({ role: targetRole, userId: storeId, storeId });
        authBusy = false;
        navigateTo("dashboard", { replace: true });
    } catch (err) {
        authBusy = false;
        authError = lang === "te" ? "లాగిన్ లోపం." : `Login error: ${err.message}`;
        render();
    }
}

function logoutUser() {
    clearAuthSession();
    stopVoiceInput();
    editModal = null;
    role = null;
    currentUserId = "";
    cart = [];
    navStack = [];
    authError = "";
    navigateTo("welcome", { replace: true });
}

function openCustomerProfile() {
    if (route !== "profile") prevCustomerRoute = route || "stores";
    navigateTo("profile");
}

async function handleUpdateCustomerProfile(e) {
    e.preventDefault();
    const f = e.target;
    const nextName = f.name.value.trim();
    const nextPhone = f.phone.value.trim();
    const nextAddress = f.address.value.trim();

    saveCustomerProfile({ name: nextName, phone: nextPhone, address: nextAddress });

    if (currentUserId) {
        const localAll = getLocalCustomers();
        const existing = localAll[currentUserId] || { userId: currentUserId };
        const updatedRecord = { ...existing, name: nextName, phone: nextPhone, address: nextAddress };
        saveLocalCustomer(currentUserId, updatedRecord);
        if (db) {
            setDoc(doc(db, "kirana_customers", currentUserId), {
                name: nextName,
                phone: nextPhone,
                address: nextAddress,
                updatedAt: Date.now()
            }, { merge: true }).catch(() => {});
        }
    }

    alert(lang === "te" ? "మీ పేరు & చిరునామా సేవ్ అయ్యాయి!" : "Your name and address have been updated!");
    navigateTo(prevCustomerRoute || "stores");
}

async function deleteCurrentStore() {
    if (!canEditStore() || !storeId) return;
    if (!confirm(lang === "te" ? "ఈ షాప్‌ను శాశ్వతంగా తొలగించాలా?" : "Permanently delete this store?")) return;
    const targetId = storeId;
    try {
        if (unsubscribeStore) {
            unsubscribeStore();
            unsubscribeStore = null;
        }
        if (db) {
            await deleteDoc(doc(db, "kirana", targetId));
        }
        localStorage.removeItem(storageKeyFor(targetId));
        allStores = allStores.filter(s => s.id !== targetId);

        storeId = "";
        storeRef = null;
        state = createDefaultSeed("");
        const url = new URL(window.location.href);
        url.searchParams.delete("store");
        window.history.replaceState({}, "", url);

        logoutUser();
    } catch (err) {
        const msg = lang === "te" ? `తొలగించడం విఫలమైంది: ${err.message}` : `Delete failed: ${err.message}`;
        authError = msg;
        alert(msg);
        render();
    }
}

async function deleteCustomerAccount() {
    if (isStoreMember()) return;
    const isTe = lang === "te";
    if (!confirm(isTe ? "మీ ఖాతాను శాశ్వతంగా తొలగించాలా?" : "Permanently delete your account?")) return;
    const rawId = currentUserId || customerProfile.userId || "";
    const targetUserId = sanitizeUserId(rawId);

    try {
        const localAll = getLocalCustomers();
        for (const k of [targetUserId, rawId].filter(Boolean)) {
            if (Object.prototype.hasOwnProperty.call(localAll, k)) {
                delete localAll[k];
            }
        }
        localStorage.setItem(LOCAL_CUSTOMERS_KEY, JSON.stringify(localAll));
    } catch {}

    try {
        const legacyAll = JSON.parse(localStorage.getItem("kirana_local_customers_v1") || "{}");
        for (const k of [targetUserId, rawId].filter(Boolean)) {
            if (Object.prototype.hasOwnProperty.call(legacyAll, k)) {
                delete legacyAll[k];
            }
        }
        localStorage.setItem("kirana_local_customers_v1", JSON.stringify(legacyAll));
    } catch {}

    localStorage.removeItem(CUSTOMER_PROFILE_KEY);
    localStorage.removeItem(CUSTOMER_ORDERS_KEY);
    localStorage.removeItem("kirana_customer_profile_v2");
    localStorage.removeItem("kirana_my_orders_v1");
    clearAuthSession();

    customerProfile = { userId: "", name: "", phone: "", address: "" };
    dueLookupPhone = "";
    cart = [];
    currentUserId = "";
    role = null;
    navStack = [];
    authError = "";

    navigateTo("welcome", { replace: true });

    if (db && targetUserId) {
        deleteDoc(doc(db, "kirana_customers", targetUserId)).catch((err) => {
            authError = isTe
                ? `స్థానిక డేటా తొలగించబడింది; Firestore లోపం: ${err.message}`
                : `Local profile cleared, but Firestore delete failed: ${err.message}`;
            if (route === "welcome") render();
        });
    }
}

async function migrateStoreId(e) {
    e.preventDefault();
    if (!canEditStore() || !storeId) return;

    const isTe = lang === "te";
    const form = e.target;
    const nextId = sanitizeStoreId(form.newStoreId.value);
    const removeOld = Boolean(form.deleteOldDoc?.checked);

    if (!nextId || nextId === storeId) {
        alert(isTe ? "దయచేసి కొత్త Store ID ఇవ్వండి." : "Please enter a different valid Store ID.");
        return;
    }

    const oldId = storeId;
    const migratedPayload = { ...state, previousStoreId: oldId, migratedAt: Date.now(), updatedAt: Date.now() };

    try {
        if (db) {
            const targetRef = doc(db, "kirana", nextId);
            const existingSnap = await getDoc(targetRef);
            if (existingSnap.exists()) {
                alert(isTe ? `"${nextId}" ID ఇప్పటికే వాడుకలో ఉంది.` : `Store ID "${nextId}" is already in use.`);
                return;
            }
            await setDoc(targetRef, migratedPayload);
            if (removeOld) await deleteDoc(doc(db, "kirana", oldId)).catch(() => {});
        }

        localStorage.setItem(storageKeyFor(nextId), JSON.stringify(migratedPayload));
        localStorage.removeItem(storageKeyFor(oldId));

        storeId = nextId;
        currentUserId = nextId;
        state = normalizeState(migratedPayload, nextId);
        saveAuthSession({ role: "merchant", userId: nextId, storeId: nextId });

        const url = new URL(window.location.href);
        url.searchParams.set("store", nextId);
        window.history.replaceState({}, "", url);

        if (db) await connectStoreDoc(nextId);

        logUpdate(`Migrated Store ID from ${oldId} to ${nextId}`);
        saveState();
        render();
    } catch (err) {
        alert(isTe ? `మైగ్రేషన్ విఫలమైంది: ${err.message}` : `Migration failed: ${err.message}`);
    }
}

async function loadNearbyStores() {
    storesLoading = true;
    filterStoreCards();
    const map = new Map();
    if (storeId && localStorage.getItem(storageKeyFor(storeId))) {
        map.set(storeId, { id: storeId, ...state });
    }

    if (db) {
        try {
            const snap = await getDocs(collection(db, "kirana"));
            snap.forEach((d) => {
                const normalized = normalizeState(d.data(), d.id);
                map.set(d.id, { id: d.id, ...normalized });
            });
        } catch {}
    }
    allStores = Array.from(map.values());
    storesLoading = false;
    filterStoreCards();
}

function detectCustomerLocation() {
    if (!("geolocation" in navigator)) {
        geoStatus = lang === "te" ? "ఈ డివైస్‌లో GPS సపోర్ట్ లేదు." : "Geolocation is not supported on this device.";
        render();
        return;
    }
    geoStatus = lang === "te" ? "మీ లొకేషన్ గుర్తిస్తోంది..." : "Detecting your location...";
    render();
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            userCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            geoStatus = lang === "te" ? "దగ్గరలోని షాపులు దూరం ప్రకారం చూపబడుతున్నాయి" : "Sorted by nearest distance to you";
            render();
        },
        () => {
            geoStatus = lang === "te" ? "లొకేషన్ అనుమతి నిరాకరించబడింది." : "Location permission denied. Search by area, category, or pincode below.";
            render();
        },
        { enableHighAccuracy: true, timeout: 8000 }
    );
}

function captureMerchantGPS() {
    if (!("geolocation" in navigator)) {
        alert(lang === "te" ? "GPS సపోర్ట్ లేదు." : "Geolocation not supported.");
        return;
    }
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            const latInput = document.getElementById("shopLatInput");
            const lngInput = document.getElementById("shopLngInput");
            if (latInput) latInput.value = pos.coords.latitude.toFixed(6);
            if (lngInput) lngInput.value = pos.coords.longitude.toFixed(6);
        },
        () => alert(lang === "te" ? "లొకేషన్ అనుమతి ఇవ్వండి." : "Please allow location access to save shop GPS.")
    );
}

async function switchToStore(nextId, nextRoute = "products") {
    const clean = sanitizeStoreId(nextId);
    if (!clean) return;
    if (clean !== storeId) {
        storeId = clean;
        cart = [];
        searchQuery = "";
        dueLookupPhone = customerProfile.phone || "";
        const url = new URL(window.location.href);
        url.searchParams.set("store", storeId);
        window.history.replaceState({}, "", url);
        state = loadLocalState(storeId);
        await connectStoreDoc(storeId);
    }
    navigateTo(nextRoute);
}

async function registerNewStore(e) {
    e.preventDefault();
    const f = e.target;
    const shopName = f.shopName.value.trim();
    const shopType = SHOP_TYPES.includes(f.shopType.value) ? f.shopType.value : "general";
    const newId = sanitizeStoreId(f.storeCode.value.trim() || shopName);
    const area = f.area.value.trim();
    const pincode = f.pincode.value.trim();
    const pin = f.pin.value.trim() || "1234";
    const staffPin = f.staffPin.value.trim() || "0000";
    const radius = Number(f.radius.value) || 5;
    const fulfillmentMode = FULFILLMENT_MODES.includes(f.fulfillmentMode.value) ? f.fulfillmentMode.value : "delivery_and_pickup";
    const lat = f.lat.value ? Number(f.lat.value) : null;
    const lng = f.lng.value ? Number(f.lng.value) : null;

    if (!shopName || !newId) return;

    if (db) {
        try {
            const existing = await getDoc(doc(db, "kirana", newId));
            if (existing.exists()) {
                alert(lang === "te" ? "ఈ షాప్ కోడ్ ఇప్పటికే వాడుకలో ఉంది." : "That Store Code is already taken. Try another code.");
                return;
            }
        } catch {}
    }

    storeId = newId;
    const url = new URL(window.location.href);
    url.searchParams.set("store", storeId);
    window.history.replaceState({}, "", url);

    state = {
        ...createDefaultSeed(storeId, shopType),
        shopName,
        shopType,
        area,
        pincode,
        pin,
        staffPin,
        lat: Number.isFinite(lat) ? lat : null,
        lng: Number.isFinite(lng) ? lng : null,
        deliveryRadiusKm: radius,
        fulfillmentMode,
        updates: [`Registered store: ${shopName} (${shopType})`]
    };

    localStorage.setItem(storageKeyFor(storeId), JSON.stringify(state));
    currentUserId = storeId;
    role = "merchant";
    navStack = [];
    saveAuthSession({ role: "merchant", userId: storeId, storeId });

    if (db) {
        try {
            storeRef = doc(db, "kirana", storeId);
            await setDoc(storeRef, { ...state, updatedAt: Date.now() });
            await connectStoreDoc(storeId);
        } catch {
            syncLabel = lang === "te" ? "ఆఫ్‌లైన్ (స్థానికంగా సేవ్ అయింది)" : "Offline (saved locally)";
        }
    }

    navigateTo("dashboard", { replace: true });
}

function updateShopSettings(e) {
    e.preventDefault();
    if (!canEditStore()) return;
    const f = e.target;
    state.shopName = f.shopName.value.trim() || state.shopName;
    state.shopType = SHOP_TYPES.includes(f.shopType.value) ? f.shopType.value : "general";
    state.area = f.area.value.trim();
    state.pincode = f.pincode.value.trim();
    state.deliveryRadiusKm = Number(f.radius.value) || 5;
    state.fulfillmentMode = FULFILLMENT_MODES.includes(f.fulfillmentMode.value) ? f.fulfillmentMode.value : "delivery_and_pickup";
    const newPin = f.pin.value.trim();
    if (newPin) state.pin = newPin;
    const newStaffPin = f.staffPin.value.trim();
    if (newStaffPin) state.staffPin = newStaffPin;
    const lat = f.lat.value ? Number(f.lat.value) : null;
    const lng = f.lng.value ? Number(f.lng.value) : null;
    state.lat = Number.isFinite(lat) ? lat : null;
    state.lng = Number.isFinite(lng) ? lng : null;
    logUpdate(`Updated shop settings (${state.shopType}, ${state.fulfillmentMode})`);
    saveState();
    alert(lang === "te" ? "షాప్ వివరాలు సేవ్ అయ్యాయి!" : "Shop settings saved!");
    render();
}

function logUpdate(msg) {
    state.updates = [msg, ...state.updates].slice(0, 8);
}

function escAttr(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// For values passed into inline onclick="..." handlers
function jsArg(value) {
    return escAttr(JSON.stringify(String(value ?? "")));
}

// Today's date in the device's time zone (toISOString gives the UTC date)
function rxTag(item, isTe) {
    return item?.rx && state.shopType === "pharmacy" ? ` <span class="badge badge-pickup">${isTe ? "*ప్రిస్క్రిప్షన్ ఉంటేనే" : "*Prescription only"}</span>` : "";
}

function rxCheckbox(checked) {
    return `<label style="display:flex;align-items:center;gap:8px;width:100%;font-size:14px"><input type="checkbox" name="rx" ${checked ? "checked" : ""} style="min-height:auto" /> ${lang === "te" ? "డాక్టర్ ప్రిస్క్రిప్షన్ అవసరం" : "Prescription required"}</label>`;
}

function infoLine(item) {
    return item?.info ? `<div style="font-size:13px;color:var(--muted);margin:-4px 0 8px">ℹ️ ${escAttr(item.info)}</div>` : "";
}

function infoInput(value) {
    return `<input name="info" maxlength="80" value="${escAttr(value)}" placeholder="${lang === "te" ? `సమాచారం (ఉదా: ${categoryHints().infoTe})` : `Info (e.g. ${categoryHints().info})`}" style="width:100%" />`;
}

function descBlock(item) {
    return item?.desc ? `<details style="font-size:13px;margin-bottom:8px"><summary style="cursor:pointer;font-weight:600">${lang === "te" ? "మరింత సమాచారం" : "More info"}</summary><div style="white-space:pre-wrap;margin-top:4px">${escAttr(item.desc)}</div></details>` : "";
}

function descInput(value) {
    return `<textarea name="desc" maxlength="500" rows="3" placeholder="${lang === "te" ? "వివరణ (ఐచ్ఛికం)" : "Description (optional)"}" style="width:100%;font:inherit;padding:8px 10px;border:1px solid var(--border);border-radius:8px;resize:vertical">${escAttr(value)}</textarea>`;
}

function localDate() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function micIconHtml(label = "Voice input") {
    return `<img src="./microphone.png" alt="${escAttr(label)}" onerror="this.remove();this.parentElement.textContent='Mic';" />`;
}

function speakerIconHtml(label = "Speak") {
    return `<img src="./speaker.png" alt="${escAttr(label)}" onerror="this.remove();this.parentElement.textContent='Speak';" />`;
}

function speak(enText, teText) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const useTe = lang === "te" && Boolean(teText);
    const utter = new SpeechSynthesisUtterance(useTe ? teText : enText);
    const voices = window.speechSynthesis.getVoices();
    const teVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith("te"));
    if (useTe && teVoice) {
        utter.voice = teVoice;
        utter.lang = teVoice.lang;
    } else {
        utter.lang = useTe ? "te-IN" : "en-IN";
    }
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
}

let activeRecognition = null;
let activeMicBtn = null;

function stopVoiceInput() {
    if (activeRecognition) {
        try { activeRecognition.stop(); } catch {}
        activeRecognition = null;
    }
    if (activeMicBtn) {
        activeMicBtn.classList.remove("listening");
        activeMicBtn = null;
    }
}

function startVoiceInput(inputId, btnEl, mode = "auto") {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const target = document.getElementById(inputId);
    if (!target) return;
    if (!SpeechRec) {
        alert(lang === "te" ? "ఈ బ్రౌజర్‌లో వాయిస్ టైపింగ్ సపోర్ట్ లేదు." : "Voice input is not supported in this browser. Try Chrome.");
        return;
    }
    if (activeMicBtn === btnEl) {
        stopVoiceInput();
        return;
    }
    stopVoiceInput();
    const rec = new SpeechRec();
    rec.lang = mode === "te" ? "te-IN" : (lang === "te" ? "te-IN" : "en-IN");
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    activeRecognition = rec;
    activeMicBtn = btnEl;
    btnEl.classList.add("listening");

    rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (!transcript) return;
        target.value = target.value ? `${target.value} ${transcript}` : transcript;
        target.dispatchEvent(new Event("input", { bubbles: true }));
    };
    rec.onerror = (event) => {
        if (event.error === "not-allowed") {
            alert(lang === "te" ? "మైక్రోఫోన్ అనుమతి ఇవ్వండి." : "Allow microphone permission in browser settings.");
        }
    };
    rec.onend = () => stopVoiceInput();
    rec.start();
}

function renderDueResults() {
    const container = document.getElementById("dueResults");
    if (!container) return;
    const isTe = lang === "te";
    const digits = normalizePhone(dueLookupPhone);
    if (digits.length < 10) {
        container.innerHTML = `<div style="color:var(--muted);font-size:13px">${isTe ? "పూర్తి 10 అంకెలు టైప్ చేయండి." : "Enter all 10 digits of your registered phone."}</div>`;
        return;
    }
    const matches = state.dues.filter(d => normalizePhone(d.phone).slice(-10) === digits.slice(-10));
    if (matches.length === 0) {
        container.innerHTML = `<div>${isTe ? "ఈ నంబర్‌పై బాకీ లేదు." : "No pending dues found for this number."}</div>`;
        return;
    }
    container.innerHTML = matches.map(d => `
        <div style="padding:8px 0;border-top:1px solid #E2E8F0">
            <strong>${escAttr(d.name)}</strong> — ₹${d.amount} (${isTe ? "చివరి చెల్లింపు" : "Last paid"}: ${escAttr(d.lastPaid || "—")})
        </div>`).join("");
}

function closeEditModal() { editModal = null; render(); }

function openEditModal(type, idOrIndex) {
    if (!canEditStore()) return;
    editModal = type === "idea" ? { type, index: Number(idOrIndex) } : { type, id: String(idOrIndex) };
    render();
}

function saveEditModal(e) {
    e.preventDefault();
    if (!canEditStore() || !editModal) return;
    const f = e.target;
    const { type, id, index } = editModal;

    if (type === "product") {
        const p = state.products.find(x => x.id === id);
        if (!p) return;
        p.name = f.name.value.trim() || p.name;
        p.te = f.te.value.trim();
        if (f.rx) p.rx = f.rx.checked;
        p.info = f.info.value.trim();
        p.desc = f.desc.value.trim();
        p.price = Math.max(1, Number(f.price.value) || p.price);
        p.qty = f.qty.value.trim();
        p.unit = f.unit.value || p.unit;
        logUpdate("Updated stock: " + p.name);
    } else if (type === "due") {
        const d = state.dues.find(x => x.id === id);
        if (!d) return;
        d.name = f.name.value.trim() || d.name;
        d.phone = f.phone.value.trim();
        d.amount = Math.max(0, Number(f.amount.value) || 0);
        d.lastPaid = f.lastPaid.value.trim();
        logUpdate("Updated due: " + d.name + " (₹" + d.amount + ")");
    } else if (type === "bulk") {
        const b = state.bulk.find(x => x.id === id);
        if (!b) return;
        b.customer = f.customer.value.trim() || b.customer;
        b.date = f.date.value || b.date;
        b.total = Math.max(0, Number(f.total.value) || 0);
        b.paid = Math.max(0, Number(f.paid.value) || 0);
        b.status = f.status.value || b.status;
        b.items = f.items.value.split(",").map(s => s.trim()).filter(Boolean);
        logUpdate("Updated bulk order: " + b.customer);
    } else if (type === "restock") {
        const r = state.restock.find(x => x.id === id);
        if (!r) return;
        r.name = f.name.value.trim() || r.name;
        r.te = f.te.value.trim();
        r.qty = f.qty.value.trim() || r.qty;
        r.done = f.done.checked;
        logUpdate("Updated restock item: " + r.name);
    } else if (type === "idea") {
        const s = state.ideas[index];
        if (!s) return;
        s.name = f.name.value.trim() || s.name;
        s.te = f.te.value.trim();
        s.price = Math.max(1, Number(f.price.value) || s.price);
        s.unit = f.unit.value || s.unit;
        logUpdate("Updated idea: " + s.name);
    }

    editModal = null;
    saveState();
    render();
}

function renderEditModal(isTe) {
    if (!editModal || !canEditStore()) return "";
    const { type, id, index } = editModal;

    let title = "";
    let fields = "";

    if (type === "product") {
        const p = state.products.find(x => x.id === id);
        if (!p) return "";
        title = isTe ? "వస్తువు వివరాలు మార్చండి" : "Edit Product";
        fields = `
            <label class="field-label">${isTe ? "పేరు (English)" : "Name (English)"}
                <div class="input-with-mic"><input id="editProdName" name="name" value="${escAttr(p.name)}" required /><button type="button" class="mic-btn" onclick="startVoiceInput('editProdName', this, 'en')">${micIconHtml("Voice English")}</button></div>
            </label>
            <label class="field-label">${isTe ? "తెలుగు పేరు" : "Telugu Name"}
                <div class="input-with-mic"><input id="editProdTe" name="te" value="${escAttr(p.te || "")}" /><button type="button" class="mic-btn" onclick="startVoiceInput('editProdTe', this, 'te')">${micIconHtml("Voice Telugu")}</button></div>
            </label>
            <label class="field-label">${isTe ? "ధర (₹)" : "Price (₹)"}<input name="price" type="number" min="1" value="${p.price}" required /></label>
            <label class="field-label">${isTe ? "పరిమాణం" : "Qty / Weight"}<input name="qty" value="${escAttr(p.qty || "")}" placeholder="e.g. 50g, 1 strip" /></label>
            <label class="field-label">${isTe ? "యూనిట్" : "Unit"}<select name="unit">${unitOptions(p.unit)}</select></label>
            ${infoInput(p.info)}
            ${descInput(p.desc)}
            ${state.shopType === "pharmacy" ? rxCheckbox(p.rx) : ""}
        `;
    } else if (type === "due") {
        const d = state.dues.find(x => x.id === id);
        if (!d) return "";
        title = isTe ? "బాకీ వివరాలు మార్చండి" : "Edit Due (Khata)";
        fields = `
            <label class="field-label">${isTe ? "కస్టమర్ పేరు" : "Customer Name"}<div class="input-with-mic"><input id="editDueName" name="name" value="${escAttr(d.name)}" required /><button type="button" class="mic-btn" onclick="startVoiceInput('editDueName', this)">${micIconHtml()}</button></div></label>
            <label class="field-label">${isTe ? "ఫోన్" : "Phone"}<input name="phone" type="tel" value="${escAttr(d.phone || "")}" /></label>
            <label class="field-label">${isTe ? "బాకీ మొత్తం (₹)" : "Pending Amount (₹)"}<input name="amount" type="number" min="0" value="${d.amount}" required /></label>
            <label class="field-label">${isTe ? "చివరి చెల్లింపు" : "Last Paid Date"}<input name="lastPaid" type="date" value="${escAttr(d.lastPaid || "")}" /></label>
        `;
    } else if (type === "bulk") {
        const b = state.bulk.find(x => x.id === id);
        if (!b) return "";
        title = isTe ? "బల్క్ ఆర్డర్ మార్చండి" : "Edit Bulk Order";
        fields = `
            <label class="field-label">${isTe ? "కస్టమర్" : "Customer"}<div class="input-with-mic"><input id="editBulkCust" name="customer" value="${escAttr(b.customer)}" required /><button type="button" class="mic-btn" onclick="startVoiceInput('editBulkCust', this)">${micIconHtml()}</button></div></label>
            <label class="field-label">${isTe ? "తేదీ" : "Date"}<input name="date" type="date" value="${escAttr(b.date || "")}" /></label>
            <label class="field-label">${isTe ? "మొత్తం (₹)" : "Total (₹)"}<input name="total" type="number" min="0" value="${b.total}" required /></label>
            <label class="field-label">${isTe ? "చెల్లించినది (₹)" : "Paid (₹)"}<input name="paid" type="number" min="0" value="${b.paid || 0}" /></label>
            <label class="field-label">${isTe ? "స్థితి" : "Status"}<select name="status"><option value="Pending" ${b.status === "Pending" ? "selected" : ""}>Pending</option><option value="Delivered" ${b.status === "Delivered" ? "selected" : ""}>Delivered</option><option value="Cancelled" ${b.status === "Cancelled" ? "selected" : ""}>Cancelled</option></select></label>
            <label class="field-label">${isTe ? "వస్తువులు" : "Items (comma-separated)"}<div class="input-with-mic"><input id="editBulkItems" name="items" value="${escAttr((b.items || []).join(", "))}" /><button type="button" class="mic-btn" onclick="startVoiceInput('editBulkItems', this)">${micIconHtml()}</button></div></label>
        `;
    } else if (type === "restock") {
        const r = state.restock.find(x => x.id === id);
        if (!r) return "";
        title = isTe ? "రీస్టాక్ వస్తువు మార్చండి" : "Edit Restock Item";
        fields = `
            <label class="field-label">${isTe ? "పేరు" : "Name"}<input name="name" value="${escAttr(r.name)}" required /></label>
            <label class="field-label">${isTe ? "తెలుగు పేరు" : "Telugu Name"}<input name="te" value="${escAttr(r.te || "")}" /></label>
            <label class="field-label">${isTe ? "పరిమాణం" : "Quantity"}<input name="qty" value="${escAttr(r.qty || "")}" required /></label>
            <label class="row" style="margin:4px 0"><input name="done" type="checkbox" ${r.done ? "checked" : ""} /> ${isTe ? "పూర్తయింది" : "Completed"}</label>
        `;
    } else if (type === "idea") {
        const s = state.ideas[index];
        if (!s) return "";
        title = isTe ? "సూచన మార్చండి" : "Edit Product Idea";
        fields = `
            <label class="field-label">${isTe ? "పేరు" : "Name"}<input name="name" value="${escAttr(s.name)}" required /></label>
            <label class="field-label">${isTe ? "తెలుగు పేరు" : "Telugu Name"}<input name="te" value="${escAttr(s.te || "")}" /></label>
            <label class="field-label">${isTe ? "ధర (₹)" : "Price (₹)"}<input name="price" type="number" min="1" value="${s.price}" required /></label>
            <label class="field-label">${isTe ? "యూనిట్" : "Unit"}<select name="unit">${unitOptions(s.unit)}</select></label>
        `;
    }

    return `
        <div class="modal-backdrop" onclick="if (event.target === this) closeEditModal()">
            <form class="modal-card" onsubmit="saveEditModal(event)">
                <h3 style="margin-top:0">${title}</h3>
                <div class="row" style="flex-direction:column;align-items:stretch">${fields}</div>
                <div class="modal-actions">
                    <button type="button" onclick="closeEditModal()">${isTe ? "రద్దు చేయండి" : "Cancel"}</button>
                    <button type="submit" class="btn-primary">${isTe ? "సేవ్ చేయండి" : "Save Changes"}</button>
                </div>
            </form>
        </div>`;
}

function renderCatalogCardsHtml() {
    const t = I18N[lang];
    const isTe = lang === "te";
    const storeMode = state.fulfillmentMode || "delivery_and_pickup";
    const storeSpeech = fulfillmentSpeech(storeMode);
    const q = (searchQuery || "").toLowerCase();

    const filtered = state.products.filter(p => {
        if (!q) return true;
        return (p.name || "").toLowerCase().includes(q) || (p.te || "").toLowerCase().includes(q) || (p.info || "").toLowerCase().includes(q);
    });

    if (filtered.length === 0) {
        return `<div class="card">${isTe ? "వస్తువులు కనబడలేదు." : "No matching products found."}</div>`;
    }

    return filtered.map(p => {
        const qtyLabel = p.qty ? `${p.qty} ` : "";
        const unitLabelTe = UNIT_TE[p.unit] || p.unit;
        const enSpeech = `${p.name} ${p.price} rupees per ${qtyLabel}${p.unit}, ${storeSpeech.en}`;
        const teSpeech = `${p.te || p.name} ${qtyLabel}${unitLabelTe} ${p.price} రూపాయలు, ${storeSpeech.te}`;
        return `
            <div class="card">
                <div style="margin-bottom:8px"><strong>${escAttr(isTe && p.te ? p.te : p.name)}</strong> — ₹${p.price} / ${qtyLabel}${p.unit}${rxTag(p, isTe)}</div>
                ${infoLine(p)}
                ${descBlock(p)}
                <div class="row" style="margin-bottom:0">
                    <button type="button" class="speak-btn" aria-label="Speak" onclick="speak(${jsArg(enSpeech)}, ${jsArg(teSpeech)})">${speakerIconHtml()}</button>
                    ${!isStoreMember() ? `<button type="button" class="btn-primary" onclick="addToCart(${jsArg(p.id)})">+ ${isTe ? "కార్ట్‌లో వేయండి" : "Add to Cart"}</button>` : ""}
                    ${canAddRestockOrDue() ? `<button type="button" onclick="addProductToRestock(${jsArg(p.id)})">${t.restock}</button>` : ""}
                    ${canEditStore() ? `
                        <button type="button" onclick="openEditModal('product', ${jsArg(p.id)})">${isTe ? "మార్చు" : "Edit"}</button>
                        <button type="button" onclick="deleteProduct(${jsArg(p.id)})">${isTe ? "తొలగించు" : "Delete"}</button>
                    ` : ""}
                </div>
            </div>`;
    }).join("");
}

function filterCatalogCards() {
    const listEl = document.getElementById("catalogList");
    if (listEl) listEl.innerHTML = renderCatalogCardsHtml();
}

function renderStoreCardsHtml() {
    const isTe = lang === "te";
    if (storesLoading) {
        return `<div class="card">${isTe ? "షాపులు లోడ్ అవుతున్నాయి..." : "Loading nearby stores..."}</div>`;
    }

    const enriched = allStores.map(s => {
        const dist = (userCoords && typeof s.lat === "number" && typeof s.lng === "number")
            ? haversineKm(userCoords.lat, userCoords.lng, s.lat, s.lng) : null;
        return { ...s, dist };
    }).filter(s => {
        if (!storeSearch.trim()) return true;
        const q = storeSearch.toLowerCase();
        return (s.shopName || "").toLowerCase().includes(q) ||
               (s.shopType || "").toLowerCase().includes(q) ||
               (s.area || "").toLowerCase().includes(q) ||
               (s.pincode || "").includes(q) ||
               (s.id || "").toLowerCase().includes(q);
    }).sort((a, b) => {
        if (a.dist !== null && b.dist !== null) return a.dist - b.dist;
        if (a.dist !== null) return -1;
        if (b.dist !== null) return 1;
        return (a.shopName || "").localeCompare(b.shopName || "");
    });

    if (enriched.length === 0) {
        return `<div class="card">${isTe ? "షాపులు కనబడలేదు." : "No matching stores found."}</div>`;
    }

    return enriched.map(s => {
        const mode = s.fulfillmentMode || "delivery_and_pickup";
        const badge = fulfillmentBadge(mode, isTe);
        const allowsDelivery = mode !== "pickup_only";
        const outOfDeliveryRange = allowsDelivery && s.dist !== null && s.dist > (s.deliveryRadiusKm || 5);

        return `
            <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <strong>${escAttr(s.shopName)}</strong>
                    ${s.dist !== null ? `<span class="badge">${s.dist.toFixed(1)} km</span>` : ""}
                </div>
                <div style="font-size:13px;color:var(--muted);margin:4px 0">${escAttr(s.area || s.id)}${s.pincode ? ` • ${escAttr(s.pincode)}` : ""}</div>
                <div style="margin:6px 0 10px;display:flex;flex-wrap:wrap;gap:6px">
                    <span class="badge">${shopTypeBadge(s.shopType, isTe)}</span>
                    <span class="badge ${badge.cls}">${badge.text}</span>
                    ${outOfDeliveryRange ? `<span class="badge badge-pickup">${isTe ? `${s.deliveryRadiusKm} కి.మీ పరిధి దాటింది` : `Outside ${s.deliveryRadiusKm} km delivery radius`}</span>` : ""}
                </div>
                <button type="button" class="btn-primary" style="width:100%" onclick="switchToStore(${jsArg(s.id)}, 'products')">${isTe ? "షాప్ తెరవండి" : "Open Store Catalog"}</button>
            </div>`;
    }).join("");
}

function filterStoreCards() {
    const listEl = document.getElementById("storesList");
    if (listEl) listEl.innerHTML = renderStoreCardsHtml();
}

function render() {
    if (!role && route !== "register") route = "welcome";
    const t = I18N[lang];
    const isTe = lang === "te";
    const storeMode = state.fulfillmentMode || "delivery_and_pickup";
    const storeBadge = fulfillmentBadge(storeMode, isTe);
    const categoryLabel = shopTypeBadge(state.shopType, isTe);

    if (isMerchant() || isStaff()) {
        document.getElementById("appTitle").textContent = state.shopName;
        document.getElementById("rolePill").textContent = isTe ? "లాగ్ అవుట్" : "Log Out";
    } else if (role === "customer") {
        const custLabel = customerProfile.name || currentUserId || t.customerBadge;
        document.getElementById("appTitle").textContent =
            (route === "stores" || route === "profile" || route === "orders") ? custLabel : state.shopName;
        document.getElementById("rolePill").textContent = isTe ? "లాగ్ అవుట్" : "Log Out";
    } else {
        document.getElementById("appTitle").textContent = "NearShelf";
        document.getElementById("rolePill").textContent = t.selectRole;
    }

    document.getElementById("langBtn").textContent = isTe ? "EN" : "తెలుగు";
    document.getElementById("menuBtn").style.visibility = role ? "visible" : "hidden";

    if (role) {
        if (isMerchant()) renderDrawer(t.merchantNav);
        else if (isStaff()) renderDrawer(t.staffNav);
        else renderDrawer(t.customerNav);
    }

    const app = document.getElementById("app");
    const staffBanner = isStaff()
        ? `<div class="card" style="background:#FEF3C7;color:#92400E;font-size:13px;font-weight:600">
               ${isTe ? "సిబ్బంది ఖాతా — రీస్టాక్, బాకీలు & సూచనలు జోడించవచ్చు (తొలగింపు/సెట్టింగ్స్ వ్యాపారికి మాత్రమే)" : "Staff Account — can add restock, dues & suggestions (editing, deleting & settings are merchant-only)"}
           </div>`
        : "";

    const statusHtml = `
        <div class="sync-status" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span>${syncLabel} • <strong>${escAttr(state.shopName)}</strong>${state.area ? ` (${escAttr(state.area)})` : ""}</span>
            ${role ? `<div style="display:flex;gap:6px;flex-wrap:wrap"><span class="badge">${categoryLabel}</span><span class="badge ${storeBadge.cls}">${storeBadge.text}</span></div>` : ""}
        </div>` + staffBanner;

    if (!role && route === "welcome") {
        const isCustTab = authTab === "customer";
        const isMerchTab = authTab === "merchant";
        const isStaffTab = authTab === "staff";
        const isSignup = customerAuthMode === "signup";

        app.innerHTML = `
            <div class="card">
                <div style="text-align:center;margin-bottom:14px">
                    <div class="badge">${isTe ? "స్వాగతం • Welcome" : "Welcome • స్వాగతం"}</div>
                    <h2 style="margin:8px 0 4px">NearShelf</h2>
                    <p style="margin:0;color:var(--muted);font-size:13px">
                        ${isTe ? "కిరాణా, మెడికల్, స్టేషనరీ & స్థానిక షాపుల నెట్‌వర్క్" : "Bilingual local retail network for grocery, medical, stationery & more"}
                    </p>
                </div>

                <div class="auth-tabs">
                    <button type="button" class="auth-tab ${isCustTab ? "active" : ""}" onclick="setAuthTab('customer')">${isTe ? "కస్టమర్" : "Customer"}</button>
                    <button type="button" class="auth-tab ${isMerchTab ? "active" : ""}" onclick="setAuthTab('merchant')">${isTe ? "వ్యాపారి" : "Merchant"}</button>
                    <button type="button" class="auth-tab ${isStaffTab ? "active" : ""}" onclick="setAuthTab('staff')">${isTe ? "సిబ్బంది" : "Staff"}</button>
                </div>

                ${authError ? `<div style="background:#FEE2E2;color:#B91C1C;padding:10px;border-radius:8px;font-size:13px;margin-bottom:12px">${escAttr(authError)}</div>` : ""}

                ${isCustTab ? `
                    <form class="row" onsubmit="handleCustomerAuth(event)" style="margin-bottom:0">
                        <label class="field-label" style="flex:1 1 100%">${isTe ? "కస్టమర్ ID (లేదా ఫోన్ నంబర్)" : "Customer ID (or Phone Number)"}<input name="userId" required style="width:100%" /></label>
                        <label class="field-label" style="flex:1 1 100%">${isTe ? "పాస్‌వర్డ్" : "Password"}<input name="password" type="password" required style="width:100%" /></label>
                        ${isSignup ? `
                            <label class="field-label" style="flex:1 1 100%">${isTe ? "మీ పేరు" : "Full Name"}<input name="name" required style="width:100%" /></label>
                            <label class="field-label" style="flex:1 1 100%">${isTe ? "ఫోన్ నంబర్" : "Phone Number"}<input name="phone" type="tel" style="width:100%" /></label>
                            <label class="field-label" style="flex:1 1 100%">${isTe ? "డెలివరీ చిరునామా" : "Delivery Address"}<input name="address" style="width:100%" /></label>
                        ` : ""}
                        <button type="submit" class="btn-primary" style="width:100%" ${authBusy ? "disabled" : ""}>${authBusy ? (isTe ? "వేచి ఉండండి..." : "Please wait...") : isSignup ? (isTe ? "ఖాతా సృష్టించి లాగిన్ అవ్వండి" : "Create Account & Sign In") : (isTe ? "లాగిన్ అవ్వండి" : "Sign In")}</button>
                        <button type="button" class="btn-outline" style="width:100%" onclick="setCustomerAuthMode(${jsArg(isSignup ? "login" : "signup")})">${isSignup ? (isTe ? "ఇప్పటికే ఖాతా ఉందా? లాగిన్ అవ్వండి" : "Already have an ID? Sign In") : (isTe ? "కొత్త కస్టమరా? కొత్త ID సృష్టించండి" : "New Customer? Create ID & Password")}</button>
                    </form>
                ` : isMerchTab ? `
                    <form class="row" onsubmit="handleStoreMemberLogin(event, 'merchant')" style="margin-bottom:0">
                        <label class="field-label" style="flex:1 1 100%">${isTe ? "షాప్ కోడ్ (Store ID)" : "Store Code (ID)"}<input name="storeCode" value="${escAttr(storeId)}" required style="width:100%" /></label>
                        <label class="field-label" style="flex:1 1 100%">${isTe ? "వ్యాపారి పాస్‌వర్డ్ / PIN" : "Merchant Owner Password / PIN"}<input name="password" type="password" required style="width:100%" /></label>
                        <button type="submit" class="btn-primary" style="width:100%" ${authBusy ? "disabled" : ""}>${authBusy ? (isTe ? "లాగిన్ అవుతోంది..." : "Signing in...") : (isTe ? "వ్యాపారి లాగిన్" : "Sign In as Merchant")}</button>
                        <button type="button" class="btn-outline" style="width:100%" onclick="goRoute('register')">+ ${isTe ? "కొత్త షాప్ నమోదు చేయండి" : "Register a New Store"}</button>
                    </form>
                ` : `
                    <form class="row" onsubmit="handleStoreMemberLogin(event, 'staff')" style="margin-bottom:0">
                        <div class="sync-status" style="width:100%;margin-bottom:4px">${isTe ? "సిబ్బంది రీస్టాక్, బాకీలు & సూచనలు జోడించగలరు; తొలగింపు/సెట్టింగ్స్ వ్యాపారికి మాత్రమే." : "Staff can add restock, dues & suggestions, and view orders/catalog; editing, deleting & settings are merchant-only."}</div>
                        <label class="field-label" style="flex:1 1 100%">${isTe ? "షాప్ కోడ్ (Store ID)" : "Store Code (ID)"}<input name="storeCode" value="${escAttr(storeId)}" required style="width:100%" /></label>
                        <label class="field-label" style="flex:1 1 100%">${isTe ? "సిబ్బంది పాస్‌వర్డ్ / Staff PIN" : "Staff Password / Staff PIN"}<input name="password" type="password" required style="width:100%" /></label>
                        <button type="submit" class="btn-primary" style="width:100%" ${authBusy ? "disabled" : ""}>${authBusy ? (isTe ? "లాగిన్ అవుతోంది..." : "Signing in...") : (isTe ? "సిబ్బంది లాగిన్" : "Sign In as Store Staff")}</button>
                    </form>
                `}
            </div>`;
        return;
    }

    if (!role && route === "register") {
        app.innerHTML = `
            <form class="card" onsubmit="registerNewStore(event)">
                <h3 style="margin-top:0">${isTe ? "కొత్త షాప్ నమోదు" : "Register Your Store on NearShelf"}</h3>
                <div class="row">
                    <label class="field-label" style="flex:1 1 100%">${isTe ? "షాప్ పేరు" : "Shop Name"}<input name="shopName" placeholder="Sri Balaji Medical / Stores" required style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 100%">${isTe ? "షాప్ విభాగం" : "Store Category"}
                        <select name="shopType" style="width:100%">
                            ${SHOP_TYPES.map(tp => `<option value="${tp}">${SHOP_TYPE_LABELS[tp].en} / ${SHOP_TYPE_LABELS[tp].te}</option>`).join("")}
                        </select>
                    </label>
                    <label class="field-label" style="flex:1 1 100%">${isTe ? "షాప్ కోడ్ (ID)" : "Unique Store Code (ID)"}<input name="storeCode" placeholder="balaji_store" required style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 60%">${isTe ? "ఊరు / ఏరియా" : "Town / Area"}<input name="area" placeholder="Rajahmundry" required style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 35%">${isTe ? "పిన్‌కోడ్" : "Pincode"}<input name="pincode" placeholder="533101" style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 100%">${isTe ? "ఆర్డర్ విధానం" : "Order Fulfillment Mode"}
                        <select name="fulfillmentMode" onchange="const r = this.closest('form').querySelector('.reg-radius'); if (r) r.style.display = this.value === 'pickup_only' ? 'none' : 'flex';" style="width:100%">
                            <option value="delivery_and_pickup">${isTe ? "డెలివరీ & పికప్" : "Delivery & Pickup"}</option>
                            <option value="delivery_only">${isTe ? "డెలివరీ మాత్రమే" : "Doorstep Delivery Only"}</option>
                            <option value="pickup_only">${isTe ? "షాప్ పికప్ మాత్రమే" : "Store Pickup Only"}</option>
                        </select>
                    </label>
                    <label class="field-label reg-radius" style="flex:1 1 100%">${isTe ? "డెలివరీ పరిధి (km)" : "Delivery Radius (km)"}<input name="radius" type="number" min="1" max="50" value="5" style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 48%">${isTe ? "వ్యాపారి PIN" : "Merchant PIN"}<input name="pin" type="password" required style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 48%">${isTe ? "సిబ్బంది PIN" : "Staff PIN"}<input name="staffPin" type="password" placeholder="0000" style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 48%">Latitude<input id="shopLatInput" name="lat" placeholder="optional" style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 48%">Longitude<input id="shopLngInput" name="lng" placeholder="optional" style="width:100%" /></label>
                    <button type="button" class="btn-outline" style="width:100%" onclick="captureMerchantGPS()">${isTe ? "షాప్ GPS లొకేషన్ తీసుకోండి" : "Use Current Shop GPS Location"}</button>
                    <button type="submit" class="btn-primary" style="width:100%">${isTe ? "షాప్ సృష్టించండి" : "Create Store & Sign In"}</button>
                    <button type="button" style="width:100%" onclick="goRoute('welcome')">${isTe ? "లాగిన్‌కు వెనక్కి" : "Back to Sign In"}</button>
                </div>
            </form>`;
        return;
    }

    if (route === "profile" && !isStoreMember()) {
        app.innerHTML = `
            <form class="card" onsubmit="handleUpdateCustomerProfile(event)">
                <h3 style="margin-top:0">${isTe ? "మీ పేరు & చిరునామా" : "Your Name & Delivery Address"}</h3>
                <div class="sync-status">ID: <strong>${currentUserId || customerProfile.userId || "—"}</strong></div>
                <div class="row">
                    <div class="field-label" style="flex:1 1 100%"><span>${isTe ? "మీ పేరు" : "Your Name"}</span><div class="input-with-mic"><input id="profNameInput" name="name" value="${escAttr(customerProfile.name)}" required /><button type="button" class="mic-btn" onclick="startVoiceInput('profNameInput', this)">${micIconHtml()}</button></div></div>
                    <label class="field-label" style="flex:1 1 100%">${isTe ? "ఫోన్ నంబర్" : "Phone Number"}<input name="phone" type="tel" value="${escAttr(customerProfile.phone)}" style="width:100%" /></label>
                    <div class="field-label" style="flex:1 1 100%"><span>${isTe ? "డెలివరీ చిరునామా / వీధి" : "Delivery Address / Landmark"}</span><div class="input-with-mic"><input id="profAddrInput" name="address" value="${escAttr(customerProfile.address)}" /><button type="button" class="mic-btn" onclick="startVoiceInput('profAddrInput', this)">${micIconHtml()}</button></div></div>
                    <button type="submit" class="btn-primary" style="width:100%">${isTe ? "సేవ్ చేయండి" : "Save Details"}</button>
                    <button type="button" style="width:100%" onclick="goRoute(${jsArg(prevCustomerRoute || "stores")})">${isTe ? "వెనక్కి" : "Back"}</button>
                </div>
            </form>
            <div class="card" style="border-color:#B91C1C">
                <h3 style="margin-top:0;color:#B91C1C">${isTe ? "ఖాతా తొలగించండి" : "Delete Customer Account"}</h3>
                <div class="sync-status">${isTe ? "మీ ప్రొఫైల్ & స్థానిక లాగిన్ డేటా తొలగించబడుతుంది." : "Removes your customer profile from local storage and Firestore."}</div>
                ${authError ? `<div style="background:#FEE2E2;color:#B91C1C;padding:10px;border-radius:8px;font-size:13px;margin-bottom:10px">${escAttr(authError)}</div>` : ""}
                <button type="button" class="btn-danger" style="width:100%" onclick="deleteCustomerAccount()">${isTe ? "నా ఖాతాను తొలగించండి" : "Delete My Account"}</button>
            </div>`;
        return;
    }

    if (route === "stores" && !isStoreMember()) {
        app.innerHTML = `
            <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
                    <h3 style="margin:0">${isTe ? "మీ దగ్గరలోని షాపులు" : "Available Stores Near You"}</h3>
                    <button type="button" class="btn-outline" style="min-height:36px;padding:4px 10px;font-size:12px" onclick="openCustomerProfile()">${escAttr(customerProfile.name || (isTe ? "పేరు & చిరునామా" : "Name & Address"))}</button>
                </div>
                ${customerProfile.address ? `<div class="sync-status">${customerProfile.address}</div>` : ""}
                <div class="row">
                    <button type="button" class="btn-primary" style="flex:1" onclick="detectCustomerLocation()">${isTe ? "నా దగ్గరలోని షాపులు వెతకండి" : "Find Stores Near Me (GPS)"}</button>
                    <button type="button" onclick="loadNearbyStores()">${isTe ? "రిఫ్రెష్" : "Refresh"}</button>
                </div>
                ${geoStatus ? `<div class="sync-status">${escAttr(geoStatus)}</div>` : ""}
                <div class="row" style="margin-bottom:0">
                    <input id="storeSearchInput" value="${escAttr(storeSearch)}" oninput="setStoreSearch(this.value)" placeholder="${isTe ? "షాప్ పేరు, విభాగం, ఊరు లేదా పిన్‌కోడ్..." : "Search name, pharmacy, stationery, area or pincode..."}" style="flex:1" />
                    <button type="button" class="mic-btn" onclick="startVoiceInput('storeSearchInput', this)">${micIconHtml()}</button>
                </div>
            </div>
            <div id="storesList">${renderStoreCardsHtml()}</div>`;
        return;
    }

    if (route === "dashboard" && isStoreMember()) {
        const pending = state.dues.reduce((s, d) => s + Number(d.amount || 0), 0);
        app.innerHTML = statusHtml + `
            <div class="card">${isTe ? "విభాగం" : "Category"}: <strong>${categoryLabel}</strong> • ${isTe ? "విధానం" : "Mode"}: <strong>${storeBadge.text}</strong></div>
            <div class="card">${isTe ? "కొత్త కస్టమర్ ఆర్డర్లు" : "New customer orders"}: <strong>${state.requests.length}</strong> ${state.requests.length ? `<button type="button" class="btn-outline" style="margin-left:8px" onclick="goRoute('requests')">${isTe ? "చూడండి" : "View"}</button>` : ""}</div>
            <div class="card">${isTe ? "రీస్టాక్ వస్తువులు" : "Restock items"}: <strong>${state.restock.filter(i => !i.done).length}</strong></div>
            <div class="card">${isTe ? "బాకీ మొత్తం" : "Pending dues"}: <strong>₹${pending}</strong></div>
            <div class="row">
                <button type="button" class="btn-outline" onclick="shareStoreLink()">${isTe ? "షాప్ లింక్ షేర్" : "Share Store Link"}</button>
            </div>`;
    } else if (route === "products") {
        const addForm = canEditStore() ? `
            <form class="card row" onsubmit="addProduct(event)">
                <input id="prodNameInput" name="name" placeholder="${isTe ? "పేరు (ఇంగ్లీష్)" : "Name (English)"}" required style="flex:1 1 130px" />
                <button type="button" class="mic-btn" onclick="startVoiceInput('prodNameInput', this, 'en')" aria-label="Voice English">${micIconHtml("Voice English")}</button>
                <input id="prodTeInput" name="te" placeholder="${isTe ? "తెలుగు పేరు (ఐచ్ఛికం)" : "Telugu name (optional)"}" style="flex:1 1 130px" />
                <button type="button" class="mic-btn" onclick="startVoiceInput('prodTeInput', this, 'te')" aria-label="Voice Telugu">${micIconHtml("Voice Telugu")}</button>
                <input name="price" type="number" min="1" placeholder="₹ Price" required style="width:95px" />
                <input name="qty" type="text" placeholder="Qty (e.g. ${categoryHints().qty})" style="width:140px" />
                <select name="unit">${unitOptions()}</select>
                ${infoInput("")}
                ${descInput("")}
                ${state.shopType === "pharmacy" ? rxCheckbox(false) : ""}
                <button type="submit" class="btn-primary" style="width:100%">${isTe ? "+ వస్తువు జోడించు" : "+ Add Product"}</button>
            </form>` : "";

        const searchBar = `
            <div class="card row">
                ${!isStoreMember() ? `<button type="button" onclick="goRoute('stores')">${isTe ? "షాపులు" : "Stores"}</button>` : ""}
                <input id="catalogSearchInput" value="${escAttr(searchQuery)}" oninput="setSearch(this.value)" placeholder="${isTe ? "వస్తువు వెతకండి..." : "Search products..."}" style="flex:1" />
                <button type="button" class="mic-btn" onclick="startVoiceInput('catalogSearchInput', this)" aria-label="Voice search">${micIconHtml("Voice search")}</button>
                ${!isStoreMember() ? `<button type="button" class="btn-primary" onclick="goRoute('cart')">${isTe ? "కార్ట్" : "Cart"} (${cart.length})</button>` : ""}
            </div>`;

        app.innerHTML = statusHtml + addForm + searchBar + `<div id="catalogList">${renderCatalogCardsHtml()}</div>`;
    } else if (route === "cart" && !isStoreMember()) {
        const canDeliver = storeMode !== "pickup_only";
        const canPickup = storeMode !== "delivery_only";
        app.innerHTML = statusHtml + `
            <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
                    <h3 style="margin:0">${isTe ? "మీ ఆర్డర్ కార్ట్" : "Your Order Cart"}</h3>
                    <button type="button" class="btn-outline" style="min-height:36px;padding:4px 10px;font-size:12px" onclick="goRoute('orders')">${isTe ? "నా ఆర్డర్లు" : "My Orders"}</button>
                </div>
                ${cart.length === 0 ? `<p style="color:var(--muted)">${isTe ? "కార్ట్ ఖాళీగా ఉంది." : "Your cart is empty."}</p>` :
                cart.map((c, idx) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #E2E8F0;gap:8px"><div><strong>${escAttr(isTe && c.te ? c.te : c.name)}</strong> — ${escAttr(c.reqQty)} (₹${c.price}/${c.unit})${rxTag(c, isTe)}</div><button type="button" onclick="removeFromCart(${idx})">X</button></div>`).join("")}
                ${cart.length ? `
                    <form class="row" style="margin-top:12px" onsubmit="submitOrderRequest(event)">
                        <input id="custOrderName" name="customer" value="${escAttr(customerProfile.name)}" required style="flex:1 1 140px" />
                        <button type="button" class="mic-btn" onclick="startVoiceInput('custOrderName', this)">${micIconHtml()}</button>
                        <input name="phone" type="tel" value="${escAttr(customerProfile.phone)}" required style="flex:1 1 140px" />
                        <select name="mode" style="flex:1 1 100%">
                            ${canDeliver ? `<option value="Doorstep Delivery">${isTe ? "డోర్‌స్టెప్ డెలివరీ" : "Doorstep Delivery"}</option>` : ""}
                            ${canPickup ? `<option value="Store Pickup">${isTe ? "షాప్ పికప్" : "Store Pickup"}</option>` : ""}
                        </select>
                        ${canDeliver ? `<input id="custOrderAddr" name="address" value="${escAttr(customerProfile.address)}" style="flex:1 1 80%" /><button type="button" class="mic-btn" onclick="startVoiceInput('custOrderAddr', this)">${micIconHtml()}</button>` : ""}
                        <button type="submit" class="btn-primary" style="width:100%">${isTe ? "ఆర్డర్ పంపండి" : "Send Order Request"}</button>
                    </form>` : `<button type="button" class="btn-outline" onclick="goRoute('products')">${isTe ? "వస్తువులకు వెళ్ళండి" : "Back to Catalog"}</button>`}
            </div>`;
    } else if (route === "orders" && !isStoreMember()) {
        const myPhoneDigits = normalizePhone(customerProfile.phone);
        const mine = loadMyOrders().filter(o => {
            if (currentUserId && o.customerUserId) return o.customerUserId === currentUserId;
            if (myPhoneDigits) return normalizePhone(o.phone) === myPhoneDigits;
            return true;
        });

        app.innerHTML = statusHtml + `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
                <h3 style="margin:0">${isTe ? "నా ఆర్డర్లు" : "My Orders"}</h3>
                <button type="button" class="btn-outline" style="min-height:36px;padding:4px 10px;font-size:12px" onclick="goRoute('products')">+ ${isTe ? "మరిన్ని వస్తువులు" : "Shop Catalog"}</button>
            </div>
            ${mine.length === 0 ? `<div class="card">${isTe ? "మీరు ఇంకా ఏ ఆర్డర్ పంపలేదు." : "You haven't placed any orders yet."}</div>` :
            mine.map(o => {
                const matchedBulk = o.storeId === storeId ? state.bulk.find(b => b.date === o.date && (String(b.customer || "").includes(o.phone) || String(b.customer || "").includes(o.customer))) : null;
                const stillPending = o.storeId === storeId ? state.requests.some(r => r.id === o.id) : false;
                const statusText = matchedBulk ? `${isTe ? "అంగీకరించబడింది" : "Accepted"} (${matchedBulk.status})` : stillPending ? (isTe ? "షాప్ పరిశీలిస్తోంది" : "Pending Store Review") : o.status;
                return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>${escAttr(o.shopName || o.storeId)}</strong><span class="badge ${matchedBulk ? "badge-delivery" : ""}">${escAttr(statusText)}</span></div><div style="font-size:12px;color:var(--muted);margin:4px 0">${escAttr(o.date)} • ${escAttr(o.mode)}</div><div style="margin-top:6px"><strong>${isTe ? "వస్తువులు" : "Items"}:</strong> ${escAttr((o.items || []).join(", "))}</div>${o.address ? `<div style="font-size:13px;margin-top:4px">${escAttr(o.address)}</div>` : ""}</div>`;
            }).join("")}`;
    } else if (route === "requests" && isStoreMember()) {
        app.innerHTML = statusHtml + `
            <h3>${isTe ? "కస్టమర్ ఆర్డర్లు" : "Customer Order Requests"}</h3>
            ${state.requests.length === 0 ? `<div class="card">${isTe ? "కొత్త ఆర్డర్లు లేవు." : "No pending customer orders."}</div>` :
            state.requests.map(req => `
                <div class="card">
                    <strong>${escAttr(req.customer)}</strong> (${escAttr(req.phone)}) • <span class="badge ${req.mode === "Doorstep Delivery" ? "badge-delivery" : "badge-pickup"}">${escAttr(req.mode)}</span>
                    ${req.address ? `<div style="font-size:13px;margin-top:4px">${escAttr(req.address)}</div>` : ""}
                    <div style="font-size:12px;color:var(--muted);margin:4px 0">${escAttr(req.date)}</div>
                    <div>${escAttr((req.items || []).join(", "))}</div>
                    ${canEditStore() ? `<div class="row" style="margin-top:8px;margin-bottom:0"><button type="button" class="btn-primary" onclick="approveRequest(${jsArg(req.id)})">${isTe ? "అంగీకరించు -> బల్క్" : "Accept -> Orders"}</button><button type="button" onclick="dismissRequest(${jsArg(req.id)})">${isTe ? "తొలగించు" : "Dismiss"}</button></div>` : ""}
                </div>`).join("")}`;
    } else if (route === "settings" && canEditStore()) {
        const showRadius = storeMode !== "pickup_only";
        app.innerHTML = statusHtml + `
            <form class="card" onsubmit="updateShopSettings(event)">
                <h3 style="margin-top:0">${isTe ? "షాప్ వివరాలు & లొకేషన్" : "Shop Settings & Location"}</h3>
                <div class="row">
                    <label class="field-label" style="flex:1 1 100%">${isTe ? "షాప్ పేరు" : "Shop Name"}<input name="shopName" value="${escAttr(state.shopName)}" required style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 100%">${isTe ? "షాప్ విభాగం" : "Store Category"}
                        <select name="shopType" style="width:100%">
                            ${SHOP_TYPES.map(tp => `<option value="${tp}" ${state.shopType === tp ? "selected" : ""}>${SHOP_TYPE_LABELS[tp].en} / ${SHOP_TYPE_LABELS[tp].te}</option>`).join("")}
                        </select>
                    </label>
                    <label class="field-label" style="flex:1 1 60%">${isTe ? "ఊరు / ఏరియా" : "Town / Area"}<input name="area" value="${escAttr(state.area)}" style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 35%">${isTe ? "పిన్‌కోడ్" : "Pincode"}<input name="pincode" value="${escAttr(state.pincode)}" style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 100%">${isTe ? "ఆర్డర్ విధానం" : "Order Fulfillment Mode"}
                        <select name="fulfillmentMode" onchange="const r = this.closest('form').querySelector('.settings-radius'); if (r) r.style.display = this.value === 'pickup_only' ? 'none' : 'flex';" style="width:100%">
                            <option value="delivery_and_pickup" ${storeMode === "delivery_and_pickup" ? "selected" : ""}>${isTe ? "డెలివరీ & పికప్" : "Delivery & Pickup"}</option>
                            <option value="delivery_only" ${storeMode === "delivery_only" ? "selected" : ""}>${isTe ? "డెలివరీ మాత్రమే" : "Doorstep Delivery Only"}</option>
                            <option value="pickup_only" ${storeMode === "pickup_only" ? "selected" : ""}>${isTe ? "షాప్ పికప్ మాత్రమే" : "Store Pickup Only"}</option>
                        </select>
                    </label>
                    <label class="field-label settings-radius" style="flex:1 1 100%;display:${showRadius ? "flex" : "none"}">${isTe ? "డెలివరీ పరిధి (km)" : "Delivery Radius (km)"}<input name="radius" type="number" min="1" max="50" value="${state.deliveryRadiusKm}" style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 48%">${isTe ? "వ్యాపారి PIN" : "Merchant PIN"}<input name="pin" type="password" value="${escAttr(state.pin)}" style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 48%">${isTe ? "సిబ్బంది PIN" : "Staff PIN"}<input name="staffPin" type="password" value="${escAttr(state.staffPin)}" style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 48%">Latitude<input id="shopLatInput" name="lat" value="${state.lat ?? ""}" style="width:100%" /></label>
                    <label class="field-label" style="flex:1 1 48%">Longitude<input id="shopLngInput" name="lng" value="${state.lng ?? ""}" style="width:100%" /></label>
                    <button type="button" class="btn-outline" style="width:100%" onclick="captureMerchantGPS()">${isTe ? "ప్రస్తుత GPS లొకేషన్ అప్‌డేట్ చేయండి" : "Update Shop GPS Location"}</button>
                    <button type="submit" class="btn-primary" style="width:100%">${isTe ? "సేవ్ చేయండి" : "Save Settings"}</button>
                </div>
            </form>
            <form class="card" onsubmit="migrateStoreId(event)">
                <h3 style="margin-top:0">${isTe ? "Store ID మార్చండి" : "Migrate Store ID"}</h3>
                <div class="sync-status" style="margin-bottom:8px">${isTe ? "ప్రస్తుత ID" : "Current ID"}: <strong>${storeId}</strong></div>
                <div class="row">
                    <label class="field-label" style="flex:1 1 100%">${isTe ? "కొత్త Store ID" : "New Store ID"}<input name="newStoreId" required style="width:100%" /></label>
                    <label class="row" style="width:100%;margin:4px 0"><input type="checkbox" name="deleteOldDoc" /> ${isTe ? "పాత Firestore డాక్యుమెంట్ తొలగించండి" : "Delete old Firestore document after copying"}</label>
                    <button type="submit" class="btn-outline" style="width:100%">${isTe ? "Store ID మైగ్రేట్ చేయండి" : "Migrate Store ID"}</button>
                </div>
            </form>
            <div class="card" style="border-color:#B91C1C">
                <h3 style="margin-top:0;color:#B91C1C">${isTe ? "షాప్ తొలగించండి" : "Delete Store"}</h3>
                <div class="sync-status">${isTe ? "Firestore నుండి ఈ షాప్ శాశ్వతంగా తొలగించబడుతుంది." : "Permanently deletes this store from Firestore and local cache."}</div>
                <button type="button" class="btn-danger" style="width:100%" onclick="deleteCurrentStore()">${isTe ? "ఈ షాప్‌ను తొలగించండి" : "Delete This Store"}</button>
            </div>`;
    } else if (route === "dues") {
        if (!isStoreMember()) {
            app.innerHTML = statusHtml + `<div class="card"><h3 style="margin-top:0">${isTe ? "మీ బాకీ వివరాలు చూడండి" : "Check Your Due Balance"}</h3><div class="row"><input id="dueLookupInput" type="tel" value="${escAttr(dueLookupPhone)}" oninput="setDueLookup(this.value)" style="flex:1" /><button type="button" onclick="setDueLookup('')">X</button></div><div id="dueResults"></div></div>`;
            renderDueResults();
            return;
        }
        const addDueForm = canAddRestockOrDue() ? `<form class="card row" onsubmit="addDue(event)"><input id="dueNameInput" name="name" placeholder="${isTe ? "కస్టమర్ పేరు" : "Customer name"}" required style="flex:1 1 130px" /><button type="button" class="mic-btn" onclick="startVoiceInput('dueNameInput', this)">${micIconHtml()}</button><input name="phone" type="tel" placeholder="${isTe ? "ఫోన్ (ఐచ్ఛికం)" : "Phone (optional)"}" style="flex:1 1 130px" /><input name="amount" type="number" min="1" placeholder="₹ Due" required style="width:95px" /><input name="lastPaid" type="date" value="${localDate()}" style="flex:1 1 140px" /><button type="submit" class="btn-primary">${isTe ? "+ బాకీ జోడించు" : "+ Add Due"}</button></form>` : "";
        app.innerHTML = statusHtml + addDueForm + state.dues.map(d => `<div class="card"><strong>${escAttr(d.name)}</strong> — ₹${d.amount} (${isTe ? "చెల్లించినది" : "Paid"}: ${escAttr(d.lastPaid || "—")}) ${d.phone ? `<a href="tel:${escAttr(d.phone)}">${isTe ? "కాల్" : "Call"}</a>` : ""} <button type="button" class="speak-btn" aria-label="Speak" onclick="speak(${jsArg(`${escAttr(d.name)} owes ${d.amount} rupees`)}, ${jsArg(`${escAttr(d.name)} బాకీ ${d.amount} రూపాయలు`)})">${speakerIconHtml()}</button> ${canEditStore() ? `<button type="button" onclick="openEditModal('due', ${jsArg(d.id)})">${isTe ? "మార్చు" : "Edit"}</button><button type="button" onclick="deleteDue(${jsArg(d.id)})">${isTe ? "తొలగించు" : "Delete"}</button>` : ""}</div>`).join("");
    } else if (route === "restock") {
        const addIdeaForm = (canAddRestockOrDue() || role === "customer") ? `<form class="card row" onsubmit="addIdea(event)"><input id="ideaNameInput" name="name" placeholder="${isTe ? "సూచన పేరు" : "Idea name"}" required style="flex:1 1 130px" /><button type="button" class="mic-btn" onclick="startVoiceInput('ideaNameInput', this, 'en')">${micIconHtml("Voice English")}</button><input id="ideaTeInput" name="te" placeholder="${isTe ? "తెలుగు పేరు" : "Telugu name"}" style="flex:1 1 130px" /><button type="button" class="mic-btn" onclick="startVoiceInput('ideaTeInput', this, 'te')">${micIconHtml("Voice Telugu")}</button><input name="price" type="number" min="1" placeholder="₹" required style="width:90px" /><select name="unit">${unitOptions("piece")}</select><button type="submit" class="btn-primary">+ ${isTe ? "సూచన" : "Idea"}</button></form>` : "";
        const restockSection = isStoreMember() ? state.restock.map(r => `<div class="card"><span>${r.done ? "[Done] " : ""}${escAttr(isTe && r.te ? r.te : r.name)} (${escAttr(r.qty)})</span>${canAddRestockOrDue() ? `<button type="button" onclick="toggleRestock(${jsArg(r.id)})">${isTe ? "పూర్తయింది" : "Done"}</button>` : ""}${canEditStore() ? `<button type="button" onclick="openEditModal('restock', ${jsArg(r.id)})">${isTe ? "మార్చు" : "Edit"}</button><button type="button" onclick="deleteRestock(${jsArg(r.id)})">${isTe ? "తొలగించు" : "Delete"}</button>` : ""}</div>`).join("") : "";
        app.innerHTML = statusHtml + restockSection + `<h3>${t.ideas}</h3>${addIdeaForm}` + state.ideas.map((s, idx) => `<div class="card"><span>${escAttr(isTe && s.te ? s.te : s.name)} — ₹${s.price}/${s.unit}</span>${canAddRestockOrDue() ? `<button type="button" onclick="addIdeaToRestock(${idx})">${t.restock}</button>` : ""}${canEditStore() ? `<button type="button" onclick="openEditModal('idea', ${idx})">${isTe ? "మార్చు" : "Edit"}</button><button type="button" onclick="deleteIdea(${idx})">${isTe ? "తొలగించు" : "Delete"}</button>` : ""}</div>`).join("");
    } else if (route === "bulk" && isStoreMember()) {
        const addBulkForm = canEditStore() ? `<form class="card row" onsubmit="addBulk(event)"><input id="bulkCustomerInput" name="customer" placeholder="${isTe ? "కస్టమర్ పేరు" : "Customer name"}" required style="flex:1 1 130px" /><button type="button" class="mic-btn" onclick="startVoiceInput('bulkCustomerInput', this)">${micIconHtml()}</button><input name="date" type="date" value="${localDate()}" style="flex:1 1 135px" /><input name="total" type="number" min="1" placeholder="${isTe ? "మొత్తం ₹" : "Total ₹"}" required style="width:105px" /><input name="paid" type="number" min="0" value="0" style="width:105px" /><select name="status"><option value="Pending">Pending</option><option value="Delivered">Delivered</option><option value="Cancelled">Cancelled</option></select><input id="bulkItemsInput" name="items" placeholder="${isTe ? "వస్తువులు" : "Items (comma-separated)"}" style="flex:1 1 80%" /><button type="button" class="mic-btn" onclick="startVoiceInput('bulkItemsInput', this)">${micIconHtml()}</button><button type="submit" class="btn-primary">+ ${isTe ? "బల్క్ ఆర్డర్" : "Add Order"}</button></form>` : "";
        app.innerHTML = statusHtml + addBulkForm + state.bulk.map(b => {
            const balance = Math.max(0, Number(b.total || 0) - Number(b.paid || 0));
            return `<div class="card"><strong>${escAttr(b.customer)}</strong> — ${escAttr(b.status)} (₹${b.total})<div>${isTe ? "బ్యాలెన్స్" : "Balance"}: ₹${balance} ${b.date ? `• ${escAttr(b.date)}` : ""}</div><div>${escAttr((b.items || []).join(", "))}</div><button type="button" class="speak-btn" aria-label="Speak" onclick="speak(${jsArg(`${escAttr(b.customer)} ${escAttr(b.status)}`)}, ${jsArg(`${escAttr(b.customer)} ${escAttr(b.status)}`)})">${speakerIconHtml()}</button>${canEditStore() ? `<button type="button" onclick="openEditModal('bulk', ${jsArg(b.id)})">${isTe ? "మార్చు" : "Edit"}</button><button type="button" onclick="deleteBulk(${jsArg(b.id)})">${isTe ? "తొలగించు" : "Delete"}</button>` : ""}</div>`;
        }).join("");
    }

    if (editModal && canEditStore()) app.insertAdjacentHTML("beforeend", renderEditModal(isTe));
}

function goRoute(next) { navigateTo(next); }
function setSearch(val) { searchQuery = val; filterCatalogCards(); }
function setStoreSearch(val) { storeSearch = val; filterStoreCards(); }

function setDueLookup(val) {
    dueLookupPhone = val;
    const input = document.getElementById("dueLookupInput");
    if (input && input.value !== val) input.value = val;
    renderDueResults();
}

function shareStoreLink() {
    const url = `${window.location.origin}${window.location.pathname}?store=${storeId}`;
    if (navigator.share) navigator.share({ title: state.shopName, text: `Order from ${state.shopName}`, url }).catch(() => {});
    else { navigator.clipboard?.writeText(url); alert(`${lang === "te" ? "షాప్ లింక్ కాపీ అయింది" : "Store link copied"}:\n${url}`); }
}

function addToCart(id) {
    const p = state.products.find(x => x.id === id);
    if (!p) return;
    const defaultQty = p.qty ? `${p.qty} ${p.unit}` : `1 ${p.unit}`;
    const reqQty = prompt(lang === "te" ? `${p.te || p.name} ఎంత కావాలి?` : `How much ${p.name}?`, defaultQty);
    if (!reqQty || !reqQty.trim()) return;
    cart.push({ id: p.id, name: p.name, te: p.te, price: p.price, unit: p.unit, rx: Boolean(p.rx), reqQty: reqQty.trim() });
    render();
}

function removeFromCart(idx) { cart.splice(idx, 1); render(); }

function submitOrderRequest(e) {
    e.preventDefault();
    if (!cart.length) return;
    const f = e.target;
    const customer = f.customer.value.trim();
    const phone = f.phone.value.trim();
    const mode = f.mode.value;
    const address = (f.address?.value || "").trim();
    if (!customer || !phone) return;
    saveCustomerProfile({ name: customer, phone, address: address || customerProfile.address });
    const items = cart.map(c => `${c.reqQty} ${c.name}${c.rx ? " (*Prescription only)" : ""}`);
    const orderRecord = { id: "req" + Date.now(), customerUserId: currentUserId || customerProfile.userId || "", storeId, shopName: state.shopName, customer, phone, mode, address, date: localDate(), status: "Sent to Store", items };
    state.requests.unshift(orderRecord);
    saveMyOrder(orderRecord);
    logUpdate(`Customer order (${mode}): ${customer} (${items.length} items)`);
    cart = [];
    sendCustomerEntry("requests", orderRecord)
        .then(() => alert(lang === "te" ? "మీ ఆర్డర్ షాప్ వారికి పంపబడింది!" : "Your order request has been sent to the store!"))
        .catch(() => alert(lang === "te" ? "ఆర్డర్ పంపలేకపోయాం. ఇంటర్నెట్ చూసుకుని మళ్ళీ పంపండి." : "Could not send the order. Check your internet and order again."));
    navigateTo("orders");
}

function approveRequest(id) {
    if (!canEditStore()) return;
    const req = state.requests.find(r => r.id === id);
    if (!req) return;
    const total = Number(prompt(`${lang === "te" ? "అంచనా మొత్తం ₹" : "Estimated total ₹"} (${req.customer})`, "0") || 0);
    state.bulk.unshift({ id: "b" + Date.now(), customer: `${req.customer} (${req.phone} • ${req.mode}${req.address ? ` • ${req.address}` : ""})`, date: req.date, total, paid: 0, status: "Pending", items: req.items });
    state.requests = state.requests.filter(r => r.id !== id);
    logUpdate("Accepted order: " + req.customer);
    saveState();
    render();
}

function dismissRequest(id) { if (!canEditStore()) return; state.requests = state.requests.filter(r => r.id !== id); saveState(); render(); }
function addProduct(e) { e.preventDefault(); if (!canEditStore()) return; const f = e.target; const name = f.name.value.trim(); const te = f.te.value.trim(); const price = Number(f.price.value); const qty = f.qty.value.trim(); const unit = f.unit.value; if (!name || !price) return; state.products.unshift({ id: "p" + Date.now(), name, te, price, qty, unit, rx: Boolean(f.rx?.checked), info: f.info.value.trim(), desc: f.desc.value.trim() }); logUpdate(`Added product: ${name}`); saveState(); render(); }
function deleteProduct(id) { if (!canEditStore()) return; const target = state.products.find(x => x.id === id); if (!target) return; state.products = state.products.filter(x => x.id !== id); logUpdate("Deleted stock: " + target.name); saveState(); render(); }
function addDue(e) { e.preventDefault(); if (!canAddRestockOrDue()) return; const f = e.target; const name = f.name.value.trim(); const phone = f.phone.value.trim(); const amount = Number(f.amount.value); const lastPaid = f.lastPaid.value || localDate(); if (!name || !amount) return; state.dues.unshift({ id: "d" + Date.now(), name, phone, amount, lastPaid }); logUpdate("Added due: " + name + " (₹" + amount + ")"); saveState(); render(); }
function deleteDue(id) { if (!canEditStore()) return; const target = state.dues.find(d => d.id === id); if (!target) return; state.dues = state.dues.filter(d => d.id !== id); logUpdate("Deleted due: " + target.name); saveState(); render(); }
function addBulk(e) { e.preventDefault(); if (!canEditStore()) return; const f = e.target; const customer = f.customer.value.trim(); const date = f.date.value || localDate(); const total = Number(f.total.value); const paid = Number(f.paid.value || 0); const status = f.status.value || "Pending"; const items = f.items.value.split(",").map(s => s.trim()).filter(Boolean); if (!customer || !total) return; state.bulk.unshift({ id: "b" + Date.now(), customer, date, total, paid, status, items }); logUpdate("Added bulk order: " + customer + " (₹" + total + ")"); saveState(); render(); }
function deleteBulk(id) { if (!canEditStore()) return; const target = state.bulk.find(x => x.id === id); if (!target) return; state.bulk = state.bulk.filter(x => x.id !== id); logUpdate("Deleted bulk order: " + target.customer); saveState(); render(); }
function addProductToRestock(id) { if (!canAddRestockOrDue()) return; const p = state.products.find(x => x.id === id); if (!p) return; state.restock.unshift({ id: "r" + Date.now(), name: p.name, te: p.te, qty: "1 " + p.unit, done: false }); logUpdate("Added to restock: " + p.name); saveState(); render(); }
function deleteRestock(id) { if (!canEditStore()) return; state.restock = state.restock.filter(r => r.id !== id); saveState(); render(); }
function addIdea(e) { e.preventDefault(); if (role !== "merchant" && role !== "staff" && role !== "customer") return; const f = e.target; const name = f.name.value.trim(); const te = f.te.value.trim(); const price = Number(f.price.value); const unit = f.unit.value; if (!name || !price) return; state.ideas.unshift({ name, te, price, unit }); logUpdate("Added idea: " + name); if (role === "customer") sendCustomerEntry("ideas", { name, te, price, unit }).catch(() => alert(lang === "te" ? "సూచన పంపలేకపోయాం." : "Could not send your suggestion.")); else saveState(); render(); }
function deleteIdea(idx) { if (!canEditStore()) return; state.ideas.splice(idx, 1); saveState(); render(); }
function addIdeaToRestock(idx) { if (!canAddRestockOrDue()) return; const idea = state.ideas[idx]; if (!idea) return; state.restock.unshift({ id: "r" + Date.now(), name: idea.name, te: idea.te, qty: "1 " + idea.unit, done: false }); if (canEditStore() && !state.products.some(p => p.name === idea.name)) state.products.push({ id: "p" + Date.now(), qty: "", ...idea }); logUpdate("Suggested product added: " + idea.name); saveState(); render(); }
function toggleRestock(id) { if (!canAddRestockOrDue()) return; const item = state.restock.find(r => r.id === id); if (item) item.done = !item.done; saveState(); render(); }

function renderDrawer(labels) {
    const routes = isMerchant()
        ? ["dashboard", "products", "requests", "dues", "restock", "bulk", "settings", "logout"]
        : isStaff()
            ? ["dashboard", "products", "requests", "dues", "restock", "bulk", "logout"]
            : ["stores", "products", "cart", "orders", "dues", "restock", "profile", "logout"];
    const panel = document.querySelector(".drawer-panel");
    panel.innerHTML = labels.map((label, i) => `<button type="button" class="${routes[i] === "logout" ? "btn-danger" : ""}" data-route="${routes[i]}">${label}</button>`).join("");
    panel.querySelectorAll("button").forEach(btn => {
        btn.onclick = () => {
            const target = btn.dataset.route;
            document.getElementById("drawer").classList.remove("open");
            if (target === "logout") return logoutUser();
            if (target === "profile") return openCustomerProfile();
            navigateTo(target);
        };
    });
}

Object.assign(window, {
    setAuthTab, setCustomerAuthMode, handleCustomerAuth, handleStoreMemberLogin, logoutUser,
    openCustomerProfile, handleUpdateCustomerProfile, registerNewStore, updateShopSettings,
    captureMerchantGPS, detectCustomerLocation, loadNearbyStores, switchToStore, shareStoreLink,
    goRoute, setSearch, setStoreSearch, setDueLookup, addToCart, removeFromCart,
    submitOrderRequest, approveRequest, dismissRequest, speak, startVoiceInput, stopVoiceInput,
    openEditModal, closeEditModal, saveEditModal, addProduct, deleteProduct, addDue, deleteDue,
    addBulk, deleteBulk, addProductToRestock, deleteRestock, addIdea, deleteIdea,
    addIdeaToRestock, toggleRestock, migrateStoreId, deleteCurrentStore, deleteCustomerAccount,
    wipeBrowserStorageSilent
});

document.getElementById("menuBtn").onclick = () => document.getElementById("drawer").classList.add("open");
document.getElementById("drawerBackdrop").onclick = () => document.getElementById("drawer").classList.remove("open");
document.getElementById("langBtn").onclick = () => { saveLang(lang === "en" ? "te" : "en"); render(); };
document.getElementById("rolePill").onclick = () => role ? logoutUser() : goRoute("welcome");

async function connectStoreDoc(id) {
    const cleanId = sanitizeStoreId(id);
    if (!db || !cleanId) return;
    if (unsubscribeStore) { unsubscribeStore(); unsubscribeStore = null; }
    storeRef = doc(db, "kirana", cleanId);
    try {
        unsubscribeStore = onSnapshot(storeRef, (docSnap) => {
            if (!docSnap.exists()) return;
            isRemoteUpdate = true;
            state = normalizeState(docSnap.data(), cleanId);
            localStorage.setItem(storageKeyFor(cleanId), JSON.stringify(state));
            syncLabel = lang === "te" ? "లైవ్ సింక్" : "Live sync";
            if (route === "dues" && !isStoreMember()) { updateSyncStatusText(syncLabel); renderDueResults(); }
            else if (route === "products" && document.activeElement?.id === "catalogSearchInput") { updateSyncStatusText(syncLabel); filterCatalogCards(); }
            else if (route === "stores" && document.activeElement?.id === "storeSearchInput") { filterStoreCards(); }
            else if (editModal || document.activeElement?.matches?.("#app input, #app select, #app textarea")) updateSyncStatusText(syncLabel);
            else render();
            isRemoteUpdate = false;
        }, () => { syncLabel = lang === "te" ? "సింక్ లోపం (స్థానిక మోడ్)" : "Sync error (local mode)"; render(); });
    } catch { syncLabel = lang === "te" ? "స్థానిక మోడ్" : "Local mode"; render(); }
}

function restoreAuthSession() {
    const saved = loadAuthSession();
    if (!saved) return;
    currentUserId = saved.userId;
    role = saved.role;
    if (saved.role === "merchant" || saved.role === "staff") {
        storeId = sanitizeStoreId(saved.storeId || saved.userId);
        state = loadLocalState(storeId);
        route = "dashboard";
    } else route = "stores";
}

async function initFirestoreSync() {
    try {
        const [appSdk, storeSdk] = await Promise.all([
            import("https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js"),
            import("https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js")
        ]);
        ({ initializeApp } = appSdk);
        ({ getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, arrayUnion } = storeSdk);
        const firebaseApp = initializeApp(FIREBASE_CONFIG);
        db = getFirestore(firebaseApp);
        if (storeId) await connectStoreDoc(storeId);
        if (role === "customer" && route === "stores") loadNearbyStores();
    } catch { syncLabel = lang === "te" ? "స్థానిక మోడ్" : "Local mode"; render(); }
}

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(console.error);

try {
    restoreAuthSession();
    navStack = [homeRouteForRole()];
    syncHistoryForRoute(route, true);
    render();
    initFirestoreSync();
} catch (err) {
    document.getElementById("app").innerHTML = `<div class="card">App error: ${err.message}</div>`;
}
