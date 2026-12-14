"use strict";

require("dotenv").config();

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { randomBytes, randomInt, createHash, timingSafeEqual } = require("node:crypto");
const bcrypt = require("bcryptjs");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const connectDatabase = require("./db");
const Order = require("./models/Order");
const Restaurant = require("./models/Restaurant");
const User = require("./models/User");

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const APPLICATIONS_FILE = path.join(DATA_DIR, "partner-applications.json");
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const configuredSessionSecret = process.env.SESSION_SECRET;
const SESSION_SECRET = configuredSessionSecret && configuredSessionSecret.length >= 64
    ? configuredSessionSecret
    : randomBytes(64).toString("hex");
const SESSION_COOKIE = "shaundik_admin";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const USER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const ALLOWED_ORIGINS = new Set((process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean));
const PLATFORM_FEE = 5;
const CITIES = ["Noida", "Greater Noida", "Delhi", "Gurugram"];
const ORDER_STATUSES = ["Order received", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];
const sessions = new Map();
const loginAttempts = new Map();
const userLoginAttempts = new Map();
const applicationAttempts = new Map();
const otpAttempts = new Map();
const otpVerifyAttempts = new Map();

if (ADMIN_PASSWORD.length < 12) {
    console.error("Set ADMIN_PASSWORD to a value with at least 12 characters before starting the server.");
    process.exit(1);
}
if (SESSION_SECRET !== configuredSessionSecret) {
    console.warn("SESSION_SECRET is missing or shorter than 64 characters; using a temporary random secret. Set a persistent secret in production to keep sessions valid across restarts.");
}

const userSessionMiddleware = session({
    name: "shaundik.sid",
    secret: SESSION_SECRET,
    proxy: IS_PRODUCTION,
    store: MongoStore.create({
        mongoUrl: process.env.MONGODB_URI,
        collectionName: "user_sessions",
        ttl: Math.floor(USER_SESSION_TTL_MS / 1000)
    }),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
        httpOnly: true,
        sameSite: IS_PRODUCTION ? "none" : "lax",
        secure: IS_PRODUCTION,
        maxAge: USER_SESSION_TTL_MS
    }
});

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(APPLICATIONS_FILE)) fs.writeFileSync(APPLICATIONS_FILE, "[]\n", "utf8");

function sendJson(response, statusCode, value, headers = {}) {
    response.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...headers
    });
    response.end(JSON.stringify(value));
}

function sendError(response, statusCode, message) {
    sendJson(response, statusCode, { error: message });
}

function loadCurrentUser(request, response, next) {
    request.user = null;
    const userId = request.session && request.session.userId;
    if (!userId) {
        next();
        return;
    }

    User.findById(userId).select("name email phone").lean()
        .then(async (user) => {
            if (!user) {
                await destroyUserSession(request);
                next();
                return;
            }
            request.user = {
                id: String(user._id),
                name: user.name || user.phone || "",
                email: user.email || "",
                phone: user.phone || ""
            };
            next();
        })
        .catch(next);
}

function requireLogin(request, response, next) {
    if ((request.session && request.session.userId) || request.user) {
        return next();
    }
    sendError(response, 401, "Please login to place an order");
}

function applyCors(request, response) {
    const origin = request.headers.origin;
    if (!origin || !ALLOWED_ORIGINS.has(origin)) return false;

    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Access-Control-Allow-Credentials", "true");
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Accept, Content-Type");
    response.setHeader("Vary", "Origin");
    return true;
}

function readJsonBody(request) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        request.on("data", (chunk) => {
            size += chunk.length;
            if (size > 64 * 1024) {
                reject(Object.assign(new Error("Request body is too large."), { statusCode: 413 }));
                request.destroy();
                return;
            }
            chunks.push(chunk);
        });
        request.on("end", () => {
            try {
                resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
            } catch {
                reject(Object.assign(new Error("Request body must be valid JSON."), { statusCode: 400 }));
            }
        });
        request.on("error", reject);
    });
}

function readPartnerApplications() {
    const applications = JSON.parse(fs.readFileSync(APPLICATIONS_FILE, "utf8"));
    if (!Array.isArray(applications)) throw new Error("Partner application data must contain a JSON array.");
    return applications;
}

