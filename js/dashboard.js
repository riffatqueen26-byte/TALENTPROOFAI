
import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from "./config.js";

// =====================================
// TALENTPROOF AI - DASHBOARD
// FUTURE 2050 EDITION
// =====================================

const userName = document.getElementById("userName");
const logoutBtn = document.getElementById("logoutBtn");

const availableSkillsCount =
    document.getElementById("availableSkillsCount");

const assessmentsCompletedCount =
    document.getElementById("assessmentsCompletedCount");

const verifiedSkillsCount =
    document.getElementById("verifiedSkillsCount");

const accessToken =
    sessionStorage.getItem("talentproof_access_token");

const skillNames = [
    "Digital Marketing",
    "Graphic Designing",
    "Website Designing",
    "Video Editing"
];

// =====================================
// AUTHENTICATION CHECK
// =====================================

if (!accessToken) {
    window.location.replace("auth.html");
}

// =====================================
// CREATE DASHBOARD SECTION
// =====================================

function createResultsSection() {

    let section = document.getElementById("dynamicResults");

    if (!section) {

        section = document.createElement("section");
        section.id = "dynamicResults";
        section.className = "dynamic-results";

        const main = document.querySelector("main");
        const footer = document.querySelector(".footer");

        if (main) {
            main.appendChild(section);
        } else if (footer) {
            document.body.insertBefore(section, footer);
        } else {
            document.body.appendChild(section);
        }
    }

    return section;
}
// DOWNLOAD EXISTING FUTURE 2050 CERTIFICATE
// =====================================

async function downloadAchievementCertificate(certificate) {

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("PDF library load nahi hui. Please page refresh karein.");
        return;
    }

    if (!certificate || !certificate.certificate_id) {
        alert("Certificate information not found.");
        return;
    }

    const score = Math.max(
        0,
        Math.min(100, Number(certificate.score) || 0)
    );

    if (score < 70) {
        alert("This certificate does not meet the required score.");
        return;
    }

    try {

        const { jsPDF } = window.jspdf;

        const pdf = new jsPDF("landscape", "mm", "a4");

        const savedUser =
            sessionStorage.getItem("talentproof_user");

        const user = savedUser
            ? JSON.parse(savedUser)
            : {};

        const studentName =
            certificate.student_name ||
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email ||
            "TALENTPROOF AI Student";

        const skillName =
            certificate.skill_name || "Skill Assessment";

        const certificateID =
            certificate.certificate_id;

        const rawDate =
            certificate.issue_date ||
            certificate.created_at;

        const parsedDate = rawDate
            ? new Date(rawDate)
            : new Date();

        const issueDate = Number.isNaN(parsedDate.getTime())
            ? "Date unavailable"
            : parsedDate.toLocaleDateString("en-CA");

        // FUTURE 2050 COLORS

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

        // BACKGROUND

        pdf.setFillColor(...colors.black);
        pdf.rect(0, 0, 297, 210, "F");

        // INNER PANEL

        pdf.setFillColor(...colors.charcoal);
        pdf.roundedRect(15, 15, 267, 180, 4, 4, "F");

        // OUTER BORDER

        pdf.setDrawColor(...colors.cyan);
        pdf.setLineWidth(1.5);
        pdf.rect(8, 8, 281, 194);

        // INNER BORDER

        pdf.setDrawColor(...colors.purple);
        pdf.setLineWidth(0.7);
        pdf.rect(13, 13, 271, 184);

        // DECORATIVE LINES

        pdf.setDrawColor(...colors.orange);
        pdf.setLineWidth(1.5);
        pdf.line(65, 23, 115, 23);

        pdf.setDrawColor(...colors.pink);
        pdf.line(182, 23, 232, 23);

        // LOGO

        try {

            const logoPath = new URL(
                "../images/talentproof-logo-mark.png",
                import.meta.url
            ).href;

            const logo = await loadReportLogo(logoPath);

            pdf.addImage(
                logo,
                "PNG",
                139.5,
                16,
                18,
                18
            );

        } catch (error) {

            console.warn("Certificate logo loading failed:", error);

        }

        // BRAND NAME

        pdf.setTextColor(...colors.orange);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(19);

        pdf.text("TALENTPROOF AI", 148.5, 43, {
            align: "center"
        });

        // DIVIDER

        pdf.setDrawColor(...colors.cyan);
        pdf.setLineWidth(1);

        pdf.line(105, 48, 192, 48);

        // MAIN HEADING

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(21);

        pdf.text(
            "CERTIFICATE OF ACHIEVEMENT",
            148.5,
            65,
            { align: "center" }
        );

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

        // STUDENT NAME

        pdf.setTextColor(...colors.cyan);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(25);

        const safeStudentName =
            pdf.splitTextToSize(String(studentName), 240);

        pdf.text(
            safeStudentName.slice(0, 2),
            148.5,
            103,
            { align: "center" }
        );

        // ACHIEVEMENT DESCRIPTION

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(13);

        pdf.text(
            "For successfully completing the skills assessment in",
            148.5,
            120,
            { align: "center" }
        );

        // SKILL NAME

        pdf.setTextColor(...colors.orange);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(21);

        pdf.text(
            pdf.splitTextToSize(String(skillName), 240).slice(0, 2),
            148.5,
            137,
            { align: "center" }
        );

        // SCORE

        pdf.setTextColor(...colors.pink);
        pdf.setFontSize(18);

        pdf.text(
            "Achievement Score: " + score + "%",
            148.5,
            155,
            { align: "center" }
        );

        // ISSUE DATE AND CERTIFICATE ID

        pdf.setTextColor(...colors.muted);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        pdf.text("Issue Date: " + issueDate, 25, 174);

        pdf.text(
            "Certificate ID: " + certificateID,
            25,
            184
        );

        // SIGNATURE

        pdf.setDrawColor(...colors.cyan);
        pdf.setLineWidth(0.8);

        pdf.line(220, 174, 270, 174);

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);

        pdf.text(
            "TALENTPROOF AI",
            245,
            182,
            { align: "center" }
        );

        // BOTTOM ACCENT

        pdf.setDrawColor(...colors.purple);

        pdf.line(100, 190, 197, 190);

        // DISCLAIMER

        pdf.setTextColor(...colors.muted);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);

        pdf.text(
            "Practice assessment achievement certificate. Not an accredited qualification.",
            148.5,
            195,
            { align: "center" }
        );

        // DOWNLOAD EXISTING CERTIFICATE

        const safeID = String(certificateID)
            .replace(/[^a-z0-9-]/gi, "-");

        pdf.save(
            "TALENTPROOF-Certificate-" + safeID + ".pdf"
        );

        console.log(
            "Existing certificate PDF downloaded:",
            certificateID
        );

    } catch (error) {

        console.error("Certificate PDF Error:", error);

        alert(
            "Certificate PDF generate nahi ho saka.\n\n" +
            error.message
        );
    }
}

