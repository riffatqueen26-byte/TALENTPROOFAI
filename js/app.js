
// =====================================
// TALENTPROOF AI - MAIN JAVASCRIPT
// =====================================


// =====================================
// 1. MOBILE NAVIGATION MENU
// =====================================

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.querySelector(".nav-links");

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", () => {
        navLinks.classList.toggle("active");
    });

    navLinks.querySelectorAll("a").forEach((link) => {

        link.addEventListener("click", () => {
            navLinks.classList.remove("active");
        });

    });

}


// =====================================
// 2. SMOOTH SCROLLING
// =====================================

document.querySelectorAll('a[href^="#"]').forEach((link) => {

    link.addEventListener("click", (event) => {

        const targetId = link.getAttribute("href");

        if (targetId && targetId.length > 1) {

            const targetElement = document.querySelector(targetId);

            if (targetElement) {

                event.preventDefault();

                targetElement.scrollIntoView({
                    behavior: "smooth"
                });

            }

        }

    });

});


// =====================================
// 3. FOOTER CURRENT YEAR
// =====================================

const yearElement = document.getElementById("currentYear");

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}


// =====================================
// 4. LOAD SKILLS FROM BACKEND
// =====================================

async function loadSkills() {

    const skillsGrid = document.getElementById("skillsGrid");

    if (!skillsGrid) return;

    try {

        skillsGrid.innerHTML = "<p>Loading skills...</p>";

        const response = await fetch(
            "http://localhost:5000/api/skills"
        );

        if (!response.ok) {
            throw new Error("Backend connection failed");
        }

        const result = await response.json();

        if (result.status !== "success") {
            throw new Error("Unable to load skills");
        }

        const skills = result.skills;

        const icons = ["✦", "▧", "⌘", "▶"];

        const colors = [
            "icon-purple",
            "icon-cyan",
            "icon-pink",
            "icon-blue"
        ];

        skillsGrid.innerHTML = "";

        skills.forEach((skill, index) => {

            const card = document.createElement("article");
            card.className = "skill-card";

            const icon = document.createElement("div");
            icon.className =
                `skill-icon ${colors[index % colors.length]}`;
            icon.textContent = icons[index % icons.length];

            const number = document.createElement("span");
            number.className = "skill-number";
            number.textContent =
                String(index + 1).padStart(2, "0");

            const heading = document.createElement("h3");
            heading.textContent = skill.name;

            const description = document.createElement("p");
            description.textContent =
                skill.description || "Explore this skill.";

            const link = document.createElement("a");
            link.href = "#how-it-works";
            link.className = "skill-link";
            link.textContent = "Explore Skill →";

            card.append(
                icon,
                number,
                heading,
                description,
                link
            );

            skillsGrid.appendChild(card);

        });

        console.log(
            "TALENTPROOF AI: Skills loaded successfully!"
        );

    } catch (error) {

        console.error("Skills Error:", error);

        skillsGrid.innerHTML =
            "<p>Unable to load skills. Please try again.</p>";

    }

}


// =====================================
// 5. LOAD WEBSITE SKILLS
// =====================================

loadSkills();


// =====================================
// WEBSITE LOADED
// =====================================

console.log("TALENTPROOF AI website loaded successfully!");
