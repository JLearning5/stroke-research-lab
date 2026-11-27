# StrokeLab

StrokeLab is the companion web app for Ajayi Titus Adetolani’s final-year Computer Science project, *Performance Analysis of Machine Learning Algorithms for Early Stroke Prediction*, Federal University Oye-Ekiti.

The overview, model lab, results, dataset and methodology are separate pages. The lab runs the supplied Random Forest and LightGBM models against complete synthetic profiles. It computes scores in a web worker and shows the model’s saved threshold. The study evaluated six classifiers. The original notebook ranked them by test F1, so the app describes that comparison as retrospective and shows the validation order separately.

## Run locally

From this directory:

```sh
python -m http.server 4321 --bind 127.0.0.1 --directory site
```

Open [the local app](http://127.0.0.1:4321/). The site serves plain HTML, CSS, JavaScript modules and static assets. Python in the command above only serves files. Production needs a static file host and no paid runtime, database, API key or analytics service.

## Verification

The exporter reads the supplied project's model and preprocessing artifacts from the parent directory. It exports numeric scaling and categorical encoding parameters, the Random Forest’s Treelite trees, and LightGBM’s fitted trees. Each supported browser model and the preprocessing path are checked against a reference runtime for 160 generated profiles. The exporter also converts existing aggregate study figures to WebP. Run it only with trusted project artifacts because joblib loading uses Python pickle.

```sh
python tools/export_models.py
```

Export dependencies are Python 3.12, NumPy 1.26, pandas 2.2, scikit-learn 1.6, joblib 1.4, Treelite 4.8, LightGBM 4.6, Pillow and Node.js. The shipped site already contains its static assets.

For browser QA, install Playwright and its Chromium browser into a development environment, set `STROKELAB_QA_MODULES` to a directory containing that installation if needed, and run:

```sh
node tools/verify.mjs http://127.0.0.1:4321/ qa
```

## Hosting and scope

The `site/` directory is the complete publishing bundle. It can be served from a GitHub Pages branch at the repository root using the included `.nojekyll`. All app URLs are relative and work under a repository subpath. The app sends no form values and stores no profile history.

The public bundle contains aggregate evaluation files, model parameters and synthetic examples. It omits raw rows, the original notebook, the source report and fitted objects that retain training examples. Profiles with missing numeric inputs are outside the browser demo’s scope. Scores are research outputs without validated clinical interpretation.

Dataset attribution goes to [fedesoriano’s Stroke Prediction Dataset](https://www.kaggle.com/datasets/fedesoriano/stroke-prediction-dataset). See [DESIGN.md](DESIGN.md) for the design decisions, reference visits and asset licenses.