// =====================================
// LOAD DASHBOARD
// =====================================

async function loadDashboard() {

    if (!accessToken) return;

    try {

        // GET LOGGED-IN USER

        const userResponse = await fetch(
            `${SUPABASE_URL}/auth/v1/user`,
            {
                method: "GET",
                headers: {
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`
                }
            }
        );

        if (!userResponse.ok) {
            throw new Error("SESSION_EXPIRED");
        }

        const user = await userResponse.json();

        // CHECK SUSPENDED ACCOUNT

        const statusResponse = await fetch(
            `${SUPABASE_URL}/rest/v1/rpc/is_user_suspended`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`
                },
                body: JSON.stringify({})
            }
        );

        if (!statusResponse.ok) {
            throw new Error("ACCOUNT_STATUS_CHECK_FAILED");
        }

        const isSuspended = await statusResponse.json();

        if (isSuspended === true) {

            sessionStorage.removeItem("talentproof_access_token");
            sessionStorage.removeItem("talentproof_user");

            alert(
                "Your account has been suspended by the administrator. Please contact the administrator."
            );

            window.location.replace("auth.html");
            return;
        }

        // DISPLAY USER NAME

        const fullName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email ||
            "Student";

        if (userName) {
            userName.textContent =
                `Hello, ${fullName}! Welcome to your dashboard.`;
        }

        sessionStorage.setItem(
            "talentproof_user",
            JSON.stringify(user)
        );

        // =====================================
        // FETCH ASSESSMENT RESULTS
        // =====================================

        const resultsResponse = await fetch(
            `${SUPABASE_URL}/rest/v1/results?select=score,skill_name,created_at&user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc`,
            {
                method: "GET",
                headers: {
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`
                }
            }
        );

        if (!resultsResponse.ok) {

            const error = await resultsResponse.json();

            throw new Error(
                error.message || "Unable to load assessment results."
            );
        }

        const results = await resultsResponse.json();

        // =====================================
        // FETCH VERIFIED CERTIFICATES
        // =====================================

        const certificatesResponse = await fetch(
            `${SUPABASE_URL}/rest/v1/certificates?select=certificate_id,student_name,skill_name,score,issue_date,created_at&user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc`,
            {
                method: "GET",
                headers: {
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`
                }
            }
        );

        if (!certificatesResponse.ok) {

            const errorDetails =
                await certificatesResponse.text();

            throw new Error(
                errorDetails || "Unable to load certificates."
            );
        }

        const certificates =
            await certificatesResponse.json();

        // =====================================
        // UPDATE DASHBOARD STATISTICS
        // =====================================

        if (availableSkillsCount) {
            availableSkillsCount.textContent =
                skillNames.length;
        }

        if (assessmentsCompletedCount) {
            assessmentsCompletedCount.textContent =
                results.length;
        }

        const verifiedSkillNames = [
            ...new Set(
                certificates
                    .filter(certificate => certificate.certificate_id)
                    .map(certificate => certificate.skill_name)
                    .filter(Boolean)
            )
        ];

        if (verifiedSkillsCount) {
            verifiedSkillsCount.textContent =
                verifiedSkillNames.length;
        }

        // =====================================
        // DISPLAY ASSESSMENT ANALYTICS
        // =====================================

        displayResults(results);

// ==========================================
// DOWNLOAD EXISTING ACHIEVEMENT CERTIFICATE
// ==========================================



        // =====================================
        // DISPLAY ACHIEVEMENT CERTIFICATES
        // =====================================

        displayCertificates(certificates);

        console.log("Dashboard loaded successfully!");

    } catch (error) {

        console.error("Dashboard Error:", error);

        if (error.message === "SESSION_EXPIRED") {

            sessionStorage.removeItem("talentproof_access_token");
            sessionStorage.removeItem("talentproof_user");

            alert("Your session has expired. Please login again.");

            window.location.replace("auth.html");
            return;
        }

        const section = createResultsSection();

        section.innerHTML = `
            <h2>Dashboard Data</h2>
            <p>Unable to load dashboard data. Please refresh the page.</p>
        `;
    }
}