function writePartnerApplications(applications) {
    const temporaryFile = `${APPLICATIONS_FILE}.tmp`;
    fs.writeFileSync(temporaryFile, `${JSON.stringify(applications, null, 2)}\n`, "utf8");
    fs.renameSync(temporaryFile, APPLICATIONS_FILE);
}

function validatePartnerApplication(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        return { error: "Application details are invalid." };
    }

    const application = {
        restaurantName: typeof payload.restaurantName === "string" ? payload.restaurantName.trim() : "",
        ownerName: typeof payload.ownerName === "string" ? payload.ownerName.trim() : "",
        phone: typeof payload.phone === "string" ? payload.phone.trim() : "",
        email: typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "",
        city: typeof payload.city === "string" ? payload.city.trim() : "",
        area: typeof payload.area === "string" ? payload.area.trim() : "",
        cuisines: typeof payload.cuisines === "string" ? payload.cuisines.trim() : "",
        openingHours: typeof payload.openingHours === "string" ? payload.openingHours.trim() : ""
    };

    if (application.restaurantName.length < 2 || application.restaurantName.length > 100) {
        return { error: "Restaurant name must be between 2 and 100 characters." };
    }
    if (application.ownerName.length < 2 || application.ownerName.length > 80) {
        return { error: "Contact name must be between 2 and 80 characters." };
    }
    if (!/^[6-9]\d{9}$/.test(application.phone)) return { error: "Enter a valid 10-digit Indian mobile number." };
    if (application.email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(application.email)) {
        return { error: "Enter a valid business email address." };
    }
    if (!CITIES.includes(application.city)) return { error: "Choose one of the supported launch cities." };
    if (application.area.length < 2 || application.area.length > 100) return { error: "Enter a valid area or sector." };
    if (application.cuisines.length < 2 || application.cuisines.length > 160) return { error: "Enter your restaurant's food categories." };
    if (application.openingHours.length < 3 || application.openingHours.length > 80) {
        return { error: "Enter your restaurant's opening hours." };
    }

    application.id = `PA-${randomBytes(6).toString("hex").toUpperCase()}`;
    application.status = "Pending";
    application.createdAt = new Date().toISOString();
    return { application };
}

function getPublicOrder(order) {
    const document = typeof order.toObject === "function" ? order.toObject() : order;
    return {
        id: document.orderId,
        restaurantName: document.restaurantName,
        items: document.items,
        subtotal: document.subtotal,
        deliveryFee: document.deliveryFee,
        platformFee: document.platformFee,
        total: document.totalAmount,
        couponCode: document.couponCode || "",
        discount: document.discount || 0,
        rating: document.rating || 0,
        review: document.review || "",
        status: document.status === "Out for delivery" ? "Out for Delivery" : document.status,
        createdAt: document.timestamp
    };
}

function getCustomerOrder(order) {
    const document = typeof order.toObject === "function" ? order.toObject() : order;
    return {
        ...getPublicOrder(document),
        phone: document.phone,
        restaurantId: document.restaurantId
    };
}

function getAdminOrder(order) {
    const document = typeof order.toObject === "function" ? order.toObject() : order;
    return {
        id: document.orderId,
        customerName: document.customerName,
        phone: document.phone,
        address: document.address,
        restaurantId: document.restaurantId,
        restaurantName: document.restaurantName,
        items: document.items,
        subtotal: document.subtotal,
        deliveryFee: document.deliveryFee,
        platformFee: document.platformFee,
        total: document.totalAmount,
        paymentMethod: document.paymentMethod,
        status: document.status === "Out for delivery" ? "Out for Delivery" : document.status,
        createdAt: document.timestamp,
        updatedAt: document.updatedAt
    };
}

function saveUserSession(request, user) {
    return new Promise((resolve, reject) => {
        request.session.regenerate((regenerateError) => {
            if (regenerateError) {
                reject(regenerateError);
                return;
            }
            request.session.userId = user.id;
            request.session.userName = user.name || user.phone || "";
            request.session.save((saveError) => {
                if (saveError) reject(saveError);
                else resolve();
            });
        });
    });
}

function destroyUserSession(request) {
    return new Promise((resolve, reject) => {
        request.session.destroy((error) => {
            if (error) reject(error);
            else resolve();
        });
    });
}

