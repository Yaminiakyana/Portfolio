"use strict";

(() => {
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function applyOrbitAppearance(entered) {
    root.dataset.theme = entered ? "dark" : "light";
    root.toggleAttribute("data-orbit-entered", entered);
    themeColor.content = entered ? "#08090d" : "#ffffff";
  }

  applyOrbitAppearance(["#experience", "#lab", "#work", "#contact"].includes(location.hash));
  document.addEventListener("portfolio-orbit-change", (event) => applyOrbitAppearance(event.detail));
})();