// =====================================
// PERFORMANCE STATUS
// =====================================

function getPerformanceStatus(score) {

    const percentage = Number(score) || 0;

    if (percentage >= 90) return "Excellent";
    if (percentage >= 80) return "Very Good";
    if (percentage >= 60) return "Good";
    if (percentage >= 40) return "Beginner";

    return "Needs Improvement";
}

// =====================================
// GET STATUS CSS CLASS
// =====================================

function getStatusClass(status) {

    if (status === "Excellent") return "status-excellent";
    if (status === "Very Good") return "status-very-good";
    if (status === "Good") return "status-good";
    if (status === "Beginner") return "status-beginner";

    return "status-improvement";
}

// =====================================
// ESCAPE HTML
// =====================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[character]));
}

// =====================================
// FORMAT DATE
// =====================================

function formatDate(date) {

    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// =====================================
// LOAD LOGO FOR PDF
// =====================================

function loadReportLogo(src) {

    return new Promise((resolve, reject) => {

        const logo = new Image();

        logo.onload = () => resolve(logo);

        logo.onerror = () => reject(
            new Error("Performance report logo could not be loaded.")
        );

        logo.src = src;

    });

}
// =====================================
// DOWNLOAD FUTURE 2050 PERFORMANCE REPORT
// =====================================

async function downloadPerformanceReport(result) {

    if (!window.jspdf || !window.jspdf.jsPDF) {

        alert(
            "PDF library is not loaded. Please check js/jspdf.umd.min.js."
        );

        return;
    }

    try {

        const { jsPDF } = window.jspdf;

        const pdf = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: "a4"
        });

        const savedUser =
            sessionStorage.getItem("talentproof_user");

        const user = savedUser
            ? JSON.parse(savedUser)
            : {};

        const studentName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email ||
            "Student";

        const score = Math.max(
            0,
            Math.min(100, Number(result.score) || 0)
        );

        const skill = result.skill_name || "Assessment";

        const performance =
            getPerformanceStatus(score);

        const date =
            formatDate(result.created_at);

        const reportId =
            "TP-" +
            new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14) +
            "-" +
            Math.random().toString(36).slice(2, 7).toUpperCase();

        let recommendation;
        let performanceSummary;

        if (score >= 90) {

            recommendation =
                "Outstanding result. Continue challenging yourself with advanced topics and practical projects. Add real-world work samples to your portfolio.";

            performanceSummary =
                "You demonstrated excellent understanding of this skill.";

        } else if (score >= 80) {

            recommendation =
                "Very strong performance. Strengthen your knowledge further by practicing advanced concepts and completing a practical project.";

            performanceSummary =
                "You demonstrated very good understanding of this skill.";

        } else if (score >= 60) {

            recommendation =
                "Good progress. Review difficult concepts, practice regularly, and attempt another assessment to improve your score.";

            performanceSummary =
                "You have a good foundation and room to grow.";

        } else if (score >= 40) {

            recommendation =
                "You are building your foundation. Revisit basic concepts and practice one topic at a time before retaking the assessment.";

            performanceSummary =
                "Keep learning and practicing to build confidence.";

        } else {

            recommendation =
                "Start with the fundamentals of this skill. Study core concepts, follow guided examples, and practice regularly.";

            performanceSummary =
                "This result highlights topics that need more practice.";
        }

        const pageWidth = 210;
        const margin = 18;
        const contentWidth = pageWidth - margin * 2;

        // FUTURE 2050 COLORS

        const colors = {
            black: [9, 13, 24],
            charcoal: [21, 29, 46],
            orange: [255, 138, 36],
            cyan: [0, 229, 255],
            purple: [167, 139, 250],
            pink: [255, 79, 216],
            white: [244, 247, 255],
            muted: [167, 177, 197],
            track: [49, 62, 82]
        };

        // BACKGROUND

        pdf.setFillColor(...colors.black);
        pdf.rect(0, 0, pageWidth, 297, "F");

        // HEADER

        pdf.setFillColor(...colors.charcoal);
        pdf.rect(0, 0, pageWidth, 48, "F");

        pdf.setFillColor(...colors.orange);
        pdf.rect(0, 47, 70, 1.5, "F");

        pdf.setFillColor(...colors.pink);
        pdf.rect(70, 47, 70, 1.5, "F");

        pdf.setFillColor(...colors.cyan);
        pdf.rect(140, 47, 70, 1.5, "F");

        // LOGO

        try {

            const logoPath = new URL(
                "../images/talentproof-logo-mark.png",
                import.meta.url
            ).href;

            const logo = await loadReportLogo(logoPath);

            pdf.addImage(logo, "PNG", margin, 9, 20, 20);

        } catch (error) {

            console.warn("Report logo loading failed:", error);
        }

        // BRAND NAME

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(19);
        pdf.text("TALENTPROOF AI", margin + 25, 19);

        pdf.setTextColor(...colors.cyan);
        pdf.setFontSize(8);
        pdf.text("SKILL PERFORMANCE REPORT", margin + 25, 27);

        pdf.setTextColor(...colors.muted);
        pdf.setFont("helvetica", "normal");
        pdf.text(
            "PROVE YOUR SKILLS. SHOW YOUR TALENT. BUILD YOUR FUTURE.",
            margin,
            39
        );

        // REPORT INFORMATION

        pdf.setFontSize(8);
        pdf.text(`REPORT ID: ${reportId}`, margin, 59);

        pdf.text(
            `GENERATED: ${new Date().toLocaleDateString("en-US")}`,
            pageWidth - margin,
            59,
            { align: "right" }
        );

        // HEADING

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(17);
        pdf.text("Assessment Overview", margin, 72);

        pdf.setTextColor(...colors.muted);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);

        pdf.text(
            "A summary of your recorded skill assessment performance.",
            margin,
            79
        );

        // STUDENT DETAILS

        pdf.setFillColor(...colors.charcoal);
        pdf.setDrawColor(...colors.cyan);
        pdf.setLineWidth(0.5);

        pdf.roundedRect(
            margin,
            88,
            contentWidth,
            42,
            3,
            3,
            "FD"
        );

        pdf.setTextColor(...colors.cyan);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);

        pdf.text("STUDENT", margin + 7, 98);
        pdf.text("ASSESSMENT SKILL", margin + 7, 114);

        pdf.setTextColor(...colors.white);
        pdf.setFontSize(11);

        pdf.text(
            pdf.splitTextToSize(String(studentName), 75).slice(0, 2),
            margin + 7,
            105
        );

        pdf.text(
            pdf.splitTextToSize(String(skill), 100).slice(0, 2),
            margin + 7,
            121
        );

        pdf.setTextColor(...colors.purple);
        pdf.setFontSize(8);
        pdf.text("ASSESSMENT DATE", 125, 98);

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);

        pdf.text(
            pdf.splitTextToSize(date, 55),
            125,
            106
        );

        // SCORE PANEL

        pdf.setFillColor(...colors.charcoal);
        pdf.setDrawColor(...colors.purple);

        pdf.roundedRect(
            margin,
            140,
            contentWidth,
            57,
            4,
            4,
            "FD"
        );

        pdf.setTextColor(...colors.muted);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);

        pdf.text("YOUR ASSESSMENT SCORE", margin + 8, 151);

        // SCORE CIRCLE

        const centerX = 48;
        const centerY = 172;
        const radius = 13;

        pdf.setDrawColor(...colors.track);
        pdf.setLineWidth(3);
        pdf.circle(centerX, centerY, radius, "S");

        pdf.setDrawColor(...colors.cyan);

        const segments = Math.round(score / 5);

        for (let i = 0; i < segments; i++) {

            const a1 =
                (-Math.PI / 2) + (i / 20) * (Math.PI * 2);

            const a2 =
                (-Math.PI / 2) + ((i + 0.82) / 20) * (Math.PI * 2);

            const x1 = centerX + Math.cos(a1) * radius;
            const y1 = centerY + Math.sin(a1) * radius;

            const x2 = centerX + Math.cos(a2) * radius;
            const y2 = centerY + Math.sin(a2) * radius;

            pdf.line(x1, y1, x2, y2);
        }

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(17);

        pdf.text(
            `${score}%`,
            centerX,
            centerY + 2,
            { align: "center" }
        );

        // PERFORMANCE LEVEL

        pdf.setTextColor(...colors.muted);
        pdf.setFontSize(8);
        pdf.text("PERFORMANCE LEVEL", 82, 158);

        pdf.setTextColor(...colors.orange);
        pdf.setFontSize(15);
        pdf.text(performance, 82, 168);

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8.5);

        pdf.text(
            pdf.splitTextToSize(performanceSummary, 105),
            82,
            178
        );

        // PERFORMANCE CHART

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);

        pdf.text("Performance Chart", margin, 211);

        pdf.setFillColor(...colors.track);

        pdf.roundedRect(
            margin,
            218,
            contentWidth,
            8,
            3,
            3,
            "F"
        );

        if (score > 0) {

            const progressWidth = Math.max(
                2,
                contentWidth * score / 100
            );

            pdf.setFillColor(...colors.orange);

            pdf.roundedRect(
                margin,
                218,
                progressWidth,
                8,
                3,
                3,
                "F"
            );
        }

        pdf.setTextColor(...colors.muted);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);

        pdf.text("0%", margin, 233);

        pdf.text(
            "100%",
            pageWidth - margin,
            233,
            { align: "right" }
        );

        pdf.setTextColor(...colors.cyan);
        pdf.setFont("helvetica", "bold");

        pdf.text(
            `${score}% achieved`,
            pageWidth / 2,
            233,
            { align: "center" }
        );

        // RECOMMENDATIONS

        pdf.setFillColor(...colors.charcoal);
        pdf.setDrawColor(...colors.pink);

        pdf.roundedRect(
            margin,
            243,
            contentWidth,
            29,
            3,
            3,
            "FD"
        );

        pdf.setTextColor(...colors.pink);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9);

        pdf.text(
            "RECOMMENDED NEXT STEPS",
            margin + 6,
            252
        );

        pdf.setTextColor(...colors.white);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);

        const recommendationLines =
            pdf.splitTextToSize(
                recommendation,
                contentWidth - 12
            );

        pdf.text(
            recommendationLines.slice(0, 3),
            margin + 6,
            259
        );

        // FOOTER

        pdf.setDrawColor(...colors.cyan);
        pdf.setLineWidth(0.5);

        pdf.line(
            margin,
            280,
            pageWidth - margin,
            280
        );

        pdf.setTextColor(...colors.muted);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(7);

        pdf.text(
            "This report reflects a practice assessment result and is not an accredited professional certification.",
            pageWidth / 2,
            286,
            {
                align: "center",
                maxWidth: contentWidth
            }
        );

        pdf.setTextColor(...colors.cyan);
        pdf.setFont("helvetica", "bold");

        pdf.text(
            "TALENTPROOF AI | Creative Skills. Measurable Progress.",
            pageWidth / 2,
            292,
            { align: "center" }
        );

        // DOWNLOAD

        const safeSkillName =
            String(skill).replace(/[^a-z0-9]/gi, "-");

        pdf.save(
            `TALENTPROOF-${safeSkillName}-Report-${reportId}.pdf`
        );

        console.log(
            "PDF report downloaded successfully:",
            reportId
        );

    } catch (error) {

        console.error("PDF Download Error:", error);

        alert(
            "Unable to generate PDF. Please check the browser console and try again."
        );
    }
}

