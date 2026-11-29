"use strict";

const loginCard = document.getElementById("adminLoginCard");
const dashboard = document.getElementById("adminDashboard");
const loginForm = document.getElementById("adminLoginForm");
const loginMessage = document.getElementById("loginMessage");
const dashboardMessage = document.getElementById("dashboardMessage");
const ordersContainer = document.getElementById("adminOrders");
const statsContainer = document.getElementById("adminStats");
const orderFilter = document.getElementById("orderFilter");
const statuses = ["Order received", "Preparing", "Out for delivery", "Delivered", "Cancelled"];
let orders = [];

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

function money(amount) {
    return `₹${Number(amount).toLocaleString("en-IN")}`;
}

async function requestJson(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: { "Content-Type": "application/json", ...(options.headers || {}) },
        credentials: "same-origin"
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "The request could not be completed.");
    return result;
}

function showDashboard(isSignedIn) {
    loginCard.hidden = isSignedIn;
    dashboard.hidden = !isSignedIn;
}

function renderStats() {
    const active = orders.filter((order) => !["Delivered", "Cancelled"].includes(order.status)).length;
    const completed = orders.filter((order) => order.status === "Delivered").length;
    const revenue = orders.filter((order) => order.status !== "Cancelled")
        .reduce((sum, order) => sum + order.total, 0);
    statsContainer.innerHTML = `
        <div class="admin-stat"><span>Active orders</span><strong>${active}</strong></div>
        <div class="admin-stat"><span>Delivered</span><strong>${completed}</strong></div>
        <div class="admin-stat"><span>Order value</span><strong>${money(revenue)}</strong></div>
    `;
}

function renderOrders() {
    const filter = orderFilter.value;
    const visibleOrders = orders.filter((order) => {
        if (filter === "active") return !["Delivered", "Cancelled"].includes(order.status);
        return filter === "all" || order.status === filter;
    });

    renderStats();
    if (visibleOrders.length === 0) {
        ordersContainer.innerHTML = '<div class="admin-empty">No orders match this filter.</div>';
        return;
    }

    ordersContainer.innerHTML = visibleOrders.map((order) => `
        <article class="admin-order-card">
            <div class="admin-order-top">
                <div>
                    <h3>${escapeHtml(order.restaurantName)} · ${escapeHtml(order.id)}</h3>
                    <p>${new Date(order.createdAt).toLocaleString("en-IN")}</p>
                </div>
                <span class="admin-status">${escapeHtml(order.status)}</span>
            </div>
            <div class="admin-order-details">
                <div><strong>Customer:</strong> ${escapeHtml(order.customerName)} · ${escapeHtml(order.phone)}</div>
                <div><strong>Address:</strong> ${escapeHtml(order.address)}</div>
                <div class="admin-order-items"><strong>Items</strong>${order.items.map((item) =>
                    `<span>${escapeHtml(item.name)} × ${item.quantity} — ${money(item.lineTotal)}</span>`
                ).join("")}</div>
            </div>
            <div class="admin-order-footer">
                <span class="admin-order-total">Total: ${money(order.total)} · Cash on delivery</span>
                <div class="admin-status-control">
                    <select aria-label="Update status for ${escapeHtml(order.id)}" data-order-status="${escapeHtml(order.id)}">
                        ${statuses.map((status) =>
                            `<option value="${status}" ${order.status === status ? "selected" : ""}>${status}</option>`
                        ).join("")}
                    </select>
                    <button class="secondary-button" type="button" data-save-status="${escapeHtml(order.id)}">Update</button>
                </div>
            </div>
        </article>
    `).join("");
}

async function loadOrders() {
    orders = await requestJson("/api/admin/orders");
    renderOrders();
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginMessage.textContent = "";
    const formData = new FormData(loginForm);
    const credentials = Object.fromEntries(formData.entries());
    try {
        await requestJson("/api/admin/login", { method: "POST", body: JSON.stringify(credentials) });
        showDashboard(true);
        await loadOrders();
    } catch (error) {
        loginMessage.textContent = error.message;
    }
});

document.getElementById("refreshOrdersButton").addEventListener("click", async () => {
    dashboardMessage.textContent = "";
    try {
        await loadOrders();
    } catch (error) {
        dashboardMessage.textContent = error.message;
        if (error.message.includes("sign in")) showDashboard(false);
    }
});

document.getElementById("logoutButton").addEventListener("click", async () => {
    try {
        await requestJson("/api/admin/logout", { method: "POST", body: "{}" });
        showDashboard(false);
        loginForm.reset();
    } catch (error) {
        dashboardMessage.textContent = error.message;
    }
});

orderFilter.addEventListener("change", renderOrders);

ordersContainer.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-save-status]");
    if (!button) return;
    const orderId = button.dataset.saveStatus;
    const select = ordersContainer.querySelector(`[data-order-status="${CSS.escape(orderId)}"]`);
    dashboardMessage.textContent = "";
    button.disabled = true;
    try {
        await requestJson(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: select.value })
        });
        await loadOrders();
        dashboardMessage.textContent = `Order ${orderId} updated.`;
        dashboardMessage.style.color = "#267e3e";
    } catch (error) {
        dashboardMessage.textContent = error.message;
        dashboardMessage.style.color = "#b33131";
        button.disabled = false;
    }
});

requestJson("/api/admin/orders")
    .then((result) => {
        orders = result;
        showDashboard(true);
        renderOrders();
    })
    .catch(() => showDashboard(false));

window.setInterval(async () => {
    if (dashboard.hidden) return;
    try {
        await loadOrders();
    } catch (error) {
        dashboardMessage.textContent = error.message;
        dashboardMessage.style.color = "#b33131";
        if (error.message.includes("sign in")) showDashboard(false);
    }
}, 15000);
