
/* ==========================================
   TALENTPROOF AI
   DIGITAL SKILL PASSPORT
   INDIVIDUAL LANDSCAPE PASSPORT SYSTEM
   16:9 WEBSITE + PDF
   RESULT ID BASED CERTIFICATE MATCHING
========================================== */

import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from "./config.js";

// ==========================================
// 1. LOGIN CHECK
// ==========================================

const accessToken = sessionStorage.getItem("talentproof_access_token");

if (!accessToken) {
    alert("Please login first!");
    window.location.replace("auth.html");
    throw new Error("Login required.");
}

// ==========================================
// 2. DOM ELEMENTS
// ==========================================

const passportContainer = document.getElementById("assignmentPassports");
const loadingMessage = document.getElementById("passportLoading");
const errorMessage = document.getElementById("passportError");
const noPassports = document.getElementById("noPassports");

const totalPassports = document.getElementById("totalPassports");
const verifiedPassports = document.getElementById("verifiedPassports");
const completedPassports = document.getElementById("completedPassports");

// ==========================================
// 3. DATA STORAGE
// ==========================================

let passportRecords = [];
let currentUser = null;

// ==========================================
// 4. HTML SECURITY
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);

}

// ==========================================
// 5. SUPABASE HEADERS
// ==========================================

function getHeaders() {

    return {
        "apikey": SUPABASE_PUBLISHABLE_KEY,
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json"
    };

}

// ==========================================
// 6. GET CURRENT USER
// ==========================================

async function getCurrentUser() {

    const response = await fetch(
        `${SUPABASE_URL}/auth/v1/user`,
        {
            method: "GET",
            headers: getHeaders()
        }
    );

    if (!response.ok) {
        throw new Error("Unable to verify login session.");
    }

    currentUser = await response.json();

    return currentUser;
}

// ==========================================
// 7. LOAD ASSESSMENT RESULTS
// ==========================================

async function loadAssessmentResults() {

    const url =
        `${SUPABASE_URL}/rest/v1/results` +
        `?select=*` +
        `&user_id=eq.${encodeURIComponent(currentUser.id)}` +
        `&order=created_at.desc`;

    const response = await fetch(url, {
        method: "GET",
        headers: getHeaders()
    });

    if (!response.ok) {
        throw new Error("Unable to load assessment results.");
    }

    return await response.json();
}

// ==========================================
// 8. LOAD CERTIFICATES
// ==========================================

async function loadCertificates() {

    const url =
        `${SUPABASE_URL}/rest/v1/certificates` +
        `?select=*` +
        `&user_id=eq.${encodeURIComponent(currentUser.id)}` +
        `&order=created_at.desc`;

    const response = await fetch(url, {
        method: "GET",
        headers: getHeaders()
    });

    if (!response.ok) {
        throw new Error("Unable to load certificate records.");
    }

    return await response.json();
}


// ==========================================
// 9. MATCH CERTIFICATES
// RESULT ID + LEGACY TIMESTAMP MATCHING
// ==========================================

function normalize(value) {
    return String(value ?? "").trim().toLowerCase();
}

function findCertificate(result, certificates, usedCertificates) {

    // PRIORITY 1: Exact result_id match
    let matched = certificates.find(certificate => {

        return (
            certificate.result_id !== null &&
            certificate.result_id !== undefined &&
            String(certificate.result_id) === String(result.id) &&
            !usedCertificates.has(certificate.certificate_id)
        );

    });

    if (matched) {
        usedCertificates.add(matched.certificate_id);
        return matched;
    }

    // PRIORITY 2: Legacy records with assessment_id
    const assessmentMatches = certificates.filter(certificate => {

        return (
            !certificate.result_id &&
            certificate.assessment_id &&
            result.assessment_id &&
            String(certificate.assessment_id) ===
                String(result.assessment_id) &&
            normalize(certificate.skill_name) ===
                normalize(result.skill_name) &&
            Number(certificate.score) === Number(result.score) &&
            !usedCertificates.has(certificate.certificate_id)
        );

    });

    if (assessmentMatches.length === 1) {

        matched = assessmentMatches[0];

        usedCertificates.add(matched.certificate_id);

        return matched;
    }

    // PRIORITY 3: Old records with NULL assessment_id/title.
    // Match by skill, score and nearest creation time.
    // Only accept a certificate within 120 seconds.

    const resultTime = new Date(result.created_at).getTime();

    if (!Number.isFinite(resultTime)) {
        return null;
    }

    const legacyMatches = certificates
        .filter(certificate => {

            if (
                certificate.result_id ||
                certificate.assessment_id ||
                usedCertificates.has(certificate.certificate_id)
            ) {
                return false;
            }

            if (
                normalize(certificate.skill_name) !==
                normalize(result.skill_name)
            ) {
                return false;
            }

            if (Number(certificate.score) !== Number(result.score)) {
                return false;
            }

            const certificateTime =
                new Date(certificate.created_at).getTime();

            if (!Number.isFinite(certificateTime)) {
                return false;
            }

            const differenceSeconds =
                Math.abs(certificateTime - resultTime) / 1000;

            return differenceSeconds <= 120;

        })
        .sort((a, b) => {

            const timeA = Math.abs(
                new Date(a.created_at).getTime() - resultTime
            );

            const timeB = Math.abs(
                new Date(b.created_at).getTime() - resultTime
            );

            return timeA - timeB;

        });

    if (legacyMatches.length > 0) {

        matched = legacyMatches[0];

        usedCertificates.add(matched.certificate_id);

        return matched;
    }

    return null;
}


