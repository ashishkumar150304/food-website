"use strict";

const CART_STORAGE_KEY = "shaundikMarketplaceCart";
const CITY_STORAGE_KEY = "shaundikDeliveryCity";
const THEME_STORAGE_KEY = "shaundikTheme";
const SUPPORTED_CITIES = ["Noida", "Greater Noida", "Delhi", "Gurugram"];
const DELIVERY_STATUSES = ["Order received", "Preparing", "Out for Delivery", "Delivered"];
const CATEGORY_ICONS = {
    "North Indian": "🍛", Biryani: "🍚", Italian: "🍝", Pizza: "🍕", Pasta: "🍝",
    Burgers: "🍔", American: "🍟", "Fast Food": "🌭", Healthy: "🥗", Salads: "🥗",
    Asian: "🍜", Japanese: "🍱", Sushi: "🍣", Desserts: "🍰", Bakery: "🥐",
    Beverages: "🥤"
};

const state = {
    restaurants: [],
    city: SUPPORTED_CITIES.includes(localStorage.getItem(CITY_STORAGE_KEY))
        ? localStorage.getItem(CITY_STORAGE_KEY)
        : "Greater Noida",
    selectedCategory: "All",
    search: "",
    sort: "recommended",
    currentRestaurant: null,
    favoriteIds: new Set(),
    couponCode: "",
    cart: { restaurantId: null, items: [] }
};

const restaurantGrid = document.getElementById("restaurantGrid");
const categoryList = document.getElementById("categoryList");
const foodGrid = document.getElementById("foodGrid");
const menuDialog = document.getElementById("menuDialog");
const cartDialog = document.getElementById("cartDialog");
const trackingDialog = document.getElementById("trackingDialog");
const checkoutMessage = document.getElementById("checkoutMessage");
let toastTimeout;
let trackedOrderId = "";
let trackingRefreshTimer;

function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    const darkMode = theme === "dark";
    const themeToggle = document.getElementById("themeToggle");
    themeToggle.setAttribute("aria-pressed", String(darkMode));
    themeToggle.setAttribute("aria-label", `Switch to ${darkMode ? "light" : "dark"} mode`);
    themeToggle.querySelector("[aria-hidden='true']").textContent = darkMode ? "☀" : "☾";
    themeToggle.querySelector(".theme-label").textContent = darkMode ? "Light" : "Dark";
}