function secretMatches(provided, expected) {
    const providedHash = createHash("sha256").update(String(provided)).digest();
    const expectedHash = createHash("sha256").update(String(expected)).digest();
    return timingSafeEqual(providedHash, expectedHash);
}

function getCookie(request, name) {
    const cookies = (request.headers.cookie || "").split(";");
    const prefix = `${name}=`;
    const entry = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(prefix));
    return entry ? entry.slice(prefix.length) : "";
}

function requireAdmin(request, response) {
    const token = getCookie(request, SESSION_COOKIE);
    const expiresAt = sessions.get(token);
    if (!token || !expiresAt || expiresAt <= Date.now()) {
        if (token) sessions.delete(token);
        sendError(response, 401, "Please sign in as an admin.");
        return false;
    }
    sessions.set(token, Date.now() + SESSION_TTL_MS);
    return true;
}

async function validateOrder(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        return { error: "Order details are invalid." };
    }

    const customerName = typeof payload.customerName === "string" ? payload.customerName.trim() : "";
    const phone = typeof payload.phone === "string" ? payload.phone.trim() : "";
    const address = typeof payload.address === "string" ? payload.address.trim() : "";
    const couponCode = typeof payload.couponCode === "string" ? payload.couponCode.trim().toUpperCase() : "";
    const restaurant = typeof payload.restaurantId === "string"
        ? await Restaurant.findOne({ id: payload.restaurantId, status: "approved" }).lean()
        : null;

    if (customerName.length < 2 || customerName.length > 80) return { error: "Enter a name between 2 and 80 characters." };
    if (!/^[6-9]\d{9}$/.test(phone)) return { error: "Enter a valid 10-digit Indian mobile number." };
    if (address.length < 8 || address.length > 300) return { error: "Enter a delivery address between 8 and 300 characters." };
    if (!restaurant) return { error: "The selected restaurant could not be found." };
    if (!Array.isArray(restaurant.items) || restaurant.items.length === 0) {
        return { error: "This restaurant does not have an available menu yet." };
    }
    if (payload.paymentMethod !== "cash_on_delivery") return { error: "Cash on delivery is the only payment method currently available." };
    if (!Array.isArray(payload.items) || payload.items.length < 1 || payload.items.length > 30) {
        return { error: "Add between 1 and 30 menu items to your order." };
    }

    const quantities = new Map();
    for (const entry of payload.items) {
        if (!entry || typeof entry.itemId !== "string" || !Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 20) {
            return { error: "One or more cart items are invalid." };
        }
        quantities.set(entry.itemId, (quantities.get(entry.itemId) || 0) + entry.quantity);
    }

    if ([...quantities.values()].some((quantity) => quantity > 20)) return { error: "You can order up to 20 of each item." };
    const items = [];
    for (const [itemId, quantity] of quantities) {
        const menuItem = restaurant.items.find((item) => item.id === itemId);
        if (!menuItem) return { error: "A cart item does not belong to the selected restaurant." };
        items.push({
            itemId: menuItem.id,
            name: menuItem.name,
            unitPrice: menuItem.price,
            quantity,
            lineTotal: menuItem.price * quantity
        });
    }

    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    if (couponCode && !["SHAUNDIK50", "FREEDEL"].includes(couponCode)) {
        return { error: "That coupon code is not valid." };
    }
    if (couponCode === "SHAUNDIK50" && subtotal < 199) {
        return { error: "SHAUNDIK50 requires an order subtotal of at least ₹199." };
    }
    const deliveryFee = couponCode === "FREEDEL" ? 0 : restaurant.deliveryFee;
    const discount = couponCode === "SHAUNDIK50" ? 50 : 0;
    return {
        order: {
            id: `CH-${randomBytes(8).toString("hex").toUpperCase()}`,
            customerName,
            phone,
            address,
            restaurantId: restaurant.id,
            restaurantName: restaurant.name,
            items,
            subtotal,
            deliveryFee,
            platformFee: PLATFORM_FEE,
            couponCode,
            discount,
            total: subtotal + deliveryFee + PLATFORM_FEE - discount,
            paymentMethod: "cash_on_delivery",
            status: "Preparing",
            createdAt: new Date().toISOString()
        }
    };
}

