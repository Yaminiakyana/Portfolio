"use strict";

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

const displayName = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
const fields = { ...profile, name: displayName, year: new Date().getFullYear() };
document.title = displayName + " — AI & Data Science Portfolio";
document.querySelectorAll("[data-fill]").forEach((node) => {
  node.textContent = fields[node.dataset.fill];
});

const dialog = document.querySelector("#detail");
const detailBody = document.querySelector("#detail-body");

function showDetail(label, title, content) {
  document.querySelector("#detail-label").textContent = label;
  document.querySelector("#detail-title").textContent = title;
  detailBody.replaceChildren(...content);
  dialog.showModal();
}

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

function list(items) {
  const group = element("ul");
  for (const item of items) group.append(element("li", "", item));
  return group;
}

function detailButton(label, action, className) {
  const button = element("button", className, label);
  button.type = "button";
  button.setAttribute("aria-haspopup", "dialog");
  button.addEventListener("click", action);
  return button;
}

function link(label, href, className) {
  const anchor = element("a", className, label);
  anchor.href = href;
  return anchor;
}

const career = document.querySelector("#experience-content");
for (const job of profile.experience) {
  const article = element("article", "panel");
  article.append(
    element("span", "date", job.dates),
    element("h3", "", job.title),
    element("p", "company", job.organization),
    element("p", "", job.summary),
  );
  const actions = element("div", "small-grid");
  if (job.highlights.length) {
    actions.append(detailButton("Engineering highlights", () => {
      showDetail("Experience", job.title, [list(job.highlights)]);
    }, "small-card"));
  }
  career.append(article, actions);
}
if (profile.education.length) {
  const actions = career.querySelector(".small-grid:last-child") || element("div", "small-grid");
  actions.append(detailButton("Education & recognition", () => {
    showDetail("Credentials", "Education & recognition", [list(profile.education)]);
  }, "small-card"));
  if (!actions.isConnected) career.append(actions);
}

const filters = document.querySelector("#skill-tabs");
const skillList = document.querySelector("#skills");
const groups = Object.keys(profile.skills);

function selectGroup(group) {
  for (const tab of filters.children) {
    tab.setAttribute("aria-pressed", String(tab.textContent === group));
  }
  skillList.replaceChildren(...Object.entries(profile.skills[group]).map(([name, description]) =>
    detailButton(name, () => showDetail(group, name, [element("p", "", description)]), "")));
}

for (const group of groups) {
  const tab = element("button", "", group);
  tab.type = "button";
  tab.setAttribute("aria-controls", "skills");
  tab.addEventListener("click", () => selectGroup(group));
  filters.append(tab);
}
if (groups.length) selectGroup(groups[0]);

const laptop = document.querySelector("#project-detail");
const laptopNotes = document.querySelector("#project-notes");
const laptopActions = document.querySelector("#project-actions");
let typingFrame = 0;
let finishTyping = () => {};

function showProject(project) {
  document.querySelector("#project-title").textContent = project.title;
  document.querySelector("#project-stack").textContent = project.stack.join(" · ");
  laptopActions.replaceChildren();
  if (project.live) laptopActions.append(link("Live demo", project.live, "button primary"));
  if (project.source) laptopActions.append(link("View source", project.source, "button secondary"));

  const lines = [];
  function addLine(tag, text) {
    const line = element(tag, "typed-line");
    const reserve = element("span", "typing-reserve", text);
    const ink = element("span", "typing-ink");
    ink.setAttribute("aria-hidden", "true");
    line.append(reserve, ink);
    lines.push({ line, ink, text });
    return line;
  }

  const summary = addLine("p", project.summary);
  const details = element("ul");
  details.append(...project.details.map((detail) => addLine("li", detail)));
  laptopNotes.replaceChildren(summary, details);

  const showAll = element("button", "show-project-text", "Show full text");
  showAll.type = "button";
  showAll.addEventListener("click", () => finishTyping());
  laptopActions.append(showAll);

  finishTyping = () => {
    cancelAnimationFrame(typingFrame);
    for (const { line, ink } of lines) {
      ink.textContent = "";
      line.firstElementChild.classList.remove("typing-reserve");
      line.classList.remove("typing-active");
    }
    if (document.activeElement === showAll) laptop.querySelector(".close").focus();
    showAll.hidden = true;
  };

  laptop.showModal();
  document.documentElement.classList.remove("cursor-action");
  laptop.querySelector(".laptop-screen").scrollTop = 0;
  if (reduce.matches) {
    finishTyping();
    return;
  }

  const start = performance.now() + 590;
  const total = lines.reduce((sum, entry) => sum + entry.text.length, 0);
  const duration = Math.min(4500, total * 11);
  let previousCount = -1;
  function type(now) {
    let count = Math.max(0, Math.floor((now - start) / duration * total));
    if (count >= total || reduce.matches) {
      finishTyping();
      return;
    }
    if (count !== previousCount) {
      previousCount = count;
      for (const { line, ink, text } of lines) {
        ink.textContent = text.slice(0, Math.max(0, count));
        line.classList.toggle("typing-active", count >= 0 && count < text.length);
        count -= text.length;
      }
    }
    typingFrame = requestAnimationFrame(type);
  }
  typingFrame = requestAnimationFrame(type);
}

