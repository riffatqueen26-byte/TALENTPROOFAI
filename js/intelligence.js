
import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from "./config.js";

import { renderSkillRadar } from "./intelligence-radar.js";

// ======================================
// TALENTPROOF AI - SKILL INTELLIGENCE
// ======================================

const accessToken = sessionStorage.getItem("talentproof_access_token");

const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const reportContent = document.getElementById("reportContent");

const skillNames = [
    "Digital Marketing",
    "Graphic Designing",
    "Website Designing",
    "Video Editing"
];

const careerSuggestions = {
    "Digital Marketing": [
        "Digital Marketing Assistant",
        "SEO Assistant",
        "Social Media Coordinator"
    ],
    "Graphic Designing": [
        "Junior Graphic Designer",
        "Visual Content Designer",
        "Creative Design Assistant"
    ],
    "Website Designing": [
        "Junior Web Designer",
        "Frontend Development Trainee",
        "Website Design Assistant"
    ],
    "Video Editing": [
        "Junior Video Editor",
        "Social Media Video Editor",
        "Content Editing Assistant"
    ]
};

let intelligenceData = null;

function showError(message) {
    loadingState.classList.add("hidden");
    reportContent.classList.add("hidden");
    errorState.textContent = message;
    errorState.classList.remove("hidden");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

async function supabaseRequest(endpoint) {
    const response = await fetch(`${SUPABASE_URL}${endpoint}`, {
        headers: {
            apikey: SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json"
        }
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Supabase request failed.");
    }

    return response.json();
}

async function loadIntelligenceReport() {
    if (!accessToken) {
        window.location.replace("auth.html");
        return;
    }

    try {
        // 1. Get logged-in student
        const user = await supabaseRequest("/auth/v1/user");

        if (!user || !user.id) {
            throw new Error("Unable to identify your account. Please login again.");
        }

        const studentName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email ||
            "Student";

        document.getElementById("studentName").textContent =
            `Student: ${studentName}`;

        document.getElementById("reportDate").textContent =
            `Report Date: ${new Date().toLocaleDateString()}`;

        // 2. Get this student's assessment results only
        const results = await supabaseRequest(
            `/rest/v1/results?select=score,skill_name,created_at&user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc`
        );

        if (!Array.isArray(results)) {
            throw new Error("Unable to load assessment results.");
        }

        // 3. Prepare skill analysis
        const validResults = results.filter(result => {
            const score = Number(result.score);

            return (
                skillNames.includes(result.skill_name) &&
                Number.isFinite(score) &&
                score >= 0 &&
                score <= 100
            );
        });

        const skillStats = skillNames.map(skill => {
            const skillResults = validResults.filter(
                result => result.skill_name === skill
            );

            const average = skillResults.length
                ? skillResults.reduce(
                    (total, result) => total + Number(result.score), 0
                ) / skillResults.length
                : null;

            return {
                name: skill,
                attempts: skillResults.length,
                average: average === null ? null : Math.round(average),
                best: skillResults.length
                    ? Math.max(...skillResults.map(r => Number(r.score)))
                    : null
            };
        });

        const attemptedSkills = skillStats.filter(
            skill => skill.average !== null
        );

        const overallAverage = validResults.length
            ? Math.round(
                validResults.reduce(
                    (total, result) => total + Number(result.score), 0
                ) / validResults.length
            )
            : null;

        const sortedSkills = [...attemptedSkills].sort(
            (a, b) => b.average - a.average
        );

        const strongest = sortedSkills[0] || null;
        const weakest = sortedSkills[sortedSkills.length - 1] || null;

        intelligenceData = {
            studentName,
            validResults,
            skillStats,
            overallAverage,
            strongest,
            weakest,
            attemptedSkills
        };

        renderReport(intelligenceData);

    } catch (error) {
        console.error("Intelligence Report Error:", error);
        showError(
            "Unable to generate your report. Please check your login and try again."
        );
    }
}

// ======================================
// RENDER REPORT
// ======================================

function renderReport(data) {
    loadingState.classList.add("hidden");
    errorState.classList.add("hidden");
    reportContent.classList.remove("hidden");

    const {
        skillStats,
        overallAverage,
        strongest,
        weakest,
        validResults,
        attemptedSkills
    } = data;

    document.getElementById("assessmentCount").textContent =
        `${validResults.length} valid assessments completed`;

    if (overallAverage === null) {
        document.getElementById("overallScore").textContent = "--";
        document.getElementById("overallMessage").textContent =
            "Complete your first assessment to unlock your intelligence score.";
        document.getElementById("overallProgress").style.width = "0%";
    } else {
        document.getElementById("overallScore").textContent =
            `${overallAverage}%`;

        document.getElementById("overallProgress").style.width =
            `${overallAverage}%`;

        document.getElementById("overallMessage").textContent =
            overallAverage >= 85
                ? "Excellent performance! Keep developing your skills."
                : overallAverage >= 70
                    ? "Good progress! Continue improving your skills."
                    : overallAverage >= 50
                        ? "You are progressing. Consistent practice can help."
                        : "Focus on practice and review your learning fundamentals.";
    }

    document.getElementById("strongestSkill").textContent =
        strongest ? strongest.name : "Not enough data";

    document.getElementById("strongestScore").textContent =
        strongest ? `${strongest.average}%` : "--";

    document.getElementById("weakestSkill").textContent =
        weakest ? weakest.name : "Not enough data";

    document.getElementById("weakestScore").textContent =
        weakest ? `${weakest.average}%` : "--";

    renderSkillAnalysis(skillStats);
    renderSkillRadar(skillStats);
    renderRoadmap(skillStats, weakest);
    renderCareerPaths(attemptedSkills);
    renderNextAssessment(skillStats, weakest);
}

// ======================================
// SKILL-WISE PERFORMANCE
// ======================================

function renderSkillAnalysis(skillStats) {
    const container = document.getElementById("skillAnalysis");

    container.innerHTML = skillStats.map(skill => {
        const hasData = skill.average !== null;
        const score = hasData ? skill.average : 0;

        return `
            <article class="skill-card">
                <h3>${escapeHTML(skill.name)}</h3>

                <div class="skill-meta">
                    <span>${skill.attempts} assessment(s)</span>
                    <strong>${hasData ? `${score}% average` : "Not attempted"}</strong>
                </div>

                <div class="progress-track">
                    <div class="progress-fill" style="width:${score}%"></div>
                </div>

                <p class="muted">
                    ${hasData
                        ? `Best score: ${skill.best}%`
                        : "Complete this skill assessment to see your performance."}
                </p>
            </article>
        `;
    }).join("");
}

// ======================================
// PERSONALIZED ROADMAP
// ======================================

function renderRoadmap(skillStats, weakest) {
    const container = document.getElementById("roadmap");

    const roadmap = [];

    if (!weakest) {
        roadmap.push({
            title: "Start Your First Assessment",
            description:
                "Attempt an assessment to establish your starting performance and unlock personalized recommendations."
        });
    } else {
        roadmap.push({
            title: `Focus on ${weakest.name}`,
            description:
                `Your current average is ${weakest.average}%. Review the concepts you find difficult and practice regularly.`
        });

        if (weakest.average < 50) {
            roadmap.push({
                title: "Strengthen Your Fundamentals",
                description:
                    "Review beginner-level concepts, learn the basics step by step, and practice before attempting another assessment."
            });
        } else if (weakest.average < 70) {
            roadmap.push({
                title: "Improve Through Practice",
                description:
                    "Work on the topics where you lost marks and repeat practice exercises to improve accuracy."
            });
        } else {
            roadmap.push({
                title: "Move Towards Advanced Learning",
                description:
                    "Your performance is encouraging. Explore advanced concepts and apply your knowledge in practical projects."
            });
        }
    }

    const unattempted = skillStats.filter(skill => skill.attempts === 0);

    if (unattempted.length) {
        roadmap.push({
            title: "Explore Another Skill",
            description:
                `You have not attempted ${unattempted.map(s => s.name).join(", ")} yet. Take an assessment to understand your current level.`
        });
    } else {
        roadmap.push({
            title: "Maintain Consistent Progress",
            description:
                "Continue practicing all four skills and compare your future results to track improvement."
        });
    }

    roadmap.push({
        title: "Build Practical Projects",
        description:
            "Apply your learning through small projects, portfolio work and practical exercises. Assessment scores alone do not establish job readiness."
    });

    container.innerHTML = roadmap.map((item, index) => `
        <article class="roadmap-item">
            <div class="roadmap-number">0${index + 1}</div>
            <div>
                <h3>${escapeHTML(item.title)}</h3>
                <p>${escapeHTML(item.description)}</p>
            </div>
        </article>
    `).join("");
}

// ======================================
// POTENTIAL CAREER PATHS
// ======================================

function renderCareerPaths(attemptedSkills) {
    const container = document.getElementById("careerPaths");

    if (!attemptedSkills.length) {
        container.innerHTML = `
            <article class="career-card">
                <h3>Career suggestions locked</h3>
                <p>Complete at least one skill assessment to receive potential career directions.</p>
            </article>
        `;
        return;
    }

    const sorted = [...attemptedSkills].sort(
        (a, b) => b.average - a.average
    );

    container.innerHTML = sorted.map(skill => {
        const careers = careerSuggestions[skill.name] || [];

        return `
            <article class="career-card">
                <h3>${escapeHTML(skill.name)}</h3>
                <p>Assessment average: ${skill.average}%</p>
                <p>Explore: ${careers.map(escapeHTML).join(" • ")}</p>
            </article>
        `;
    }).join("");
}

// ======================================
// NEXT ASSESSMENT
// ======================================

function renderNextAssessment(skillStats, weakest) {
    const unattempted = skillStats.find(skill => skill.attempts === 0);

    let recommendedSkill = null;
    let message = "";

    if (unattempted) {
        recommendedSkill = unattempted.name;
        message = `You have not attempted ${recommendedSkill} yet. Take this assessment to discover your current skill level.`;
    } else if (weakest) {
        recommendedSkill = weakest.name;
        message = `Your current improvement priority is ${recommendedSkill}. Attempt it again after reviewing the relevant topics.`;
    } else {
        recommendedSkill = "Digital Marketing";
        message = "Start your first assessment to begin your skill intelligence journey.";
    }

    document.getElementById("nextRecommendation").textContent = message;

    document.getElementById("nextAssessmentBtn").onclick = () => {
        window.location.href =
            `assessment.html?skill=${encodeURIComponent(recommendedSkill)}`;
    };
}


// ======================================
// DOWNLOAD PDF REPORT - FUTURE 2050 THEME
// ======================================

document.getElementById("downloadReportBtn").addEventListener("click", () => {

    if (!intelligenceData) {
        return;
    }

    const PDF = window.jspdf?.jsPDF;

    if (!PDF) {
        document.getElementById("pdfMessage").textContent =
            "PDF library not found. Please check the jsPDF file path.";
        return;
    }

    const data = intelligenceData;
    const pdf = new PDF();

    // TALENTPROOF AI COLOR THEME
    const colors = {
        navy: [8, 13, 25],
        panel: [18, 28, 45],
        panelLight: [23, 35, 56],
        orange: [255, 150, 56],
        pink: [237, 79, 196],
        cyan: [32, 201, 232],
        white: [245, 247, 255],
        muted: [170, 181, 201],
        border: [40, 58, 79]
    };

    const pageWidth = 210;
    const pageHeight = 297;
    const left = 15;
    const right = 195;
    let y = 0;

    // ======================================
    // PAGE BACKGROUND
    // ======================================

    function drawBackground() {
        pdf.setFillColor(...colors.navy);
        pdf.rect(0, 0, pageWidth, pageHeight, "F");

        // Top decorative color strips
        pdf.setFillColor(...colors.orange);
        pdf.rect(0, 0, 70, 2, "F");

        pdf.setFillColor(...colors.pink);
        pdf.rect(70, 0, 70, 2, "F");

        pdf.setFillColor(...colors.cyan);
        pdf.rect(140, 0, 70, 2, "F");

        // Footer line
        pdf.setDrawColor(...colors.border);
        pdf.setLineWidth(0.4);
        pdf.line(left, 282, right, 282);
    }

    // ======================================
    // PAGE HEADER
    // ======================================

    function drawHeader() {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(19);

        pdf.setTextColor(...colors.white);
        pdf.text("TALENT", left, 17);

        const talentWidth = pdf.getTextWidth("TALENT");

        pdf.setTextColor(...colors.orange);
        pdf.text("PROOF", left + talentWidth, 17);

        const proofWidth = pdf.getTextWidth("PROOF");

        pdf.setTextColor(...colors.white);
        pdf.text(" AI", left + talentWidth + proofWidth, 17);

        pdf.setFontSize(7);
        pdf.setTextColor(...colors.cyan);
        pdf.text("FUTURE 2050  |  SKILL INTELLIGENCE", left, 23);
    }

    // ======================================
    // PAGE FOOTER
    // ======================================

    function drawFooter() {
        const totalPages = pdf.internal.getNumberOfPages();

        for (let i = 1; i <= totalPages; i++) {
            pdf.setPage(i);

            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(8);
            pdf.setTextColor(...colors.muted);

            pdf.text(
                "TALENTPROOF AI  |  Discover Your Skills. Build Your Future.",
                left,
                289
            );

            pdf.setTextColor(...colors.cyan);
            pdf.text(
                `PAGE ${i} / ${totalPages}`,
                right,
                289,
                { align: "right" }
            );
        }
    }

    // ======================================
    // NEW PAGE
    // ======================================

    function newPage() {
        pdf.addPage();
        drawBackground();
        drawHeader();
        y = 36;
    }

    function checkSpace(requiredHeight = 15) {
        if (y + requiredHeight > 270) {
            newPage();
        }
    }

    // ======================================
    // SECTION HEADING
    // ======================================

    function sectionHeading(title, color = colors.orange) {
        checkSpace(20);

        pdf.setFillColor(...colors.panel);
        pdf.roundedRect(left, y - 6, 180, 12, 2, 2, "F");

        pdf.setFillColor(...color);
        pdf.roundedRect(left, y - 6, 2, 12, 1, 1, "F");

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.setTextColor(...color);

        pdf.text(title, left + 6, y + 2);

        y += 17;
    }

    // ======================================
    // WRAPPED TEXT
    // ======================================

    function addText(text, options = {}) {
        const fontSize = options.fontSize || 9;
        const color = options.color || colors.white;
        const indent = options.indent || 0;
        const width = options.width || 175;

        pdf.setFont("helvetica", options.bold ? "bold" : "normal");
        pdf.setFontSize(fontSize);
        pdf.setTextColor(...color);

        const lines = pdf.splitTextToSize(
            String(text),
            width
        );

        const lineHeight = fontSize * 0.48 + 2;
        const requiredHeight = lines.length * lineHeight + 3;

        checkSpace(requiredHeight);

        pdf.text(lines, left + indent, y);

        y += requiredHeight;
    }

    // ======================================
    // SKILL CARD
    // ======================================

    function skillCard(skill) {
        const score = skill.average === null
            ? "Not attempted"
            : `${skill.average}%`;

        checkSpace(29);

        pdf.setFillColor(...colors.panel);
        pdf.setDrawColor(...colors.border);

        pdf.roundedRect(
            left,
            y - 5,
            180,
            25,
            3,
            3,
            "FD"
        );

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);
        pdf.setTextColor(...colors.white);

        pdf.text(skill.name, left + 6, y + 4);

        pdf.setFont("helvetica", "bold");
        pdf.setTextColor(...colors.cyan);

        pdf.text(score, right - 6, y + 4, {
            align: "right"
        });

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(...colors.muted);

        pdf.text(
            `Assessments completed: ${skill.attempts}`,
            left + 6,
            y + 13
        );

        if (skill.best !== null) {
            pdf.text(
                `Best score: ${skill.best}%`,
                right - 6,
                y + 13,
                { align: "right" }
            );
        }

        // Progress bar
        const progress = skill.average === null
            ? 0
            : skill.average;

        pdf.setFillColor(...colors.panelLight);
        pdf.roundedRect(
            left + 6,
            y + 17,
            168,
            2,
            1,
            1,
            "F"
        );

        if (progress > 0) {
            pdf.setFillColor(...colors.orange);

            pdf.roundedRect(
                left + 6,
                y + 17,
                168 * progress / 100,
                2,
                1,
                1,
                "F"
            );
        }

        y += 32;
    }

    // ======================================
    // FIRST PAGE
    // ======================================

    drawBackground();
    drawHeader();

    y = 42;

    pdf.setFillColor(...colors.panel);
    pdf.roundedRect(left, y, 180, 35, 4, 4, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(16);
    pdf.setTextColor(...colors.white);

    pdf.text("SKILL INTELLIGENCE", left + 7, y + 13);

    pdf.setTextColor(...colors.orange);
    pdf.text("REPORT", left + 7, y + 22);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(...colors.muted);

    pdf.text(
        "AI-POWERED PERFORMANCE ANALYSIS",
        left + 7,
        y + 29
    );

    y += 47;

    // Student details
    addText(`Student: ${data.studentName}`, {
        fontSize: 10,
        bold: true
    });

    addText(`Report Date: ${new Date().toLocaleDateString()}`, {
        fontSize: 9,
        color: colors.muted
    });

    y += 5;

    // ======================================
    // OVERALL PERFORMANCE
    // ======================================

    sectionHeading("01 / OVERALL PERFORMANCE", colors.cyan);

    pdf.setFillColor(...colors.panel);
    pdf.roundedRect(left, y - 5, 180, 37, 3, 3, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(21);

    pdf.setTextColor(...colors.orange);

    pdf.text(
        data.overallAverage === null
            ? "--"
            : `${data.overallAverage}%`,
        left + 8,
        y + 12
    );

    pdf.setFontSize(9);
    pdf.setTextColor(...colors.white);

    pdf.text("OVERALL INTELLIGENCE SCORE", left + 8, y + 21);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(...colors.muted);

    pdf.text(
        `Total Assessments: ${data.validResults.length}`,
        right - 7,
        y + 12,
        { align: "right" }
    );

    y += 43;

    // ======================================
    // SKILL ANALYSIS
    // ======================================

    sectionHeading("02 / SKILL-WISE ANALYSIS", colors.orange);

    data.skillStats.forEach(skill => {
        skillCard(skill);
    });

    y += 3;

    // ======================================
    // STRONGEST AND WEAKEST SKILLS
    // ======================================

    sectionHeading("03 / PERFORMANCE HIGHLIGHTS", colors.pink);

    const highlights = [
        {
            title: "Strongest Skill",
            value: data.strongest
                ? `${data.strongest.name} (${data.strongest.average}%)`
                : "Not enough data",
            color: colors.cyan
        },
        {
            title: "Improvement Priority",
            value: data.weakest
                ? `${data.weakest.name} (${data.weakest.average}%)`
                : "Not enough data",
            color: colors.orange
        }
    ];

    highlights.forEach(item => {
        checkSpace(22);

        pdf.setFillColor(...colors.panel);
        pdf.roundedRect(left, y - 5, 180, 18, 2, 2, "F");

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9);
        pdf.setTextColor(...item.color);

        pdf.text(item.title, left + 5, y + 2);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(...colors.white);

        const valueLines = pdf.splitTextToSize(item.value, 105);

        pdf.text(valueLines, right - 5, y + 2, {
            align: "right"
        });

        y += 23;
    });

    // ======================================
    // CAREER EXPLORATION
    // ======================================

    y += 3;

    sectionHeading("04 / CAREER EXPLORATION", colors.cyan);

    if (!data.attemptedSkills.length) {
        addText(
            "Complete at least one skill assessment to unlock potential career suggestions.",
            { color: colors.muted }
        );
    } else {
        data.attemptedSkills.forEach(skill => {

            const careers = careerSuggestions[skill.name] || [];

            checkSpace(18);

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(9);
            pdf.setTextColor(...colors.orange);

            pdf.text(skill.name, left, y);

            y += 6;

            addText(
                `Assessment average: ${skill.average}%`,
                { fontSize: 8, color: colors.cyan }
            );

            addText(
                `Explore: ${careers.join(", ")}`,
                { fontSize: 8, color: colors.white }
            );

            y += 3;
        });
    }

    // ======================================
    // IMPORTANT NOTE
    // ======================================

    y += 3;

    sectionHeading("05 / IMPORTANT NOTE", colors.pink);

    addText(
        "This report is based on recorded assessment scores. Career paths are exploratory suggestions and do not guarantee professional qualification or job readiness. Continue learning, practicing and building practical projects.",
        {
            fontSize: 8,
            color: colors.muted
        }
    );

    // ======================================
    // FOOTER ON ALL PAGES
    // ======================================

    drawFooter();

    // ======================================
    // DOWNLOAD PDF
    // ======================================

    pdf.save("TALENTPROOF-AI-Intelligence-Report.pdf");

    document.getElementById("pdfMessage").textContent =
        "Your updated Skill Intelligence Report PDF has been generated successfully.";

});


// ======================================
// START
// ======================================

loadIntelligenceReport();
