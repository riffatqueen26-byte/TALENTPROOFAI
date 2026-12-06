
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { createClient } = require("@supabase/supabase-js");

require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// 1. SUPABASE CONNECTION
// ==========================================

// Existing Supabase connection
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY
);

// Secure backend connection for Adaptive Exams
const supabaseAdmin = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }
);

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "20kb" }));

// ==========================================
// 2. HOME ROUTE
// ==========================================

app.get("/", (req, res) => {

    res.json({
        message: "Welcome to TALENTPROOF AI!",
        status: "Server is running"
    });

});

// ==========================================
// 3. HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {

    res.json({
        status: "ok",
        message: "TALENTPROOF AI API is running successfully"
    });

});

// ==========================================
// 4. GET SKILLS FROM SUPABASE
// ==========================================

app.get("/api/skills", async (req, res) => {

    try {

        const { data, error } = await supabase
            .from("skills")
            .select("*")
            .order("id", { ascending: true });

        if (error) {
            return res.status(500).json({
                status: "error",
                message: error.message
            });
        }

        res.json({
            status: "success",
            skills: data
        });

    } catch (error) {

        console.error("Skills Error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to fetch skills."
        });

    }

});

// ==========================================
// 5. AI QUESTION GENERATION
// 50 ASSESSMENTS SYSTEM
// ==========================================