// ==========================================
// 10. FORMAT DATE
// ==========================================

function formatDate(dateValue) {

    if (!dateValue) {
        return "Date unavailable";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// ==========================================
// 11. UPDATE SUMMARY
// ==========================================

function updateSummary(records) {

    const verifiedCount = records.filter(
        record => record.certificate !== null
    ).length;

    totalPassports.textContent = records.length;
    verifiedPassports.textContent = verifiedCount;
    completedPassports.textContent = records.length;
}

// ==========================================
// 12. DISPLAY PASSPORT CARDS
// ==========================================

function displayPassports(records) {

    passportContainer.innerHTML = "";

    if (records.length === 0) {
        noPassports.style.display = "block";
        return;
    }

    noPassports.style.display = "none";

    records.forEach((record, index) => {

        const result = record.result;
        const certificate = record.certificate;

        const isVerified = Boolean(certificate);

        const statusClass = isVerified ? "verified" : "completed";
        const statusText = isVerified ? "VERIFIED" : "COMPLETED";

        const assessmentTitle =
            result.assessment_title || "Skill Assessment";

        const skillName =
            result.skill_name || "General Skill";

        const assessmentID =
            result.assessment_id || "Not Available";

        const score = Number(result.score) || 0;

        const certificateID = certificate
            ? certificate.certificate_id
            : "Not Issued";

        const issueDate = formatDate(
            certificate?.created_at || result.created_at
        );

        const card = document.createElement("div");

        card.className = "assignment-passport-card";

        card.innerHTML = `
            <div class="passport-card-top">

                <span class="passport-card-label">
                    DIGITAL SKILL PASSPORT
                </span>

                <span class="passport-status ${statusClass}">
                    ${statusText}
                </span>

            </div>

            <h3>${escapeHTML(assessmentTitle)}</h3>

            <div class="passport-skill-name">
                ${escapeHTML(skillName)}
            </div>

            <div class="passport-details">

                <div class="passport-detail-item">
                    <span>Assignment ID</span>
                    <strong>${escapeHTML(assessmentID)}</strong>
                </div>

                <div class="passport-detail-item">
                    <span>Assessment Score</span>
                    <strong class="passport-score">
                        ${escapeHTML(score)}%
                    </strong>
                </div>

                <div class="passport-detail-item">
                    <span>Completion Date</span>
                    <strong>${escapeHTML(formatDate(result.created_at))}</strong>
                </div>

                <div class="passport-detail-item">
                    <span>Passport Status</span>
                    <strong>${statusText}</strong>
                </div>

            </div>

            <div class="passport-certificate-info">

                Certificate ID:
                <strong>${escapeHTML(certificateID)}</strong>

                <br>

                Passport Issue Date:
                <strong>${escapeHTML(issueDate)}</strong>

            </div>

            <button
                class="passport-download-btn"
                data-index="${index}"
                type="button"
            >
                ↓ Download Individual Passport PDF
            </button>
        `;

        passportContainer.appendChild(card);
    });

    // PDF BUTTON EVENTS

    passportContainer
        .querySelectorAll(".passport-download-btn")
        .forEach(button => {

            button.addEventListener("click", () => {

                const index = Number(button.dataset.index);

                downloadIndividualPassport(index);
            });

        });
}

// ==========================================
// 13. DOWNLOAD INDIVIDUAL LANDSCAPE PDF
// ==========================================

function downloadIndividualPassport(index) {

    const record = passportRecords[index];

    if (!record) {
        alert("Passport record not found.");
        return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("PDF library not found. Check js/jspdf.umd.min.js");
        return;
    }

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [160, 90]
    });

    const result = record.result;
    const certificate = record.certificate;

    const studentName =
        certificate?.student_name ||
        currentUser.user_metadata?.full_name ||
        currentUser.user_metadata?.name ||
        currentUser.email ||
        "Student";

    const title = result.assessment_title || "Skill Assessment";
    const skill = result.skill_name || "General Skill";
    const score = Number(result.score) || 0;

    const assessmentID = result.assessment_id || "Not Available";

    const certificateID =
        certificate?.certificate_id || "Not Issued";

    const completionDate = formatDate(result.created_at);

    const passportDate = formatDate(
        certificate?.created_at || result.created_at
    );

    const isVerified = Boolean(certificate);

    // BACKGROUND

    doc.setFillColor(8, 13, 25);
    doc.rect(0, 0, 160, 90, "F");

    doc.setFillColor(255, 150, 56);
    doc.rect(0, 0, 55, 2, "F");

    doc.setFillColor(237, 79, 196);
    doc.rect(55, 0, 50, 2, "F");

    doc.setFillColor(32, 201, 232);
    doc.rect(105, 0, 55, 2, "F");

    // BORDER

    doc.setDrawColor(32, 201, 232);
    doc.setLineWidth(0.6);
    doc.roundedRect(3, 4, 154, 82, 3, 3, "S");

    // LEFT SECTION

    doc.setTextColor(32, 201, 232);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("TALENTPROOF AI", 10, 13);

    doc.setTextColor(255, 150, 56);
    doc.setFontSize(7);
    doc.text("DIGITAL SKILL PASSPORT", 10, 19);

    doc.setDrawColor(55, 75, 100);
    doc.line(10, 23, 73, 23);

    doc.setTextColor(170, 181, 201);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text("STUDENT NAME", 10, 30);

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);

    doc.text(
        doc.splitTextToSize(String(studentName), 62).slice(0, 2),
        10,
        36
    );

    doc.setTextColor(170, 181, 201);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text("SKILL", 10, 49);

    doc.setTextColor(32, 201, 232);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);

    doc.text(
        doc.splitTextToSize(String(skill), 62).slice(0, 2),
        10,
        55
    );

    doc.setTextColor(170, 181, 201);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text("ASSESSMENT SCORE", 10, 68);

    doc.setTextColor(255, 150, 56);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(`${score}%`, 10, 78);

    // SEPARATOR

    doc.setDrawColor(55, 75, 100);
    doc.line(78, 10, 78, 80);

    // RIGHT SECTION

    doc.setTextColor(170, 181, 201);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text("ASSESSMENT TITLE", 85, 14);

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);

    doc.text(
        doc.splitTextToSize(String(title), 62).slice(0, 2),
        85,
        20
    );

    doc.setTextColor(170, 181, 201);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text("ASSIGNMENT ID", 85, 34);

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);

    doc.text(
        doc.splitTextToSize(String(assessmentID), 62).slice(0, 2),
        85,
        40
    );

    doc.setTextColor(170, 181, 201);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text("CERTIFICATE ID", 85, 51);

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);

    doc.text(
        doc.splitTextToSize(String(certificateID), 62).slice(0, 2),
        85,
        57
    );

    doc.setTextColor(170, 181, 201);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text("PASSPORT STATUS", 85, 68);

    if (isVerified) {
        doc.setTextColor(53, 211, 154);
    } else {
        doc.setTextColor(255, 150, 56);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);

    doc.text(isVerified ? "VERIFIED" : "COMPLETED", 85, 75);

    // FOOTER

    doc.setTextColor(170, 181, 201);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);

    doc.text(`Completed: ${completionDate}`, 85, 81);
    doc.text(`Issued: ${passportDate}`, 125, 81);

    // SAVE

    const safeTitle = String(title)
        .replace(/[^a-z0-9]/gi, "_")
        .substring(0, 40);

    doc.save(`Skill_Passport_${safeTitle}.pdf`);
}