laptop.addEventListener("close", () => cancelAnimationFrame(typingFrame));
laptop.addEventListener("click", (event) => {
  if (event.target === laptop) laptop.close();
});

const projects = document.querySelector("#projects");
for (const project of profile.projects) {
  const card = detailButton("", () => showProject(project), "project");
  card.dataset.theme = project.theme;
  const icon = element("span", "project-icon", project.icon);
  icon.setAttribute("aria-hidden", "true");
  const heading = element("span", "project-heading");
  heading.append(icon, element("strong", "", project.title));
  const copy = element("span", "project-copy");
  copy.append(
    element("span", "", project.subtitle),
    element("small", "", project.stack.join(" · ")),
  );
  card.append(heading, copy, element("span", "project-open", "View project"));
  projects.append(card);
}

const contact = document.querySelector("#contact-actions");
const contactIcons = document.querySelector("#contact-icons").content;

function withContactIcon(control, name) {
  control.prepend(contactIcons.querySelector('[data-icon="' + name + '"]').cloneNode(true));
  return control;
}

const { email, github, linkedin, resume } = profile.contact;
if (linkedin) contact.append(withContactIcon(link("LinkedIn", linkedin, "button secondary"), "linkedin"));
if (github) contact.append(withContactIcon(link("GitHub", github, "button secondary"), "github"));
if (email) {
  const talk = detailButton("Let’s talk", () => {
    const actions = element("div", "actions");
    actions.append(withContactIcon(link("Open email app", "mailto:" + email, "button primary"), "mail"));
    showDetail("Contact", "Get in touch", [element("p", "", email), actions]);
  }, "button primary");
  contact.append(withContactIcon(talk, "mail"));
}
if (resume) contact.append(link("Résumé", resume, "button secondary"));

const nav = document.querySelector("#nav");
const navLinks = [...nav.querySelectorAll("a")];
const menu = document.querySelector(".menu");

function setMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});

const cursorRoot = document.documentElement;
let cursorFrame = 0;
let pointerX = 0;
let pointerY = 0;
let ringX = 0;
let ringY = 0;

function hideCursor() {
  cancelAnimationFrame(cursorFrame);
  cursorFrame = 0;
  cursorRoot.classList.remove("cursor-active", "cursor-action");
}

function animateCursor() {
  const dx = pointerX - ringX;
  const dy = pointerY - ringY;
  const distance = Math.hypot(dx, dy);
  ringX = distance < .35 ? pointerX : ringX + dx * .27;
  ringY = distance < .35 ? pointerY : ringY + dy * .27;
  const leadX = pointerX - ringX;
  const leadY = pointerY - ringY;

  cursorRoot.style.setProperty("--cursor-x", ringX + "px");
  cursorRoot.style.setProperty("--cursor-y", ringY + "px");
  cursorRoot.style.setProperty("--cursor-lead-x", leadX + "px");
  cursorRoot.style.setProperty("--cursor-lead-y", leadY + "px");
  cursorRoot.style.setProperty("--cursor-energy", Math.min(1, distance / 32));
  cursorRoot.style.setProperty("--cursor-angle", Math.atan2(dy, dx) + "rad");
  cursorFrame = distance < .35 ? 0 : requestAnimationFrame(animateCursor);
}