setTheme(localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light");
document.getElementById("themeToggle").addEventListener("click", () => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

function money(amount) {
    return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 2800);
}

async function requestJson(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        credentials: "include",
        headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
    const result = await response.json();
    if (!response.ok) {
        const error = new Error(result.error || "The request could not be completed.");
        error.status = response.status;
        throw error;
    }
    return result;
}

function getRestaurant(restaurantId) {
    return state.restaurants.find((restaurant) => restaurant.id === restaurantId);
}

function getCartLines() {
    const restaurant = getRestaurant(state.cart.restaurantId);
    if (!restaurant) return [];
    return state.cart.items.map((cartItem) => {
        const item = restaurant.items.find((menuItem) => menuItem.id === cartItem.itemId);
        return item ? { ...item, quantity: cartItem.quantity } : null;
    }).filter(Boolean);
}

function cartSubtotal() {
    return getCartLines().reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function cartTotal() {
    const restaurant = getRestaurant(state.cart.restaurantId);
    if (!restaurant || state.cart.items.length === 0) return 0;
    const deliveryFee = state.couponCode === "FREEDEL" ? 0 : restaurant.deliveryFee;
    const discount = state.couponCode === "SHAUNDIK50" && cartSubtotal() >= 199 ? 50 : 0;
    return cartSubtotal() + deliveryFee + 5 - discount;
}

function saveCart() {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch (error) {
        showToast(`Cart could not be saved in this browser: ${error.message}`);
    }
}

function loadCart() {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return;
    try {
        const cart = JSON.parse(saved);
        const restaurant = cart && getRestaurant(cart.restaurantId);
        const validItems = cart && Array.isArray(cart.items) && cart.items.every((item) =>
            item && typeof item.itemId === "string" && Number.isInteger(item.quantity) &&
            item.quantity > 0 && restaurant && restaurant.items.some((menuItem) => menuItem.id === item.itemId)
        );
        if (!restaurant || !validItems) throw new Error("Saved cart data is invalid.");
        state.cart = cart;
    } catch (error) {
        localStorage.removeItem(CART_STORAGE_KEY);
        showToast(`${error.message} Your old cart was cleared.`);
    }
}

function getVisibleRestaurants() {
    const query = state.search.trim().toLowerCase();
    const matches = state.restaurants.filter((restaurant) => {
        const matchesCategory = state.selectedCategory === "All" ||
            restaurant.cuisines.some((cuisine) => cuisine.toLowerCase() === state.selectedCategory.toLowerCase());
        const searchable = [
            restaurant.name,
            ...restaurant.cuisines,
            ...restaurant.items.map((item) => `${item.name} ${item.description}`)
        ].join(" ").toLowerCase();
        return matchesCategory && (!query || searchable.includes(query));
    });
    if (state.sort === "rating") return matches.sort((a, b) => b.rating - a.rating);
    if (state.sort === "delivery") return matches.sort((a, b) => a.deliveryMinutes - b.deliveryMinutes);
    return matches;
}

function renderCategories() {
    const available = [...new Set(state.restaurants.flatMap((restaurant) => restaurant.cuisines))];
    const categories = [{ name: "All", icon: "✨" }, ...available.map((name) => ({
        name,
        icon: CATEGORY_ICONS[name] || "🍽️"
    }))];
    categoryList.innerHTML = categories.map((category) => `
        <button class="category-chip ${category.name === state.selectedCategory ? "active" : ""}"
            type="button" data-category="${escapeHtml(category.name)}">
            <span aria-hidden="true">${category.icon}</span>${escapeHtml(category.name)}
        </button>
    `).join("");
}

function renderRestaurants() {
    const visibleRestaurants = getVisibleRestaurants();
    renderFoodCards(visibleRestaurants);
    document.getElementById("resultCount").textContent =
        `${visibleRestaurants.length} restaurant${visibleRestaurants.length === 1 ? "" : "s"} found`;
    if (visibleRestaurants.length === 0) {
        restaurantGrid.innerHTML = '<div class="empty-state">No restaurants found. Try a different search or cuisine.</div>';
        return;
    }
    restaurantGrid.innerHTML = visibleRestaurants.map((restaurant) => `
        <article class="restaurant-card" role="button" data-restaurant-id="${escapeHtml(restaurant.id)}" tabindex="0"
            aria-label="View menu from ${escapeHtml(restaurant.name)}">
            <div class="restaurant-image">
                <img src="${escapeHtml(restaurant.image)}" alt="${escapeHtml(restaurant.name)} food" loading="lazy">
                <span class="offer-ribbon">${escapeHtml(restaurant.offer)}</span>
                <button class="favorite-toggle ${state.favoriteIds.has(restaurant.id) ? "favorited" : ""}"
                    type="button" data-favorite="${escapeHtml(restaurant.id)}"
                    aria-label="${state.favoriteIds.has(restaurant.id) ? "Remove from" : "Add to"} favorites"
                    aria-pressed="${state.favoriteIds.has(restaurant.id)}">♥</button>
            </div>
            <div class="restaurant-info">
                <div class="restaurant-title-row">
                    <h3>${escapeHtml(restaurant.name)}</h3>
                    <span class="rating-pill">★ ${Number(restaurant.rating).toFixed(1)}</span>
                </div>
                <p class="restaurant-cuisines">${restaurant.cuisines.map(escapeHtml).join(" · ")}</p>
                <p class="restaurant-cuisines">${escapeHtml(restaurant.area)}, ${escapeHtml(restaurant.city)}</p>
                <div class="restaurant-meta">
                    <span>◷ ${restaurant.deliveryMinutes} min</span>
                    <span>${money(restaurant.deliveryFee)} delivery</span>
                    <span>₹${restaurant.priceForTwo} for two</span>
                </div>
            </div>
        </article>
    `).join("");
}

async function loadFavorites() {
    try {
        const result = await requestJson("/api/favorites");
        state.favoriteIds = new Set(Array.isArray(result.favorites) ? result.favorites : []);
    } catch (error) {
        if (error.status !== 401) {
            console.error("Could not load favorites:", error);
            return;
        }
        state.favoriteIds = new Set();
    }
}

async function toggleFavorite(restaurantId, button) {
    try {
        const result = await requestJson("/api/favorites/toggle", {
            method: "POST",
            body: JSON.stringify({ restaurantId })
        });
        state.favoriteIds = new Set(result.favorites);
        renderRestaurants();
        showToast(result.favorite ? "Added to your favorites." : "Removed from your favorites.");
    } catch (error) {
        if (error.status === 401) {
            window.location.href = "/login.html";
            return;
        }
        button.disabled = false;
        showToast(error.message);
    }
}

function appliedCouponAmounts() {
    const restaurant = getRestaurant(state.cart.restaurantId);
    if (!restaurant) return { deliveryFee: 0, discount: 0 };
    return {
        deliveryFee: state.couponCode === "FREEDEL" ? 0 : restaurant.deliveryFee,
        discount: state.couponCode === "SHAUNDIK50" && cartSubtotal() >= 199 ? 50 : 0
    };
}

function renderFoodCards(restaurants) {
    const query = state.search.trim().toLowerCase();
    const foods = restaurants.flatMap((restaurant) => restaurant.items
        .filter((item) => !query || `${item.name} ${item.description} ${restaurant.name}`.toLowerCase().includes(query))
        .map((item) => ({ item, restaurant })));
    document.getElementById("foodResultCount").textContent =
        `${foods.length} dish${foods.length === 1 ? "" : "es"} available`;
    if (foods.length === 0) {
        foodGrid.innerHTML = '<div class="empty-state">No dishes found. Try another search or cuisine.</div>';
        return;
    }

    const foodImages = [
        "photo-1550547660-d9450f859349",
        "photo-1585937421612-70a008356fbe",
        "photo-1579751626657-72bc17010498",
        "photo-1512621776951-a57141f2eefd",
        "photo-1579871494447-9811cf80d66c",
        "photo-1551024506-0bccd828d307"
    ];
    foodGrid.innerHTML = foods.map(({ item, restaurant }, index) => {
        const imageId = foodImages[index % foodImages.length];
        return `
            <article class="food-card">
                <div class="food-card-image">
                    <img src="https://images.unsplash.com/${imageId}?auto=format&amp;fit=crop&amp;w=700&amp;q=80"
                        alt="${escapeHtml(item.name)}" loading="lazy">
                </div>
                <div class="food-card-info">
                    <h3>${escapeHtml(item.name)}</h3>
                    <p>${escapeHtml(item.description)}</p>
                    <div class="food-card-meta">
                        <span class="food-card-price">${money(item.price)}</span>
                        <button class="add-item-button" type="button"
                            data-food-restaurant="${escapeHtml(restaurant.id)}"
                            data-food-item="${escapeHtml(item.id)}">Add</button>
                    </div>
                    <small class="food-restaurant">${escapeHtml(restaurant.name)}</small>
                </div>
            </article>
        `;
    }).join("");
}

function renderMenu(restaurant) {
    document.getElementById("menuRestaurantInfo").innerHTML = `
        <p class="eyebrow">${restaurant.cuisines.map(escapeHtml).join(" · ")}</p>
        <h2 class="menu-restaurant-title">${escapeHtml(restaurant.name)}</h2>
        <p class="menu-restaurant-meta">★ ${Number(restaurant.rating).toFixed(1)} · ${restaurant.deliveryMinutes} min · ${money(restaurant.deliveryFee)} delivery</p>
    `;
    document.getElementById("menuItems").innerHTML = restaurant.items.map((item) => `
        <article class="menu-item">
            <div>
                <h3>${item.veg ? "🟢 " : "🔴 "}${escapeHtml(item.name)}</h3>
                <p>${escapeHtml(item.description)}</p>
                <div class="menu-item-price">${money(item.price)}</div>
            </div>
            <button class="add-item-button" type="button" data-add-item="${escapeHtml(item.id)}">ADD</button>
        </article>
    `).join("");
    const cartBelongsToRestaurant = state.cart.restaurantId === restaurant.id;
    document.getElementById("menuCartButton").textContent = cartBelongsToRestaurant && state.cart.items.length
        ? `View cart · ${state.cart.items.reduce((sum, item) => sum + item.quantity, 0)} items`
        : "View cart";
}

function renderCart() {
    const lines = getCartLines();
    const restaurant = getRestaurant(state.cart.restaurantId);
    if (state.couponCode === "SHAUNDIK50" && cartSubtotal() < 199) {
        state.couponCode = "";
        document.getElementById("couponCode").value = "";
        document.getElementById("couponMessage").textContent = "SHAUNDIK50 was removed because the subtotal is below ₹199.";
    }
    const totalQuantity = lines.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById("cartCount").textContent = totalQuantity;
    document.getElementById("mobileCartCount").textContent = totalQuantity;
    document.getElementById("cartRestaurantName").textContent = restaurant ? restaurant.name : "";
    document.getElementById("checkoutTotal").textContent = money(cartTotal());

    if (lines.length === 0) {
        state.couponCode = "";
        document.getElementById("couponCode").value = "";
        document.getElementById("couponMessage").textContent = "";
        document.getElementById("cartLines").innerHTML = '<div class="cart-empty">Your cart is empty. Choose a restaurant to get started.</div>';
        document.getElementById("billSummary").innerHTML = "";
        document.querySelector("#checkoutForm button[type='submit']").disabled = true;
        return;
    }

    document.querySelector("#checkoutForm button[type='submit']").disabled = false;
    document.getElementById("cartLines").innerHTML = lines.map((item) => `
        <div class="cart-line">
            <span>${escapeHtml(item.name)}</span>
            <span class="quantity-picker">
                <button type="button" data-cart-change="${escapeHtml(item.id)}" data-delta="-1" aria-label="Remove one ${escapeHtml(item.name)}">−</button>
                ${item.quantity}
                <button type="button" data-cart-change="${escapeHtml(item.id)}" data-delta="1" aria-label="Add one ${escapeHtml(item.name)}">+</button>
            </span>
            <strong class="cart-line-price">${money(item.price * item.quantity)}</strong>
        </div>
    `).join("");
    const couponAmounts = appliedCouponAmounts();
    document.getElementById("billSummary").innerHTML = `
        <div class="bill-row"><span>Item total</span><span>${money(cartSubtotal())}</span></div>
        <div class="bill-row"><span>Delivery fee</span><span>${money(couponAmounts.deliveryFee)}</span></div>
        <div class="bill-row"><span>Platform fee</span><span>${money(5)}</span></div>
        ${couponAmounts.discount ? `<div class="bill-row coupon-discount"><span>Coupon discount</span><span>−${money(couponAmounts.discount)}</span></div>` : ""}
        <div class="bill-row bill-total"><span>To pay · Cash on delivery</span><span>${money(cartTotal())}</span></div>
    `;
}

function openRestaurant(restaurantId) {
    const restaurant = getRestaurant(restaurantId);
    if (!restaurant) return;
    state.currentRestaurant = restaurant;
    renderMenu(restaurant);
    menuDialog.showModal();
}

function addToCart(itemId) {
    const restaurant = state.currentRestaurant;
    if (!restaurant) return;
    if (state.cart.restaurantId && state.cart.restaurantId !== restaurant.id) {
        const previousRestaurant = getRestaurant(state.cart.restaurantId);
        const shouldReplace = window.confirm(
            `Your cart has items from ${previousRestaurant ? previousRestaurant.name : "another restaurant"}. Start a new cart with ${restaurant.name}?`
        );
        if (!shouldReplace) return;
        state.cart = { restaurantId: null, items: [] };
        state.couponCode = "";
    }
    state.cart.restaurantId = restaurant.id;
    const existing = state.cart.items.find((item) => item.itemId === itemId);
    if (existing) existing.quantity += 1;
    else state.cart.items.push({ itemId, quantity: 1 });
    saveCart();
    renderCart();
    renderMenu(restaurant);
    showToast("Added to your cart.");
}

function changeCartQuantity(itemId, delta) {
    const item = state.cart.items.find((cartItem) => cartItem.itemId === itemId);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) state.cart.items = state.cart.items.filter((cartItem) => cartItem.itemId !== itemId);
    if (state.cart.items.length === 0) state.cart.restaurantId = null;
    saveCart();
    renderCart();
}

function renderTracking(order) {
    const status = order.status === "Out for delivery" ? "Out for Delivery" : order.status;
    const currentStep = DELIVERY_STATUSES.indexOf(status);
    const cancelled = status === "Cancelled";
    const lines = order.items.map((item) => `
        <div>${escapeHtml(item.name)} × ${item.quantity}<span> · ${money(item.lineTotal)}</span></div>
    `).join("");
    document.getElementById("trackingDetails").innerHTML = `
        <div class="tracking-details">
            <h3>${escapeHtml(order.restaurantName)} · ${escapeHtml(order.id)}</h3>
            <p>Placed ${new Date(order.createdAt).toLocaleString("en-IN")}</p>
            <div class="tracking-order-lines">${lines}</div>
            <div class="tracking-total"><span>${cancelled ? "Order cancelled" : `Status: ${escapeHtml(status)}`}</span><span>${money(order.total)}</span></div>
            ${cancelled ? "" : `<div class="tracking-progress">${DELIVERY_STATUSES.map((status, index) =>
                `<span class="tracking-step ${index <= currentStep ? "done" : ""}">${status}</span>`
            ).join("")}</div>`}
        </div>
    `;
}

function startTrackingRefresh() {
    window.clearInterval(trackingRefreshTimer);
    trackingRefreshTimer = window.setInterval(async () => {
        if (!trackingDialog.open || !trackedOrderId) return;
        try {
            const order = await requestJson(`/api/orders/${encodeURIComponent(trackedOrderId)}`);
            if (order.status === "Delivered" || order.status === "Cancelled") {
                window.clearInterval(trackingRefreshTimer);
            }
            renderTracking(order);
        } catch (error) {
            document.getElementById("trackingDetails").innerHTML =
                `<p class="form-message">${escapeHtml(error.message)}</p>`;
            window.clearInterval(trackingRefreshTimer);
        }
    }, 15000);
}

categoryList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    state.selectedCategory = button.dataset.category;
    renderCategories();
    renderRestaurants();
});

foodGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-food-item]");
    if (!button) return;
    state.currentRestaurant = getRestaurant(button.dataset.foodRestaurant);
    addToCart(button.dataset.foodItem);
});

restaurantGrid.addEventListener("click", (event) => {
    const favoriteButton = event.target.closest("[data-favorite]");
    if (favoriteButton) {
        event.preventDefault();
        event.stopPropagation();
        favoriteButton.disabled = true;
        void toggleFavorite(favoriteButton.dataset.favorite, favoriteButton);
        return;
    }
    const card = event.target.closest("[data-restaurant-id]");
    if (card) openRestaurant(card.dataset.restaurantId);
});

restaurantGrid.addEventListener("keydown", (event) => {
    if (event.target.closest("[data-favorite]")) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    const card = event.target.closest("[data-restaurant-id]");
    if (!card) return;
    event.preventDefault();
    openRestaurant(card.dataset.restaurantId);
});

const restaurantSearch = document.getElementById("restaurantSearch");
const navbarSearch = document.getElementById("navbarSearch");

function updateSearch(query) {
    state.search = query;
    restaurantSearch.value = query;
    navbarSearch.value = query;
    renderRestaurants();
}

restaurantSearch.addEventListener("input", (event) => updateSearch(event.target.value));
navbarSearch.addEventListener("input", (event) => updateSearch(event.target.value));
document.getElementById("findFoodButton").addEventListener("click", () => {
    updateSearch(restaurantSearch.value);
    document.getElementById("restaurants").scrollIntoView({ behavior: "smooth" });
});
restaurantSearch.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        event.preventDefault();
        document.getElementById("restaurants").scrollIntoView({ behavior: "smooth" });
    }
});

