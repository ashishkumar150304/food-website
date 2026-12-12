"use strict";

async function updateAccountNavigation() {
    const accountName = document.getElementById("accountName");
    const accountLogin = document.getElementById("accountLogin");
    if (!accountName || !accountLogin) return;

    try {
        const response = await fetch("/api/auth/me", {
            credentials: "include",
            headers: { Accept: "application/json" },
            cache: "no-store"
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load the signed-in user.");

        if (result.user && typeof result.user.name === "string") {
            accountName.textContent = `Hi, ${result.user.name}`;
            accountName.hidden = false;
            accountLogin.hidden = true;
        } else {
            accountName.textContent = "";
            accountName.hidden = true;
            accountLogin.hidden = false;
        }
    } catch (error) {
        console.error("Could not update the account navigation:", error);
    }
}

void updateAccountNavigation();
