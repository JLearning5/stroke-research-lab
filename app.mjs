import { icons } from "./icons.mjs";

const page = document.body.dataset.page;
const find = selector => document.querySelector(selector);
const withIcon = name => icons[name] || "";

for (const element of document.querySelectorAll("[data-icon]")) {
  element.innerHTML = withIcon(element.dataset.icon);
}

const menu = find(".menu-toggle");
const navigation = find("#navigation");
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("is-open", open);
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") === "false"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});
matchMedia("(max-width:600px)").addEventListener("change", () => setMenu(false));

const pages = {
  overview: "./signal.mjs",
  lab: "./lab.mjs",
  results: "./results.mjs",
  dataset: "./dataset.mjs",
};
if (Object.hasOwn(pages, page)) import(pages[page]);
