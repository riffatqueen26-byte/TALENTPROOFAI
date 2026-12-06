/* =========================================
   TALENTPROOF AI
   Main JavaScript File
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* =====================================
       1. MOBILE NAVIGATION MENU
    ===================================== */

    const menuToggle = document.querySelector(".menu-toggle");
    const navLinks = document.querySelector(".nav-links");

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", function () {

            navLinks.classList.toggle("show");

            const isExpanded = navLinks.classList.contains("show");

            menuToggle.setAttribute("aria-expanded", isExpanded);

            const icon = menuToggle.querySelector("i");

            if (icon) {
                icon.classList.toggle("fa-bars", !isExpanded);
                icon.classList.toggle("fa-xmark", isExpanded);
            }

        });

        // Close menu after clicking a navigation link
        navLinks.querySelectorAll("a").forEach(function (link) {

            link.addEventListener("click", function () {

                navLinks.classList.remove("show");

                menuToggle.setAttribute("aria-expanded", "false");

                const icon = menuToggle.querySelector("i");

                if (icon) {
                    icon.classList.remove("fa-xmark");
                    icon.classList.add("fa-bars");
                }

            });

        });

    }


    /* =====================================
       2. STICKY HEADER
    ===================================== */

    const header = document.querySelector(".header");

    function handleHeaderScroll() {

        if (!header) return;

        if (window.scrollY > 50) {
            header.classList.add("scrolled");
        } else {
            header.classList.remove("scrolled");
        }

    }

    window.addEventListener("scroll", handleHeaderScroll);

    handleHeaderScroll();


    /* =====================================
       3. BACK TO TOP BUTTON
    ===================================== */

    const backToTop = document.querySelector(".back-to-top");

    if (backToTop) {

        window.addEventListener("scroll", function () {

            if (window.scrollY > 400) {
                backToTop.classList.add("show");
            } else {
                backToTop.classList.remove("show");
            }

        });

        backToTop.addEventListener("click", function (event) {

            event.preventDefault();

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        });

    }


    /* =====================================
       4. SMOOTH SCROLLING
    ===================================== */

    document.querySelectorAll('a[href^="#"]').forEach(function (link) {

        link.addEventListener("click", function (event) {

            const targetId = this.getAttribute("href");

            if (!targetId || targetId === "#") return;

            const targetElement = document.querySelector(targetId);

            if (targetElement) {

                event.preventDefault();

                targetElement.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            }

        });

    });


    /* =====================================
       5. SCROLL REVEAL ANIMATIONS
    ===================================== */

    const revealElements = document.querySelectorAll(
        ".section-header, .feature-card, .skill-card, .step-card, .testimonial-card, .project-card, .talent-card"
    );

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(function (entries, observer) {

            entries.forEach(function (entry) {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    observer.unobserve(entry.target);

                }

            });

        }, {
            threshold: 0.12
        });

        revealElements.forEach(function (element) {

            element.classList.add("reveal");

            observer.observe(element);

        });

    }


    /* =====================================
       6. CONTACT FORM VALIDATION
    ===================================== */

    const contactForm = document.querySelector(".contact-form");

    if (contactForm) {

        contactForm.addEventListener("submit", function (event) {

            event.preventDefault();

            const name = contactForm.querySelector(
                'input[name="name"], input[type="text"]'
            );

            const email = contactForm.querySelector(
                'input[name="email"], input[type="email"]'
            );

            const subject = contactForm.querySelector(
                'input[name="subject"]'
            );

            const message = contactForm.querySelector(
                'textarea[name="message"], textarea'
            );

            const status = contactForm.querySelector(
                ".form-status"
            );

            function showStatus(text, type) {

                if (status) {

                    status.textContent = text;

                    status.className = "form-status " + type;

                } else {

                    alert(text);

                }

            }

            if (name && name.value.trim() === "") {

                showStatus("Please enter your name.", "error");

                name.focus();

                return;

            }

            if (email && email.value.trim() === "") {

                showStatus("Please enter your email address.", "error");

                email.focus();

                return;

            }

            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (email && !emailPattern.test(email.value.trim())) {

                showStatus("Please enter a valid email address.", "error");

                email.focus();

                return;

            }

            if (subject && subject.value.trim() === "") {

                showStatus("Please enter a subject.", "error");

                subject.focus();

                return;

            }

            if (message && message.value.trim() === "") {

                showStatus("Please enter your message.", "error");

                message.focus();

                return;

            }

            /*
             This is front-end validation only.
             A backend or form service is required
             to actually send messages.
            */

            showStatus(
                "Your form is valid! Connect a backend or form service to send your message.",
                "success"
            );

        });

    }


    /* =====================================
       7. AUTOMATIC FOOTER YEAR
    ===================================== */

    const yearElements = document.querySelectorAll(
        "#year, .current-year"
    );

    yearElements.forEach(function (element) {

        element.textContent = new Date().getFullYear();

    });


    /* =====================================
       8. ACTIVE NAVIGATION LINK
    ===================================== */

    const currentPage = window.location.pathname.split("/").pop();

    document.querySelectorAll(".nav-links a").forEach(function (link) {

        const linkPage = link.getAttribute("href");

        if (
            linkPage &&
            linkPage.split("#")[0] === currentPage &&
            currentPage !== ""
        ) {

            link.classList.add("active");

        }

    });


    /* =====================================
       9. BUTTON CLICK FEEDBACK
    ===================================== */

    document.querySelectorAll(".btn").forEach(function (button) {

        button.addEventListener("click", function () {

            this.classList.add("clicked");

            setTimeout(() => {

                this.classList.remove("clicked");

            }, 250);

        });

    });


    console.log("TALENTPROOF AI JavaScript Loaded Successfully!");

});