function serveStatic(request, response, pathname) {
    const pages = {
        "/": "index.html",
        "/index.html": "index.html",
        "/home.html": "home.html",
        "/profile.html": "profile.html",
        "/admin.html": "admin.html",
        "/login.html": "login.html",
        "/signup.html": "signup.html",
        "/track-order.html": "track-order.html",
        "/partner.html": "partner.html",
        "/partner.css": "partner.css",
        "/partner.js": "partner.js",
        "/admin.css": "admin.css",
        "/styles.css": "styles.css",
        "/store.js": "store.js",
        "/account-nav.js": "account-nav.js",
        "/profile.js": "profile.js",
        "/admin.js": "admin.js",
        "/auth.js": "auth.js",
        "/track-order.js": "track-order.js",
        "/manifest.json": "manifest.json",
        "/service-worker.js": "service-worker.js",
        "/icons/shaundik.svg": "icons/shaundik.svg"
    };
    const fileName = pages[pathname];
    if (!fileName) return false;

    const filePath = path.join(ROOT, fileName);
    const contentTypes = {
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".json": "application/manifest+json; charset=utf-8",
        ".svg": "image/svg+xml"
    };
    response.writeHead(200, {
        "Content-Type": contentTypes[path.extname(filePath)],
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin"
    });
    if (request.method === "HEAD") {
        response.end();
    } else {
        fs.createReadStream(filePath).pipe(response);
    }
    return true;
}

