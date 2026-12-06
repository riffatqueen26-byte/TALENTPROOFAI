
import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from "./config.js";

// =================================
// TALENTPROOF AI AUTHENTICATION
// =================================

const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");

const message = document.getElementById("message");

// =================================
// SHOW MESSAGES
// =================================

function showMessage(text, type) {
    message.textContent = text;
    message.className = "message " + type;
}

function clearMessage() {
    message.textContent = "";
    message.className = "message";
}

// =================================
// SWITCH LOGIN AND SIGNUP
// =================================

loginTab.addEventListener("click", () => {
    loginForm.classList.remove("hidden");
    signupForm.classList.add("hidden");

    loginTab.classList.add("active");
    signupTab.classList.remove("active");

    clearMessage();
});

signupTab.addEventListener("click", () => {
    signupForm.classList.remove("hidden");
    loginForm.classList.add("hidden");

    signupTab.classList.add("active");
    loginTab.classList.remove("active");

    clearMessage();
});

// =================================
// SUPABASE AUTH REQUEST
// =================================

async function authRequest(endpoint, body) {
    const response = await fetch(
        `${SUPABASE_URL}/auth/v1/${endpoint}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": SUPABASE_PUBLISHABLE_KEY
            },
            body: JSON.stringify(body)
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.msg ||
            result.message ||
            result.error_description ||
            result.error ||
            "Authentication failed"
        );
    }

    return result;
}

// =================================
// CHECK ADMIN ACCOUNT
// =================================

async function isAdmin(userId, accessToken) {
    const response = await fetch(
        `${SUPABASE_URL}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(userId)}&select=user_id`,
        {
            method: "GET",
            headers: {
                "apikey": SUPABASE_PUBLISHABLE_KEY,
                "Authorization": `Bearer ${accessToken}`
            }
        }
    );

    if (!response.ok) {
        const errorText = await response.text();
        console.error("Admin verification error:", errorText);

        throw new Error(
            "Admin verification failed. Please try again."
        );
    }

    const adminRecords = await response.json();

    return Array.isArray(adminRecords) &&
           adminRecords.length > 0;
}

// =================================
// SAVE LOGIN SESSION
// =================================

function saveSession(user, accessToken) {
    sessionStorage.setItem(
        "talentproof_access_token",
        accessToken
    );

    sessionStorage.setItem(
        "talentproof_user",
        JSON.stringify(user)
    );
}

// =================================
// SIGNUP
// =================================

signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = signupForm.querySelector("button");

    button.disabled = true;
    button.textContent = "Creating Account...";

    clearMessage();

    try {
        const fullName =
            document.getElementById("fullName").value.trim();

        const email =
            document.getElementById("signupEmail").value.trim();

        const password =
            document.getElementById("signupPassword").value;

        const result = await authRequest(
            "signup?redirect_to=http://127.0.0.1:5500/auth.html",
            {
                email,
                password,
                data: {
                    full_name: fullName
                }
            }
        );

        if (result.session) {
            saveSession(
                result.user,
                result.session.access_token
            );

            showMessage(
                "Account created successfully! You are logged in.",
                "success"
            );

        } else {
            showMessage(
                "Account created! Please verify your email before logging in.",
                "success"
            );
        }

        signupForm.reset();

    } catch (error) {
        showMessage(error.message, "error");

    } finally {
        button.disabled = false;
        button.textContent = "Create Account";
    }
});


// =================================
// LOGIN WITH ACCOUNT STATUS SECURITY
// =================================

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = loginForm.querySelector("button");

    button.disabled = true;
    button.textContent = "Logging In...";

    clearMessage();

    try {
        const email =
            document.getElementById("loginEmail").value.trim();

        const password =
            document.getElementById("loginPassword").value;

        const result = await authRequest(
            "token?grant_type=password",
            {
                email,
                password
            }
        );

        // Check whether user is an admin
        const admin = await isAdmin(
            result.user.id,
            result.access_token
        );

        // Admin login remains unchanged
        if (admin) {

            saveSession(
                result.user,
                result.access_token
            );

            window.location.replace("admin-dashboard.html");
            return;
        }

        // Check student account status
        const statusResponse = await fetch(
            `${SUPABASE_URL}/rest/v1/rpc/is_user_suspended`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${result.access_token}`
                },
                body: JSON.stringify({})
            }
        );

        if (!statusResponse.ok) {
            throw new Error(
                "Unable to verify account status. Please try again."
            );
        }

        const isSuspended = await statusResponse.json();

        // Block suspended student
        if (isSuspended === true) {

            showMessage(
                "Your account has been suspended by the administrator. Please contact the administrator.",
                "error"
            );

            button.disabled = false;
            button.textContent = "Login to Account";

            return;
        }

        // Allow active student login
        saveSession(
            result.user,
            result.access_token
        );

        showMessage(
            "Login successful! Redirecting...",
            "success"
        );

        window.location.replace("dashboard.html");

    } catch (error) {

        console.error("Login error:", error);

        showMessage(error.message, "error");

        button.disabled = false;
        button.textContent = "Login to Account";
    }
});