app.post("/api/generate-questions", async (req, res) => {

    try {

        const {
            skillName,
            assessmentId,
            assessmentTitle,
            difficulty
        } = req.body;

        const allowedSkills = [
            "Digital Marketing",
            "Graphic Designing",
            "Website Designing",
            "Video Editing"
        ];

        if (!allowedSkills.includes(skillName)) {

            return res.status(400).json({
                status: "error",
                message: "Please select a valid assessment skill."
            });

        }

        const assessmentPrefixes = {
            "Digital Marketing": "DM",
            "Graphic Designing": "GD",
            "Website Designing": "WD",
            "Video Editing": "VE"
        };

        const expectedPrefix = assessmentPrefixes[skillName];

        const validAssessmentId =
            typeof assessmentId === "string" &&
            new RegExp(`^${expectedPrefix}\\d{2}$`).test(assessmentId);

        if (!validAssessmentId) {

            return res.status(400).json({
                status: "error",
                message: "Invalid assessment ID for the selected skill."
            });

        }

        if (
            typeof assessmentTitle !== "string" ||
            !assessmentTitle.trim() ||
            assessmentTitle.length > 150
        ) {

            return res.status(400).json({
                status: "error",
                message: "A valid assessment title is required."
            });

        }

        if (
            typeof difficulty !== "string" ||
            !["Beginner", "Intermediate", "Advanced"].includes(difficulty)
        ) {

            return res.status(400).json({
                status: "error",
                message: "A valid assessment difficulty is required."
            });

        }

        const AI_API_URL = process.env.AI_API_URL;
        const AI_API_KEY = process.env.AI_API_KEY;
        const AI_MODEL = process.env.AI_MODEL;

        if (!AI_API_URL || !AI_API_KEY || !AI_MODEL) {

            return res.status(503).json({
                status: "unavailable",
                message: "AI service is not configured."
            });

        }

        const prompt = `
You are a senior professional assessment designer.

Create a high-quality original skill assessment.

SKILL: ${skillName}
ASSESSMENT ID: ${assessmentId}
ASSESSMENT TITLE: ${assessmentTitle.trim()}
DIFFICULTY: ${difficulty}

RULES:

1. Generate EXACTLY 10 MCQs.
2. All questions must relate to the assessment title.
3. Match the selected difficulty.
4. Test different concepts and practical situations.
5. Every question must contain exactly 4 options.
6. Only ONE option must be correct.
7. Answer must be numeric index 0, 1, 2 or 3.
8. Provide an explanation for every answer.
9. Do not repeat questions.
10. Return valid JSON only.

FORMAT:

{
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": 0,
      "explanation": "Explanation of the correct answer."
    }
  ]
}

Generate exactly 10 questions.
Return no additional text.
`;

        const controller = new AbortController();

        const timeout = setTimeout(() => {
            controller.abort();
        }, 60000);

        let aiResponse;

        try {

            aiResponse = await fetch(AI_API_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${AI_API_KEY}`
                },

                body: JSON.stringify({

                    model: AI_MODEL,

                    messages: [
                        {
                            role: "system",
                            content:
                                "You are an expert educational MCQ generator. Return exactly 10 valid JSON questions and no additional text."
                        },
                        {
                            role: "user",
                            content: prompt
                        }
                    ],

                    temperature: 0.7,
                    max_tokens: 5000

                }),

                signal: controller.signal

            });

        } finally {

            clearTimeout(timeout);

        }

        if (!aiResponse.ok) {

            const providerError = await aiResponse.text();

            console.error("AI Provider Error:", providerError);

            return res.status(502).json({
                status: "error",
                message: "AI question generation failed.",
                providerStatus: aiResponse.status
            });

        }

        const aiData = await aiResponse.json();

        let generatedContent =
            aiData.choices?.[0]?.message?.content;

        if (Array.isArray(generatedContent)) {

            generatedContent = generatedContent
                .map(item => item.text || "")
                .join("");

        }

        if (
            typeof generatedContent !== "string" ||
            !generatedContent.trim()
        ) {

            throw new Error("AI returned an empty response.");

        }

        generatedContent = generatedContent
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();

        const parsedData = JSON.parse(generatedContent);

        const questions = parsedData.questions;

        if (
            !Array.isArray(questions) ||
            questions.length !== 10
        ) {

            throw new Error(
                "AI must generate exactly 10 questions."
            );

        }

        const validatedQuestions = questions.map(
            (question, index) => {

                if (
                    !question ||
                    typeof question.question !== "string" ||
                    !question.question.trim() ||
                    !Array.isArray(question.options) ||
                    question.options.length !== 4 ||
                    !Number.isInteger(question.answer) ||
                    question.answer < 0 ||
                    question.answer > 3 ||
                    typeof question.explanation !== "string" ||
                    !question.explanation.trim() ||
                    question.options.some(option =>
                        typeof option !== "string" ||
                        !option.trim()
                    )
                ) {

                    throw new Error(
                        `Invalid question format at question ${index + 1}.`
                    );

                }

                return {

                    question: question.question.trim(),

                    options: question.options.map(
                        option => option.trim()
                    ),

                    answer: question.answer,

                    explanation: question.explanation.trim()

                };

            }
        );

        const uniqueQuestions = new Set(
            validatedQuestions.map(question =>
                question.question
                    .toLowerCase()
                    .replace(/\s+/g, " ")
                    .trim()
            )
        );

        if (uniqueQuestions.size !== 10) {

            throw new Error(
                "AI generated duplicate questions. Please try again."
            );

        }

        res.json({

            status: "success",

            skill: skillName,

            assessmentId: assessmentId,

            assessmentTitle: assessmentTitle.trim(),

            difficulty: difficulty.trim(),

            totalQuestions: validatedQuestions.length,

            questions: validatedQuestions

        });

        console.log("50 ASSESSMENT QUESTIONS GENERATED");

    } catch (error) {

        console.error("AI Question Generation Error:", error);

        const statusCode =
            error.name === "AbortError" ? 504 : 500;

        res.status(statusCode).json({

            status: "error",

            message:
                error.name === "AbortError"
                    ? "AI generation timed out. Please try again."
                    : error instanceof SyntaxError
                        ? "AI returned invalid JSON. Please try again."
                        : error.message ||
                          "Unable to generate assessment questions."

        });

    }

});


// ==========================================
// 6. ADAPTIVE SYSTEM - AUTHENTICATION
// ==========================================

async function getAdaptiveUser(req) {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return null;
    }

    const token = authHeader.split(" ")[1];

    const { data, error } =
        await supabaseAdmin.auth.getUser(token);

    if (error || !data.user) {
        return null;
    }

    return data.user;

}


// ==========================================
// 7. ADAPTIVE DIFFICULTY ENGINE
// ==========================================

function calculateNextDifficulty(
    currentDifficulty,
    recentAnswers
) {

    const levels = [
        "Beginner",
        "Intermediate",
        "Advanced"
    ];

    let currentIndex = levels.indexOf(currentDifficulty);

    if (currentIndex === -1) {
        currentIndex = 0;
    }

    // Evaluate the latest 3 answers
    const recent = recentAnswers.slice(-3);

    // Wait for at least 3 answers before adjusting
    if (recent.length < 3) {
        return levels[currentIndex];
    }

    const correctCount =
        recent.filter(answer => answer === true).length;

    const accuracy = correctCount / recent.length;

    if (accuracy >= 0.80) {

        currentIndex = Math.min(currentIndex + 1, 2);

    } else if (accuracy <= 0.40) {

        currentIndex = Math.max(currentIndex - 1, 0);

    }

    return levels[currentIndex];

}


// ==========================================
// 8. GENERATE ONE ADAPTIVE QUESTION
// ==========================================

async function generateAdaptiveQuestion(
    skillName,
    assessmentTitle,
    difficulty,
    previousTopics = []
) {

    const AI_API_URL = process.env.AI_API_URL;
    const AI_API_KEY = process.env.AI_API_KEY;
    const AI_MODEL = process.env.AI_MODEL;

    if (!AI_API_URL || !AI_API_KEY || !AI_MODEL) {
        throw new Error("AI service is not configured.");
    }

    const prompt = `
You are an expert AI adaptive examination designer.

Generate EXACTLY ONE professional MCQ.

SKILL: ${skillName}

ASSESSMENT: ${assessmentTitle}

DIFFICULTY: ${difficulty}

PREVIOUSLY TESTED TOPICS:
${previousTopics.join(", ") || "None"}

RULES:

1. Generate one original question.
2. Match the selected difficulty.
3. Test a different concept from previous topics.
4. Provide exactly four options.
5. Only one option must be correct.
6. Answer must be numeric index 0, 1, 2 or 3.
7. Include a useful explanation.
8. Include a short topic name.
9. Return valid JSON only.

FORMAT:

{
  "question": "Question text",
  "options": ["A", "B", "C", "D"],
  "answer": 0,
  "explanation": "Explanation",
  "topic": "Topic name"
}
`;

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 60000);

    let response;

    try {

        response = await fetch(AI_API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${AI_API_KEY}`
            },

            body: JSON.stringify({

                model: AI_MODEL,

                messages: [
                    {
                        role: "system",
                        content:
                            "Generate one valid professional MCQ in JSON format only."
                    },
                    {
                        role: "user",
                        content: prompt
                    }
                ],

                temperature: 0.7,
                max_tokens: 1200

            }),

            signal: controller.signal

        });

    } finally {

        clearTimeout(timeout);

    }

    if (!response.ok) {
        throw new Error("AI question generation failed.");
    }

    const aiData = await response.json();

    let content = aiData.choices?.[0]?.message?.content;

    if (Array.isArray(content)) {

        content = content
            .map(item => item.text || "")
            .join("");

    }

    if (typeof content !== "string" || !content.trim()) {
        throw new Error("AI returned an empty question.");
    }

    content = content
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    const question = JSON.parse(content);

    if (
        typeof question.question !== "string" ||
        !question.question.trim() ||
        !Array.isArray(question.options) ||
        question.options.length !== 4 ||
        question.options.some(option =>
            typeof option !== "string" || !option.trim()
        ) ||
        !Number.isInteger(question.answer) ||
        question.answer < 0 ||
        question.answer > 3 ||
        typeof question.explanation !== "string" ||
        !question.explanation.trim()
    ) {

        throw new Error("AI generated an invalid question.");

    }

    return {

        question: question.question.trim(),

        options: question.options.map(option => option.trim()),

        answer: question.answer,

        explanation: question.explanation.trim(),

        topic:
            typeof question.topic === "string" &&
            question.topic.trim()
                ? question.topic.trim()
                : "General Knowledge"

    };

}