async function handleRequest(request, response) {
    let pathname;
    let requestUrl;
    try {
        requestUrl = new URL(request.url, `http://${request.headers.host || "localhost"}`);
        pathname = requestUrl.pathname;
    } catch {
        sendError(response, 400, "Invalid request URL.");
        return;
    }

    if ((request.method === "GET" || request.method === "HEAD") &&
        pathname === "/" && !request.user) {
        response.writeHead(302, {
            Location: "/login.html",
            "Cache-Control": "no-store"
        });
        response.end();
        return;
    }

    if ((request.method === "GET" || request.method === "HEAD") && serveStatic(request, response, pathname)) return;

    if (request.method === "GET" && pathname === "/api/restaurants") {
        const city = requestUrl.searchParams.get("city");
        if (city !== null && !CITIES.includes(city)) {
            sendError(response, 400, "Choose a supported delivery city.");
            return;
        }
        const filter = { status: "approved", "items.0": { $exists: true } };
        if (city !== null) filter.city = city;
        const search = (requestUrl.searchParams.get("search") || "").trim();
        if (search.length > 100) {
            sendError(response, 400, "Search text must be 100 characters or fewer.");
            return;
        }
        if (search) {
            const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.$or = [
                { name: { $regex: escapedSearch, $options: "i" } },
                { cuisines: { $regex: escapedSearch, $options: "i" } }
            ];
        }
        const cuisine = (requestUrl.searchParams.get("cuisine") || "").trim();
        if (cuisine.length > 80) {
            sendError(response, 400, "Cuisine must be 80 characters or fewer.");
            return;
        }
        if (cuisine) {
            const escapedCuisine = cuisine.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.cuisines = { $regex: `^${escapedCuisine}$`, $options: "i" };
        }
        const visibleRestaurants = await Restaurant.find(filter)
            .select("id name city area cuisines rating deliveryMinutes deliveryFee priceForTwo offer image items")
            .sort({ name: 1 })
            .lean();
        sendJson(response, 200, visibleRestaurants);
        return;
    }

    if (request.method === "POST" && pathname === "/api/auth/send-otp") {
        const payload = await readJsonBody(request);
        const phone = payload && typeof payload.phone === "string" ? payload.phone.trim() : "";
        if (!/^[6-9]\d{9}$/.test(phone)) {
            sendError(response, 400, "Enter a valid 10-digit Indian mobile number.");
            return;
        }

        const address = request.socket.remoteAddress || "unknown";
        const key = `${address}:${phone}`;
        const attempts = otpAttempts.get(key) || { count: 0, resetAt: Date.now() + 10 * 60 * 1000 };
        if (attempts.resetAt <= Date.now()) {
            attempts.count = 0;
            attempts.resetAt = Date.now() + 10 * 60 * 1000;
        }
        if (attempts.count >= 3) {
            otpAttempts.set(key, attempts);
            sendError(response, 429, "Too many OTP requests. Try again in 10 minutes.");
            return;
        }

        const otp = String(randomInt(100000, 1000000));
        const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
        await User.findOneAndUpdate(
            { phone },
            { $set: { phone, otp, otpExpiresAt } },
            { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
        );
        attempts.count += 1;
        otpAttempts.set(key, attempts);
        otpVerifyAttempts.delete(key);
        sendJson(response, 200, { ok: true, demoOtp: otp });
        return;
    }

    if (request.method === "POST" && pathname === "/api/auth/verify-otp") {
        const payload = await readJsonBody(request);
        const phone = payload && typeof payload.phone === "string" ? payload.phone.trim() : "";
        const otp = payload && typeof payload.otp === "string" ? payload.otp.trim() : "";
        if (!/^[6-9]\d{9}$/.test(phone) || !/^\d{6}$/.test(otp)) {
            sendError(response, 400, "Enter a valid phone number and 6-digit OTP.");
            return;
        }

        const address = request.socket.remoteAddress || "unknown";
        const attemptKey = `${address}:${phone}`;
        const attempts = otpVerifyAttempts.get(attemptKey) || { count: 0, resetAt: Date.now() + 10 * 60 * 1000 };
        if (attempts.resetAt <= Date.now()) {
            attempts.count = 0;
            attempts.resetAt = Date.now() + 10 * 60 * 1000;
        }
        if (attempts.count >= 10) {
            otpVerifyAttempts.set(attemptKey, attempts);
            sendError(response, 429, "Too many OTP attempts. Request a new OTP later.");
            return;
        }

        const user = await User.findOne({ phone }).select("+otp +otpExpiresAt");
        if (!user || user.otp !== otp || !user.otpExpiresAt || user.otpExpiresAt.getTime() <= Date.now()) {
            attempts.count += 1;
            otpVerifyAttempts.set(attemptKey, attempts);
            sendError(response, 401, "The OTP is invalid or has expired. Request a new one.");
            return;
        }
        user.otp = undefined;
        user.otpExpiresAt = undefined;
        user.isVerified = true;
        if (!user.name) user.name = phone;
        await user.save();
        otpAttempts.delete(attemptKey);
        otpVerifyAttempts.delete(attemptKey);
        await saveUserSession(request, user);
        sendJson(response, 200, {
            ok: true,
            user: { id: user.id, name: user.name, email: user.email || "", phone: user.phone }
        });
        return;
    }

    if (request.method === "POST" && pathname === "/api/auth/signup") {
        const payload = await readJsonBody(request);
        if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
            sendError(response, 400, "Sign-up details are invalid.");
            return;
        }

        const name = typeof payload.name === "string" ? payload.name.trim() : "";
        const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
        const password = typeof payload.password === "string" ? payload.password : "";
        if (name.length < 2 || name.length > 100) {
            sendError(response, 400, "Name must be between 2 and 100 characters.");
            return;
        }
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            sendError(response, 400, "Enter a valid email address.");
            return;
        }
        if (password.length < 8 || password.length > 128) {
            sendError(response, 400, "Password must be between 8 and 128 characters.");
            return;
        }

        let user;
        try {
            user = await User.create({ name, email, password });
        } catch (error) {
            if (error.code === 11000) {
                sendError(response, 409, "An account with this email already exists.");
                return;
            }
            throw error;
        }
        await saveUserSession(request, user);
        sendJson(response, 201, { user: { id: user.id, name: user.name, email: user.email } });
        return;
    }

    if (request.method === "POST" && pathname === "/api/auth/login") {
        const address = request.socket.remoteAddress || "unknown";
        const attempts = userLoginAttempts.get(address) || { count: 0, resetAt: Date.now() + 15 * 60 * 1000 };
        if (attempts.resetAt <= Date.now()) {
            attempts.count = 0;
            attempts.resetAt = Date.now() + 15 * 60 * 1000;
        }
        if (attempts.count >= 8) {
            userLoginAttempts.set(address, attempts);
            sendError(response, 429, "Too many sign-in attempts. Try again in 15 minutes.");
            return;
        }

        const payload = await readJsonBody(request);
        if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
            sendError(response, 400, "Sign-in details are invalid.");
            return;
        }
        const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
        const password = typeof payload.password === "string" ? payload.password : "";
        const user = email ? await User.findOne({ email }).select("+password") : null;
        const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;
        if (!passwordMatches) {
            attempts.count += 1;
            userLoginAttempts.set(address, attempts);
            sendError(response, 401, "Email or password is incorrect.");
            return;
        }

        userLoginAttempts.delete(address);
        await saveUserSession(request, user);
        sendJson(response, 200, { user: { id: user.id, name: user.name, email: user.email } });
        return;
    }

    if (request.method === "GET" && pathname === "/api/auth/me") {
        sendJson(response, 200, { user: request.user });
        return;
    }

    if (request.method === "GET" && pathname === "/api/favorites") {
        if (!request.session.userId) {
            sendError(response, 401, "Please log in to view your favorites.");
            return;
        }
        const user = await User.findById(request.session.userId).select("favorites").lean();
        if (!user) {
            sendError(response, 401, "Please log in to view your favorites.");
            return;
        }
        sendJson(response, 200, { favorites: user.favorites || [] });
        return;
    }

    if (request.method === "POST" && pathname === "/api/favorites/toggle") {
        if (!request.session.userId) {
            sendError(response, 401, "Please log in to save favorites.");
            return;
        }
        const payload = await readJsonBody(request);
        const restaurantId = payload && typeof payload.restaurantId === "string" ? payload.restaurantId.trim() : "";
        if (!restaurantId || restaurantId.length > 100) {
            sendError(response, 400, "Choose a valid restaurant.");
            return;
        }
        const restaurant = await Restaurant.findOne({ id: restaurantId, status: "approved" }).select("_id").lean();
        if (!restaurant) {
            sendError(response, 404, "Restaurant not found.");
            return;
        }
        const user = await User.findById(request.session.userId).select("favorites");
        if (!user) {
            sendError(response, 401, "Please log in to save favorites.");
            return;
        }
        const isFavorite = user.favorites.includes(restaurantId);
        if (isFavorite) user.favorites.pull(restaurantId);
        else user.favorites.addToSet(restaurantId);
        await user.save();
        sendJson(response, 200, { favorite: !isFavorite, favorites: user.favorites });
        return;
    }

    if (request.method === "POST" && pathname === "/api/auth/logout") {
        await destroyUserSession(request);
        const secure = IS_PRODUCTION ? "; Secure" : "";
        const sameSite = IS_PRODUCTION ? "None" : "Lax";
        sendJson(response, 200, { ok: true }, {
            "Set-Cookie": `shaundik.sid=; HttpOnly; SameSite=${sameSite}; Path=/; Max-Age=0${secure}`
        });
        return;
    }

    if (request.method === "POST" && pathname === "/api/partner-applications") {
        const address = request.socket.remoteAddress || "unknown";
        const attempts = applicationAttempts.get(address) || { count: 0, resetAt: Date.now() + 15 * 60 * 1000 };
        if (attempts.resetAt <= Date.now()) {
            attempts.count = 0;
            attempts.resetAt = Date.now() + 15 * 60 * 1000;
        }
        if (attempts.count >= 5) {
            applicationAttempts.set(address, attempts);
            sendError(response, 429, "Too many applications from this connection. Try again later.");
            return;
        }
        const payload = await readJsonBody(request);
        const result = validatePartnerApplication(payload);
        if (result.error) {
            sendError(response, 400, result.error);
            return;
        }
        const applications = readPartnerApplications();
        const duplicate = applications.find((application) =>
            application.status !== "Rejected" &&
            (application.phone === result.application.phone || application.email === result.application.email)
        );
        if (duplicate) {
            sendError(response, 409, "An application with this phone or email is already being reviewed.");
            return;
        }
        applications.push(result.application);
        writePartnerApplications(applications);
        attempts.count += 1;
        applicationAttempts.set(address, attempts);
        sendJson(response, 201, { id: result.application.id, status: result.application.status });
        return;
    }

    if (request.method === "POST" && pathname === "/api/orders") {
        return requireLogin(request, response, async () => {
            const payload = await readJsonBody(request);
            const result = await validateOrder(payload);
            if (result.error) {
                sendError(response, 400, result.error);
                return;
            }
            const order = await Order.create({
                orderId: result.order.id,
                items: result.order.items,
                totalAmount: result.order.total,
                status: result.order.status,
                customerName: result.order.customerName,
                phone: result.order.phone,
                address: result.order.address,
                timestamp: result.order.createdAt,
                restaurantId: result.order.restaurantId,
                restaurantName: result.order.restaurantName,
                subtotal: result.order.subtotal,
                deliveryFee: result.order.deliveryFee,
                platformFee: result.order.platformFee,
                paymentMethod: result.order.paymentMethod,
                couponCode: result.order.couponCode,
                discount: result.order.discount,
                customerUserId: request.session.userId
            });
            sendJson(response, 201, getPublicOrder(order));
        });
    }

    if (request.method === "GET" && pathname === "/api/orders/mine") {
        if (!request.session.userId) {
            sendError(response, 401, "Please sign in to view your orders.");
            return;
        }
        const orders = await Order.find({ customerUserId: request.session.userId })
            .select("orderId items totalAmount status timestamp phone restaurantId restaurantName couponCode discount rating review")
            .sort({ timestamp: -1 })
            .lean();
        sendJson(response, 200, orders.map(getCustomerOrder));
        return;
    }

    const rateMatch = pathname.match(/^\/api\/orders\/(CH-[A-F0-9]{16})\/rate$/i);
    if (request.method === "POST" && rateMatch) {
        if (!request.session.userId) {
            sendError(response, 401, "Please log in to rate an order.");
            return;
        }
        const payload = await readJsonBody(request);
        const rating = payload && Number(payload.rating);
        const review = payload && typeof payload.review === "string" ? payload.review.trim() : "";
        if (!Number.isInteger(rating) || rating < 1 || rating > 5 || review.length > 1000) {
            sendError(response, 400, "Choose a rating from 1 to 5 and keep your review under 1000 characters.");
            return;
        }
        const order = await Order.findOne({
            orderId: rateMatch[1].toUpperCase(),
            customerUserId: request.session.userId
        });
        if (!order) {
            sendError(response, 404, "Order not found in your order history.");
            return;
        }
        if (order.status !== "Delivered") {
            sendError(response, 400, "You can rate an order after it has been delivered.");
            return;
        }
        if (order.rating > 0) {
            sendError(response, 409, "This order has already been rated.");
            return;
        }
        order.rating = rating;
        order.review = review;
        await order.save();
        sendJson(response, 200, { id: order.orderId, rating: order.rating, review: order.review });
        return;
    }

    const publicOrderMatch = pathname.match(/^\/api\/orders\/(CH-[A-F0-9]{16})$/i);
    if (request.method === "GET" && publicOrderMatch) {
        const order = await Order.findOne({ orderId: publicOrderMatch[1].toUpperCase() });
        if (!order) {
            sendError(response, 404, "Order not found. Check the order ID and try again.");
            return;
        }
        sendJson(response, 200, getPublicOrder(order));
        return;
    }

    if (request.method === "POST" && pathname === "/api/admin/login") {
        const address = request.socket.remoteAddress || "unknown";
        const attempts = loginAttempts.get(address) || { count: 0, resetAt: Date.now() + 15 * 60 * 1000 };
        if (attempts.resetAt <= Date.now()) {
            attempts.count = 0;
            attempts.resetAt = Date.now() + 15 * 60 * 1000;
        }
        if (attempts.count >= 8) {
            loginAttempts.set(address, attempts);
            sendError(response, 429, "Too many sign-in attempts. Try again in 15 minutes.");
            return;
        }
        const payload = await readJsonBody(request);
        if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
            sendError(response, 400, "Sign-in details are invalid.");
            return;
        }
        const usernameMatches = secretMatches(payload.username || "", ADMIN_USERNAME);
        const passwordMatches = secretMatches(payload.password || "", ADMIN_PASSWORD);
        if (!usernameMatches || !passwordMatches) {
            attempts.count += 1;
            loginAttempts.set(address, attempts);
            sendError(response, 401, "Username or password is incorrect.");
            return;
        }
        loginAttempts.delete(address);
        const token = randomBytes(32).toString("hex");
        sessions.set(token, Date.now() + SESSION_TTL_MS);
        const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
        sendJson(response, 200, { ok: true }, {
            "Set-Cookie": `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${secure}`
        });
        return;
    }

    if (pathname.startsWith("/api/admin/") && !requireAdmin(request, response)) return;

    if (request.method === "POST" && pathname === "/api/admin/logout") {
        const token = getCookie(request, SESSION_COOKIE);
        sessions.delete(token);
        sendJson(response, 200, { ok: true }, {
            "Set-Cookie": `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`
        });
        return;
    }

    if (request.method === "GET" && pathname === "/api/admin/orders") {
        const orders = await Order.find().sort({ timestamp: -1 }).lean();
        sendJson(response, 200, orders.map(getAdminOrder));
        return;
    }

    if (request.method === "GET" && pathname === "/api/admin/partner-applications") {
        sendJson(response, 200, readPartnerApplications().slice().reverse());
        return;
    }

    const applicationStatusMatch = pathname.match(/^\/api\/admin\/partner-applications\/(PA-[A-F0-9]{12})\/status$/i);
    if (request.method === "PATCH" && applicationStatusMatch) {
        const payload = await readJsonBody(request);
        const validStatuses = ["Pending", "Approved for setup", "Rejected"];
        if (!payload || typeof payload !== "object" || Array.isArray(payload) || !validStatuses.includes(payload.status)) {
            sendError(response, 400, "Choose a valid application status.");
            return;
        }
        const applications = readPartnerApplications();
        const application = applications.find((item) => item.id.toUpperCase() === applicationStatusMatch[1].toUpperCase());
        if (!application) {
            sendError(response, 404, "Partner application not found.");
            return;
        }
        application.status = payload.status;
        application.reviewedAt = new Date().toISOString();
        writePartnerApplications(applications);
        sendJson(response, 200, { id: application.id, status: application.status });
        return;
    }

    const statusMatch = pathname.match(/^\/api\/admin\/orders\/(CH-[A-F0-9]{16})\/status$/i);
    if (request.method === "PATCH" && statusMatch) {
        const payload = await readJsonBody(request);
        if (!payload || typeof payload !== "object" || Array.isArray(payload) || !ORDER_STATUSES.includes(payload.status)) {
            sendError(response, 400, "Choose a valid order status.");
            return;
        }
        const order = await Order.findOneAndUpdate(
            { orderId: statusMatch[1].toUpperCase() },
            { status: payload.status },
            { new: true, runValidators: true }
        );
        if (!order) {
            sendError(response, 404, "Order not found.");
            return;
        }
        sendJson(response, 200, getPublicOrder(order));
        return;
    }

    sendError(response, 404, "Not found.");
}

