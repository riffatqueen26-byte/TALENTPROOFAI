/* ==========================================
   TALENTPROOF AI
   ADMIN DASHBOARD JAVASCRIPT
========================================== */

import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from ".js/config.js";


// ==========================================
// 1. GET LOGIN SESSION
// ==========================================

const accessToken = sessionStorage.getItem(
    "talentproof_access_token"
);

const savedUser = sessionStorage.getItem(
    "talentproof_user"
);

if (!accessToken || !savedUser) {
    alert("Please login first!");
    window.location.href = "auth.html";
    throw new Error("User is not logged in.");
}

let user;

try {
    user = JSON.parse(savedUser);
} catch (error) {
    sessionStorage.removeItem("talentproof_access_token");
    sessionStorage.removeItem("talentproof_user");

    window.location.href = "auth.html";
    throw new Error("Invalid login session.");
}


// ==========================================
// 2. SUPABASE HEADERS
// ==========================================

const headers = {
    "apikey": SUPABASE_PUBLISHABLE_KEY,
    "Authorization": `Bearer ${accessToken}`,
    "Content-Type": "application/json"
};


// ==========================================
// 3. VERIFY ADMIN ACCESS
// ==========================================

async function verifyAdmin() {

    try {

        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(user.id)}&select=user_id`,
            {
                method: "GET",
                headers
            }
        );

        if (!response.ok) {
            throw new Error("Admin verification failed.");
        }

        const adminRecords = await response.json();

        if (!Array.isArray(adminRecords) || adminRecords.length === 0) {

            alert("Access Denied! Admin permission required.");

            window.location.href = "dashboard.html";

            return false;
        }

        return true;

    } catch (error) {

        console.error("Admin verification error:", error);

        alert("Unable to verify admin access. Please try again.");

        window.location.href = "dashboard.html";

        return false;
    }
}



/* ==========================================
   LOAD USERS WITH ACCOUNT STATUS
========================================== */

async function loadUsers() {

    const tableBody = document.getElementById("usersTableBody");

    try {

        // Load registered users
        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/rpc/admin_get_users`,
            {
                method: "POST",
                headers,
                body: JSON.stringify({})
            }
        );

        if (!response.ok) {
            throw new Error(await response.text());
        }

        const users = await response.json();

        // Load account statuses
        const statusResponse = await fetch(
            `${SUPABASE_URL}/rest/v1/user_account_status?select=user_id,account_status`,
            {
                method: "GET",
                headers
            }
        );

        if (!statusResponse.ok) {
            throw new Error(await statusResponse.text());
        }

        const accountStatuses = await statusResponse.json();

        // Create status lookup
        const statusMap = {};

        accountStatuses.forEach(item => {
            statusMap[item.user_id] = item.account_status;
        });

        document.getElementById("totalUsers").textContent = users.length;

        if (users.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="4">No registered users found.</td>
                </tr>
            `;

            return;
        }

        // Display users
        tableBody.innerHTML = users.map(user => {

            const userId = user.user_id || user.id || "";
            const status = statusMap[userId] || "Active";

            return `
                <tr>

                    <td>${escapeHTML(user.display_name || "User")}</td>

                    <td>${escapeHTML(user.email || "N/A")}</td>

                   <td>
    <span class="user-status"
          style="display: inline-block; color: #F28C28; background: #34363A; padding: 6px 12px; border-radius: 20px; font-weight: 600;">
        ${escapeHTML(status)}
    </span>
</td>

                    <td>

                        <button
                            type="button"
                            class="view-user-btn"
                            data-user-id="${escapeHTML(userId)}"
                            ${userId ? "" : "disabled"}
                        >
                            View Details
                        </button>

                        <button
                            type="button"
                            class="toggle-user-status-btn"
                            data-user-id="${escapeHTML(userId)}"
                            data-current-status="${escapeHTML(status)}"
                            ${userId ? "" : "disabled"}
                        >
                            ${status === "Active" ? "Suspend" : "Activate"}
                        </button>

                    </td>

                </tr>
            `;

        }).join("");

    } catch (error) {

        console.error("Users loading error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="4">
                    Unable to load users or account statuses.
                    Please check permissions.
                </td>
            </tr>
        `;
    }
}