// ==========================================
// 9. PUBLIC QUESTION FORMAT
// HIDE ANSWER KEY
// ==========================================

function publicAdaptiveQuestion(question) {

    return {

        id: question.id,

        questionNumber: question.question_number,

        difficulty: question.difficulty,

        topic: question.topic,

        question: question.question_text,

        options: question.options

    };

}


// ==========================================
// 10. START ADAPTIVE EXAM
// ==========================================

app.post("/api/adaptive/start", async (req, res) => {

    try {

        const user = await getAdaptiveUser(req);

        if (!user) {

            return res.status(401).json({
                status: "error",
                message: "Please login to start your adaptive exam."
            });

        }

        const {
            skillName,
            assessmentId,
            assessmentTitle
        } = req.body;

        const allowedSkills = [
            "Digital Marketing",
            "Graphic Designing",
            "Website Designing",
            "Video Editing"
        ];

        const prefixes = {
            "Digital Marketing": "DM",
            "Graphic Designing": "GD",
            "Website Designing": "WD",
            "Video Editing": "VE"
        };

        if (!allowedSkills.includes(skillName)) {

            return res.status(400).json({
                status: "error",
                message: "Invalid skill selected."
            });

        }

        if (
            typeof assessmentId !== "string" ||
            !new RegExp(
                `^${prefixes[skillName]}\\d{2}$`
            ).test(assessmentId)
        ) {

            return res.status(400).json({
                status: "error",
                message: "Invalid assessment ID."
            });

        }

        if (
            typeof assessmentTitle !== "string" ||
            !assessmentTitle.trim() ||
            assessmentTitle.length > 150
        ) {

            return res.status(400).json({
                status: "error",
                message: "Invalid assessment title."
            });

        }

        // Generate first Beginner question

        const generatedQuestion =
            await generateAdaptiveQuestion(
                skillName,
                assessmentTitle.trim(),
                "Beginner"
            );

        // Create exam session

        const { data: session, error: sessionError } =
            await supabaseAdmin
                .from("adaptive_exam_sessions")
                .insert({

                    user_id: user.id,

                    skill_name: skillName,

                    assessment_id: assessmentId,

                    assessment_title: assessmentTitle.trim(),

                    status: "in_progress",

                    current_difficulty: "Beginner",

                    total_questions: 10,

                    answered_questions: 0,

                    correct_answers: 0

                })
                .select()
                .single();

        if (sessionError) {
            throw sessionError;
        }

        // Save question and private answer key

        const { data: savedQuestion, error: questionError } =
            await supabaseAdmin
                .from("adaptive_exam_questions")
                .insert({

                    session_id: session.id,

                    question_number: 1,

                    difficulty: "Beginner",

                    topic: generatedQuestion.topic,

                    question_text: generatedQuestion.question,

                    options: generatedQuestion.options,

                    correct_answer: generatedQuestion.answer,

                    explanation: generatedQuestion.explanation

                })
                .select()
                .single();

        if (questionError) {

            await supabaseAdmin
                .from("adaptive_exam_sessions")
                .delete()
                .eq("id", session.id);

            throw questionError;

        }

        res.json({

            status: "success",

            message: "Adaptive examination started.",

            sessionId: session.id,

            totalQuestions: 10,

            answeredQuestions: 0,

            question: publicAdaptiveQuestion(savedQuestion)

        });

        console.log("ADAPTIVE EXAM STARTED:", session.id);

    } catch (error) {

        console.error("Adaptive Start Error:", error);

        res.status(500).json({

            status: "error",

            message:
                error.message ||
                "Unable to start adaptive examination."

        });

    }

});


