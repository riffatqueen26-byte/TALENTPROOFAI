
/* ==========================================
   TALENTPROOF AI
   AI CAREER PREDICTOR 2050
   CAREER INTELLIGENCE ENGINE
========================================== */

import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from "./config.js";

// ==========================================
// 1. DOM ELEMENTS
// ==========================================

const studentName = document.getElementById("studentName");
const reportDate = document.getElementById("reportDate");

const generateBtn = document.getElementById("generatePredictionBtn");
const predictionMessage = document.getElementById("predictionMessage");

const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const predictionResults = document.getElementById("predictionResults");

const readinessScore = document.getElementById("readinessScore");
const readinessLevel = document.getElementById("readinessLevel");
const readinessMessage = document.getElementById("readinessMessage");
const readinessProgress = document.getElementById("readinessProgress");

const careerMatches = document.getElementById("careerMatches");
const skillGapAnalysis = document.getElementById("skillGapAnalysis");
const futureCareerTrends = document.getElementById("futureCareerTrends");
const careerRoadmap = document.getElementById("careerRoadmap");

const downloadBtn = document.getElementById("downloadCareerPDF");
const pdfMessage = document.getElementById("pdfMessage");

// ==========================================
// 2. SESSION CHECK
// ==========================================

const accessToken = sessionStorage.getItem(
    "talentproof_access_token"
);

if (!accessToken) {
    alert("Please login first!");
    window.location.replace("auth.html");
}

// ==========================================
// 3. GLOBAL DATA
// ==========================================

let currentStudent = null;
let studentResults = [];
let careerReport = null;

// ==========================================
// 4. SKILL DATABASE
// ==========================================

const skillNames = [
    "Digital Marketing",
    "Graphic Designing",
    "Website Designing",
    "Video Editing"
];

// ==========================================
// 5. CAREER DATABASE
// ==========================================

const careers = [

    {
        title: "AI Digital Marketing Strategist",
        description:
            "Plan intelligent marketing campaigns, analyze audiences and improve digital brand growth.",
        skills: {
            "Digital Marketing": 40,
            "Graphic Designing": 15,
            "Website Designing": 25,
            "Video Editing": 20
        },
        tags: [
            "AI Marketing",
            "SEO",
            "Automation"
        ],
        future: "High-potential emerging field"
    },

    {
        title: "Creative AI Designer",
        description:
            "Create modern visual identities, AI-assisted graphics and digital brand experiences.",
        skills: {
            "Digital Marketing": 15,
            "Graphic Designing": 45,
            "Website Designing": 20,
            "Video Editing": 20
        },
        tags: [
            "AI Design",
            "Branding",
            "Visual Creativity"
        ],
        future: "Emerging creative technology field"
    },

    {
        title: "Full Stack Web Developer",
        description:
            "Build interactive websites and digital applications using modern web technologies.",
        skills: {
            "Digital Marketing": 10,
            "Graphic Designing": 15,
            "Website Designing": 60,
            "Video Editing": 15
        },
        tags: [
            "Web Development",
            "JavaScript",
            "Digital Products"
        ],
        future: "Evolving technology career"
    },

    {
        title: "AI Video Content Creator",
        description:
            "Produce engaging videos, AI-powered visual stories and digital media campaigns.",
        skills: {
            "Digital Marketing": 20,
            "Graphic Designing": 20,
            "Website Designing": 10,
            "Video Editing": 50
        },
        tags: [
            "AI Video",
            "Content Creation",
            "Media"
        ],
        future: "Emerging digital media field"
    },

    {
        title: "Digital Brand Experience Designer",
        description:
            "Combine branding, web design and marketing to create consistent digital experiences.",
        skills: {
            "Digital Marketing": 30,
            "Graphic Designing": 30,
            "Website Designing": 30,
            "Video Editing": 10
        },
        tags: [
            "Brand Strategy",
            "UI Design",
            "Digital Experience"
        ],
        future: "Cross-disciplinary design field"
    },

    {
        title: "Social Media Creative Strategist",
        description:
            "Develop social media strategies with creative campaigns, graphics and video content.",
        skills: {
            "Digital Marketing": 40,
            "Graphic Designing": 25,
            "Website Designing": 10,
            "Video Editing": 25
        },
        tags: [
            "Social Media",
            "Creative Strategy",
            "Campaigns"
        ],
        future: "Evolving marketing career"
    }

];

// ==========================================
// 6. FUTURE CAREER TRENDS
// ==========================================