// ==========================================
// 4. LOAD ASSESSMENT RESULTS
// ==========================================

async function loadAssessments() {

    const tableBody = document.getElementById(
        "assessmentsTableBody"
    );

    try {

        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/results?select=user_id,skill_name,score,created_at&order=created_at.desc`,
            {
                method: "GET",
                headers
            }
        );

        if (!response.ok) {
            throw new Error("Unable to load assessments.");
        }

        const results = await response.json();
        assessmentResultsCache = results;

renderDailyAssessmentChart(
    results,
    Number(document.getElementById("activityFilter")?.value || 7)
);
renderAnalyticsCharts(results);
        document.getElementById(
            "totalAssessments"
        ).textContent = results.length;

        let totalScore = 0;

        results.forEach(result => {
            totalScore += Number(result.score) || 0;
        });

        const average = results.length
            ? Math.round(totalScore / results.length)
            : 0;

        document.getElementById(
            "averageScore"
        ).textContent = average + "%";

        if (results.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="4">No assessments found.</td>
                </tr>
            `;

            return;
        }

        tableBody.innerHTML = results.map(result => {

            const studentID = result.user_id
                ? result.user_id.substring(0, 8) + "..."
                : "Unknown";

            const date = result.created_at
                ? new Date(result.created_at).toLocaleDateString()
                : "N/A";

            return `
                <tr>
                    <td>${studentID}</td>
                    <td>${escapeHTML(result.skill_name || "N/A")}</td>
                    <td>${Number(result.score) || 0}%</td>
                    <td>${date}</td>
                </tr>
            `;

        }).join("");

    } catch (error) {

        console.error("Assessment loading error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="4">Unable to load assessment data.</td>
            </tr>
        `;
    }
}


// ==========================================
// ADMIN ANALYTICS CHARTS
// ==========================================

let skillAssessmentChart = null;
let skillScoreChart = null;

function renderAnalyticsCharts(results) {

    const skillNames = [
        "Digital Marketing",
        "Graphic Designing",
        "Website Designing",
        "Video Editing"
    ];

    const assessmentCounts = skillNames.map(skill =>
        results.filter(result =>
            result.skill_name === skill
        ).length
    );

    const averageScores = skillNames.map(skill => {

        const skillResults = results.filter(result =>
            result.skill_name === skill
        );

        if (skillResults.length === 0) {
            return 0;
        }

        const total = skillResults.reduce(
            (sum, result) => sum + (Number(result.score) || 0),
            0
        );

        return Math.round(total / skillResults.length);
    });

    const countCanvas = document.getElementById(
        "skillAssessmentChart"
    );

    const scoreCanvas = document.getElementById(
        "skillScoreChart"
    );

    if (typeof Chart === "undefined") {
        console.error("Chart.js library is not loaded.");
        return;
    }

    if (!countCanvas || !scoreCanvas) {
        console.error("Chart canvas elements not found.");
        return;
    }

    if (skillAssessmentChart) {
        skillAssessmentChart.destroy();
    }

    if (skillScoreChart) {
        skillScoreChart.destroy();
    }

    // Chart 1: Assessments by Skill

    skillAssessmentChart = new Chart(countCanvas, {
        type: "bar",

        data: {
            labels: skillNames,

            datasets: [{
                label: "Total Assessments",
                data: assessmentCounts,
                backgroundColor: [
                    "#8b5cf6",
                    "#06b6d4",
                    "#ec4899",
                    "#22c55e"
                ],
                borderRadius: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: true,

            plugins: {
                legend: {
                    labels: {
                        color: "#ffffff"
                    }
                }
            },

            scales: {
                x: {
                    ticks: {
                        color: "#cbd5e1"
                    },
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,
                    ticks: {
                        color: "#cbd5e1",
                        precision: 0
                    },
                    grid: {
                        color: "#263248"
                    }
                }
            }
        }
    });

    // Chart 2: Average Score by Skill

    skillScoreChart = new Chart(scoreCanvas, {
        type: "bar",

        data: {
            labels: skillNames,

            datasets: [{
                label: "Average Score (%)",
                data: averageScores,
                backgroundColor: [
                    "#06b6d4",
                    "#8b5cf6",
                    "#22c55e",
                    "#f59e0b"
                ],
                borderRadius: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: true,

            plugins: {
                legend: {
                    labels: {
                        color: "#ffffff"
                    }
                }
            },

            scales: {
                x: {
                    ticks: {
                        color: "#cbd5e1"
                    },
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        color: "#cbd5e1"
                    },
                    grid: {
                        color: "#263248"
                    }
                }
            }
        }
    });
}

// ==========================================
// 5. LOAD CERTIFICATES
// ==========================================

async function loadCertificates() {

    const tableBody = document.getElementById(
        "certificatesTableBody"
    );

    try {

        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/certificates?select=certificate_id,student_name,skill_name,score,issue_date&order=created_at.desc`,
            {
                method: "GET",
                headers
            }
        );

        if (!response.ok) {
            throw new Error("Unable to load certificates.");
        }

        const certificates = await response.json();

        document.getElementById(
            "totalCertificates"
        ).textContent = certificates.length;

        if (certificates.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="4">No certificates found.</td>
                </tr>
            `;

            return;
        }

        tableBody.innerHTML = certificates.map(certificate => {

            return `
                <tr>
                    <td>${escapeHTML(certificate.certificate_id)}</td>
                    <td>${escapeHTML(certificate.student_name)}</td>
                    <td>${escapeHTML(certificate.skill_name)}</td>
                    <td>${Number(certificate.score) || 0}%</td>
                </tr>
            `;

        }).join("");

    } catch (error) {

        console.error("Certificate loading error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="4">Unable to load certificate data.</td>
            </tr>
        `;
    }
}


