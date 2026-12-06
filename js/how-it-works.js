
/* ==========================================
   TALENTPROOF AI
   HOW IT WORKS PAGE JAVASCRIPT
========================================== */

// 1. AUTOMATIC FOOTER YEAR
const currentYear = document.getElementById("currentYear");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}


// 2. MOBILE NAVIGATION
const navbar = document.querySelector(".navbar");
const navLinks = document.querySelector(".nav-links");

if (navbar && navLinks) {

    const menuButton = document.createElement("button");

    menuButton.className = "menu-toggle";
    menuButton.innerHTML = "☰";
    menuButton.setAttribute("aria-label", "Toggle navigation");
    menuButton.setAttribute("aria-expanded", "false");

    navbar.insertBefore(menuButton, navLinks);

    menuButton.addEventListener("click", () => {

        const isOpen = navLinks.classList.toggle("show");

        menuButton.innerHTML = isOpen ? "✕" : "☰";

        menuButton.setAttribute(
            "aria-expanded",
            String(isOpen)
        );
    });

    navLinks.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", () => {

            navLinks.classList.remove("show");

            menuButton.innerHTML = "☰";

            menuButton.setAttribute(
                "aria-expanded",
                "false"
            );
        });
    });
}


// 3. FAQ ACCORDION
const faqItems = document.querySelectorAll(".faq-item");

faqItems.forEach(item => {

    const question = item.querySelector(".faq-question");
    const answer = item.querySelector(".faq-answer");

    if (!question || !answer) return;

    question.setAttribute("aria-expanded", "false");

    question.addEventListener("click", () => {

        const isActive = item.classList.contains("active");

        // Close all FAQ items
        faqItems.forEach(otherItem => {

            otherItem.classList.remove("active");

            const otherAnswer =
                otherItem.querySelector(".faq-answer");

            const otherQuestion =
                otherItem.querySelector(".faq-question");

            if (otherAnswer) {
                otherAnswer.style.maxHeight = null;
            }

            if (otherQuestion) {
                otherQuestion.setAttribute(
                    "aria-expanded",
                    "false"
                );
            }
        });

        // Open selected FAQ
        if (!isActive) {

            item.classList.add("active");

            answer.style.maxHeight =
                answer.scrollHeight + "px";

            question.setAttribute(
                "aria-expanded",
                "true"
            );
        }
    });
});


// 4. SCROLL REVEAL ANIMATION
const revealElements = document.querySelectorAll(
    ".section-heading, .step-card, " +
    ".feature-card, .faq-item, .cta-section"
);

if ("IntersectionObserver" in window) {

    const revealObserver = new IntersectionObserver(
        (entries, observer) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    observer.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0.12
        }
    );

    revealElements.forEach(element => {

        element.classList.add("reveal");

        revealObserver.observe(element);
    });

} else {

    revealElements.forEach(element => {
        element.classList.add("visible");
    });
}


// 5. NAVBAR SCROLL EFFECT
window.addEventListener("scroll", () => {

    if (navbar) {

        if (window.scrollY > 50) {

            navbar.classList.add("scrolled");

        } else {

            navbar.classList.remove("scrolled");
        }
    }
});


// 6. PAGE LOADED MESSAGE
console.log(
    "TALENTPROOF AI How It Works Page Loaded Successfully!"
);
