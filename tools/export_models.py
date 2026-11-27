import csv
import json
import subprocess
from pathlib import Path

import joblib
import lightgbm
import numpy as np
import pandas as pd
import treelite
from joblib.numpy_pickle import NumpyUnpickler
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT.parent
DATA = ROOT / "site" / "data"


class ForestState:
    pass


class ForestUnpickler(NumpyUnpickler):
    def find_class(self, module, name):
        if (module, name) == ("cuml.ensemble.randomforestclassifier", "RandomForestClassifier"):
            return ForestState
        return super().find_class(module, name)


def write_json(path, value):
    path.write_text(json.dumps(value, separators=(",", ":"), allow_nan=False), encoding="utf-8")


def load_forest(path):
    with path.open("rb") as source:
        unpickler = ForestUnpickler(str(path), source, mmap_mode=None)
        artifact = unpickler.load()
    assert list(artifact.classes_) == [0, 1]
    return treelite.Model.deserialize_bytes(bytes(artifact._treelite_model_bytes))


def extract_forest(model):
    dump = json.loads(model.dump_as_json())
    assert dump["average_tree_output"] and dump["postprocessor"] == "identity_multiclass"
    assert dump["base_scores"] == [0.0, 0.0]
    forest = []
    for tree in dump["trees"]:
        nodes = tree["nodes"]
        assert all(node["node_id"] == i for i, node in enumerate(nodes))
        prediction_nodes = []
        for node in nodes:
            if "leaf_value" in node:
                assert len(node["leaf_value"]) == 2
                prediction_nodes.append(node["leaf_value"][1])
                continue
            assert node["comparison_op"] == "<="
            prediction_nodes.append([node["split_feature_id"], node["threshold"], node["left_child"], node["right_child"]])
        forest.append(prediction_nodes)
    return {"kind": "forest", "trees": forest}


def extract_booster(model):
    dump = model.booster_.dump_model()
    assert list(model.classes_) == [0, 1] and dump["objective"] == "binary sigmoid:1"
    assert dump["num_tree_per_iteration"] == 1 and not dump["average_output"]

    def visit(node, nodes):
        index = len(nodes)
        if "leaf_value" in node:
            nodes.append(node["leaf_value"])
            return index
        assert node["decision_type"] == "<=" and node["missing_type"] in ("None", "NaN")
        nodes.append(None)
        left = visit(node["left_child"], nodes)
        right = visit(node["right_child"], nodes)
        nodes[index] = [node["split_feature"], node["threshold"], left, right]
        return index

    trees = []
    for tree in dump["tree_info"]:
        nodes = []
        visit(tree["tree_structure"], nodes)
        trees.append(nodes)
    return {"kind": "boosted", "trees": trees}


def prep_config(transformer):
    numeric = transformer.named_transformers_["num"]
    cat = transformer.named_transformers_["cat"].named_steps["ohe"]
    scale = numeric.named_steps["scaler"]
    columns = list(transformer.feature_names_in_)
    cat_columns = transformer.transformers_[1][2]
    return {
        "columns": columns,
        "numeric": [[name, mean, std] for name, mean, std in zip(transformer.transformers_[0][2], scale.mean_, scale.scale_)],
        "categorical": [[name, values.tolist()] for name, values in zip(cat_columns, cat.categories_)],
    }


def fixture_profiles(prep, count):
    rng = np.random.default_rng(92831)
    profiles = []
    boundary_values = [(2, 18.5, 100), (17, 25, 125), (30, 30, 100), (60, 25, 125), (80, 30, 125)]
    for index in range(count):
        age = round(float(rng.uniform(0.08, 100)), 3)
        bmi = round(float(rng.uniform(10, 75)), 3)
        glucose = round(float(rng.uniform(50, 300)), 3)
        if index < len(boundary_values):
            age, bmi, glucose = boundary_values[index]
        profile = {"age": age, "bmi": bmi, "avg_glucose_level": glucose}
        for name, values in prep["categorical"]:
            if name in prep["columns"] and not name.endswith("_group"):
                profile[name] = values[int(rng.integers(len(values)))]
        profiles.append(profile)
    return profiles


def reference_matrix(profiles, prep, transformer):
    frame = pd.DataFrame(profiles)
    splits = [
        ("age", "age_group", [2, 17, 30, 60, 80], ["baby", "child", "young_adult", "middle_aged", "older", "very_old"]),
        ("bmi", "bmi_group", [18.5, 25, 30], ["underweight", "normal", "overweight", "obese"]),
        ("avg_glucose_level", "glucose_group", [100, 125], ["normal", "prediabetes", "diabetes"]),
    ]
    for source, target, edges, labels in splits:
        frame[target] = pd.cut(frame[source], [-np.inf, *edges, np.inf], labels=labels).astype("object")
    matrix = transformer.transform(frame[prep["columns"]])
    if hasattr(matrix, "toarray"):
        matrix = matrix.toarray()
    return np.asarray(matrix, dtype=np.float32)


def export_evidence():
    report = SOURCE / "reports" / "stroke_model_comparison_results_regularized.csv"
    rows = list(csv.DictReader(report.open(encoding="utf-8")))
    evaluation = []
    for row in rows:
        metrics = {key: float(value) for key, value in row.items() if key != "model"}
        true_positive = round(metrics["test_recall"] * 37)
        true_negative = round(metrics["test_accuracy"] * 767) - true_positive
        matrix = [[true_negative, 730 - true_negative], [37 - true_positive, true_positive]]
        precision = true_positive / (true_positive + matrix[0][1]) if true_positive else 0
        assert np.isclose(precision, metrics["test_precision"])
        evaluation.append({"name": row["model"], "id": row["model"].lower().replace(" ", "-"), "matrix": matrix, **metrics})
    write_json(DATA / "evaluation.json", evaluation)
    (DATA / "study-metrics.csv").write_bytes(report.read_bytes())
    destination = ROOT / "site" / "figures"
    destination.mkdir(exist_ok=True)
    for source in sorted((SOURCE / "visualizations").glob("*comparison*.png")):
        with Image.open(source) as figure:
            figure.thumbnail((1720, 1160), Image.Resampling.LANCZOS)
            figure.convert("RGB").save(destination / f"{source.stem}.webp", quality=88, method=6)


def main():
    DATA.mkdir(exist_ok=True, parents=True)
    transformer = joblib.load(SOURCE / "preprocessing" / "column_transformer.joblib")
    prep = prep_config(transformer)
    forest = load_forest(SOURCE / "models" / "random_forest.joblib")
    booster = joblib.load(SOURCE / "models" / "lightgbm.joblib")
    assert isinstance(booster, lightgbm.LGBMClassifier)
    write_json(DATA / "preprocess.json", prep)
    write_json(DATA / "random-forest.json", extract_forest(forest))
    write_json(DATA / "lightgbm.json", extract_booster(booster))
    profiles = fixture_profiles(prep, 160)
    matrix = reference_matrix(profiles, prep, transformer)
    expected = {
        "random-forest": treelite.gtil.predict(forest, matrix, nthread=2)[:, 0, 1].tolist(),
        "lightgbm": booster.predict_proba(matrix)[:, 1].tolist(),
    }
    fixture = {"profiles": profiles, "matrix": matrix.tolist(), "expected": expected}
    subprocess.run(["node", str(ROOT / "tools" / "check-inference.mjs")], input=json.dumps(fixture), text=True, check=True)
    export_evidence()


if __name__ == "__main__":
    main()