// ==========================================
// 6. SAFE HTML TEXT
// ==========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}


// ==========================================
// 7. LOGOUT
// ==========================================

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {

    logoutBtn.addEventListener("click", async () => {

        const confirmLogout = confirm(
            "Are you sure you want to logout?"
        );

        if (!confirmLogout) return;

        try {

            await fetch(
                `${SUPABASE_URL}/auth/v1/logout`,
                {
                    method: "POST",
                    headers
                }
            );

        } catch (error) {

            console.error("Logout error:", error);

        } finally {

            sessionStorage.removeItem("talentproof_access_token");
            sessionStorage.removeItem("talentproof_user");

            window.location.href = "auth.html";
        }
    });
}


// ==========================================
// 8. FOOTER YEAR
// ==========================================

const currentYear = document.getElementById("currentYear");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}


// ==========================================
// 9. INITIALIZE ADMIN DASHBOARD
// ==========================================

async function initializeAdminDashboard() {

    const isAdmin = await verifyAdmin();

    if (!isAdmin) return;

    await Promise.all([
    loadUsers(),
    loadAssessments(),
    loadCertificates()
]);

    console.log(
        "TALENTPROOF AI Admin Dashboard Loaded Successfully!"
    );
}

initializeAdminDashboard();

/* =================================
   ADMIN USER SEARCH
================================= */

const userSearchInput = document.getElementById("userSearchInput");

if (userSearchInput) {

    userSearchInput.addEventListener("input", function () {

        const searchValue = userSearchInput.value.toLowerCase().trim();

        const userRows = document.querySelectorAll(
            "#usersTableBody tr"
        );

        userRows.forEach(row => {

            const rowText = row.textContent.toLowerCase();

            if (rowText.includes(searchValue)) {
                row.style.display = "";
            } else {
                row.style.display = "none";
            }

        });

    });

}

// ==========================================
// DATE-WISE ASSESSMENT ANALYTICS
// ==========================================

let dailyAssessmentChart = null;
let assessmentResultsCache = [];

// Prepare daily assessment data