// ==========================================
// 11. SUBMIT ANSWER + NEXT QUESTION
// ==========================================

app.post("/api/adaptive/answer", async (req, res) => {

    try {

        const user = await getAdaptiveUser(req);

        if (!user) {

            return res.status(401).json({
                status: "error",
                message: "Please login again."
            });

        }

        const {
            sessionId,
            questionId,
            answer
        } = req.body;

        if (
            typeof sessionId !== "string" ||
            typeof questionId !== "string" ||
            !Number.isInteger(answer) ||
            answer < 0 ||
            answer > 3
        ) {

            return res.status(400).json({
                status: "error",
                message: "Invalid answer submission."
            });

        }

        // Verify session ownership

        const { data: session, error: sessionError } =
            await supabaseAdmin
                .from("adaptive_exam_sessions")
                .select("*")
                .eq("id", sessionId)
                .eq("user_id", user.id)
                .single();

        if (sessionError || !session) {

            return res.status(404).json({
                status: "error",
                message: "Exam session not found."
            });

        }

        if (session.status !== "in_progress") {

            return res.status(400).json({
                status: "error",
                message: "This examination is already completed."
            });

        }

        // Get question belonging to this session

        const { data: question, error: questionError } =
            await supabaseAdmin
                .from("adaptive_exam_questions")
                .select("*")
                .eq("id", questionId)
                .eq("session_id", sessionId)
                .single();

        if (questionError || !question) {

            return res.status(404).json({
                status: "error",
                message: "Question not found."
            });

        }

        if (question.user_answer !== null) {

            return res.status(400).json({
                status: "error",
                message: "This question has already been answered."
            });

        }

        if (
            question.question_number !==
            session.answered_questions + 1
        ) {

            return res.status(400).json({
                status: "error",
                message: "Invalid question sequence."
            });

        }

        // Check answer on backend

        const isCorrect =
            answer === question.correct_answer;

        const newAnsweredCount =
            session.answered_questions + 1;

        const newCorrectCount =
            session.correct_answers + (isCorrect ? 1 : 0);

        // Save answer

        const { error: updateQuestionError } =
            await supabaseAdmin
                .from("adaptive_exam_questions")
                .update({

                    user_answer: answer,

                    is_correct: isCorrect,

                    answered_at: new Date().toISOString()

                })
                .eq("id", questionId)
                .eq("session_id", sessionId)
                .is("user_answer", null);

        if (updateQuestionError) {
            throw updateQuestionError;
        }

        // Get previous answers for adaptive evaluation

        const { data: answerHistory, error: historyError } =
            await supabaseAdmin
                .from("adaptive_exam_questions")
                .select("is_correct")
                .eq("session_id", sessionId)
                .not("is_correct", "is", null)
                .order("question_number", { ascending: true });

        if (historyError) {
            throw historyError;
        }

        const recentAnswers = (answerHistory || [])
            .map(item => item.is_correct);

        // Calculate difficulty

        const nextDifficulty = calculateNextDifficulty(
            session.current_difficulty,
            recentAnswers
        );

        const isCompleted =
            newAnsweredCount >= session.total_questions;

        // Update exam session

        const { error: updateSessionError } =
            await supabaseAdmin
                .from("adaptive_exam_sessions")
                .update({

                    answered_questions: newAnsweredCount,

                    correct_answers: newCorrectCount,

                    current_difficulty: nextDifficulty,

                    status: isCompleted
                        ? "completed"
                        : "in_progress",

                    completed_at: isCompleted
                        ? new Date().toISOString()
                        : null

                })
                .eq("id", sessionId)
                .eq("user_id", user.id);

        if (updateSessionError) {
            throw updateSessionError;
        }

        const score = Math.round(
            (newCorrectCount / session.total_questions) * 100
        );

        // Complete exam

        if (isCompleted) {

            return res.json({

                status: "completed",

                message: "Adaptive examination completed.",

                result: {

                    sessionId,

                    skillName: session.skill_name,

                    assessmentId: session.assessment_id,

                    assessmentTitle: session.assessment_title,

                    totalQuestions: session.total_questions,

                    answeredQuestions: newAnsweredCount,

                    correctAnswers: newCorrectCount,

                    incorrectAnswers:
                        newAnsweredCount - newCorrectCount,

                    score,

                    finalDifficulty: nextDifficulty

                }

            });

        }

        // Get previously tested topics

        const { data: previousQuestions, error: topicsError } =
            await supabaseAdmin
                .from("adaptive_exam_questions")
                .select("topic")
                .eq("session_id", sessionId)
                .order("question_number", { ascending: true });

        if (topicsError) {
            throw topicsError;
        }

        const previousTopics = (previousQuestions || [])
            .map(item => item.topic)
            .filter(Boolean);

        // Generate next question

        const generatedQuestion =
            await generateAdaptiveQuestion(

                session.skill_name,

                session.assessment_title,

                nextDifficulty,

                previousTopics

            );

        const nextQuestionNumber =
            newAnsweredCount + 1;

        // Save next question privately

        const { data: nextQuestion, error: nextQuestionError } =
            await supabaseAdmin
                .from("adaptive_exam_questions")
                .insert({

                    session_id: sessionId,

                    question_number: nextQuestionNumber,

                    difficulty: nextDifficulty,

                    topic: generatedQuestion.topic,

                    question_text: generatedQuestion.question,

                    options: generatedQuestion.options,

                    correct_answer: generatedQuestion.answer,

                    explanation: generatedQuestion.explanation

                })
                .select()
                .single();

        if (nextQuestionError) {
            throw nextQuestionError;
        }

        res.json({

            status: "success",

            message: "Answer evaluated successfully.",

            evaluation: {

                isCorrect,

                explanation: question.explanation,

                answeredQuestions: newAnsweredCount,

                correctAnswers: newCorrectCount,

                score

            },

            nextQuestion:
                publicAdaptiveQuestion(nextQuestion),

            difficultyChanged:
                nextDifficulty !== session.current_difficulty,

            currentDifficulty: nextDifficulty,

            totalQuestions: session.total_questions

        });

    } catch (error) {

        console.error("Adaptive Answer Error:", error);

        res.status(500).json({

            status: "error",

            message:
                error.message ||
                "Unable to process your answer."

        });

    }

});


// ==========================================
// 12. START SERVER
// ==========================================

app.listen(PORT, () => {

    console.log("================================");
    console.log("TALENTPROOF AI server is running!");
    console.log(`Port: ${PORT}`);
    console.log(`URL: http://localhost:${PORT}`);
    console.log("Supabase configuration loaded");
    console.log("50 Assessment AI Generator ready");
    console.log("AI Adaptive Examination Engine ready");
    console.log("================================");

});
