"use strict";

const trackingForm = document.getElementById("orderTrackingForm");
const orderIdInput = document.getElementById("orderId");
const trackingMessage = document.getElementById("trackingMessage");
const trackingResult = document.getElementById("trackingResult");
const trackedStatuses = ["Order received", "Preparing", "Out for delivery", "Delivered"];
let refreshTimer;

async function fetchTrackedOrder() {
    const orderId = orderIdInput.value.trim().toUpperCase();
    trackingMessage.textContent = "";
    trackingResult.hidden = true;

    try {
        const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
            headers: { Accept: "application/json" }
        });
        const order = await response.json();
        if (!response.ok) throw new Error(order.error || "Could not look up this order.");

        document.getElementById("trackedRestaurant").textContent = order.restaurantName;
        document.getElementById("trackedOrderId").textContent = `Order ${order.id}`;
        document.getElementById("trackedStatus").textContent = `Status: ${order.status}`;
        document.getElementById("trackedTime").textContent =
            `Placed ${new Date(order.createdAt).toLocaleString("en-IN")}`;
        document.getElementById("trackedTotal").textContent =
            `₹${Number(order.total).toLocaleString("en-IN")}`;

        const progress = document.getElementById("trackingProgress");
        progress.replaceChildren();
        if (order.status === "Cancelled") {
            const cancelled = document.createElement("span");
            cancelled.className = "tracking-step cancelled";
            cancelled.textContent = "Order cancelled";
            progress.append(cancelled);
        } else {
            const currentStep = trackedStatuses.indexOf(order.status);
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
        window.clearInterval(refreshTimer);
        if (order.status !== "Delivered" && order.status !== "Cancelled") {
            refreshTimer = window.setInterval(fetchTrackedOrder, 15000);
        }
    } catch (error) {
        trackingMessage.textContent = error.message;
    }
}

trackingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    void fetchTrackedOrder();
});

document.getElementById("refreshTrackedOrder").addEventListener("click", () => {
    void fetchTrackedOrder();
});

orderIdInput.addEventListener("input", () => {
    window.clearInterval(refreshTimer);
});