const futureTrends = [

    {
        title: "AI Marketing Specialist",
        description:
            "Use AI tools to support personalized marketing, audience research and campaign optimization.",
        tags: ["AI", "Marketing", "Automation"]
    },

    {
        title: "Generative AI Designer",
        description:
            "Create digital visuals and creative concepts using generative design technologies.",
        tags: ["Generative AI", "Graphics", "Branding"]
    },

    {
        title: "Immersive Web Experience Developer",
        description:
            "Develop interactive web experiences using modern interfaces and emerging technologies.",
        tags: ["Web", "UX", "Interactive Design"]
    },

    {
        title: "AI Multimedia Producer",
        description:
            "Combine video, graphics and AI-assisted production for digital storytelling.",
        tags: ["AI Video", "Media", "Creativity"]
    }

];

// ==========================================
// 7. HELPER FUNCTIONS
// ==========================================

function showError(message) {
    errorState.textContent = message;
    errorState.classList.remove("hidden");
}

function hideError() {
    errorState.textContent = "";
    errorState.classList.add("hidden");
}

function getAverage(values) {
    if (!values.length) return 0;

    return Math.round(
        values.reduce((total, value) => total + value, 0) /
        values.length
    );
}

function safeNumber(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) return 0;

    return Math.max(0, Math.min(100, number));
}

function escapeHTML(value) {
    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]
    );
}

// ==========================================
// 8. GET LOGGED-IN STUDENT
// ==========================================

async function loadStudent() {

    const response = await fetch(
        `${SUPABASE_URL}/auth/v1/user`,
        {
            headers: {
                apikey: SUPABASE_PUBLISHABLE_KEY,
                Authorization: `Bearer ${accessToken}`
            }
        }
    );

    if (!response.ok) {
        throw new Error("Unable to verify student login.");
    }

    currentStudent = await response.json();

    const name =
        currentStudent.user_metadata?.full_name ||
        currentStudent.user_metadata?.name ||
        currentStudent.email?.split("@")[0] ||
        "Student";

    studentName.textContent = name;

    reportDate.textContent =
        new Date().toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

    return currentStudent;
}

// ==========================================
// 9. LOAD ASSESSMENT RESULTS
// ==========================================

async function loadAssessmentResults() {

    const response = await fetch(
        `${SUPABASE_URL}/rest/v1/results?user_id=eq.${encodeURIComponent(currentStudent.id)}&select=skill_name,score,created_at&order=created_at.desc`,
        {
            headers: {
                apikey: SUPABASE_PUBLISHABLE_KEY,
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            }
        }
    );

    if (!response.ok) {
        throw new Error("Unable to load assessment results.");
    }

    studentResults = await response.json();

    if (!Array.isArray(studentResults) ||
        studentResults.length === 0) {

        throw new Error(
            "No completed assessments found. Please complete an assessment first."
        );
    }

    return studentResults;
}

// ==========================================
// 10. CALCULATE SKILL PERFORMANCE
// ==========================================

function calculateSkillPerformance() {

    const performance = {};

    skillNames.forEach(skill => {

        const scores = studentResults
            .filter(result =>
                result.skill_name?.trim().toLowerCase() ===
                skill.toLowerCase()
            )
            .map(result => safeNumber(result.score));

        performance[skill] = {
            average: getAverage(scores),
            attempts: scores.length
        };

    });

    return performance;
}

// ==========================================
// 11. CAREER MATCH CALCULATOR
// ==========================================

function calculateCareerMatches(performance) {

    return careers.map(career => {

        let weightedScore = 0;
        let totalWeight = 0;

        Object.entries(career.skills).forEach(
            ([skill, weight]) => {

                const score =
                    performance[skill]?.average || 0;

                weightedScore += score * weight;
                totalWeight += weight;

            }
        );

        const match = totalWeight
            ? Math.round(weightedScore / totalWeight)
            : 0;

        return {
            ...career,
            match
        };

    }).sort((a, b) => b.match - a.match);

}

// ==========================================
// 12. CAREER READINESS
// ==========================================

function calculateReadiness(performance) {

    const attemptedSkills = skillNames.filter(
        skill => performance[skill].attempts > 0
    );

    if (!attemptedSkills.length) return 0;

    const average = getAverage(
        attemptedSkills.map(
            skill => performance[skill].average
        )
    );

    const coverage = Math.round(
        attemptedSkills.length / skillNames.length * 100
    );

    return Math.round(
        average * 0.8 + coverage * 0.2
    );

}

// ==========================================
// 13. SKILL GAP ANALYSIS
// ==========================================

