
// ==========================================
// TALENTPROOF AI
// PUBLIC CERTIFICATE VERIFICATION SYSTEM
// ==========================================

import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from "./config.js";

// ==========================================
// 1. HTML ELEMENTS
// ==========================================

const verificationForm = document.getElementById("verificationForm");
const certificateInput = document.getElementById("certificateID");
const verifyBtn = document.getElementById("verifyBtn");
const resultArea = document.getElementById("verificationResult");
const currentYear = document.getElementById("currentYear");

// Footer year
if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}

// ==========================================
// 2. HTML ESCAPING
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
// 3. VERIFY CERTIFICATE
// ==========================================

verificationForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const certificateID = certificateInput.value.trim().toUpperCase();

    if (!certificateID) {
        resultArea.innerHTML = `
            <div class="result-error">
                Please enter a Certificate ID.
            </div>
        `;
        return;
    }

    // Loading state
    verifyBtn.disabled = true;
    verifyBtn.textContent = "Verifying...";

    resultArea.innerHTML = `
        <div class="result-loading">
            Checking certificate details...
        </div>
    `;

    try {

        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/rpc/verify_certificate`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
                },

                body: JSON.stringify({
                    p_certificate_id: certificateID
                })
            }
        );

        if (!response.ok) {
            const errorDetails = await response.text();
            throw new Error(errorDetails);
        }

        const data = await response.json();

        // Certificate not found
        if (!Array.isArray(data) || data.length === 0) {

            resultArea.innerHTML = `
                <div class="result-error">

                    <h3>✖ Certificate Not Found</h3>

                    <p>
                        This Certificate ID does not exist
                        in the TALENTPROOF AI database.
                    </p>

                </div>
            `;

            return;
        }

        // Verified certificate
        const certificate = data[0];

        resultArea.innerHTML = `

            <div class="result-success">

                <h3>✔ Certificate Successfully Verified</h3>

                <p>
                    <strong>Certificate ID:</strong>
                    ${escapeHTML(certificate.certificate_id)}
                </p>

                <p>
                    <strong>Student Name:</strong>
                    ${escapeHTML(certificate.student_name)}
                </p>

                <p>
                    <strong>Skill:</strong>
                    ${escapeHTML(certificate.skill_name)}
                </p>

                <p>
                    <strong>Achievement Score:</strong>
                    ${escapeHTML(certificate.score)}%
                </p>

                <p>
                    <strong>Issue Date:</strong>
                    ${escapeHTML(certificate.issue_date)}
                </p>

            </div>

        `;

    } catch (error) {

        console.error("Verification Error:", error);

        resultArea.innerHTML = `
            <div class="result-error">

                <h3>Verification Error</h3>

                <p>
                    Certificate verify nahi ho saka.
                    Please try again.
                </p>

                <p>
                    ${escapeHTML(error.message)}
                </p>

            </div>
        `;

    } finally {

        verifyBtn.disabled = false;
        verifyBtn.textContent = "Verify Certificate";

    }

});

// ==========================================
// 4. SYSTEM READY
// ==========================================

console.log("TALENTPROOF AI Certificate Verification Ready!");
