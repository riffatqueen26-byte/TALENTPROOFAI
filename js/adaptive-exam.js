
/* ==========================================
   TALENTPROOF AI
   AI ADAPTIVE EXAMINATION SYSTEM
   FRONTEND ENGINE
========================================== */

import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from "./config.js";

import { assessmentCatalog } from "./assessment-catalog.js";


// ==========================================
// 1. CONFIGURATION
// ==========================================

const API_BASE_URL = "http://localhost:5000/api";

const accessToken = sessionStorage.getItem(
    "talentproof_access_token"
);

let currentSessionId = null;
let currentQuestion = null;
let currentAssessment = null;
let selectedAnswer = null;
let pendingNextQuestion = null;
let isSubmitting = false;


// ==========================================
// 2. DOM ELEMENTS
// ==========================================

const skillSelect = document.getElementById("skillSelect");
const assessmentSelect = document.getElementById("assessmentSelect");

const startExamBtn = document.getElementById("startExamBtn");
const submitAnswerBtn = document.getElementById("submitAnswerBtn");
const restartExamBtn = document.getElementById("restartExamBtn");

const setupSection = document.getElementById("setupSection");
const examSection = document.getElementById("examSection");
const resultSection = document.getElementById("resultSection");

const examTitle = document.getElementById("examTitle");
const difficultyBadge = document.getElementById("difficultyBadge");

const questionCounter = document.getElementById("questionCounter");
const progressPercent = document.getElementById("progressPercent");
const progressBar = document.getElementById("progressBar");

const questionDifficulty = document.getElementById("questionDifficulty");
const questionText = document.getElementById("questionText");
const optionsContainer = document.getElementById("optionsContainer");

const answerFeedback = document.getElementById("answerFeedback");
const adaptiveMessage = document.getElementById("adaptiveMessage");

const finalScore = document.getElementById("finalScore");
const resultMessage = document.getElementById("resultMessage");
const correctAnswers = document.getElementById("correctAnswers");
const totalAnswers = document.getElementById("totalAnswers");
const finalLevel = document.getElementById("finalLevel");


// ==========================================
// 3. LOGIN CHECK
// ==========================================

if (!accessToken) {

    alert("Please login first to access AI Adaptive Examination.");

    window.location.href = "auth.html";

    throw new Error("User is not authenticated.");
}


// ==========================================
// 4. LOGOUT
// ==========================================

document.getElementById("logoutBtn")?.addEventListener(
    "click",
    async () => {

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

        }

        sessionStorage.removeItem("talentproof_access_token");
        sessionStorage.removeItem("talentproof_user");

        window.location.href = "auth.html";

    }
);


// ==========================================
// 5. MESSAGE HELPER
// ==========================================

function showMessage(message, isError = false) {

    adaptiveMessage.textContent = message;

    adaptiveMessage.style.color = isError
        ? "#FF7777"
        : "#FF9638";

}


// ==========================================
// 6. API RESPONSE HELPER
// ==========================================

async function readAPIResponse(response) {

    let data;

    try {

        data = await response.json();

    } catch {

        throw new Error("Server returned an invalid response.");

    }

    if (!response.ok) {

        throw new Error(
            data.message || `Request failed (${response.status})`
        );

    }

    return data;

}


// ==========================================
// 7. LOAD ASSESSMENTS
// ==========================================

skillSelect.addEventListener("change", () => {

    const selectedSkill = skillSelect.value;

    assessmentSelect.innerHTML = "";

    const placeholder = document.createElement("option");

    placeholder.value = "";
    placeholder.textContent = selectedSkill
        ? "Choose Your Assessment"
        : "First Select Your Skill";

    assessmentSelect.appendChild(placeholder);

    assessmentSelect.disabled = !selectedSkill;

    startExamBtn.disabled = true;

    if (!selectedSkill) return;

    const filteredAssessments = assessmentCatalog.filter(
        item => item.skillName === selectedSkill
    );

    filteredAssessments.forEach(assessment => {

        const option = document.createElement("option");

        option.value = assessment.id;

        option.textContent =
            `${assessment.title} (${assessment.difficulty})`;

        assessmentSelect.appendChild(option);

    });

});


assessmentSelect.addEventListener("change", () => {

    startExamBtn.disabled = !assessmentSelect.value;

});


// ==========================================
// 8. START ADAPTIVE EXAM
// ==========================================

startExamBtn.addEventListener("click", startAdaptiveExam);


