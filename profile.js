"use strict";

const profileError = document.getElementById("profileError");
const profileOrders = [];

function escapeProfileHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatProfileMoney(amount) {
    return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function formatOrderDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

async function requestProfileJson(url) {
    const response = await fetch(url, {
        credentials: "include",
        headers: { Accept: "application/json" },
        cache: "no-store"
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load your profile.");
    return result;
}

function renderPastOrders(orders) {
    const orderList = document.getElementById("pastOrderList");
    if (orders.length === 0) {
        orderList.innerHTML = '<div class="profile-empty">Your past orders will appear here after your first order.</div>';
        return;
    }

    orderList.innerHTML = orders.map((order) => {
        const itemList = order.items.map((item) => `
            <li><span>${escapeProfileHtml(item.name)}</span><span>× ${Number(item.quantity)}</span></li>
        `).join("");
        return `
            <article class="profile-order-card">
                <div class="profile-order-heading">
                    <div>
                        <h3>${escapeProfileHtml(order.restaurantName || "Restaurant")}</h3>
                        <p>ORDER ID · ${escapeProfileHtml(order.id)}</p>
                    </div>
                    <span class="profile-order-status">${escapeProfileHtml(order.status || "Placed")}</span>
                </div>
                <p class="profile-order-date">${formatOrderDate(order.createdAt)}</p>
                <ul class="profile-order-items">${itemList}</ul>
                <div class="profile-order-footer">
                    <div><small>TOTAL PAID</small><strong>${formatProfileMoney(order.total)}</strong></div>
                    <button class="profile-reorder" type="button" data-reorder="${escapeProfileHtml(order.id)}">REORDER</button>
                </div>
            </article>
        `;
    }).join("");
}

async function loadProfile() {
    profileError.textContent = "";
    try {
        const profile = await requestProfileJson("/api/auth/me");
        if (!profile.user) {
            window.location.replace("/login.html");
            return;
        }
        const orders = await requestProfileJson("/api/orders/mine");
        if (!Array.isArray(orders)) throw new Error("The server returned an invalid order history.");

        document.getElementById("profileName").textContent = profile.user.name;
        document.getElementById("profileAvatar").textContent = profile.user.name.trim().charAt(0).toUpperCase() || "?";
        document.getElementById("profileEmail").textContent = profile.user.email;
        const phone = orders.find((order) => typeof order.phone === "string" && order.phone.trim());
        document.getElementById("profilePhone").textContent = phone ? phone.phone : "No phone on file";
        profileOrders.push(...orders);
        renderPastOrders(profileOrders);
    } catch (error) {
        profileError.textContent = error.message;
    }
}

document.getElementById("pastOrderList").addEventListener("click", (event) => {
    const button = event.target.closest("[data-reorder]");
    if (!button) return;

    const order = profileOrders.find((pastOrder) => pastOrder.id === button.dataset.reorder);
    if (!order || typeof order.restaurantId !== "string" || !Array.isArray(order.items) ||
        order.items.length === 0 || order.items.some((item) =>
            !item || typeof item.itemId !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1
        )) {
        profileError.textContent = "This order cannot be reordered right now.";
        return;
    }

    const cartKey = "shaundikMarketplaceCart";
    let savedCart;
    try {
        savedCart = localStorage.getItem(cartKey);
    } catch (error) {
        profileError.textContent = `Could not read your saved cart: ${error.message}`;
        return;
    }
    if (savedCart) {
        try {
            const currentCart = JSON.parse(savedCart);
            if (currentCart && Array.isArray(currentCart.items) && currentCart.items.length > 0 &&
                !window.confirm("Replace your current cart with this past order?")) {
                return;
            }
        } catch {
            profileError.textContent = "Your saved cart could not be read. Open the food page to review it before reordering.";
            return;
        }
    }

    try {
        localStorage.setItem(cartKey, JSON.stringify({
            restaurantId: order.restaurantId,
            items: order.items.map(({ itemId, quantity }) => ({ itemId, quantity }))
        }));
        window.location.href = "/home.html#restaurants";
    } catch (error) {
        profileError.textContent = `Could not prepare your reorder: ${error.message}`;
    }
});

void loadProfile();