function renderDailyAssessmentChart(results, days = 7) {

    const canvas = document.getElementById(
        "dailyAssessmentChart"
    );

    if (!canvas || typeof Chart === "undefined") {
        console.error("Daily assessment chart is unavailable.");
        return;
    }

    const labels = [];
    const counts = [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = days - 1; i >= 0; i--) {

        const date = new Date(today);
        date.setDate(today.getDate() - i);

        const dateLabel = date.toLocaleDateString(
            "en-US",
            {
                month: "short",
                day: "numeric"
            }
        );

        const dailyCount = results.filter(result => {

            if (!result.created_at) return false;

            const resultDate = new Date(result.created_at);
            resultDate.setHours(0, 0, 0, 0);

            return resultDate.getTime() === date.getTime();

        }).length;

        labels.push(dateLabel);
        counts.push(dailyCount);
    }

    if (dailyAssessmentChart) {
        dailyAssessmentChart.destroy();
    }

    dailyAssessmentChart = new Chart(canvas, {

        type: "line",

        data: {
            labels: labels,

            datasets: [{
                label: "Daily Assessments",
                data: counts,
                borderColor: "#8b5cf6",
                backgroundColor: "rgba(139, 92, 246, 0.15)",
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 5,
                pointBackgroundColor: "#06b6d4"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: true,

            plugins: {
                legend: {
                    labels: {
                        color: "#ffffff"
                    }
                }
            },

            scales: {
                x: {
                    ticks: {
                        color: "#cbd5e1"
                    },
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,
                    ticks: {
                        color: "#cbd5e1",
                        precision: 0
                    },
                    grid: {
                        color: "#263248"
                    }
                }
            }
        }
    });
}

// Last 7 Days / Last 30 Days filter

const activityFilter = document.getElementById(
    "activityFilter"
);

if (activityFilter) {

    activityFilter.addEventListener("change", function () {

        const selectedDays = Number(activityFilter.value);

        renderDailyAssessmentChart(
            assessmentResultsCache,
            selectedDays
        );

    });
}


// ==========================================
// ADMIN ANALYTICS PDF REPORT GENERATOR
// MODERN ORANGE & CHARCOAL THEME
// ==========================================

const downloadAdminReport = document.getElementById(
    "downloadAdminReport"
);

if (downloadAdminReport) {

    downloadAdminReport.addEventListener("click", function () {

        if (!window.jspdf || !window.jspdf.jsPDF) {
            alert("PDF library not loaded. Please refresh the page.");
            return;
        }

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF("p", "mm", "a4");

        const pageWidth = pdf.internal.pageSize.getWidth();

        // THEME COLORS
        const charcoal = [32, 33, 36];
        const card = [45, 48, 53];
        const cardLight = [56, 59, 64];
        const orange = [242, 140, 40];
        const lightOrange = [255, 180, 94];
        const offWhite = [248, 247, 242];
        const muted = [184, 184, 179];

        // BACKGROUND
        pdf.setFillColor(...charcoal);
        pdf.rect(0, 0, 210, 297, "F");

        // HEADER ACCENT
        pdf.setFillColor(...orange);
        pdf.rect(0, 0, 210, 4, "F");

        // BRAND NAME
        pdf.setTextColor(...orange);
        pdf.setFontSize(24);
        pdf.setFont("helvetica", "bold");
        pdf.text("TALENTPROOF AI", 20, 25);

        // REPORT TITLE
        pdf.setTextColor(...offWhite);
        pdf.setFontSize(15);
        pdf.text("ADMIN ANALYTICS REPORT", 20, 37);

        // GENERATED DATE
        pdf.setTextColor(...muted);
        pdf.setFontSize(10);
        pdf.setFont("helvetica", "normal");

        pdf.text(
            "Generated: " + new Date().toLocaleString(),
            20,
            47
        );

        // DIVIDER
        pdf.setDrawColor(...orange);
        pdf.setLineWidth(0.7);
        pdf.line(20, 55, 190, 55);

        // DASHBOARD OVERVIEW
        pdf.setTextColor(...lightOrange);
        pdf.setFontSize(14);
        pdf.setFont("helvetica", "bold");
        pdf.text("DASHBOARD OVERVIEW", 20, 68);

        const statistics = [
            [
                "Total Users",
                document.getElementById("totalUsers")?.textContent || "0"
            ],
            [
                "Total Assessments",
                document.getElementById("totalAssessments")?.textContent || "0"
            ],
            [
                "Total Certificates",
                document.getElementById("totalCertificates")?.textContent || "0"
            ],
            [
                "Average Score",
                document.getElementById("averageScore")?.textContent || "0%"
            ]
        ];

        let y = 82;

        statistics.forEach((item, index) => {

            pdf.setFillColor(...card);
            pdf.roundedRect(20, y - 7, 170, 16, 3, 3, "F");

            pdf.setFillColor(...orange);
            pdf.roundedRect(20, y - 7, 3, 16, 1, 1, "F");

            pdf.setTextColor(...offWhite);
            pdf.setFontSize(11);
            pdf.setFont("helvetica", "normal");
            pdf.text(item[0], 29, y + 3);

            pdf.setTextColor(...lightOrange);
            pdf.setFont("helvetica", "bold");
            pdf.text(String(item[1]), 180, y + 3, {
                align: "right"
            });

            y += 23;
        });

        // SKILL-WISE ANALYTICS
        pdf.setTextColor(...lightOrange);
        pdf.setFontSize(14);
        pdf.setFont("helvetica", "bold");
        pdf.text("SKILL-WISE ANALYTICS", 20, 185);

        const skills = [
            "Digital Marketing",
            "Graphic Designing",
            "Website Designing",
            "Video Editing"
        ];

        y = 200;

        skills.forEach(skill => {

            const skillResults = assessmentResultsCache.filter(
                result => result.skill_name === skill
            );

            const count = skillResults.length;

            const totalScore = skillResults.reduce(
                (sum, result) => sum + (Number(result.score) || 0),
                0
            );

            const average = count
                ? Math.round(totalScore / count)
                : 0;

            pdf.setFillColor(...cardLight);
            pdf.roundedRect(20, y - 6, 170, 10, 2, 2, "F");

            pdf.setTextColor(...offWhite);
            pdf.setFontSize(9);
            pdf.setFont("helvetica", "normal");
            pdf.text(skill, 25, y);

            pdf.setTextColor(...lightOrange);
            pdf.setFont("helvetica", "bold");

            pdf.text(
                "Assessments: " + count + " | Average: " + average + "%",
                185,
                y,
                { align: "right" }
            );

            y += 13;
        });

        // FOOTER DIVIDER
        pdf.setDrawColor(...orange);
        pdf.setLineWidth(0.7);
        pdf.line(20, 265, 190, 265);

        // FOOTER BRAND
        pdf.setTextColor(...lightOrange);
        pdf.setFontSize(9);
        pdf.setFont("helvetica", "bold");

        pdf.text(
            "TALENTPROOF AI | Prove Your Skills. Show Your Talent.",
            pageWidth / 2,
            275,
            { align: "center" }
        );

        pdf.setTextColor(...muted);
        pdf.setFont("helvetica", "normal");

        pdf.text(
            "Generated automatically by Admin Dashboard",
            pageWidth / 2,
            282,
            { align: "center" }
        );

        // DOWNLOAD PDF
        pdf.save("TALENTPROOF-AI-Admin-Analytics.pdf");

    });
}
/* ==========================================
   USER PROFILE DETAILS MODAL
========================================== */

const userDetailsModal = document.getElementById("userDetailsModal");
const userDetailsBody = document.getElementById("userDetailsBody");
const closeUserModal = document.getElementById("closeUserModal");

// VIEW USER DETAILS
document.addEventListener("click", async function (event) {

    const viewButton = event.target.closest(".view-user-btn");

    if (!viewButton) return;

    const userId = viewButton.dataset.userId;

    if (!userId) {
        alert("User ID not found.");
        return;
    }

    const userRow = viewButton.closest("tr");
    const userName = userRow.cells[0].textContent.trim();
    const userEmail = userRow.cells[1].textContent.trim();

    userDetailsModal.style.display = "flex";

    userDetailsBody.innerHTML = `
        <p>Loading user details...</p>
    `;

    try {

        const resultsResponse = await fetch(
            `${SUPABASE_URL}/rest/v1/results?user_id=eq.${encodeURIComponent(userId)}&select=skill_name,score,created_at&order=created_at.desc`,
            {
                method: "GET",
                headers
            }
        );

        if (!resultsResponse.ok) {
            throw new Error(await resultsResponse.text());
        }

        const results = await resultsResponse.json();

        const certificatesResponse = await fetch(
            `${SUPABASE_URL}/rest/v1/certificates?user_id=eq.${encodeURIComponent(userId)}&select=certificate_id,skill_name,score,issue_date&order=created_at.desc`,
            {
                method: "GET",
                headers
            }
        );

        if (!certificatesResponse.ok) {
            throw new Error(await certificatesResponse.text());
        }

        const certificates = await certificatesResponse.json();

        const averageScore = results.length
            ? Math.round(
                results.reduce((total, item) => total + Number(item.score || 0), 0) / results.length
            )
            : 0;

        const safe = value => String(value ?? "")
            .replace(/[&<>"']/g, character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[character]);

        userDetailsBody.innerHTML = `
            <h3>Student Information</h3>

            <p><strong>Name:</strong> ${safe(userName)}</p>
            <p><strong>Email:</strong> ${safe(userEmail)}</p>

            <h3>Performance Summary</h3>

            <p><strong>Total Assessments:</strong> ${results.length}</p>
            <p><strong>Average Score:</strong> ${averageScore}%</p>
            <p><strong>Certificates Earned:</strong> ${certificates.length}</p>

            <h3>Assessment History</h3>

            ${
                results.length
                ? results.map(item => `
                    <p>
                        <strong>${safe(item.skill_name || "Skill")}:</strong>
                        ${safe(item.score)}%
                        <br>
                        <small>${safe(item.created_at ? new Date(item.created_at).toLocaleDateString() : "Date unavailable")}</small>
                    </p>
                `).join("")
                : "<p>No assessment records found.</p>"
            }

            <h3>Certificates</h3>

            ${
                certificates.length
                ? certificates.map(item => `
                    <p>
                        <strong>${safe(item.skill_name || "Skill")}</strong>
                        — ${safe(item.score)}%
                        <br>
                        <small>Certificate ID: ${safe(item.certificate_id)}</small>
                    </p>
                `).join("")
                : "<p>No certificates earned yet.</p>"
            }
        `;

    } catch (error) {

        console.error("User details error:", error);

        userDetailsBody.innerHTML = `
            <p>Unable to load user details.</p>
            <p>Please check the browser console and Supabase permissions.</p>
        `;
    }

});


// CLOSE MODAL BUTTON
if (closeUserModal) {
    closeUserModal.addEventListener("click", function () {
        userDetailsModal.style.display = "none";
    });
}


// CLOSE MODAL WHEN CLICKING OUTSIDE
if (userDetailsModal) {
    userDetailsModal.addEventListener("click", function (event) {
        if (event.target === userDetailsModal) {
            userDetailsModal.style.display = "none";
        }
    });
}
/* ==========================================
   ACTIVATE / SUSPEND USER ACCOUNT
========================================== */

document.addEventListener("click", async function (event) {

    const button = event.target.closest(".toggle-user-status-btn");

    if (!button) return;

    const userId = button.dataset.userId;
    const currentStatus = button.dataset.currentStatus;

    const newStatus =
        currentStatus === "Active" ? "Suspended" : "Active";

    const confirmAction = confirm(
        `Are you sure you want to ${newStatus === "Suspended" ? "suspend" : "activate"} this user?`
    );

    if (!confirmAction) return;

    button.disabled = true;
    button.textContent = "Please wait...";

    try {

        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/user_account_status?on_conflict=user_id`,
            {
                method: "POST",
                headers: {
                    ...headers,
                    "Content-Type": "application/json",
                    "Prefer": "resolution=merge-duplicates,return=minimal"
                },
                body: JSON.stringify({
                    user_id: userId,
                    account_status: newStatus,
                    updated_at: new Date().toISOString()
                })
            }
        );

        if (!response.ok) {
            throw new Error(await response.text());
        }

        alert(`User account status updated to ${newStatus}.`);

        await loadUsers();

    } catch (error) {

        console.error("Account status update error:", error);

        alert("Unable to update user status. Please check permissions.");

        button.disabled = false;
        button.textContent =
            currentStatus === "Active" ? "Suspend" : "Activate";
    }

});