// =====================================
// DISPLAY ASSESSMENT ANALYTICS
// =====================================

function displayResults(results) {

    const section = createResultsSection();

    const totalAssessments = results.length;

    const attemptedSkills = [
        ...new Set(
            results
                .map(result => result.skill_name)
                .filter(Boolean)
        )
    ];

    const bestScore = totalAssessments > 0
        ? Math.max(
            ...results.map(result => Number(result.score) || 0)
        )
        : 0;

    // SKILL PROGRESS

    const skillProgress = skillNames.map(skill => {

        const skillResults = results.filter(
            result => result.skill_name === skill
        );

        const bestSkillScore = skillResults.length > 0
            ? Math.max(
                ...skillResults.map(
                    result => Number(result.score) || 0
                )
            )
            : 0;

        return {
            name: skill,
            score: bestSkillScore,
            attempted: skillResults.length > 0
        };
    });

    // ASSESSMENT HISTORY

    const historyHTML = totalAssessments === 0
        ? `
            <div class="history-empty">
                <h3>No Assessment History Yet</h3>
                <p>Complete your first assessment to see your results here.</p>
            </div>
        `
        : `
            <div class="history-list">

                ${results.map((result, index) => {

                    const score =
                        Number(result.score) || 0;

                    const status =
                        getPerformanceStatus(score);

                    return `
                        <div class="history-item">

                            <div class="history-number">
                                ${index + 1}
                            </div>

                            <div class="history-details">

                                <h3>
                                    ${escapeHTML(result.skill_name || "Assessment")}
                                </h3>

                                <p>
                                    ${formatDate(result.created_at)}
                                </p>

                                <span class="performance-status ${getStatusClass(status)}">
                                    ${status}
                                </span>

                            </div>

                            <div class="history-actions">

                                <div class="history-score">
                                    ${score}%
                                </div>

                                <button
                                    class="download-report-btn"
                                    data-index="${index}"
                                    type="button">
                                    Download PDF
                                </button>

                            </div>

                        </div>
                    `;

                }).join("")}

            </div>
        `;

    section.innerHTML = `

        <div class="results-heading">

            <h2>Your Assessment Analytics</h2>

            <p>
                Track your skills and assessment progress.
            </p>

        </div>

        <div class="analytics-grid">

            <div class="analytics-card">

                <h3>Total Assessments</h3>

                <div class="analytics-number">
                    ${totalAssessments}
                </div>

            </div>

            <div class="analytics-card">

                <h3>Skills Attempted</h3>

                <div class="analytics-number">
                    ${attemptedSkills.length}
                </div>

            </div>

            <div class="analytics-card">

                <h3>Best Score</h3>

                <div class="analytics-number">
                    ${bestScore}%
                </div>

            </div>

        </div>

        <div class="skill-progress-section">

            <div class="progress-heading">

                <h2>Your Skill Progress</h2>

                <p>
                    Your best assessment score in each skill.
                </p>

            </div>

            <div class="skill-progress-list">

                ${skillProgress.map(skill => `

                    <div class="skill-progress-item">

                        <div class="skill-progress-info">

                            <h3>
                                ${escapeHTML(skill.name)}
                            </h3>

                            <span>
                                ${skill.attempted
                                    ? skill.score + "%"
                                    : "Not attempted"}
                            </span>

                        </div>

                        <div class="progress-track">

                            <div
                                class="progress-fill"
                                style="width: ${Math.max(0, Math.min(100, skill.score))}%">
                            </div>

                        </div>

                    </div>

                `).join("")}

            </div>

        </div>

        <div class="results-history">

            <div class="history-heading">

                <div>

                    <h2>Assessment History</h2>

                    <p>
                        Your previous assessment attempts and performance.
                    </p>

                </div>

                <span class="history-count">
                    ${totalAssessments} Attempts
                </span>

            </div>

            ${historyHTML}

        </div>
    `;

    // APPLY STYLES

    addAnalyticsStyles();

    // PDF DOWNLOAD EVENTS

    section.querySelectorAll(".download-report-btn").forEach(button => {

        button.addEventListener("click", () => {

            const index =
                Number(button.dataset.index);

            if (!results[index]) {

                alert("Assessment result not found.");
                return;
            }

            downloadPerformanceReport(results[index]);

        });

    });
}


