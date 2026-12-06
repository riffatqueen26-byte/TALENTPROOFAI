
/* ==========================================
   TALENTPROOF AI
   50 ASSESSMENTS - FUTURE 2050 SYSTEM
========================================== */

import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from "./config.js";

import { assessmentCatalog } from "./assessment-catalog.js";

// ==========================================
// 1. LOGIN CHECK
// ==========================================

const accessToken = sessionStorage.getItem("talentproof_access_token");

if (!accessToken) {
    alert("Please login first!");
    window.location.replace("auth.html");
}

// ==========================================
// 2. HTML ELEMENTS
// ==========================================

const startButtons = document.querySelectorAll(".start-btn[data-skill]");
const logoutBtn = document.getElementById("logoutBtn");
const currentYear = document.getElementById("currentYear");

const assessmentGrid = document.getElementById("assessmentGrid");
const assessmentSelection = document.getElementById("assessmentSelection");
const assessmentList = document.getElementById("assessmentList");

const selectedSkillTitle = document.getElementById("selectedSkillTitle");
const selectedSkillDescription = document.getElementById("selectedSkillDescription");
const backToSkillsBtn = document.getElementById("backToSkillsBtn");

const assessmentArea = document.getElementById("quizArea");

if (!assessmentArea) {
    throw new Error("quizArea not found in assessment.html");
}

// ==========================================
// 3. HTML ESCAPING
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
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
// 4. QUIZ VARIABLES
// ==========================================

let selectedSkill = "";
let selectedAssessment = null;
let currentQuestion = 0;
let userAnswers = [];
let currentQuestions = [];
let currentSavedResultId = null;

// ==========================================
// 5. SHOW SKILLS
// ==========================================