// ==========================================
// 14. INITIALIZE PASSPORT SYSTEM
// ==========================================

async function initializePassport() {

    try {

        loadingMessage.style.display = "block";
        errorMessage.style.display = "none";
        noPassports.style.display = "none";

        await getCurrentUser();

        const [results, certificates] = await Promise.all([
            loadAssessmentResults(),
            loadCertificates()
        ]);

        // LATEST ATTEMPT FOR EACH ASSIGNMENT
        // Old records without assessment_id
        // remain individually visible.

        const latestAssignments = new Map();

        results.forEach(result => {

            const key = result.assessment_id
                ? `assessment_${result.assessment_id}`
                : `result_${result.id}`;

            if (!latestAssignments.has(key)) {
                latestAssignments.set(key, result);
            }

        });

        const uniqueResults = Array.from(
            latestAssignments.values()
        );

        // MATCH CERTIFICATES USING result_id

        const usedCertificates = new Set();

        passportRecords = uniqueResults.map(result => {

            return {
                result: result,
                certificate: findCertificate(
                    result,
                    certificates,
                    usedCertificates
                )
            };

        });

        updateSummary(passportRecords);

        displayPassports(passportRecords);

    } catch (error) {

        console.error("Digital Passport Error:", error);

        errorMessage.textContent =
            error.message ||
            "Something went wrong while loading passports.";

        errorMessage.style.display = "block";

    } finally {

        loadingMessage.style.display = "none";

    }

}

// ==========================================
// 15. START
// ==========================================

initializePassport();