// =====================================
// DISPLAY MY ACHIEVEMENT CERTIFICATES
// WITH PDF DOWNLOAD
// =====================================

function displayCertificates(certificates) {

    let section =
        document.getElementById("myCertificates");

    if (!section) {

        section = document.createElement("section");

        section.id = "myCertificates";
        section.className = "results-history";

        const resultsSection =
            document.getElementById("dynamicResults");

        if (resultsSection) {

            resultsSection.insertAdjacentElement(
                "afterend",
                section
            );

        } else {

            document.querySelector("main")?.appendChild(section);
        }
    }

    section.innerHTML = `

        <div class="history-heading">

            <div>

                <h2>My Achievement Certificates</h2>

                <p>
                    Your earned skill certificates and achievements.
                </p>

            </div>

            <span class="history-count">
                ${certificates.length} Certificates
            </span>

        </div>

        ${
            certificates.length === 0

            ? `

                <div class="history-empty">

                    <h3>No Certificates Yet</h3>

                    <p>
                        Complete an assessment with 70% or above to earn a certificate.
                    </p>

                </div>

            `

            : `

                <div class="certificate-list">

                    ${certificates.map((certificate, index) => `

                        <div class="history-item">

                            <div class="history-number">
                                🏆
                            </div>

                            <div class="history-details">

                                <h3>
                                    ${escapeHTML(
                                        certificate.skill_name || "Skill Certificate"
                                    )}
                                </h3>

                                <p>
                                    Certificate ID:
                                    <strong>
                                        ${escapeHTML(
                                            certificate.certificate_id || "N/A"
                                        )}
                                    </strong>
                                </p>

                                <p>
                                    Student:
                                    ${escapeHTML(
                                        certificate.student_name || "Student"
                                    )}
                                </p>

                                <p>
                                    Issue Date:
                                    ${escapeHTML(
                                        formatDate(
                                            certificate.issue_date ||
                                            certificate.created_at
                                        )
                                    )}
                                </p>

                            </div>

                            <div class="history-actions">

                                <div class="history-score">
                                    ${Number(certificate.score) || 0}%
                                </div>

                                <span class="performance-status status-excellent">
                                    Earned
                                </span>

                                <button
                                    class="download-report-btn download-certificate-btn"
                                    data-index="${index}"
                                    type="button">

                                    🎓 Download Certificate PDF

                                </button>

                            </div>

                        </div>

                    `).join("")}

                </div>

            `
        }

    `;

    // CERTIFICATE DOWNLOAD EVENTS

    section.querySelectorAll(
        ".download-certificate-btn"
    ).forEach(button => {

        button.addEventListener("click", async () => {

            const index = Number(button.dataset.index);

            const certificate = certificates[index];

            if (!certificate) {
                alert("Certificate record not found.");
                return;
            }

            button.disabled = true;
            button.textContent = "Generating PDF...";

            try {

                await downloadAchievementCertificate(certificate);

            } finally {

                button.disabled = false;
                button.textContent = "🎓 Download Certificate PDF";

            }

        });

    });
}


