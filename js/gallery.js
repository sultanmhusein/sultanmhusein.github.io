const viewer = document.querySelector("dialog");
const photo = viewer.querySelector("img");
const [closeButton, previous, next] = viewer.querySelectorAll("button");
let screens, current;
function show(index) {
  current = (index + screens.length) % screens.length;
  const link = screens[current];
  photo.src = link.href;
  photo.classList.toggle("wide", link.hasAttribute("data-tablet"));
  viewer.querySelector(".original").href = link.href;
  photo.parentElement.scrollTop = 0;
  photo.alt = link.textContent;
  viewer.querySelector("output").textContent =
    link.textContent + " · " + (current + 1) + "/" + screens.length;
}
document.querySelectorAll(".screens a").forEach((link) => {
  link.onclick = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    screens = projectScreens(link.closest("article"));
    show(screens.indexOf(link));
    viewer.showModal();
  };
});
closeButton.onclick = () => viewer.close();
previous.onclick = () => show(current - 1);
next.onclick = () => show(current + 1);
viewer.onkeydown = (event) => {
  if (event.key === "ArrowLeft") previous.click();
  if (event.key === "ArrowRight") next.click();
};
function onSwipe(element, advance) {
  let origin;
  element.addEventListener(
    "touchstart",
    (event) => {
      origin = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );
  element.addEventListener("touchcancel", () => {
    origin = null;
  });
  element.addEventListener("touchend", (event) => {
    if (!origin) return;
    const dx = event.changedTouches[0].clientX - origin.clientX;
    const dy = event.changedTouches[0].clientY - origin.clientY;
    origin = null;
    if (Math.abs(dx) <= Math.max(42, Math.abs(dy) * 1.4)) return;
    if (event.cancelable) event.preventDefault();
    advance(-Math.sign(dx));
  });
}
onSwipe(photo.parentElement, (step) => show(current + step));

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const filters = document.querySelector(".filters");
const projects = document.querySelectorAll("#work .grid article");
filters.hidden = false;
filters.querySelectorAll("button").forEach((button, index) => {
  button.onclick = () => {
    if (button.matches("[aria-pressed=true]")) return;
    filters
      .querySelector("[aria-pressed=true]")
      .setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    projects.forEach((project, i) => {
      project.hidden = index !== 0 && i !== index - 1;
    });
    reveal(projects[Math.max(0, index - 1)]);
  };
});

function reveal(element) {
  if (reducedMotion.matches || !element.animate) return;
  element.animate(
    [
      { opacity: 0.35, transform: "translateY(12px)" },
      { opacity: 1, transform: "translateY(0)" },
    ],
    { duration: 320, easing: "ease-out" },
  );
}
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      reveal(entry.target);
    }
  });
  document
    .querySelectorAll(".screens, #experience article, #skills")
    .forEach((el) => observer.observe(el));
}
photo.addEventListener("load", () => reveal(photo));

const theme = document.querySelector("#theme");
function setTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  theme.setAttribute("aria-pressed", String(dark));
  theme.textContent = dark ? "☀" : "☾";
}
theme.hidden = false;
let preference;
try {
  preference = localStorage.getItem("sultan-theme");
} catch {}
setTheme(
  preference
    ? preference === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches,
);
theme.onclick = () => {
  const dark = !document.documentElement.classList.contains("dark");
  setTheme(dark);
  try {
    localStorage.setItem("sultan-theme", dark ? "dark" : "light");
  } catch {}
};

function projectScreens(project) {
  return [...project.querySelectorAll(".screens a")];
}

function buildDemo(project) {
  const links = projectScreens(project);
  const demo = document.createElement("div");
  demo.className = links[0].hasAttribute("data-tablet")
    ? "demo tablet"
    : "demo";
  demo.innerHTML = `
    <div class="stage">
      <button class="frame" aria-label="Next screenshot"><img draggable="false" loading="lazy" alt=""></button>
    </div>
    <div class="controls">
      <button aria-label="Previous screenshot">←</button>
      <output aria-live="polite"></output>
      <button aria-label="Next screenshot">→</button>
    </div>
    <button class="expand">View full screen ↗</button>`;
  project.querySelector(".screens").before(demo);
  const frame = demo.querySelector(".frame");
  const img = frame.querySelector("img");
  const [prev, forward] = demo.querySelectorAll(".controls button");
  let position = 0;
  function select(n) {
    position = (n + links.length) % links.length;
    const link = links[position];
    img.src = link.href;
    img.alt = link.querySelector("img").alt;
    frame.scrollTop = 0;
    demo.querySelector("output").textContent =
      link.textContent + " · " + (position + 1) + "/" + links.length;
  }
  prev.onclick = () => select(position - 1);
  forward.onclick = () => select(position + 1);
  frame.onclick = forward.onclick;
  demo.querySelector(".expand").onclick = () => links[position].click();
  demo.onkeydown = (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      select(position + (e.key === "ArrowRight" ? 1 : -1));
    }
  };
  onSwipe(demo, (step) => select(position + step));
  select(0);
}
document.querySelectorAll(".grid article").forEach(buildDemo);