async function startAdaptiveExam() {

    const skillName = skillSelect.value;
    const assessmentId = assessmentSelect.value;

    if (!skillName || !assessmentId) {

        showMessage("Please select your skill and assessment.", true);

        return;

    }

    currentAssessment = assessmentCatalog.find(
        item =>
            item.id === assessmentId &&
            item.skillName === skillName
    );

    if (!currentAssessment) {

        showMessage("Invalid assessment selected.", true);

        return;

    }

    startExamBtn.disabled = true;
    startExamBtn.textContent = "Starting AI Examination...";

    showMessage("AI is preparing your first question. Please wait.");

    try {

        const response = await fetch(
            `${API_BASE_URL}/adaptive/start`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${accessToken}`
                },

                body: JSON.stringify({

                    skillName: currentAssessment.skillName,
                    assessmentId: currentAssessment.id,
                    assessmentTitle: currentAssessment.title

                })

            }
        );

        const data = await readAPIResponse(response);

        currentSessionId = data.sessionId;

        examTitle.textContent = currentAssessment.title;

        setupSection.hidden = true;
        resultSection.hidden = true;
        examSection.hidden = false;

        showQuestion(data.question);

        showMessage("Your AI Adaptive Examination has started.");

    } catch (error) {

        console.error("Adaptive exam start error:", error);

        showMessage(error.message, true);

    } finally {

        startExamBtn.disabled = false;
        startExamBtn.textContent = "Start AI Examination →";

    }

}


// ==========================================
// 9. DISPLAY QUESTION
// ==========================================

function showQuestion(question) {

    if (!question) {

        showMessage("Question could not be loaded.", true);

        return;

    }

    currentQuestion = question;

    selectedAnswer = null;
    pendingNextQuestion = null;

    const difficulty = question.difficulty || "Beginner";

    questionText.textContent = question.question;

    questionDifficulty.textContent =
        `${difficulty} Level | ${question.topic || "General"}`;

    difficultyBadge.textContent = difficulty.toUpperCase();

    questionCounter.textContent =
        `Question ${question.questionNumber} of 10`;

    const percentage = Math.round(
        (question.questionNumber / 10) * 100
    );

    progressPercent.textContent = `${percentage}%`;
    progressBar.style.width = `${percentage}%`;

    answerFeedback.textContent = "";
    answerFeedback.className = "";

    optionsContainer.innerHTML = "";

    const letters = ["A", "B", "C", "D"];

    question.options.forEach((option, index) => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "adaptive-option";

        const letter = document.createElement("span");

        letter.className = "option-letter";
        letter.textContent = letters[index] || String(index + 1);

        const optionText = document.createElement("span");

        optionText.textContent = option;

        button.appendChild(letter);
        button.appendChild(optionText);

        button.addEventListener("click", () => {

            selectOption(index, button);

        });

        optionsContainer.appendChild(button);

    });

    submitAnswerBtn.disabled = true;
    submitAnswerBtn.textContent = "Submit Answer →";

    isSubmitting = false;

}


// ==========================================
// 10. SELECT ANSWER
// ==========================================

function selectOption(index, selectedButton) {

    if (isSubmitting || pendingNextQuestion) return;

    selectedAnswer = index;

    document.querySelectorAll(".adaptive-option").forEach(
        button => button.classList.remove("selected")
    );

    selectedButton.classList.add("selected");

    submitAnswerBtn.disabled = false;

}


// ==========================================
// 11. SUBMIT ANSWER
// ==========================================

submitAnswerBtn.addEventListener("click", () => {

    if (pendingNextQuestion) {

        showQuestion(pendingNextQuestion);

        return;

    }

    submitAnswer();

});


async function submitAnswer() {

    if (
        selectedAnswer === null ||
        !currentSessionId ||
        !currentQuestion ||
        isSubmitting
    ) {

        return;

    }

    isSubmitting = true;

    submitAnswerBtn.disabled = true;
    submitAnswerBtn.textContent = "Evaluating Answer...";

    showMessage("AI is evaluating your answer...");

    try {

        const response = await fetch(
            `${API_BASE_URL}/adaptive/answer`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${accessToken}`
                },

                body: JSON.stringify({

                    sessionId: currentSessionId,
                    questionId: currentQuestion.id,
                    answer: selectedAnswer

                })

            }
        );

        const data = await readAPIResponse(response);

        // ==================================
        // EXAM COMPLETED
        // ==================================

        if (data.status === "completed") {

            showFeedback(data.result.correctAnswers ===
                data.result.answeredQuestions ||
                data.result.correctAnswers > 0
                ? null
                : null
            );

            showFinalResult(data.result);

            return;

        }

        // ==================================
        // ANSWER EVALUATION
        // ==================================

        const evaluation = data.evaluation;

        showFeedback(evaluation);

        // ==================================
        // NEXT QUESTION
        // ==================================

        pendingNextQuestion = data.nextQuestion;

        if (!pendingNextQuestion) {

            throw new Error("Next question was not returned by the server.");

        }

        difficultyBadge.textContent =
            (data.currentDifficulty || pendingNextQuestion.difficulty)
                .toUpperCase();

        if (data.difficultyChanged) {

            showMessage(
                `Excellent! AI adjusted your difficulty to ${data.currentDifficulty}.`
            );

        } else {

            showMessage(
                `Answer evaluated. Your current level is ${data.currentDifficulty}.`
            );

        }

        submitAnswerBtn.disabled = false;
        submitAnswerBtn.textContent = "Next Question →";

    } catch (error) {

        console.error("Answer submission error:", error);

        showMessage(error.message, true);

        submitAnswerBtn.disabled = false;
        submitAnswerBtn.textContent = "Retry Submission →";

    } finally {

        isSubmitting = false;

    }

}