document.getElementById("sortRestaurants").addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderRestaurants();
});

const citySelect = document.getElementById("citySelect");
citySelect.value = state.city;
citySelect.addEventListener("change", async () => {
    const nextCity = citySelect.value;
    if (state.cart.items.length > 0) {
        const shouldClearCart = window.confirm("Changing your delivery city will clear the current cart. Continue?");
        if (!shouldClearCart) {
            citySelect.value = state.city;
            return;
        }
        state.cart = { restaurantId: null, items: [] };
        saveCart();
        renderCart();
    }

    state.city = nextCity;
    state.couponCode = "";
    localStorage.setItem(CITY_STORAGE_KEY, nextCity);
    restaurantGrid.innerHTML = '<div class="empty-state">Finding restaurants in your city…</div>';
    try {
        state.restaurants = await requestJson(`/api/restaurants?city=${encodeURIComponent(state.city)}`);
        state.selectedCategory = "All";
        renderCategories();
        renderRestaurants();
    } catch (error) {
        restaurantGrid.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
    }
});

document.getElementById("applyCouponButton").addEventListener("click", () => {
    const couponMessage = document.getElementById("couponMessage");
    const couponCode = document.getElementById("couponCode").value.trim().toUpperCase();
    couponMessage.textContent = "";
    state.couponCode = "";
    if (!couponCode) {
        renderCart();
        couponMessage.textContent = "Enter a coupon code.";
        return;
    }
    if (couponCode === "SHAUNDIK50" && cartSubtotal() < 199) {
        renderCart();
        couponMessage.textContent = "SHAUNDIK50 is valid on orders of ₹199 or more.";
        return;
    }
    if (!["SHAUNDIK50", "FREEDEL"].includes(couponCode)) {
        renderCart();
        couponMessage.textContent = "That coupon code is not valid.";
        return;
    }
    state.couponCode = couponCode;
    renderCart();
    couponMessage.textContent = couponCode === "FREEDEL" ? "Free delivery applied!" : "₹50 discount applied!";
});

