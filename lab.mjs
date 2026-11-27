import { icons } from "./icons.mjs";

const form = document.querySelector("#lab-form");
const output = document.querySelector("#output-content");
const runButton = document.querySelector("#run-model");
const presets = [...form.querySelectorAll("[data-preset]")];
const original = output.innerHTML;
const numeric = ["age", "bmi", "avg_glucose_level", "hypertension", "heart_disease"];
const models = {
  "random-forest": { name: "Random Forest", threshold: .1 },
  lightgbm: { name: "LightGBM", threshold: .585 },
};
const baseline = {
  age: 29, gender: "Female", ever_married: "No", work_type: "Private", Residence_type: "Urban",
  smoking_status: "never smoked", avg_glucose_level: 89, bmi: 22.8, hypertension: 0, heart_disease: 0,
};
const samples = {
  younger: baseline,
  glucose: { ...baseline, age: 57, gender: "Male", ever_married: "Yes", avg_glucose_level: 204.6, bmi: 32.4, hypertension: 1 },
  older: { ...baseline, age: 76, ever_married: "Yes", work_type: "Self-employed", Residence_type: "Rural",
    smoking_status: "formerly smoked", avg_glucose_level: 132.3, bmi: 27.1, hypertension: 1, heart_disease: 1 },
};
let worker;
let generation = 0;
let active = null;

function idle() {
  if (active !== null) clearTimeout(active.timer);
  active = null;
  runButton.disabled = false;
}

function invalidate() {
  idle();
  output.innerHTML = original;
  delete output.dataset.score;
  presets.forEach(button => button.setAttribute("aria-pressed", "false"));
}

function fail() {
  idle();
  output.innerHTML = '<div class="output-empty error-output"><strong>Model could not finish</strong><p>Check your connection and choose Run model to try again.</p></div>';
}

function render(score, { name, threshold }) {
  const positive = score >= threshold;
  output.dataset.score = String(score);
  output.innerHTML = `
    <p class="score-label">${name} · stroke-class score</p>
    <div class="output-score">${score.toFixed(4)}</div>
    <span class="decision ${positive ? "positive" : ""}">${positive ? "At or above threshold" : "Below threshold"}</span>
    <div class="score-track" aria-hidden="true">
      <i style="width:${score * 100}%"></i>
      <b style="left:${threshold * 100}%"></b>
    </div>
    <div class="score-axis"><span>0</span><span>Saved threshold ${threshold.toFixed(3)}</span><span>1</span></div>
    <p class="output-note">The threshold is the study’s operating point. The score is an uncalibrated model output.</p>`;
}

function connect() {
  if (worker) return worker;
  worker = new Worker(new URL("./worker.mjs", import.meta.url), { type: "module" });
  worker.addEventListener("message", ({ data }) => {
    if (data.request !== active?.request) return;
    if (data.error) {
      fail();
      return;
    }
    const model = active.model;
    idle();
    render(data.score, model);
  });
  worker.addEventListener("error", () => {
    worker?.terminate();
    worker = null;
    if (active) fail();
  });
  return worker;
}

form.addEventListener("input", invalidate);
form.addEventListener("reset", invalidate);
for (const button of presets) {
  button.addEventListener("click", () => {
    invalidate();
    const profile = samples[button.dataset.preset];
    for (const [name, value] of Object.entries(profile)) form.elements.namedItem(name).value = value;
    button.setAttribute("aria-pressed", "true");
  });
}

form.addEventListener("submit", event => {
  event.preventDefault();
  if (active) return;
  const { model: id, ...profile } = Object.fromEntries(new FormData(form));
  for (const name of numeric) profile[name] = Number(profile[name]);
  const request = ++generation;
  delete output.dataset.score;
  runButton.disabled = true;
  output.innerHTML = `<div class="output-empty working"><div class="empty-signal" aria-hidden="true">${icons.activity}</div><strong>Running the classifier…</strong><p>The model files are loaded on first use.</p></div>`;
  const timer = setTimeout(() => {
    worker?.terminate();
    worker = null;
    fail();
  }, 25000);
  active = { request, model: models[id], timer };
  try {
    connect().postMessage({ request, id, profile });
  } catch {
    fail();
  }
});

form.inert = false;