function showSkillSelection() {
    selectedSkill = "";
    selectedAssessment = null;
    currentQuestions = [];
    userAnswers = [];
    currentQuestion = 0;

    window.currentQuestionSetId = null;

    assessmentArea.innerHTML = "";

    if (assessmentSelection) {
        assessmentSelection.hidden = true;
    }

    if (assessmentGrid) {
        assessmentGrid.hidden = false;
    }

    document.querySelector(".skills-section")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ==========================================
// 6. SHOW AVAILABLE ASSESSMENTS
// ==========================================

function showAssessments(skillName) {
    selectedSkill = skillName;

    const availableAssessments = assessmentCatalog.filter(
        item => item.skillName === skillName
    );

    if (!availableAssessments.length) {
        alert("No assessments available for this skill.");
        return;
    }

    assessmentArea.innerHTML = "";

    assessmentGrid.hidden = true;
    assessmentSelection.hidden = false;

    selectedSkillTitle.textContent = skillName;
    selectedSkillDescription.textContent =
        `${availableAssessments.length} assessments available. Select one to begin your 10-question challenge.`;

    assessmentList.innerHTML = availableAssessments.map(item => `
        <div class="assessment-card">

            <span class="section-tag">
                ${escapeHTML(item.difficulty)}
            </span>

            <h3>${escapeHTML(item.title)}</h3>

            <p>${escapeHTML(item.skillName)}</p>

            <p>10 Questions</p>

            <button
                type="button"
                class="start-btn select-assessment-btn"
                data-assessment-id="${escapeHTML(item.id)}">

                Start Assessment →

            </button>

        </div>
    `).join("");

    assessmentSelection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ==========================================
// 7. SKILL BUTTONS
// ==========================================

startButtons.forEach(button => {
    button.addEventListener("click", () => {
        showAssessments(button.dataset.skill);
    });
});

if (backToSkillsBtn) {
    backToSkillsBtn.addEventListener("click", showSkillSelection);
}

// ==========================================
// 8. START SELECTED ASSESSMENT
// ==========================================

async function startSelectedAssessment(assessment, button) {

    selectedAssessment = assessment;
    selectedSkill = assessment.skillName;

    button.disabled = true;
    button.textContent = "Generating AI Questions...";

    try {

        // GET LOGGED-IN USER

        const userResponse = await fetch(
            `${SUPABASE_URL}/auth/v1/user`,
            {
                headers: {
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`
                }
            }
        );

        if (!userResponse.ok) {
            throw new Error("Session expired. Please login again.");
        }

        const user = await userResponse.json();

        if (!user?.id) {
            throw new Error("User information not found.");
        }

        // REQUEST AI QUESTIONS

        const response = await fetch(
            "http://localhost:5000/api/generate-questions",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    skillName: assessment.skillName,
                    assessmentId: assessment.id,
                    assessmentTitle: assessment.title,
                    difficulty: assessment.difficulty
                })
            }
        );

        const aiData = await response.json();

        if (!response.ok || aiData.status !== "success") {
            throw new Error(
                aiData.message || "AI question generation failed."
            );
        }

        // VALIDATE EXACTLY 10 QUESTIONS

        if (
            !Array.isArray(aiData.questions) ||
            aiData.questions.length !== 10
        ) {
            throw new Error("AI must generate exactly 10 questions.");
        }

        aiData.questions.forEach((question, index) => {

            if (
                !question.question ||
                !Array.isArray(question.options) ||
                question.options.length !== 4 ||
                !Number.isInteger(Number(question.answer)) ||
                Number(question.answer) < 0 ||
                Number(question.answer) > 3
            ) {
                throw new Error(
                    `Invalid question format at question ${index + 1}.`
                );
            }

        });

        // SAVE QUESTIONS IN SUPABASE

        const saveResponse = await fetch(
            `${SUPABASE_URL}/rest/v1/assessment_questions?select=id`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`,
                    "Prefer": "return=representation"
                },
                body: JSON.stringify({
                    user_id: user.id,
                    skill_name: assessment.skillName,
                    assessment_id: assessment.id,
                    assessment_title: assessment.title,
                    difficulty: assessment.difficulty,
                    questions: aiData.questions
                })
            }
        );

        if (!saveResponse.ok) {
            throw new Error(await saveResponse.text());
        }

        const savedRows = await saveResponse.json();
        const savedSet = savedRows?.[0];

        if (!savedSet?.id) {
            throw new Error("Question set ID was not returned by Supabase.");
        }

        window.currentQuestionSetId = savedSet.id;

        currentQuestions = aiData.questions;
        currentQuestion = 0;
        userAnswers = new Array(10).fill(null);

        assessmentSelection.hidden = true;

        displayQuestion();

        assessmentArea.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {

        console.error("Assessment Error:", error);

        alert(
            "Assessment start nahi ho saka.\n\n" +
            error.message
        );

    } finally {

        button.disabled = false;
        button.textContent = "Start Assessment →";

    }
}

// ==========================================
// 9. ASSESSMENT LIST CLICK
// ==========================================

assessmentList.addEventListener("click", event => {

    const button = event.target.closest(".select-assessment-btn");

    if (!button) return;

    const assessment = assessmentCatalog.find(
        item => item.id === button.dataset.assessmentId
    );

    if (!assessment) {
        alert("Assessment not found.");
        return;
    }

    startSelectedAssessment(assessment, button);
});

// ==========================================
// 10. DISPLAY QUESTION
// ==========================================

function displayQuestion() {

    const question = currentQuestions[currentQuestion];

    if (!question) {
        alert("Question could not be loaded.");
        return;
    }

    const progress = ((currentQuestion + 1) / 10) * 100;

    assessmentArea.innerHTML = `

        <div class="quiz-card">

            <div class="quiz-top">

                <div>
                    <span class="quiz-label">
                        TALENTPROOF AI ASSESSMENT
                    </span>

                    <h2>${escapeHTML(selectedAssessment.title)}</h2>

                    <p>${escapeHTML(selectedAssessment.difficulty)} Level</p>
                </div>

                <span class="question-counter">
                    Question ${currentQuestion + 1} / 10
                </span>

            </div>

            <div class="progress-container">
                <div class="progress-bar">
                    <div class="progress-fill" style="width:${progress}%"></div>
                </div>
            </div>

            <h3 class="question-title">
                ${escapeHTML(question.question)}
            </h3>

            <div class="options-list">

                ${question.options.map((option, index) => `
                    <button
                        type="button"
                        class="option-btn ${
                            Number(userAnswers[currentQuestion]) === index
                                ? "selected"
                                : ""
                        }"
                        data-index="${index}">

                        <span class="option-letter">
                            ${String.fromCharCode(65 + index)}
                        </span>

                        <span class="option-text">
                            ${escapeHTML(option)}
                        </span>

                    </button>
                `).join("")}

            </div>

            <div class="quiz-navigation">

                <button
                    id="previousBtn"
                    class="nav-btn secondary"
                    type="button"
                    ${currentQuestion === 0 ? "disabled" : ""}>

                    ← Previous

                </button>

                <button
                    id="nextBtn"
                    class="nav-btn primary"
                    type="button">

                    ${
                        currentQuestion === 9
                            ? "Submit Assessment"
                            : "Next Question →"
                    }

                </button>

            </div>

        </div>
    `;

    // SELECT ANSWER

    assessmentArea.querySelectorAll(".option-btn").forEach(button => {

        button.addEventListener("click", () => {

            userAnswers[currentQuestion] = Number(button.dataset.index);

            assessmentArea.querySelectorAll(".option-btn").forEach(option => {
                option.classList.remove("selected");
            });

            button.classList.add("selected");

        });

    });

    // PREVIOUS

    document.getElementById("previousBtn").addEventListener("click", () => {

        if (currentQuestion > 0) {
            currentQuestion--;
            displayQuestion();
        }

    });

    // NEXT / SUBMIT

    document.getElementById("nextBtn").addEventListener("click", async () => {

        if (userAnswers[currentQuestion] === null) {
            alert("Please select an answer first.");
            return;
        }

        if (currentQuestion < 9) {

            currentQuestion++;
            displayQuestion();

        } else {

            const button = document.getElementById("nextBtn");

            button.disabled = true;
            button.textContent = "Generating Your Report...";

            await submitAssessment();

        }

    });
}

// ==========================================
// 11. CERTIFICATE LOGO
// ==========================================

function loadCertificateLogo(src) {

    return new Promise((resolve, reject) => {

        const logo = new Image();

        logo.onload = () => resolve(logo);
        logo.onerror = () => reject(
            new Error("Certificate logo could not be loaded.")
        );

        logo.src = src;

    });
}

// ==========================================
// 12. FUTURE 2050 CERTIFICATE PDF
// ==========================================

async function downloadCertificate(skillName, assessmentTitle, score, resultId) {

    if (!resultId) {
        alert("Assessment result abhi save nahi hua. Please wait.");
        return;
    }
    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("PDF library load nahi hui. Page refresh karein.");
        return;
    }

    if (score < 70) {
        alert("Certificate ke liye kam az kam 70% score zaroori hai.");
        return;
    }

    let user;

    try {

        user = JSON.parse(
            sessionStorage.getItem("talentproof_user")
        );

    } catch (error) {

        alert("User information invalid hai. Please login again.");
        return;

    }

    if (!user?.id) {
        alert("User information nahi mili. Please login again.");
        return;
    }

    const studentName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.full_name ||
        user.name ||
        user.email ||
        "TALENTPROOF AI Student";

   let certificateID =
        "TPAI-" +
        Date.now().toString().slice(-8) +
        "-" +
        Math.random().toString(36).substring(2, 6).toUpperCase();

    const issueDate = new Date().toISOString().split("T")[0];

    try {

        // ==========================================
// SAVE OR REUSE CERTIFICATE
// ==========================================

// Check whether this result already has a certificate.

const existingResponse = await fetch(
    `${SUPABASE_URL}/rest/v1/certificates` +
    `?select=certificate_id` +
    `&user_id=eq.${encodeURIComponent(user.id)}` +
    `&result_id=eq.${encodeURIComponent(resultId)}` +
    `&limit=1`,
    {
        method: "GET",
        headers: {
            "apikey": SUPABASE_PUBLISHABLE_KEY,
            "Authorization": `Bearer ${accessToken}`
        }
    }
);

if (!existingResponse.ok) {
    throw new Error(await existingResponse.text());
}

const existingCertificates = await existingResponse.json();

if (existingCertificates.length > 0) {

    // Reuse existing certificate; do not create a duplicate.
    certificateID = existingCertificates[0].certificate_id;

} else {

    // Create a new certificate linked to its exact result.

    const response = await fetch(
        `${SUPABASE_URL}/rest/v1/certificates`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": SUPABASE_PUBLISHABLE_KEY,
                "Authorization": `Bearer ${accessToken}`,
                "Prefer": "return=minimal"
            },
            body: JSON.stringify({
                certificate_id: certificateID,
                result_id: resultId,
                user_id: user.id,
                student_name: studentName,
                skill_name: skillName,
                assessment_id: selectedAssessment.id,
                assessment_title: assessmentTitle,
                score: score
            })
        }
    );

    if (!response.ok) {
        throw new Error(await response.text());
    }

}

        // CREATE PDF

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF("landscape", "mm", "a4");

        const colors = {
            black: [9, 13, 24],
            charcoal: [21, 29, 46],
            orange: [255, 138, 36],
            cyan: [0, 229, 255],
            purple: [167, 139, 250],
            pink: [255, 79, 216],
            white: [244, 247, 255],
            muted: [167, 177, 197]
        };

        pdf.setFillColor(...colors.black);
        pdf.rect(0, 0, 297, 210, "F");

        pdf.setFillColor(...colors.charcoal);
        pdf.roundedRect(15, 15, 267, 180, 4, 4, "F");

        pdf.setDrawColor(...colors.cyan);
        pdf.setLineWidth(1.5);
        pdf.rect(8, 8, 281, 194);

        pdf.setDrawColor(...colors.purple);
        pdf.setLineWidth(0.7);
        pdf.rect(13, 13, 271, 184);

        pdf.setDrawColor(...colors.orange);
        pdf.line(65, 23, 115, 23);

        pdf.setDrawColor(...colors.pink);
        pdf.line(182, 23, 232, 23);

        // LOGO

        try {

            const logo = await loadCertificateLogo(
                new URL("../images/talentproof-logo-mark.png", import.meta.url).href
            );

            pdf.addImage(logo, "PNG", 139.5, 16, 18, 18);

        } catch (error) {

            console.warn("Certificate logo loading failed:", error);

        }

        // BRAND

        pdf.setTextColor(...colors.orange);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(19);

        pdf.text("TALENTPROOF AI", 148.5, 43, {
            align: "center"
        });

        pdf.setDrawColor(...colors.cyan);
        pdf.line(105, 48, 192, 48);

        // HEADING

        pdf.setTextColor(...colors.white);
        pdf.setFontSize(21);

        pdf.text("CERTIFICATE OF ACHIEVEMENT", 148.5, 65, {
            align: "center"
        });

        // SUBTITLE

        pdf.setTextColor(...colors.muted);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(12);

        pdf.text(
            "This certificate is proudly presented to",
            148.5,
            82,
            { align: "center" }
        );

        // STUDENT

        pdf.setTextColor(...colors.cyan);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(25);

        pdf.text(
            String(studentName).substring(0, 45),
            148.5,
            103,
            { align: "center", maxWidth: 240 }
        );

        // DESCRIPTION

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(13);

        pdf.text(
            "For successfully completing the skills assessment in",
            148.5,
            120,
            { align: "center" }
        );

        // SKILL

        pdf.setTextColor(...colors.orange);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(21);

       pdf.text(String(assessmentTitle), 148.5, 137, {
    align: "center",
    maxWidth: 240
});

        // SCORE

        pdf.setTextColor(...colors.pink);
        pdf.setFontSize(18);

        pdf.text(
            "Achievement Score: " + score + "%",
            148.5,
            155,
            { align: "center" }
        );

        // DATE AND ID

        pdf.setTextColor(...colors.muted);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        pdf.text("Issue Date: " + issueDate, 25, 174);
        pdf.text("Certificate ID: " + certificateID, 25, 184);

        // SIGNATURE

        pdf.setDrawColor(...colors.cyan);
        pdf.line(220, 174, 270, 174);

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "bold");

        pdf.text("TALENTPROOF AI", 245, 182, {
            align: "center"
        });

        // FOOTER

        pdf.setDrawColor(...colors.purple);
        pdf.line(100, 190, 197, 190);

        pdf.setTextColor(...colors.muted);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);

        pdf.text(
            "Practice assessment achievement certificate. Not an accredited qualification.",
            148.5,
            195,
            { align: "center" }
        );

        pdf.save("TALENTPROOF-Certificate-" + certificateID + ".pdf");

        alert("Congratulations! Your certificate has been generated.");

    } catch (error) {

        console.error("Certificate Error:", error);

        alert(
            "Certificate generate nahi ho saka.\n\n" +
            error.message
        );

    }
}