document.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || !finePointer.matches || reduce.matches) {
    hideCursor();
    return;
  }
  pointerX = event.clientX;
  pointerY = event.clientY;
  if (!cursorRoot.classList.contains("cursor-active")) {
    ringX = pointerX;
    ringY = pointerY;
  }
  cursorRoot.classList.toggle("cursor-action", Boolean(event.target.closest("a, button:not(:disabled)")));
  cursorRoot.classList.add("cursor-active");
  if (!cursorFrame) cursorFrame = requestAnimationFrame(animateCursor);
}, { passive: true });
document.documentElement.addEventListener("pointerleave", hideCursor);
window.addEventListener("blur", hideCursor);
finePointer.addEventListener("change", hideCursor);
reduce.addEventListener("change", hideCursor);

const art = document.querySelector(".planet-art");
const availability = document.querySelector(".availability");
const portal = document.querySelector(".portal");
const portalWindow = document.querySelector(".portal-window");
const portalStage = document.querySelector(".portal-sticky");
const progress = document.querySelector(".progress");
const header = document.querySelector(".header");
const sections = navLinks.map((anchor) => document.querySelector(anchor.hash));
const world = document.querySelector(".orbit-world");
const aperture = world.querySelector(".world-aperture");

art.addEventListener("pointermove", (event) => {
  if (reduce.matches || !finePointer.matches) return;
  const rect = art.getBoundingClientRect();
  art.style.setProperty("--art-x", ((event.clientX - rect.left) / rect.width - .5) * 14 + "px");
  art.style.setProperty("--art-y", ((event.clientY - rect.top) / rect.height - .5) * 14 + "px");
});
art.addEventListener("pointerleave", () => {
  art.style.removeProperty("--art-x");
  art.style.removeProperty("--art-y");
});

let scrollQueued = false;
let portalProgress = 0;
let orbitFrameAt;
let orbitThemeActive;
let camera = { x: 0, y: 0, depth: 0, screen: 0 };