const server = http.createServer((request, response) => {
    applyCors(request, response);
    if (request.method === "OPTIONS") {
        response.writeHead(204, { "Cache-Control": "no-store" });
        response.end();
        return;
    }

    userSessionMiddleware(request, response, (sessionError) => {
        if (sessionError) {
            console.error("Could not load the user session:", sessionError);
            if (!response.headersSent) sendError(response, 500, "Could not load the user session.");
            return;
        }
        loadCurrentUser(request, response, (userError) => {
            if (userError) {
                console.error("Could not load the current user:", userError);
                if (!response.headersSent) sendError(response, 500, "Could not load the current user.");
                return;
            }
            handleRequest(request, response).catch((error) => {
                if (response.headersSent || response.destroyed) return;
                const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
                if (statusCode === 500) console.error("Request failed:", error);
                sendError(response, statusCode, statusCode === 500 ? "The server could not complete this request." : error.message);
            });
        });
    });
});

connectDatabase()
    .then(() => {
        server.listen(PORT, HOST, () => {
            console.log(`SHAUNDIK preview is running at http://${HOST}:${PORT}`);
            console.log(`Admin username: ${ADMIN_USERNAME}`);
        });
    })
    .catch((error) => {
        console.error("Could not start the server because MongoDB connection failed:", error.message);
        process.exitCode = 1;
    });