// ==========================================
// 12. SHOW ANSWER FEEDBACK
// ==========================================

function showFeedback(evaluation) {

    if (!evaluation) return;

    answerFeedback.innerHTML = "";

    const status = document.createElement("strong");

    status.textContent = evaluation.isCorrect
        ? "✓ Correct Answer!"
        : "✕ Incorrect Answer";

    status.className = evaluation.isCorrect
        ? "feedback-correct"
        : "feedback-incorrect";

    const explanation = document.createElement("p");

    explanation.textContent =
        evaluation.explanation || "Answer evaluated successfully.";

    answerFeedback.appendChild(status);
    answerFeedback.appendChild(explanation);

    if (evaluation.isCorrect) {

        answerFeedback.className = "feedback-correct";

    } else {

        answerFeedback.className = "feedback-incorrect";

    }

}


// ==========================================
// 13. FINAL RESULT
// ==========================================

function showFinalResult(result) {

    examSection.hidden = true;
    setupSection.hidden = true;
    resultSection.hidden = false;

    const score = Number(result.score) || 0;

    finalScore.textContent = `${score}%`;

    correctAnswers.textContent =
        result.correctAnswers ?? 0;

    totalAnswers.textContent =
        result.totalQuestions ?? 10;

    finalLevel.textContent =
        result.finalDifficulty || "Beginner";

    if (score >= 80) {

        resultMessage.textContent =
            "Outstanding performance! You demonstrated excellent knowledge in this assessment.";

    } else if (score >= 70) {

        resultMessage.textContent =
            "Great work! You have demonstrated strong understanding of this skill.";

    } else if (score >= 50) {

        resultMessage.textContent =
            "Good effort! Keep practicing to improve your professional skills.";

    } else {

        resultMessage.textContent =
            "Keep learning and practicing. You can improve your score with more preparation.";

    }

    showMessage("Your AI Adaptive Examination is completed successfully.");

    currentSessionId = null;
    currentQuestion = null;
    pendingNextQuestion = null;

}


// ==========================================
// 14. RESTART EXAM
// ==========================================

restartExamBtn.addEventListener("click", () => {

    currentSessionId = null;
    currentQuestion = null;
    currentAssessment = null;

    selectedAnswer = null;
    pendingNextQuestion = null;

    examSection.hidden = true;
    resultSection.hidden = true;
    setupSection.hidden = false;

    skillSelect.value = "";

    assessmentSelect.innerHTML =
        '<option value="">First Select Your Skill</option>';

    assessmentSelect.disabled = true;

    startExamBtn.disabled = true;

    answerFeedback.textContent = "";

    progressBar.style.width = "10%";

    showMessage("Select another assessment to begin.");

});


// ==========================================
// 15. CURRENT YEAR
// ==========================================

const currentYear = document.getElementById("currentYear");

if (currentYear) {

    currentYear.textContent = new Date().getFullYear();

}


// ==========================================
// 16. INITIALIZATION
// ==========================================

console.log("TALENTPROOF AI Adaptive Examination Ready.");

