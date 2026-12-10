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
            const response = await fetch(form.dataset.endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Your request could not be completed.");
            message.textContent = "Signed in. Taking you to the storefront…";
            message.classList.add("success");
            window.location.assign("/");
        } catch (error) {
            message.textContent = error.message;
        } finally {
            submitButton.disabled = false;
        }
    });
});