function generateSkillGaps(performance) {

    return skillNames.map(skill => {

        const data = performance[skill];

        let status = "Not Assessed";

        let recommendation =
            "Complete this skill assessment to receive a personalized recommendation.";

        if (data.attempts > 0) {

            if (data.average >= 80) {

                status = "Strong";

                recommendation =
                    "Maintain your performance and explore advanced projects.";

            } else if (data.average >= 60) {

                status = "Developing";

                recommendation =
                    "Practice regularly and improve your practical skills.";

            } else {

                status = "Needs Improvement";

                recommendation =
                    "Focus on fundamentals and complete targeted practice.";

            }
        }

        return {
            skill,
            score: data.average,
            attempts: data.attempts,
            status,
            recommendation
        };

    }).sort((a, b) => {

        if (a.attempts === 0 && b.attempts > 0) return -1;
        if (b.attempts === 0 && a.attempts > 0) return 1;

        return a.score - b.score;

    });

}

// ==========================================
// 14. CAREER ROADMAP
// ==========================================

function generateRoadmap(gaps, topCareer) {

    const prioritySkills = gaps
        .filter(item => item.attempts === 0 || item.score < 80)
        .slice(0, 3);

    const steps = [];

    steps.push({
        title: "Phase 1 — Strengthen Your Skills",
        description: prioritySkills.length
            ? `Focus on ${prioritySkills.map(item => item.skill).join(", ")} through structured learning and practical exercises.`
            : "Maintain your strong performance and explore advanced learning opportunities."
    });

    steps.push({
        title: "Phase 2 — Build Practical Projects",
        description:
            `Create portfolio projects related to ${topCareer.title}. Apply your knowledge to real-world challenges.`
    });

    steps.push({
        title: "Phase 3 — Develop Professional Experience",
        description:
            "Work on collaborative projects, internships or independent assignments to build practical experience."
    });

    steps.push({
        title: "Phase 4 — Continuous Future Learning",
        description:
            "Explore emerging AI tools, follow industry developments and keep updating your professional portfolio."
    });

    return steps;

}

// ==========================================
// 15. RENDER CAREER MATCHES
// ==========================================

function renderCareerMatches(matches) {

    careerMatches.innerHTML = matches
        .slice(0, 6)
        .map((career, index) => `

        <article class="career-card">

            <span class="eyebrow">
                CAREER MATCH #${index + 1}
            </span>

            <h3>${escapeHTML(career.title)}</h3>

            <div class="match-score">
                ${career.match}% Match
            </div>

            <p>${escapeHTML(career.description)}</p>

            <div>
                ${career.tags.map(tag => `
                    <span class="career-tag">
                        ${escapeHTML(tag)}
                    </span>
                `).join("")}
            </div>

            <p class="muted">
                ${escapeHTML(career.future)}
            </p>

        </article>

    `).join("");

}

// ==========================================
// 16. RENDER SKILL GAPS
// ==========================================

function renderSkillGaps(gaps) {

    skillGapAnalysis.innerHTML = gaps.map(item => `

        <article class="skill-card">

            <h3>${escapeHTML(item.skill)}</h3>

            <div class="match-score">
                ${item.attempts > 0
                    ? `${item.score}%`
                    : "Not Assessed"}
            </div>

            <p>
                Status: ${escapeHTML(item.status)}
            </p>

            <p>
                Assessments: ${item.attempts}
            </p>

            <p>
                ${escapeHTML(item.recommendation)}
            </p>

        </article>

    `).join("");

}

// ==========================================
// 17. RENDER FUTURE CAREERS
// ==========================================

function renderFutureTrends() {

    futureCareerTrends.innerHTML = futureTrends.map(
        trend => `

        <article class="career-card">

            <span class="eyebrow">
                FUTURE CAREER FIELD
            </span>

            <h3>${escapeHTML(trend.title)}</h3>

            <p>${escapeHTML(trend.description)}</p>

            <div>
                ${trend.tags.map(tag => `
                    <span class="career-tag">
                        ${escapeHTML(tag)}
                    </span>
                `).join("")}
            </div>

        </article>

    `).join("");

}

// ==========================================
// 18. RENDER ROADMAP
// ==========================================

function renderRoadmap(steps) {

    careerRoadmap.innerHTML = steps.map(
        step => `

        <article class="roadmap-item">

            <h3>
                ${escapeHTML(step.title)}
            </h3>

            <p>
                ${escapeHTML(step.description)}
            </p>

        </article>

    `).join("");

}

// ==========================================
// 19. GENERATE COMPLETE REPORT
// ==========================================

