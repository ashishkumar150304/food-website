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
