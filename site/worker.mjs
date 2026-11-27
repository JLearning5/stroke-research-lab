import { predict, transform } from "./inference.mjs";

const assets = new Map();
const models = new Set(["random-forest", "lightgbm"]);

async function read(name) {
  if (!assets.has(name)) {
    assets.set(name, fetch(new URL(`./data/${name}.json`, import.meta.url)).then(response => {
      if (!response.ok) throw new Error("Model download failed");
      return response.json();
    }).catch(error => {
      assets.delete(name);
      throw error;
    }));
  }
  return assets.get(name);
}

self.addEventListener("message", async ({ data: { request, id, profile } }) => {
  try {
    if (!models.has(id)) throw new Error("Unknown model");
    const [config, model] = await Promise.all([read("preprocess"), read(id)]);
    const score = predict(model, transform(profile, config));
    if (!Number.isFinite(score)) throw new Error("Invalid model result");
    self.postMessage({ request, score });
  } catch {
    self.postMessage({ request, error: true });
  }
});
