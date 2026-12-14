"use strict";

const trackingForm = document.getElementById("orderTrackingForm");
const orderIdInput = document.getElementById("orderId");
const trackingMessage = document.getElementById("trackingMessage");
const trackingResult = document.getElementById("trackingResult");
const manualOrderTracking = document.getElementById("manualOrderTracking");
const orderHistory = document.getElementById("orderHistory");
const orderHistoryMessage = document.getElementById("orderHistoryMessage");
const orderHistoryList = document.getElementById("orderHistoryList");
const trackedStatuses = ["Order received", "Preparing", "Out for Delivery", "Delivered"];
let trackingRefreshTimer;
let orderHistoryRefreshTimer;

function renderTrackedOrder(order) {
    const status = order.status === "Out for delivery" ? "Out for Delivery" : order.status;
    document.getElementById("trackedRestaurant").textContent = order.restaurantName;
    document.getElementById("trackedOrderId").textContent = `Order ${order.id}`;
    document.getElementById("trackedStatus").textContent = `Status: ${status}`;
    document.getElementById("trackedTime").textContent =
        `Placed ${new Date(order.createdAt).toLocaleString("en-IN")}`;
    document.getElementById("trackedTotal").textContent =
        `₹${Number(order.total).toLocaleString("en-IN")}`;

    const progress = document.getElementById("trackingProgress");
    progress.replaceChildren();
    if (status === "Cancelled") {
        const cancelled = document.createElement("span");
        cancelled.className = "tracking-step cancelled";
        cancelled.textContent = "Order cancelled";
        progress.append(cancelled);
    } else {
        const currentStep = trackedStatuses.indexOf(status);
        trackedStatuses.forEach((status, index) => {
            const step = document.createElement("span");
            step.className = `tracking-step${index <= currentStep ? " done" : ""}`;
            step.textContent = status;
            progress.append(step);
        });
    }

    const items = document.getElementById("trackedItems");
    items.replaceChildren();
    order.items.forEach((item) => {
        const line = document.createElement("div");
        line.textContent = `${item.name} × ${item.quantity} · ₹${Number(item.lineTotal).toLocaleString("en-IN")}`;
        items.append(line);
    });

    trackingResult.hidden = false;
    window.clearInterval(trackingRefreshTimer);
    if (order.status !== "Delivered" && order.status !== "Cancelled") {
        trackingRefreshTimer = window.setInterval(() => fetchTrackedOrder(order.id), 15000);
    }
}

async function fetchTrackedOrder(orderId = orderIdInput.value.trim().toUpperCase()) {
    trackingMessage.textContent = "";
    trackingResult.hidden = true;

    try {
        const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
            credentials: "include",
            headers: { Accept: "application/json" }
        });
        const order = await response.json();
        if (!response.ok) throw new Error(order.error || "Could not look up this order.");
        renderTrackedOrder(order);
    } catch (error) {
        trackingMessage.textContent = error.message;
    }
}

function addOrderHistoryText(parent, tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = text;
    parent.append(element);
    return element;
}

function renderOrderHistory(orders) {
    orderHistoryList.replaceChildren();
    if (orders.length === 0) {
        addOrderHistoryText(orderHistoryList, "p", "empty-state", "No orders yet. Your orders will appear here.");
        return;
    }

    orders.forEach((order) => {
        const card = document.createElement("article");
        card.className = "customer-order-card";
        const heading = document.createElement("div");
        heading.className = "customer-order-heading";
        addOrderHistoryText(heading, "h3", "", order.restaurantName);
        addOrderHistoryText(heading, "span", "customer-order-status", order.status);
        card.append(heading);
        addOrderHistoryText(card, "p", "tracked-order-id", `Order ${order.id}`);
        addOrderHistoryText(card, "p", "tracked-time",
            `Placed ${new Date(order.createdAt).toLocaleString("en-IN")}`);

        const items = document.createElement("div");
        items.className = "tracking-order-lines";
        order.items.forEach((item) => {
            addOrderHistoryText(items, "div", "",
                `${item.name} × ${item.quantity} · ₹${Number(item.lineTotal).toLocaleString("en-IN")}`);
        });
        card.append(items);

        const total = document.createElement("div");
        total.className = "tracking-total";
        addOrderHistoryText(total, "span", "", "Total");
        addOrderHistoryText(total, "strong", "", `₹${Number(order.total).toLocaleString("en-IN")}`);
        card.append(total);
        orderHistoryList.append(card);
    });
}

async function loadOrderHistory() {
    orderHistoryMessage.textContent = "";
    try {
        const response = await fetch("/api/orders/mine", {
            credentials: "include",
            headers: { Accept: "application/json" },
            cache: "no-store"
        });
        const orders = await response.json();
        if (!response.ok) throw new Error(orders.error || "Could not load your orders.");
        if (!Array.isArray(orders)) throw new Error("The order history response is invalid.");

        renderOrderHistory(orders);
        window.clearInterval(orderHistoryRefreshTimer);
        if (orders.some((order) => !["Delivered", "Cancelled"].includes(order.status))) {
            orderHistoryRefreshTimer = window.setInterval(loadOrderHistory, 15000);
        }
    } catch (error) {
        orderHistoryMessage.textContent = error.message;
    }
}

async function initializeTrackingPage() {
    try {
        const response = await fetch("/api/auth/me", {
            credentials: "include",
            headers: { Accept: "application/json" },
            cache: "no-store"
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not check your sign-in status.");
        if (!result.user) return;

        manualOrderTracking.hidden = true;
        orderHistory.hidden = false;
        await loadOrderHistory();
    } catch (error) {
        trackingMessage.textContent = `${error.message} You can still track an order by ID.`;
    }
}

trackingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    void fetchTrackedOrder();
});

document.getElementById("refreshTrackedOrder").addEventListener("click", () => {
    void fetchTrackedOrder(document.getElementById("trackedOrderId").textContent.replace(/^Order\s+/, ""));
});

orderIdInput.addEventListener("input", () => {
    window.clearInterval(trackingRefreshTimer);
});

document.getElementById("refreshOrderHistory").addEventListener("click", () => {
    void loadOrderHistory();
});

void initializeTrackingPage();
