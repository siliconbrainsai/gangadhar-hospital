(function () {
  "use strict";

  const WHATSAPP_NUMBER = "917799770357";

  const navToggle = document.getElementById("nav-toggle");
  const primaryNav = document.getElementById("primary-nav");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const deptFilter = document.getElementById("dept-filter");
  const deptCards = Array.from(document.querySelectorAll(".dept-card"));
  const deptEmpty = document.getElementById("dept-empty");
  const enquiryDeptSelect = document.getElementById("enquiry-department");
  const enquiryNameInput = document.getElementById("enquiry-name");
  const enquiryMessageInput = document.getElementById("enquiry-message");
  const whatsappForm = document.getElementById("whatsapp-form");
  const formFeedback = document.getElementById("form-feedback");
  const downloadVcardBtn = document.getElementById("download-vcard-btn");
  const footerYear = document.getElementById("footer-year");
  const scrollProgress = document.getElementById("scroll-progress");

  if (footerYear) {
    footerYear.textContent = String(new Date().getFullYear());
  }

  // Scroll progress bar
  function updateScrollProgress() {
    if (!scrollProgress) return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const percent = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    scrollProgress.style.width = `${percent}%`;
  }

  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  updateScrollProgress();

  // Animated stat counters (for numeric values like 10, 2, 1)
  document.querySelectorAll(".stat-item__value").forEach((el) => {
    const raw = el.textContent.trim();
    const target = Number(raw);
    if (!Number.isFinite(target) || target <= 1) return;

    const duration = 900;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = raw;
      }
    }

    el.textContent = "0";
    requestAnimationFrame(step);
  });

  // Scroll reveal animations with staggered delays
  const revealGroups = [
    document.querySelectorAll(".section-header"),
    document.querySelectorAll(".profile-bio, .info-card"),
    document.querySelectorAll(".dept-card"),
    document.querySelectorAll(".step-card"),
    document.querySelectorAll(".form-card, .detail-card"),
  ];

  const revealTargets = [];
  revealGroups.forEach((group) => {
    group.forEach((el, idx) => {
      el.classList.add("reveal");
      el.style.setProperty("--reveal-delay", `${Math.min(idx * 65, 390)}ms`);
      revealTargets.push(el);
    });
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-visible"));
  }

  // Mobile navigation toggle
  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = primaryNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        primaryNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Active navigation link on scroll
  const sections = navLinks
    .map((link) => {
      const targetId = link.getAttribute("href");
      return targetId ? document.querySelector(targetId) : null;
    })
    .filter(Boolean);

  function updateActiveNav() {
    const scrollPos = window.scrollY + 120;
    let currentId = "home";

    sections.forEach((section) => {
      if (section.offsetTop <= scrollPos) {
        currentId = section.id;
      }
    });

    navLinks.forEach((link) => {
      const matches = link.getAttribute("href") === `#${currentId}`;
      link.classList.toggle("is-active", matches);
    });
  }

  window.addEventListener("scroll", updateActiveNav, { passive: true });
  updateActiveNav();

  // Department filter
  if (deptFilter) {
    deptFilter.addEventListener("input", () => {
      const query = deptFilter.value.trim().toLowerCase();
      let visibleCount = 0;

      deptCards.forEach((card) => {
        const deptName = (card.dataset.department || "").toLowerCase();
        const isMatch = !query || deptName.includes(query);
        card.classList.toggle("is-hidden", !isMatch);
        if (isMatch) visibleCount += 1;
      });

      if (deptEmpty) {
        deptEmpty.classList.toggle("is-hidden", visibleCount > 0);
      }
    });
  }

  // Pre-select department when clicking "Enquire ->"
  document.querySelectorAll("[data-enquire]").forEach((button) => {
    button.addEventListener("click", () => {
      const department = button.getAttribute("data-enquire");
      if (enquiryDeptSelect && department) {
        enquiryDeptSelect.value = department;
      }
      const contactSection = document.getElementById("contact");
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: "smooth" });
      }
      if (enquiryNameInput) {
        setTimeout(() => enquiryNameInput.focus(), 350);
      }
    });
  });

  // Download vCard (.vcf)
  if (downloadVcardBtn) {
    downloadVcardBtn.addEventListener("click", () => {
      const vcardLines = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "N:Gangadhar;G.;;;",
        "FN:G. Gangadhar",
        "ORG:Sunstar Hospitals, Rajahmundry",
        "TITLE:Marketing Executive",
        "TEL;TYPE=CELL,VOICE:+917799770357",
        "TEL;TYPE=WORK,VOICE:+919542317751",
        "ADR;TYPE=WORK:;;Opp. Anand Residency, Kambalacheruvu;Rajahmundry;Andhra Pradesh;;India",
        "END:VCARD",
      ].join("\r\n");

      const blob = new Blob([vcardLines], { type: "text/vcard;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "G_Gangadhar_Sunstar_Hospitals.vcf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    });
  }

  function showFeedback(message, type) {
    if (!formFeedback) return;
    formFeedback.textContent = message;
    formFeedback.className = `form-feedback form-feedback--${type}`;
  }

  function buildWhatsAppUrl(name, department, message) {
    const text = [
      "Hello G. Gangadhar,",
      `Name: ${name}`,
      `Department: ${department}`,
      `Enquiry: ${message}`,
    ].join("\n");
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  // WhatsApp enquiry submission
  if (whatsappForm) {
    whatsappForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const name = (enquiryNameInput?.value || "").trim();
      const department = (enquiryDeptSelect?.value || "General Enquiry").trim();
      const message = (enquiryMessageInput?.value || "").trim();

      if (!name) {
        showFeedback("Please enter your name before sending.", "error");
        enquiryNameInput?.focus();
        return;
      }

      if (!message) {
        showFeedback("Please enter your enquiry message.", "error");
        enquiryMessageInput?.focus();
        return;
      }

      let whatsappUrl = buildWhatsAppUrl(name, department, message);

      // If served by the Node.js backend, record the enquiry as well
      if (window.location.protocol.startsWith("http")) {
        try {
          const response = await fetch("/api/enquiries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, department, message }),
          });
          if (response.ok) {
            const data = await response.json();
            if (data.whatsappUrl) {
              whatsappUrl = data.whatsappUrl;
            }
          }
        } catch (_err) {
          // Graceful fallback to direct WhatsApp URL when running on a static server
        }
      }

      showFeedback("Opening WhatsApp with your enquiry details...", "success");
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    });
  }
})();
