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

async function requestProfileJson(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        credentials: "include",
        headers: { Accept: "application/json", ...(options.headers || {}) },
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
        const ratingControl = order.status === "Delivered" && !order.rating
            ? `<form class="order-rating-form" data-rate-order="${escapeProfileHtml(order.id)}">
                <label>Rate your order</label>
                <div class="order-rating-stars" role="group" aria-label="Choose a rating">
                    ${[1, 2, 3, 4, 5].map((rating) => `
                        <button type="button" class="rating-star" data-rating="${rating}" aria-label="${rating} star${rating === 1 ? "" : "s"}">★</button>
                    `).join("")}
                </div>
                <textarea name="review" maxlength="1000" rows="2" placeholder="Share a review (optional)"></textarea>
                <button class="secondary-button" type="submit" disabled>Submit rating</button>
            </form>`
            : order.rating
                ? `<div class="saved-order-rating"><span>${"★".repeat(order.rating)}${"☆".repeat(5 - order.rating)}</span>${order.review ? `<p>${escapeProfileHtml(order.review)}</p>` : ""}</div>`
                : "";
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
                ${ratingControl}
            </article>
        `;
    }).join("");
}

async function renderFavoriteRestaurants() {
    const container = document.getElementById("favoriteRestaurantList");
    const { favorites } = await requestProfileJson("/api/favorites");
    if (!Array.isArray(favorites) || favorites.length === 0) {
        container.innerHTML = '<div class="profile-empty">Save restaurants with the heart button and they’ll show up here.</div>';
        return;
    }

    const cities = ["Greater Noida", "Noida", "Delhi", "Gurugram"];
    const restaurantsByCity = await Promise.all(cities.map((city) =>
        requestProfileJson(`/api/restaurants?city=${encodeURIComponent(city)}`)
    ));
    const restaurants = restaurantsByCity.flat().filter((restaurant) => favorites.includes(restaurant.id));
    if (restaurants.length === 0) {
        container.innerHTML = '<div class="profile-empty">Your saved restaurants are currently unavailable.</div>';
        return;
    }
    container.innerHTML = restaurants.map((restaurant) => `
        <article class="profile-favorite-card">
            <img src="${escapeProfileHtml(restaurant.image)}" alt="" loading="lazy">
            <div>
                <h3>${escapeProfileHtml(restaurant.name)}</h3>
                <p>${escapeProfileHtml(restaurant.cuisines.join(" · "))}</p>
                <span>★ ${Number(restaurant.rating).toFixed(1)} · ${Number(restaurant.deliveryMinutes)} min</span>
            </div>
            <button type="button" data-remove-favorite="${escapeProfileHtml(restaurant.id)}" aria-label="Remove ${escapeProfileHtml(restaurant.name)} from favorites">♥</button>
        </article>
    `).join("");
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
        document.getElementById("profilePhone").textContent = profile.user.phone || (phone ? phone.phone : "No phone on file");
        profileOrders.push(...orders);
        renderPastOrders(profileOrders);
        await renderFavoriteRestaurants();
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

document.getElementById("pastOrderList").addEventListener("click", (event) => {
    const star = event.target.closest("[data-rating]");
    if (!star) return;
    const form = star.closest("[data-rate-order]");
    const rating = Number(star.dataset.rating);
    form.dataset.selectedRating = String(rating);
    form.querySelectorAll("[data-rating]").forEach((button) => {
        const selected = Number(button.dataset.rating) <= rating;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
    form.querySelector("[type='submit']").disabled = false;
});

document.getElementById("pastOrderList").addEventListener("submit", async (event) => {
    const form = event.target.closest("[data-rate-order]");
    if (!form) return;
    event.preventDefault();
    const rating = Number(form.dataset.selectedRating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return;

    const submitButton = form.querySelector("[type='submit']");
    submitButton.disabled = true;
    try {
        const response = await fetch(`/api/orders/${encodeURIComponent(form.dataset.rateOrder)}/rate`, {
            method: "POST",
            credentials: "include",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify({
                rating,
                review: new FormData(form).get("review")
            })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not save your rating.");
        const order = profileOrders.find((pastOrder) => pastOrder.id === form.dataset.rateOrder);
        if (order) {
            order.rating = result.rating;
            order.review = result.review;
        }
        renderPastOrders(profileOrders);
    } catch (error) {
        profileError.textContent = error.message;
        submitButton.disabled = false;
    }
});

document.getElementById("favoriteRestaurantList").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-remove-favorite]");
    if (!button) return;
    button.disabled = true;
    try {
        await requestProfileJson("/api/favorites/toggle", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ restaurantId: button.dataset.removeFavorite })
        });
        await renderFavoriteRestaurants();
    } catch (error) {
        profileError.textContent = error.message;
        button.disabled = false;
    }
});

void loadProfile();