// =====================================
// FUTURE 2050 ANALYTICS STYLING
// =====================================

function addAnalyticsStyles() {

    if (document.getElementById("analyticsStyles")) {
        return;
    }

    const style = document.createElement("style");

    style.id = "analyticsStyles";

    style.textContent = `

        .dynamic-results {
            max-width: 1200px;
            margin: 30px auto;
            padding: 35px 20px;
            color: #F4F7FF;
        }

        .results-heading,
        .progress-heading {
            margin-bottom: 25px;
        }

        .results-heading h2,
        .progress-heading h2,
        .results-history h2 {
            font-size: 26px;
            margin-bottom: 10px;
            color: #F4F7FF;
        }

        .results-heading p,
        .progress-heading p,
        .history-heading p {
            color: #A7B1C5;
            font-size: 14px;
        }

        .analytics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }

        .analytics-card {
            background: linear-gradient(145deg, #151D2E, #101827);
            border: 1px solid rgba(0, 229, 255, 0.25);
            padding: 25px;
            border-radius: 16px;
            transition: 0.3s ease;
            box-shadow: 0 0 18px rgba(0, 229, 255, 0.06);
        }

        .analytics-card:hover {
            border-color: #FF8A24;
            transform: translateY(-5px);
            box-shadow: 0 0 22px rgba(255, 138, 36, 0.18);
        }

        .analytics-card h3 {
            color: #A7B1C5;
            font-size: 15px;
            margin-bottom: 15px;
        }

        .analytics-number {
            color: #FF8A24;
            font-size: 36px;
            font-weight: 700;
            text-shadow: 0 0 12px rgba(255, 138, 36, 0.3);
        }

        .skill-progress-section,
        .results-history {
            background: linear-gradient(145deg, #151D2E, #101827);
            border: 1px solid rgba(0, 229, 255, 0.22);
            padding: 25px;
            border-radius: 16px;
            margin-bottom: 30px;
            box-shadow: 0 0 20px rgba(0, 229, 255, 0.05);
        }

        .skill-progress-list {
            display: flex;
            flex-direction: column;
            gap: 25px;
        }

        .skill-progress-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 15px;
            margin-bottom: 10px;
        }

        .skill-progress-info h3 {
            color: #F4F7FF;
            font-size: 16px;
        }

        .skill-progress-info span {
            color: #00E5FF;
            font-weight: 700;
            font-size: 15px;
        }

        .progress-track {
            height: 10px;
            width: 100%;
            background: #090D18;
            border: 1px solid rgba(0, 229, 255, 0.15);
            border-radius: 20px;
            overflow: hidden;
        }

        .progress-fill {
            height: 100%;
            background: linear-gradient(90deg, #FF8A24, #FF4FD8, #00E5FF);
            border-radius: 20px;
            box-shadow: 0 0 12px rgba(0, 229, 255, 0.4);
            transition: width 0.8s ease;
        }

        .history-heading {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 15px;
            flex-wrap: wrap;
            margin-bottom: 20px;
        }

        .history-count {
            background: rgba(0, 229, 255, 0.10);
            color: #00E5FF;
            border: 1px solid rgba(0, 229, 255, 0.3);
            padding: 9px 15px;
            border-radius: 30px;
            font-size: 13px;
            font-weight: 700;
        }

        .history-list,
        .certificate-list {
            display: flex;
            flex-direction: column;
        }

        .history-item {
            display: flex;
            align-items: center;
            gap: 18px;
            padding: 20px 0;
            border-bottom: 1px solid rgba(0, 229, 255, 0.15);
        }

        .history-item:last-child {
            border-bottom: none;
        }

        .history-number {
            width: 38px;
            height: 38px;
            min-width: 38px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba(255, 138, 36, 0.12);
            color: #FF8A24;
            border: 1px solid rgba(255, 138, 36, 0.35);
            border-radius: 50%;
            font-weight: 700;
        }

        .history-details {
            flex: 1;
            min-width: 0;
        }

        .history-details h3 {
            color: #F4F7FF;
            font-size: 16px;
            margin-bottom: 6px;
        }

        .history-details p {
            color: #A7B1C5;
            font-size: 13px;
            margin-bottom: 8px;
            overflow-wrap: anywhere;
        }

        .performance-status {
            display: inline-block;
            padding: 5px 10px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: 700;
        }

        .status-excellent {
            background: rgba(114, 230, 178, 0.12);
            color: #72E6B2;
        }

        .status-very-good {
            background: rgba(0, 229, 255, 0.12);
            color: #00E5FF;
        }

        .status-good {
            background: rgba(255, 138, 36, 0.12);
            color: #FF8A24;
        }

        .status-beginner {
            background: rgba(167, 139, 250, 0.15);
            color: #A78BFA;
        }

        .status-improvement {
            background: rgba(255, 79, 216, 0.12);
            color: #FF4FD8;
        }

        .history-actions {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 10px;
        }

        .history-score {
            color: #00E5FF;
            font-size: 24px;
            font-weight: 700;
        }

        .download-report-btn {
            background: linear-gradient(110deg, #FF8A24, #FF4FD8, #00E5FF);
            color: #090D18;
            border: none;
            padding: 10px 16px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            transition: 0.3s ease;
        }

        .download-report-btn:hover {
            transform: translateY(-3px);
            box-shadow: 0 0 18px rgba(0, 229, 255, 0.3);
        }

        .history-empty {
            text-align: center;
            padding: 35px 15px;
        }

        .history-empty h3 {
            margin-bottom: 10px;
            color: #F4F7FF;
        }

        .history-empty p {
            color: #A7B1C5;
            font-size: 14px;
        }

        @media (max-width: 600px) {

            .dynamic-results {
                padding: 20px 12px;
            }

            .skill-progress-section,
            .results-history {
                padding: 18px;
            }

            .results-heading h2,
            .progress-heading h2,
            .results-history h2 {
                font-size: 22px;
            }

            .skill-progress-info h3 {
                font-size: 14px;
            }

            .history-item {
                gap: 10px;
            }

            .history-score {
                font-size: 19px;
            }

            .history-details h3 {
                font-size: 14px;
            }

            .history-actions {
                align-items: flex-end;
            }

            .download-report-btn {
                padding: 8px 10px;
                font-size: 11px;
            }
        }

    `;

    document.head.appendChild(style);
}

// =====================================
// LOGOUT
// =====================================

if (logoutBtn) {

    logoutBtn.addEventListener("click", async () => {

        logoutBtn.disabled = true;
        logoutBtn.textContent = "Logging Out...";

        try {

            await fetch(
                `${SUPABASE_URL}/auth/v1/logout`,
                {
                    method: "POST",
                    headers: {
                        "apikey": SUPABASE_PUBLISHABLE_KEY,
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

        } catch (error) {

            console.error("Logout Error:", error);

        } finally {

            sessionStorage.removeItem("talentproof_access_token");
            sessionStorage.removeItem("talentproof_user");

            window.location.replace("auth.html");
        }
    });
}

// =====================================
// START DASHBOARD
// =====================================

loadDashboard();