async function generateCareerPrediction() {

    hideError();

    predictionResults.classList.add("hidden");
    loadingState.classList.remove("hidden");

    generateBtn.disabled = true;

    generateBtn.textContent =
        "Analyzing Your Career...";

    predictionMessage.textContent = "";

    try {

        await loadStudent();
        await loadAssessmentResults();

        const performance =
            calculateSkillPerformance();

        const matches =
            calculateCareerMatches(performance);

        const gaps =
            generateSkillGaps(performance);

        const readiness =
            calculateReadiness(performance);

        const roadmap =
            generateRoadmap(gaps, matches[0]);

        let level = "Beginner";

        if (readiness >= 80) {
            level = "Strong Career Readiness";
        } else if (readiness >= 60) {
            level = "Developing Career Readiness";
        } else {
            level = "Early Career Preparation";
        }

        let message =
            "Continue building your skills through learning and practical experience.";

        if (readiness >= 80) {

            message =
                "Your assessment performance shows strong skill foundations. Build a portfolio and gain practical experience.";

        } else if (readiness >= 60) {

            message =
                "You have developing skills. Focus on your improvement areas and build practical projects.";

        }

        readinessScore.textContent =
            `${readiness}%`;

        readinessLevel.textContent = level;

        readinessMessage.textContent = message;

        readinessProgress.style.width =
            `${readiness}%`;

        renderCareerMatches(matches);
        renderSkillGaps(gaps);
        renderFutureTrends();
        renderRoadmap(roadmap);

        careerReport = {
            studentName: studentName.textContent,
            reportDate: reportDate.textContent,
            assessmentCount: studentResults.length,
            performance,
            matches,
            gaps,
            readiness,
            level,
            message,
            roadmap
        };

        predictionResults.classList.remove("hidden");

        predictionMessage.textContent =
            "Your career prediction report is ready!";

        predictionResults.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {

        console.error(
            "Career Prediction Error:",
            error
        );

        showError(error.message);

    } finally {

        loadingState.classList.add("hidden");

        generateBtn.disabled = false;

        generateBtn.textContent =
            "Generate AI Career Prediction →";

    }

}

// ==========================================
// 20. DOWNLOAD CAREER PDF
// ==========================================

function downloadCareerPDF() {

    if (!careerReport) {

        pdfMessage.textContent =
            "Please generate your career prediction first.";

        return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {

        pdfMessage.textContent =
            "PDF library not loaded. Please check the jsPDF file path.";

        return;
    }

    try {

        const { jsPDF } = window.jspdf;

        const doc = new jsPDF();

        const pageWidth =
            doc.internal.pageSize.getWidth();

        const pageHeight =
            doc.internal.pageSize.getHeight();

        const margin = 18;

        let y = 20;

        // ==================================
        // PAGE BACKGROUND
        // ==================================

        const paintBackground = () => {

            doc.setFillColor(8, 13, 25);

            doc.rect(
                0,
                0,
                pageWidth,
                pageHeight,
                "F"
            );

        };

        // ==================================
        // ADD NEW PAGE WHEN REQUIRED
        // ==================================

        const addPageIfNeeded = (space = 20) => {

            if (y + space > pageHeight - 18) {

                doc.addPage();

                paintBackground();

                y = 20;

            }

        };

        // ==================================
        // ADD TEXT
        // ==================================

        const addText = (
            text,
            size = 10,
            color = [220, 230, 245]
        ) => {

            doc.setFont("helvetica", "normal");

            doc.setFontSize(size);

            doc.setTextColor(...color);

            const lines = doc.splitTextToSize(
                String(text),
                pageWidth - margin * 2
            );

            addPageIfNeeded(
                lines.length * 6 + 5
            );

            doc.text(
                lines,
                margin,
                y
            );

            y += lines.length * 6 + 5;

        };

        // ==================================
        // ADD SECTION HEADING
        // ==================================

        const addHeading = (text) => {

            addPageIfNeeded(18);

            doc.setFont("helvetica", "bold");

            doc.setFontSize(15);

            doc.setTextColor(
                255,
                150,
                56
            );

            doc.text(
                text,
                margin,
                y
            );

            y += 10;

        };

        // ==================================
        // TITLE AND BRANDING
        // ==================================

        paintBackground();

        doc.setFont("helvetica", "bold");

        doc.setFontSize(23);

        doc.setTextColor(
            255,
            255,
            255
        );

        doc.text(
            "TALENT",
            margin,
            y
        );

        const talentWidth =
            doc.getTextWidth("TALENT");

        doc.setTextColor(
            255,
            150,
            56
        );

        doc.text(
            "PROOF",
            margin + talentWidth,
            y
        );

        const proofWidth =
            doc.getTextWidth("PROOF");

        doc.setTextColor(
            255,
            255,
            255
        );

        doc.text(
            " AI",
            margin + talentWidth + proofWidth,
            y
        );

        y += 12;

        doc.setFontSize(17);

        doc.setTextColor(
            32,
            201,
            232
        );

        doc.text(
            "AI CAREER PREDICTOR 2050",
            margin,
            y
        );

        y += 10;

        doc.setDrawColor(
            237,
            79,
            196
        );

        doc.line(
            margin,
            y,
            pageWidth - margin,
            y
        );

        y += 12;

        // ==================================
        // STUDENT INFORMATION
        // ==================================

        addText(
            `Student: ${careerReport.studentName}`,
            11,
            [255, 177, 92]
        );

        addText(
            `Report Date: ${careerReport.reportDate}`,
            10
        );

        addText(
            `Assessments Completed: ${careerReport.assessmentCount}`,
            10
        );

        // ==================================
        // 01. CAREER READINESS
        // ==================================

        addHeading(
            "01. CAREER READINESS"
        );

        addText(
            `Readiness Score: ${careerReport.readiness}%`,
            13,
            [32, 201, 232]
        );

        addText(
            `Readiness Level: ${careerReport.level}`
        );

        addText(
            careerReport.message
        );

        // ==================================
        // 02. RECOMMENDED CAREER PATHS
        // ==================================

        addHeading(
            "02. RECOMMENDED CAREER PATHS"
        );

        careerReport.matches.forEach(
            (career, index) => {

                addText(
                    `${index + 1}. ${career.title} — ${career.match}% Match`,
                    11,
                    [255, 177, 92]
                );

                addText(
                    career.description
                );

                addText(
                    `Skills: ${career.tags.join(", ")}`,
                    9
                );

            }
        );

        // ==================================
        // 03. SKILL GAP ANALYSIS
        // ==================================

        addHeading(
            "03. SKILL GAP ANALYSIS"
        );

        careerReport.gaps.forEach(item => {

            addText(
                `${item.skill}: ${item.attempts > 0
                    ? `${item.score}%`
                    : "Not Assessed"} — ${item.status}`,
                10,
                [32, 201, 232]
            );

            addText(
                item.recommendation,
                9
            );

        });

        // ==================================
        // 04. PERSONALIZED ROADMAP
        // ==================================

        addHeading(
            "04. PERSONALIZED CAREER ROADMAP"
        );

        careerReport.roadmap.forEach(
            (step, index) => {

                addText(
                    `${index + 1}. ${step.title}`,
                    11,
                    [255, 177, 92]
                );

                addText(
                    step.description
                );

            }
        );

        // ==================================
        // DISCLAIMER
        // ==================================

        addHeading(
            "IMPORTANT NOTE"
        );

        addText(
            "Career matches are estimates based on your completed skill assessments and the platform's career-matching rules. They are not guaranteed employment outcomes or predictions of actual job availability in 2050. Continue learning and gain practical experience."
        );

        // ==================================
        // FOOTERS ON ALL PAGES
        // IMPORTANT: DO NOT PAINT
        // BACKGROUND AGAIN IN THIS LOOP.
        // ==================================

        const pages =
            doc.internal.getNumberOfPages();

        for (
            let page = 1;
            page <= pages;
            page++
        ) {

            doc.setPage(page);

            doc.setFont("helvetica", "normal");

            doc.setFontSize(8);

            doc.setTextColor(
                170,
                181,
                201
            );

            doc.text(
                "TALENTPROOF AI | Discover Your Skills. Build Your Future.",
                margin,
                pageHeight - 10
            );

            doc.text(
                `Page ${page} of ${pages}`,
                pageWidth - margin,
                pageHeight - 10,
                {
                    align: "right"
                }
            );

        }

        // ==================================
        // SAVE PDF
        // ==================================

        doc.save(
            "TALENTPROOF_AI_Career_Prediction_2050.pdf"
        );

        pdfMessage.textContent =
            "Career Prediction PDF generated successfully!";

    } catch (error) {

        console.error(
            "Career PDF Error:",
            error
        );

        pdfMessage.textContent =
            "Unable to generate PDF. Please check the browser console.";

    }

}

// ==========================================
// 21. EVENT LISTENERS
// ==========================================

generateBtn.addEventListener(
    "click",
    generateCareerPrediction
);

downloadBtn.addEventListener(
    "click",
    downloadCareerPDF
);

// ==========================================
// 22. INITIAL PAGE LOAD
// ==========================================

async function initializeCareerPage() {

    try {

        await loadStudent();

    } catch (error) {

        console.error(error);

        showError(
            "Unable to load student information. Please login again."
        );

    }

}

initializeCareerPage();

// ==========================================
// END OF AI CAREER PREDICTOR 2050
// ==========================================
