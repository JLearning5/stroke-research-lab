export const groups = {
  age_group: ["age", [2, 17, 30, 60, 80], ["baby", "child", "young_adult", "middle_aged", "older", "very_old"]],
  bmi_group: ["bmi", [18.5, 25, 30], ["underweight", "normal", "overweight", "obese"]],
  glucose_group: ["avg_glucose_level", [100, 125], ["normal", "prediabetes", "diabetes"]],
};

export function derive(profile) {
  return Object.fromEntries(Object.entries(groups).map(([key, [source, edges, labels]]) => {
    const bin = edges.findIndex(edge => profile[source] <= edge);
    return [key, labels[bin === -1 ? edges.length : bin]];
  }));
}

export function transform(profile, config) {
  const row = { ...profile, ...derive(profile) };
  const numeric = config.numeric.map(([name, mean, scale]) => (row[name] - mean) / scale);
  const categorical = config.categorical.flatMap(([name, choices]) =>
    choices.map(choice => Number(row[name] === choice)));
  return Float32Array.from([...numeric, ...categorical]);
}

export function predict(model, features) {
  let sum = 0;
  for (const tree of model.trees) {
    let node = tree[0];
    while (Array.isArray(node)) {
      const [feature, threshold, left, right] = node;
      node = tree[features[feature] <= threshold ? left : right];
    }
    sum += node;
  }
  return model.kind === "forest" ? sum / model.trees.length : 1 / (1 + Math.exp(-sum));
}