document.getElementById("menuItems").addEventListener("click", (event) => {
    const button = event.target.closest("[data-add-item]");
    if (button) addToCart(button.dataset.addItem);
});

document.getElementById("menuCartButton").addEventListener("click", () => {
    menuDialog.close();
    renderCart();
    cartDialog.showModal();
});

document.getElementById("cartLines").addEventListener("click", (event) => {
    const button = event.target.closest("[data-cart-change]");
    if (button) changeCartQuantity(button.dataset.cartChange, Number(button.dataset.delta));
});

document.getElementById("openCartButton").addEventListener("click", () => {
    renderCart();
    cartDialog.showModal();
});

document.getElementById("mobileOpenCartButton").addEventListener("click", () => {
    renderCart();
    cartDialog.showModal();
});

document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => document.getElementById(button.dataset.close).close());
});

document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
    });
});

document.getElementById("checkoutForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    checkoutMessage.textContent = "";
    const checkoutForm = event.currentTarget;
    if (!state.cart.restaurantId || !Array.isArray(state.cart.items) ||
        state.cart.items.length === 0 || getCartLines().length === 0) {
        checkoutMessage.textContent = "Your cart is empty.";
        return;
    }

    const submitButton = checkoutForm.querySelector("button[type='submit']");
    submitButton.disabled = true;
    const values = Object.fromEntries(new FormData(checkoutForm).entries());
    try {
        const order = await requestJson("/api/orders", {
            method: "POST",
            body: JSON.stringify({
                ...values,
                restaurantId: state.cart.restaurantId,
                items: state.cart.items,
                couponCode: state.couponCode,
                paymentMethod: "cash_on_delivery"
            })
        });
        state.cart = { restaurantId: null, items: [] };
        state.couponCode = "";
        saveCart();
        renderCart();
        checkoutForm.reset();
        cartDialog.close();
        trackedOrderId = order.id;
        document.getElementById("trackingOrderId").value = order.id;
        renderTracking(order);
        trackingDialog.showModal();
        startTrackingRefresh();
        showToast(`Order placed. Your order ID is ${order.id}.`);
    } catch (error) {
        if (error.status === 401) {
            window.location.href = "/login.html";
            return;
        }
        checkoutMessage.textContent = error.message;
    } finally {
        submitButton.disabled = state.cart.items.length === 0;
    }
});

