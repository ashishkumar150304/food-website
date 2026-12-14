"use strict";

document.querySelectorAll("[data-auth-form]").forEach((form) => {
    const message = form.querySelector("[data-auth-message]");
    const submitButton = form.querySelector("button[type='submit']");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        message.textContent = "";
        message.classList.remove("success");

        const values = Object.fromEntries(new FormData(form).entries());
        if (values.passwordConfirmation !== undefined && values.password !== values.passwordConfirmation) {
            message.textContent = "Passwords do not match.";
            return;
        }

        const payload = {
            name: values.name,
            email: values.email,
            password: values.password
        };
        submitButton.disabled = true;
        try {
            if (!["http:", "https:"].includes(window.location.protocol)) {
                throw new Error("Open this page through the running SHAUNDIK server, not from a local file.");
            }

            const endpoint = new URL(form.dataset.endpoint, window.location.origin);
            if (endpoint.origin !== window.location.origin) {
                throw new Error("The sign-in endpoint must use the same origin as this page.");
            }

            const response = await fetch(endpoint, {
                method: "POST",
                credentials: "include",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });
            const result = await response.json().catch(() => null);
            if (!result || typeof result !== "object") {
                throw new Error("The server returned an unexpected response. Check that the app server is running.");
            }
            if (!response.ok) throw new Error(result.error || "Your request could not be completed.");
            message.textContent = "Signed in. Taking you to the storefront…";
            message.classList.add("success");
            window.location.href = "/home.html";
        } catch (error) {
            message.textContent = error instanceof TypeError
                ? "Could not reach the sign-in API. Open this page from the running SHAUNDIK server and try again."
                : error.message;
        } finally {
            submitButton.disabled = false;
        }
    });
});

document.querySelectorAll(".auth-mode-toggle").forEach((toggle) => {
    toggle.addEventListener("click", (event) => {
        const button = event.target.closest("[data-auth-mode]");
        if (!button) return;
        const card = toggle.closest(".auth-card");
        const phoneMode = button.dataset.authMode === "phone";
        toggle.querySelectorAll("[data-auth-mode]").forEach((modeButton) => {
            const active = modeButton === button;
            modeButton.classList.toggle("active", active);
            modeButton.setAttribute("aria-selected", String(active));
        });
        card.querySelector("[data-auth-email]").hidden = phoneMode;
        card.querySelector("[data-otp-form]").hidden = !phoneMode;
    });
});

document.querySelectorAll("[data-otp-form]").forEach((form) => {
    const phoneInput = form.querySelector("[name='phone']");
    const otpInput = form.querySelector("[name='otp']");
    const otpField = form.querySelector("[data-otp-field]");
    const sendButton = form.querySelector("[data-send-otp]");
    const verifyButton = form.querySelector("[data-verify-otp]");
    const message = form.querySelector("[data-otp-message]");
    let otpSent = false;

    sendButton.addEventListener("click", async () => {
        message.textContent = "";
        if (!phoneInput.reportValidity()) return;
        sendButton.disabled = true;
        try {
            const response = await fetch("/api/auth/send-otp", {
                method: "POST",
                credentials: "include",
                headers: { Accept: "application/json", "Content-Type": "application/json" },
                body: JSON.stringify({ phone: phoneInput.value.trim() })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not send an OTP.");
            otpSent = true;
            otpField.hidden = false;
            verifyButton.hidden = false;
            otpInput.required = true;
            otpInput.focus();
            window.alert(`Demo OTP: ${result.demoOtp}`);
        } catch (error) {
            message.textContent = error.message;
        } finally {
            sendButton.disabled = false;
        }
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        message.textContent = "";
        if (!otpSent || !otpInput.reportValidity()) return;
        verifyButton.disabled = true;
        try {
            const response = await fetch("/api/auth/verify-otp", {
                method: "POST",
                credentials: "include",
                headers: { Accept: "application/json", "Content-Type": "application/json" },
                body: JSON.stringify({ phone: phoneInput.value.trim(), otp: otpInput.value.trim() })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not verify the OTP.");
            window.location.href = "/home.html";
        } catch (error) {
            message.textContent = error.message;
        } finally {
            verifyButton.disabled = false;
        }
    });
});