function easeBetween(value, start, end) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function updateOrbit(viewport, scrollable, now) {
  const portalRect = portal.getBoundingClientRect();
  const stageHeight = portalStage.offsetHeight;
  const travel = Math.max(0, portal.offsetHeight - stageHeight);
  const approach = header.offsetHeight - portalRect.top;
  const stillPortal = reduce.matches || travel <= 2;
  const target = stillPortal ? Number(portalRect.bottom <= viewport * .55) :
    Math.min(1, Math.max(0, approach / Math.max(1, travel - 1)));

  if (orbitFrameAt === undefined || stillPortal || Math.abs(target - portalProgress) < .0015) {
    portalProgress = target;
  } else {
    const elapsed = Math.min(50, Math.max(1, now - orbitFrameAt));
    portalProgress += (target - portalProgress) * (1 - Math.exp(-elapsed / 76));
    queueScroll();
  }
  orbitFrameAt = now;

  const finished = portalProgress === 1;
  if (orbitThemeActive !== finished) {
    orbitThemeActive = finished;
    document.dispatchEvent(new CustomEvent("portfolio-orbit-change", { detail: finished }));
  }

  const retreat = easeBetween(portalProgress, .01, .22);
  const flight = easeBetween(portalProgress, .16, 1);
  const opening = easeBetween(portalProgress, .04, 1);
  const exit = window.scrollY - portalRect.top + travel;
  const beyond = easeBetween(window.scrollY, exit, Math.max(exit + 1, scrollable));
  const stageTop = stillPortal ? portalRect.top : Math.max(header.offsetHeight, portalRect.top);
  const halfWidth = portalWindow.offsetWidth / 2;
  const halfHeight = portalWindow.offsetHeight / 2;
  const frameX = portalStage.offsetLeft + portalWindow.offsetLeft + halfWidth;
  const frameY = stageTop + portalWindow.offsetTop + halfHeight;
  const orbitX = window.innerWidth * (window.innerWidth > 740 ? .76 : .62);
  const orbitY = viewport * .51;
  const drift = easeBetween(portalProgress, .62, 1);
  const apertureY = frameY + (viewport * .5 - frameY) * opening;
  const x = frameX + (orbitX - frameX) * drift;
  const y = apertureY + (orbitY - apertureY) * drift;
  const clipAmount = 1 - opening;
  const clip = [
    frameY - halfHeight,
    window.innerWidth - frameX - halfWidth,
    viewport - frameY - halfHeight,
    frameX - halfWidth,
  ].map((edge) => Math.max(0, edge) * clipAmount + "px");
  const screenOpacity = finished ? 0 : 1;
  camera = { x, y, depth: flight * 1.12 + beyond * 1.52, screen: screenOpacity };

  portalStage.style.setProperty("--portal-copy-opacity", 1 - easeBetween(portalProgress, .30, .67));
  world.style.setProperty("--orbit-clip", clip.join(" "));
  world.style.setProperty("--orbit-radius", 24 * clipAmount + "px");
  world.style.setProperty("--bezel-opacity", 1 - easeBetween(portalProgress, .42, .96));
  world.style.setProperty("--screen-opacity", screenOpacity);
  world.style.setProperty("--orbit-x", x + "px");
  world.style.setProperty("--orbit-y", y + "px");
  world.style.setProperty("--world-zoom", 1 - retreat * .08 + flight * 1.84 + beyond * 1.18);
  world.style.setProperty("--world-roll", (flight * 12 - retreat * 4 + beyond * 16) + "deg");
  world.style.setProperty("--orbit-strength", .08 + easeBetween(approach, -viewport * .9, 0) * .60);
  world.style.setProperty("--aperture-x", frameX + "px");
  world.style.setProperty("--aperture-y", apertureY + "px");
  world.style.setProperty("--aperture-scale", Math.exp(1.82 * flight) - .13 * retreat * (1 - flight));
  world.style.setProperty("--aperture-opacity", easeBetween(approach, -viewport * .67, -viewport * .16) * (1 - easeBetween(portalProgress, .69, .92)));
  aperture.style.width = Math.min(345, portalWindow.offsetHeight * .83, portalWindow.offsetWidth * .77) + "px";
}

function updateScroll(now = performance.now()) {
  scrollQueued = false;
  const viewport = window.innerHeight;
  const scrollable = Math.max(1, document.documentElement.scrollHeight - viewport);
  progress.style.transform = "scaleX(" + Math.min(1, Math.max(0, window.scrollY / scrollable)) + ")";
  art.style.setProperty("--drift", Math.min(window.scrollY, viewport) * .047 + "px");
  const tagStart = Math.max(0, art.getBoundingClientRect().bottom + window.scrollY - viewport + 54);
  const straighten = easeBetween(window.scrollY, tagStart, tagStart + Math.min(220, viewport * .29));
  availability.style.setProperty("--tag-angle", 10 * (1 - straighten) + "deg");
  availability.style.setProperty("--tag-lift", -10 * straighten + "px");
  updateOrbit(viewport, scrollable, now);
  let current = 0;
  for (let index = 1; index < sections.length; index++) {
    if (sections[index].getBoundingClientRect().top <= header.offsetHeight + 18) current = index;
  }
  for (let index = 0; index < navLinks.length; index++) {
    if (index === current) navLinks[index].setAttribute("aria-current", "location");
    else navLinks[index].removeAttribute("aria-current");
  }
}
function queueScroll() {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(updateScroll);
}
window.addEventListener("scroll", queueScroll, { passive: true });
window.addEventListener("resize", queueScroll);
reduce.addEventListener("change", queueScroll);
updateScroll();

const reveals = document.querySelectorAll(".reveal");
if (!reduce.matches && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("pending");
      observer.unobserve(entry.target);
    }
  }, { threshold: .03 });
  for (const reveal of reveals) {
    if (reveal.getBoundingClientRect().top <= window.innerHeight) continue;
    reveal.classList.add("pending");
    observer.observe(reveal);
  }
}

startPlanet(art.querySelector("canvas"), art, reduce);
startTunnel(document.querySelector("#tunnel"), world, reduce, () => camera);