// ==========================================
// 13. SUBMIT ASSESSMENT AND GENERATE REPORT
// ==========================================

async function submitAssessment() {

    const totalQuestions = currentQuestions.length;

    const correctQuestions = currentQuestions.filter(
        (question, index) =>
            Number(question.answer) === Number(userAnswers[index])
    );

    const incorrectQuestions = currentQuestions.filter(
        (question, index) =>
            Number(question.answer) !== Number(userAnswers[index])
    );

    const correctAnswers = correctQuestions.length;
    const incorrectAnswers = incorrectQuestions.length;

    const percentage = Math.round(
        (correctAnswers / totalQuestions) * 100
    );

    const accuracy = percentage;

    // PERFORMANCE LEVEL

    let performanceLevel = "";
    let achievementBadge = "";
    let performanceMessage = "";
    let nextMission = "";
    let insightTitle = "";

    if (percentage >= 90) {

        performanceLevel = "MASTER";
        achievementBadge = "🏆 ELITE ACHIEVER";
        performanceMessage = "Exceptional work! You have demonstrated outstanding knowledge.";
        nextMission = "Challenge yourself with advanced real-world projects and build your professional portfolio.";
        insightTitle = "Outstanding Skill Mastery";

    } else if (percentage >= 80) {

        performanceLevel = "ADVANCED";
        achievementBadge = "💎 ADVANCED ACHIEVER";
        performanceMessage = "Excellent performance! Your understanding is strong.";
        nextMission = "Explore advanced concepts and apply your knowledge to practical projects.";
        insightTitle = "Strong Skill Intelligence";

    } else if (percentage >= 70) {

        performanceLevel = "PROFICIENT";
        achievementBadge = "🚀 SKILLED ACHIEVER";
        performanceMessage = "Great achievement! You have demonstrated a good understanding.";
        nextMission = "Practice more challenging tasks and strengthen your practical experience.";
        insightTitle = "Good Knowledge Foundation";

    } else if (percentage >= 50) {

        performanceLevel = "DEVELOPING";
        achievementBadge = "⚡ RISING TALENT";
        performanceMessage = "You are making progress! Focus on the concepts you missed.";
        nextMission = "Review the fundamentals and practice regularly.";
        insightTitle = "Your Skills Are Growing";

    } else {

        performanceLevel = "BEGINNER";
        achievementBadge = "🌱 FUTURE TALENT";
        performanceMessage = "Every expert starts somewhere! Keep learning and improving.";
        nextMission = "Start with basic concepts and build your knowledge step by step.";
        insightTitle = "Your Learning Journey Starts Here";

    }

    // SMART INSIGHT

    const smartInsight =
        `Your ${selectedSkill} performance is ${percentage}%. ` +
        `Review missed topics and continue practicing to improve your skills.`;

    // STRENGTHS

    const strengthsHTML = correctQuestions.length
        ? correctQuestions.map(question => `
            <li>
                <span class="feedback-check">✓</span>
                <span>${escapeHTML(question.question)}</span>
            </li>
        `).join("")
        : `<li>Keep learning and practicing to discover your strengths.</li>`;

    // IMPROVEMENTS

    const improvementsHTML = incorrectQuestions.length
        ? incorrectQuestions.map(question => `
            <li>
                <div class="improvement-question">
                    ${escapeHTML(question.question)}
                </div>

                <p class="correct-answer">
                    <strong>Correct Answer:</strong>
                    ${escapeHTML(question.options[Number(question.answer)])}
                </p>

                ${
                    question.explanation
                        ? `<p class="improvement-explanation">${escapeHTML(question.explanation)}</p>`
                        : ""
                }
            </li>
        `).join("")
        : `<li>Perfect! You answered every question correctly.</li>`;

    // RESULT SCREEN

    assessmentArea.innerHTML = `

        <div class="result-card future-result elite-result">

            <div class="result-header">

                <div class="result-icon-wrap">
                    <span class="result-icon">🏆</span>
                </div>

                <span class="result-eyebrow">
                    TALENTPROOF AI · INTELLIGENCE SYSTEM
                </span>

                <h2>You've Completed Your Mission!</h2>

                <p class="result-skill">
                    ${escapeHTML(selectedSkill)}
                </p>

                <h3>${escapeHTML(selectedAssessment.title)}</h3>

                <p>${escapeHTML(selectedAssessment.difficulty)} Level</p>

                <div class="result-status">
                    <span class="status-dot"></span>
                    ASSESSMENT COMPLETED SUCCESSFULLY
                </div>

                <div class="achievement-badge">
                    ${achievementBadge}
                </div>

            </div>

            <div class="score-section">

                <div class="score-circle" style="--score:${percentage}%">

                    <div class="score-inner">
                        <span class="score-number">${percentage}%</span>
                        <span class="score-caption">TOTAL SCORE</span>
                    </div>

                </div>

                <div class="score-details">

                    <span class="score-label">YOUR SKILL PERFORMANCE</span>

                    <h3>${correctAnswers} <span>/ ${totalQuestions}</span></h3>

                    <p>Questions Answered Correctly</p>

                    <div class="score-progress-track">
                        <div class="score-progress-fill" style="width:${percentage}%"></div>
                    </div>

                    <span class="score-progress-label">
                        ${percentage}% PERFORMANCE ACHIEVED
                    </span>

                </div>

            </div>

            <div class="elite-stats-grid">

                <div class="elite-stat-card">
                    <span class="elite-stat-icon">✓</span>
                    <strong>${correctAnswers}</strong>
                    <span>Correct Answers</span>
                </div>

                <div class="elite-stat-card">
                    <span class="elite-stat-icon">✕</span>
                    <strong>${incorrectAnswers}</strong>
                    <span>Incorrect Answers</span>
                </div>

                <div class="elite-stat-card">
                    <span class="elite-stat-icon">◎</span>
                    <strong>${accuracy}%</strong>
                    <span>Accuracy Rate</span>
                </div>

                <div class="elite-stat-card">
                    <span class="elite-stat-icon">◈</span>
                    <strong>${totalQuestions}</strong>
                    <span>Total Questions</span>
                </div>

            </div>

            <div class="smart-performance">

                <span class="performance-icon">✦</span>

                <div class="performance-content">

                    <span class="performance-label">
                        YOUR ACHIEVEMENT LEVEL
                    </span>

                    <h3>${performanceLevel}</h3>

                    <p>${escapeHTML(performanceMessage)}</p>

                </div>

            </div>

            <div class="ai-insight-panel">

                <div class="ai-insight-top">

                    <span class="ai-insight-icon">✧</span>

                    <div>
                        <span class="ai-insight-label">
                            TALENTPROOF SMART INSIGHT
                        </span>

                        <h3>${insightTitle}</h3>
                    </div>

                </div>

                <p>${escapeHTML(smartInsight)}</p>

            </div>

            <div class="result-feedback-grid">

                <div class="feedback-section strengths-card">

                    <div class="feedback-heading">
                        <span class="feedback-heading-icon">✦</span>

                        <div>
                            <h3>Your Strengths</h3>
                            <p>Concepts you answered correctly</p>
                        </div>
                    </div>

                    <ul>${strengthsHTML}</ul>

                </div>

                <div class="feedback-section improvements-card">

                    <div class="feedback-heading">
                        <span class="feedback-heading-icon">◎</span>

                        <div>
                            <h3>Growth Opportunities</h3>
                            <p>Concepts that need attention</p>
                        </div>
                    </div>

                    <ul>${improvementsHTML}</ul>

                </div>

            </div>

            <div class="recommendation-panel">

                <div class="recommendation-icon">🚀</div>

                <div>
                    <span class="recommendation-label">
                        YOUR NEXT LEVEL STARTS HERE
                    </span>

                    <h3>Next Learning Mission</h3>

                    <p>${escapeHTML(nextMission)}</p>
                </div>

            </div>

            ${
                percentage >= 70
                    ? `
                        <div class="certificate-unlocked">
                            <span>🎓</span>
                            <div>
                                <strong>Achievement Certificate Unlocked!</strong>
                                <p>You have achieved the required score to download your certificate.</p>
                            </div>
                        </div>
                    `
                    : `
                        <div class="certificate-notice">
                            <strong>Certificate Not Yet Unlocked</strong>
                            <p>You need at least 70% to unlock your achievement certificate.</p>
                        </div>
                    `
            }

            <p class="result-note">
                ⓘ This is a skill assessment practice result and not an accredited professional certification.
            </p>

            <div class="result-actions">

                ${
                    percentage >= 70
                        ? `
                            <button
                                id="certificateBtn"
                                class="nav-btn primary certificate-action"
                                type="button">
                                🎓 Download Achievement Certificate
                            </button>
                        `
                        : ""
                }

                <div class="result-secondary-actions">

                    <button id="retryBtn" class="nav-btn primary" type="button">
                        ↻ Retake Assessment
                    </button>

                    <button id="backBtn" class="nav-btn secondary" type="button">
                        ← Explore Other Assessments
                    </button>

                </div>

            </div>

            <div class="result-footer-line">
                <span>TALENTPROOF AI</span>
                <span>FUTURE 2050 · PROVE YOUR POTENTIAL</span>
            </div>

        </div>
    `;

    // SCORE ANIMATION

    requestAnimationFrame(() => {

        const scoreCircle = assessmentArea.querySelector(".score-circle");

        if (scoreCircle) {
            scoreCircle.classList.add("score-animated");
        }

    });


    // ==========================================
    // CERTIFICATE BUTTON
    // ==========================================

    const certificateBtn = document.getElementById("certificateBtn");

    if (certificateBtn) {

        certificateBtn.disabled = true;
        certificateBtn.textContent = "Saving Assessment Result...";

        certificateBtn.addEventListener("click", async () => {

            if (!currentSavedResultId) {
                alert("Please wait. Assessment result is still saving.");
                return;
            }

            certificateBtn.disabled = true;
            certificateBtn.textContent = "Generating Certificate...";

            try {

                await downloadCertificate(
                    selectedSkill,
                    selectedAssessment.title,
                    percentage,
                    currentSavedResultId
                );

            } finally {

                certificateBtn.disabled = false;
                certificateBtn.textContent =
                    "🎓 Download Achievement Certificate";

            }

        });

    }

    // ==========================================
    // SAVE RESULT IN SUPABASE
    // ==========================================

    const retryBtn = document.getElementById("retryBtn");

    if (retryBtn) {
        retryBtn.disabled = true;
        retryBtn.textContent = "Saving Result...";
    }

    try {

        const savedUser = sessionStorage.getItem("talentproof_user");

        if (!savedUser) {
            throw new Error("User information not found. Please login again.");
        }

        const user = JSON.parse(savedUser);

        if (!user.id) {
            throw new Error("User ID not found.");
        }

        // Reset previous result ID
        currentSavedResultId = null;

        // Save result and return its ID

        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/results`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`,
                    "Prefer": "return=representation"
                },
                body: JSON.stringify({
                    user_id: user.id,
                    skill_name: selectedSkill,
                    assessment_id: selectedAssessment.id,
                    assessment_title: selectedAssessment.title,
                    difficulty: selectedAssessment.difficulty,
                    score: percentage,
                    question_set_id: window.currentQuestionSetId || null
                })
            }
        );

        if (!response.ok) {
            throw new Error(await response.text());
        }

        const savedResults = await response.json();

        currentSavedResultId = savedResults?.[0]?.id;

        if (!currentSavedResultId) {
            throw new Error(
                "Result saved, but its ID was not returned by Supabase."
            );
        }

        // Enable certificate after result is saved

        if (certificateBtn) {
            certificateBtn.disabled = false;
            certificateBtn.textContent =
                "🎓 Download Achievement Certificate";
        }

        console.log("Assessment result saved successfully!");
        console.log("Saved Result ID:", currentSavedResultId);

    } catch (error) {

        console.error("Result Save Error:", error);

        if (certificateBtn) {
            certificateBtn.disabled = true;
        }

        alert(
            "Assessment complete ho gaya, lekin result save nahi hua.\n\n" +
            error.message
        );

    } finally {

        if (retryBtn) {
            retryBtn.disabled = false;
            retryBtn.textContent = "↻ Retake Assessment";
        }

    }

    // ==========================================
    // RETAKE SAME ASSESSMENT
    // ==========================================

    if (retryBtn) {

        retryBtn.addEventListener("click", () => {

            const retryButton = assessmentList.querySelector(
                `[data-assessment-id="${selectedAssessment.id}"]`
            );

            assessmentArea.innerHTML = "";

            assessmentSelection.hidden = false;

            if (retryButton) {
                retryButton.click();
            }

        });

    }

    // ==========================================
    // BACK TO ASSESSMENTS
    // ==========================================

    document.getElementById("backBtn").addEventListener("click", () => {

        assessmentArea.innerHTML = "";

        assessmentSelection.hidden = false;

        assessmentSelection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });

}


    
    // ==========================================
    // RETAKE SAME ASSESSMENT
    // ==========================================

    if (retryBtn) {

        retryBtn.addEventListener("click", () => {

            const retryButton = assessmentList.querySelector(
                `[data-assessment-id="${selectedAssessment.id}"]`
            );

            assessmentArea.innerHTML = "";

            assessmentSelection.hidden = false;

            if (retryButton) {
                retryButton.click();
            }

        });

    }

    // ==========================================
    // BACK TO ASSESSMENTS
    // ==========================================

    document.getElementById("backBtn").addEventListener("click", () => {

        assessmentArea.innerHTML = "";

        assessmentSelection.hidden = false;

        assessmentSelection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });
// ==========================================
// 14. LOGOUT
// ==========================================

if (logoutBtn) {

    logoutBtn.addEventListener("click", async () => {

        logoutBtn.disabled = true;

        try {

            await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
                method: "POST",
                headers: {
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`
                }
            });

        } catch (error) {

            console.error("Logout error:", error);

        } finally {

            sessionStorage.removeItem("talentproof_access_token");
            sessionStorage.removeItem("talentproof_user");

            window.location.replace("auth.html");

        }

    });

}


// ==========================================
// 15. FOOTER YEAR
// ==========================================

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}


// ==========================================
// 16. SYSTEM READY
// ==========================================

console.log("TALENTPROOF AI - 50 Assessment System Ready!");
