const find = selector => document.querySelector(selector);
const bars = find("#comparison-bars");
const metric = find("#metric-picker");
const matrixPicker = find("#matrix-picker");
const format = (value, digits = 4) => value.toFixed(digits);
const metrics = {
  test_f1: "Positive-class F1 · test split",
  val_f1_at_thr: "Positive-class F1 · validation split",
  test_roc_auc: "Area under the ROC curve · test split",
  test_recall: "Fraction of stroke labels detected · test split",
  test_precision: "Fraction of positive predictions correct · test split",
  test_accuracy: "Fraction of all predictions correct · test split",
};
const figures = {
  roc_curve: ["ROC curves from six fitted classifiers on the test split", "Area under the ROC curve compares ranking ability across thresholds."],
  precision_recall_curve: ["Precision–recall curves for the six classifiers", "The curves show how precision changes as more positive cases are detected."],
  f1_confidence_curve: ["Test F1 scores across probability thresholds", "The curves show how positive-class F1 varies with the decision threshold."],
  precision_confidence_curve: ["Test precision across probability thresholds", "The curves show the proportion of positive predictions that were correct at each threshold."],
  recall_confidence_curve: ["Test recall across probability thresholds", "The curves show the proportion of stroke-positive labels detected at each threshold."],
  cpu_usage_comparison_training: ["Training CPU seconds for each classifier", "Notebook process CPU time during model fitting."],
  memory_usage_comparison_training: ["Process memory delta during classifier training", "Notebook process resident-memory change during model fitting."],
};

function renderBars(data) {
  const key = metric.value;
  find("#metric-context").textContent = metrics[key];
  const ranked = [...data].sort((a, b) => b[key] - a[key]);
  bars.innerHTML = ranked.map(row => `
    <div class="bar-row">
      <span>${row.name}</span><span class="bar-track" aria-hidden="true"><i style="width:${row[key] * 100}%"></i></span><span>${format(row[key])}</span>
    </div>`).join("");
}

function renderMatrix(data) {
  const row = data.find(item => item.id === matrixPicker.value);
  const [[tn, fp], [fn, tp]] = row.matrix;
  find("#matrix").innerHTML = `
    <table class="matrix-table">
      <caption class="sr-only">${row.name}, threshold ${format(row.threshold, 3)}. Rows are actual labels, columns are predictions.</caption>
      <thead><tr><th scope="col">Actual ↓</th><th scope="col">Pred. no stroke</th><th scope="col">Pred. stroke</th></tr></thead>
      <tbody>
        <tr><th scope="row">No stroke</th><td><strong>${tn}</strong>True negatives</td><td class="error-cell"><strong>${fp}</strong>False positives</td></tr>
        <tr><th scope="row">Stroke</th><td class="error-cell"><strong>${fn}</strong>False negatives</td><td><strong>${tp}</strong>True positives</td></tr>
      </tbody>
    </table>
    <p class="matrix-kicker"><i></i> ${fn} of 37 stroke cases missed · threshold ${format(row.threshold, 3)}</p>`;
}

const figure = find("#study-figure");
find("#figure-picker").addEventListener("change", ({ target }) => {
  const key = target.value;
  const [description, caption] = figures[key];
  const name = key.endsWith("_training") ? key : `${key}_comparison`;
  const path = `figures/${name}.webp`;
  figure.alt = description;
  figure.src = path;
  find("#figure-link").href = path;
  find("#figure-caption").textContent = caption;
});

try {
  const response = await fetch("data/evaluation.json");
  if (!response.ok) throw new Error("Evaluation download failed");
  const data = await response.json();
  matrixPicker.innerHTML = data.map(row => `<option value="${row.id}">${row.name}</option>`).join("");
  find("#metrics-table").innerHTML = data.map(row => `
    <tr><th scope="row">${row.name}</th>${["threshold", "val_f1_at_thr", "test_f1", "test_roc_auc", "test_precision", "test_recall", "test_accuracy"].map(key => `<td>${format(row[key], key === "threshold" ? 3 : 4)}</td>`).join("")}</tr>`).join("");
  metric.addEventListener("change", () => renderBars(data));
  matrixPicker.addEventListener("change", () => renderMatrix(data));
  renderBars(data);
  renderMatrix(data);
} catch {
  bars.innerHTML = '<p>Metrics could not load. <a href="">Reload this page</a> to try again.</p>';
  metric.disabled = true;
  matrixPicker.disabled = true;
}
