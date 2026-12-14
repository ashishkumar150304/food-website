"use strict";

const form = document.getElementById("partnerApplicationForm");
const message = document.getElementById("partnerMessage");

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.textContent = "";
    const submitButton = form.querySelector("button[type='submit']");
    submitButton.disabled = true;
    const payload = Object.fromEntries(new FormData(form).entries());

    try {
        const response = await fetch("/api/partner-applications", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Application could not be sent.");
        form.reset();
        message.textContent = `Application received (${result.id}). Our team will contact you after review.`;
        message.style.color = "#267e3e";
    } catch (error) {
        message.textContent = error.message;
        message.style.color = "#b33131";
    } finally {
        submitButton.disabled = false;
    }
});