document.getElementById("mobileTrackOrderButton").addEventListener("click", () => trackingDialog.showModal());

document.getElementById("trackingForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const orderId = document.getElementById("trackingOrderId").value.trim().toUpperCase();
    const trackingDetails = document.getElementById("trackingDetails");
    trackingDetails.innerHTML = '<p class="notice">Looking up your order…</p>';
    try {
        const order = await requestJson(`/api/orders/${encodeURIComponent(orderId)}`);
        trackedOrderId = order.id;
        renderTracking(order);
        startTrackingRefresh();
    } catch (error) {
        trackingDetails.innerHTML = `<p class="form-message">${escapeHtml(error.message)}</p>`;
    }
});

trackingDialog.addEventListener("close", () => {
    window.clearInterval(trackingRefreshTimer);
});

async function startStore() {
    try {
        state.restaurants = await requestJson(`/api/restaurants?city=${encodeURIComponent(state.city)}`);
        await loadFavorites();
        loadCart();
        renderCategories();
        renderRestaurants();
        renderCart();
    } catch (error) {
        restaurantGrid.innerHTML = `<div class="empty-state">${escapeHtml(error.message)} Make sure the SHAUNDIK server is running.</div>`;
        document.getElementById("resultCount").textContent = "";
    }
}

startStore();

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/service-worker.js").catch((error) => {
        console.error("Could not register the app service worker:", error);
    });
}

let deferredInstallPrompt;
const installAppButton = document.getElementById("installAppButton");
window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installAppButton.hidden = false;
});

installAppButton.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installAppButton.hidden = true;
});

window.addEventListener("appinstalled", () => {
    installAppButton.hidden = true;
});
