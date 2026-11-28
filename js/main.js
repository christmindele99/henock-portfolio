// ---------- Thème clair / sombre ----------
const root = document.documentElement;
document.getElementById("theme-toggle").addEventListener("click", () => {
  const isDark = root.classList.toggle("dark");
  try {
    localStorage.setItem("theme", isDark ? "dark" : "light");
  } catch (e) {}
});

// ---------- Menu burger ----------
const burger = document.getElementById("burger");
const menu = document.getElementById("mobile-menu");
const lines = burger.querySelectorAll(".burger-line");

function setMenu(open) {
  menu.classList.toggle("hidden", !open);
  menu.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  lines[0].classList.toggle("rotate-45", open);
  lines[0].classList.toggle("-translate-y-1.5", !open);
  lines[1].classList.toggle("opacity-0", open);
  lines[2].classList.toggle("-rotate-45", open);
  lines[2].classList.toggle("translate-y-1.5", !open);
}

burger.addEventListener("click", () =>
  setMenu(menu.classList.contains("hidden")),
);
menu
  .querySelectorAll("a")
  .forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setMenu(false);
});
window.addEventListener("resize", () => {
  if (window.innerWidth >= 1024) setMenu(false);
});

// ---------- Compteurs animés (00 -> valeur cible) ----------
const pad = (n) => String(n).padStart(2, "0");

function animateCounter(el) {
  const target = Number(el.dataset.target);
  const suffix = el.dataset.suffix || "";
  const duration = 1800;
  const start = performance.now();

  function frame(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent =
      pad(Math.round(target * eased)) + (progress === 1 ? suffix : "");
    if (progress < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const observer = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      animateCounter(entry.target.querySelector(".counter"));
      obs.unobserve(entry.target);
    });
  },
  { threshold: 0.4 },
);

document.querySelectorAll(".stat").forEach((card) => observer.observe(card));

// ---------- Apparition au scroll ----------
// Les éléments sont masqués puis révélés (avec un léger décalage) quand leur section arrive à l'écran.
const revealTargets = document.querySelectorAll(
  [
    "main section:not(#accueil) h2",
    "main section:not(#accueil) h2 + div",
    "#a-propos .grid > div > *",
    "main section:not(#accueil) article",
    "#contact p",
    "[data-filters]",
    "footer .grid > div",
  ].join(","),
);

revealTargets.forEach((el) => {
  const index = [...el.parentElement.children].indexOf(el);
  el.style.setProperty("--d", Math.min(index, 4) * 90 + "ms");
  el.classList.add("reveal");
});

const revealObserver = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      obs.unobserve(entry.target);
    });
  },
  { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
);

revealTargets.forEach((el) => revealObserver.observe(el));

// ---------- Filtres (Tous / Marketing / Design) ----------
const activeClasses = ["bg-ciel", "border-ciel", "text-black"];
const idleClasses = ["border-neutral-300", "dark:border-white/20"];

document.querySelectorAll("[data-filters]").forEach((bar) => {
  const section = bar.closest("section");
  const items = section.querySelectorAll("[data-cat]");
  const buttons = bar.querySelectorAll("[data-filter]");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;

      buttons.forEach((b) => {
        const on = b === btn;
        b.setAttribute("aria-pressed", String(on));
        activeClasses.forEach((c) => b.classList.toggle(c, on));
        idleClasses.forEach((c) => b.classList.toggle(c, !on));
      });

      // Les éléments qui réapparaissent rejouent leur animation d'entrée, l'un après l'autre
      let shown = 0;
      items.forEach((item) => {
        const visible =
          filter === "all" || item.dataset.cat.split(" ").includes(filter);
        item.classList.toggle("hidden", !visible);
        if (visible)
          item.style.setProperty("--d", Math.min(shown++, 5) * 70 + "ms");
      });
    });
  });
});

// ---------- Formulaire de contact (FormSubmit -> Gmail) ----------
const MAIL_TO = "mindelehenock1@gmail.com";
const FORM_ENDPOINT = "https://formsubmit.co/" + MAIL_TO;

const form = document.getElementById("contact-form");
const statusEl = document.getElementById("form-status");
const submitBtn = form.querySelector('button[type="submit"]');

function setStatus(message, ok) {
  statusEl.textContent = message;
  statusEl.className =
    "text-sm " +
    (ok ? "text-ciel-dark dark:text-ciel" : "text-red-600 dark:text-red-400");
}

// Plan B : envoi classique du formulaire dans un iframe caché.
// Il fonctionne même quand le navigateur bloque les requêtes JavaScript (page ouverte en fichier local, par exemple).
function sendWithHiddenFrame(fields) {
  let frame = document.getElementById("fs-frame");
  if (!frame) {
    frame = document.createElement("iframe");
    frame.name = "fs-frame";
    frame.id = "fs-frame";
    frame.className = "hidden";
    document.body.appendChild(frame);
  }
  const tmp = document.createElement("form");
  tmp.method = "POST";
  tmp.action = FORM_ENDPOINT;
  tmp.target = "fs-frame";
  tmp.className = "hidden";
  Object.entries(fields).forEach(([key, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = key;
    input.value = value;
    tmp.appendChild(input);
  });
  document.body.appendChild(tmp);
  tmp.submit();
  setTimeout(() => tmp.remove(), 1000);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const emailInput = document.getElementById("email");
  const name = document.getElementById("name").value.trim();
  const email = emailInput.value.trim();
  const message = document.getElementById("message").value.trim();

  if (!name || !email || !message || !emailInput.checkValidity()) {
    setStatus("Merci de remplir tous les champs avec un e-mail valide.", false);
    return;
  }

  const fields = {
    name,
    email,
    message,
    _honey: form.elements["_honey"].value,
    _subject: "Nouveau message depuis le portfolio",
    _template: "table",
    _captcha: "false",
  };

  submitBtn.disabled = true;
  submitBtn.textContent = "Envoi en cours...";
  setStatus("", true);

  try {
    const response = await fetch("https://formsubmit.co/ajax/" + MAIL_TO, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(fields),
    });
    const raw = await response.text();
    let data = {};
    try {
      data = JSON.parse(raw);
    } catch (err) {
      /* réponse non JSON */
    }
    const text = String(data.message || raw || "");

    if (response.ok && String(data.success) === "true") {
      form.reset();
      setStatus(
        "Merci, votre message a bien été envoyé. Je vous réponds rapidement.",
        true,
      );
    } else if (/activat/i.test(text)) {
      // Première utilisation : FormSubmit demande de confirmer l'adresse Gmail une seule fois
      setStatus(
        "Presque prêt : un e-mail d'activation vient d'être envoyé à " +
          MAIL_TO +
          ". Ouvrez-le (pensez aux spams), cliquez sur « Activate Form », puis renvoyez votre message.",
        true,
      );
    } else {
      console.error("FormSubmit :", response.status, raw);
      setStatus(
        "Le service d'envoi a refusé le message" +
          (data.message ? " (" + data.message + ")" : "") +
          ". Écrivez-moi à " +
          MAIL_TO +
          ".",
        false,
      );
    }
  } catch (error) {
    // La requête n'a pas pu partir (page ouverte en local, réseau...) : on passe par le plan B
    console.warn("Envoi AJAX impossible, passage au plan B :", error);
    sendWithHiddenFrame(fields);
    form.reset();
    setStatus(
      "Message transmis. Si c'est le premier envoi, " +
        MAIL_TO +
        " reçoit d'abord un e-mail d'activation à valider.",
      true,
    );
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Envoyer";
  }
});

// ---------- Année du footer ----------
document.getElementById("year").textContent = new Date().getFullYear();
