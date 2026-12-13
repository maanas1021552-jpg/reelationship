"""Evaluate film-taste signals on explicit discovery responses."""

import argparse
import csv
import math
import random
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from itertools import groupby
from pathlib import Path
from typing import Optional


@dataclass(frozen=True)
class Exposure:
    pair: str
    displayed_at: datetime
    responded_at: datetime
    film: float
    ranked_film: float
    genre: Optional[float]
    liked: int

    @property
    def features(self):
        return (self.film, self.ranked_film, self.genre or 0.0, float(self.genre is not None))

    def overlap(self):
        return self.film if self.genre is None else (self.film + self.genre) / 2

    def weighted(self):
        return self.ranked_film if self.genre is None else (55 * self.ranked_film + 25 * self.genre) / 80


def sigmoid(value):
    return 1 / (1 + math.exp(-max(-40, min(40, value))))


def timestamp(value):
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("Timestamps must include a time zone")
    return parsed


def similarity(value):
    score = float(value)
    if not 0 <= score <= 1:
        raise ValueError("Similarity must be between zero and one")
    return score


def read_csv(path):
    with path.open(newline="", encoding="utf-8-sig") as source:
        for index, row in enumerate(csv.DictReader(source), start=2):
            try:
                exposure = Exposure(
                    row["pair_key"], timestamp(row["displayed_at"]), timestamp(row["responded_at"]),
                    similarity(row["film_overlap"]), similarity(row["ranked_film_overlap"]),
                    similarity(row["genre_overlap"]) if row["genre_overlap"] else None, int(row["liked"]),
                )
                if not exposure.pair or exposure.liked not in (0, 1) or exposure.responded_at < exposure.displayed_at:
                    raise ValueError("Invalid pair key, response label, or event order")
                yield exposure
            except (KeyError, ValueError) as error:
                raise ValueError(f"CSV row {index}: {error}") from error


def synthetic_exposures():
    rng = random.Random(20261213)
    start = datetime(2026, 1, 1, tzinfo=timezone.utc)
    for index in range(1200):
        film = rng.choice((0.0, 1 / 7, 1 / 3, 0.6, 1.0))
        ranked_film = min(1, film * rng.uniform(0.45, 1.45))
        genre = rng.choice((None, 0.0, 0.2, 0.4, 0.6, 0.8, 1.0))
        probability = sigmoid(-2.7 + 0.7 * film + ranked_film + 4 * (genre or 0))
        displayed = start + timedelta(hours=3 * index)
        # Include reciprocal pairs and delayed responses to exercise the holdout exclusions.
        pair = str(index - 400 if index >= 400 and index % 7 == 0 else index)
        yield Exposure(
            pair, displayed, displayed + timedelta(hours=rng.randint(1, 48)),
            film, ranked_film, genre, int(rng.random() < probability),
        )


def chronological_split(rows):
    ordered = sorted(rows, key=lambda row: row.displayed_at)
    if not ordered:
        raise ValueError("No labeled exposures were available")
    cutoff = ordered[int(len(ordered) * 0.7)].displayed_at
    earlier = [row for row in ordered if row.displayed_at < cutoff]
    later = [row for row in ordered if row.displayed_at >= cutoff]
    earlier_pairs = {row.pair for row in earlier}
    train = [row for row in earlier if row.responded_at < cutoff]
    holdout = [row for row in later if row.pair not in earlier_pairs]
    if any({row.liked for row in partition} != {0, 1} for partition in (train, holdout)):
        raise ValueError("The date-based training and holdout sets each need both likes and passes")
    return cutoff, train, holdout, len(earlier) - len(train), len(later) - len(holdout)


def fit_logistic(rows):
    intercept = 0.0
    weights = [0.0] * 4
    samples = [(row.features, row.liked) for row in rows]
    for _ in range(700):
        intercept_gradient = 0.0
        gradients = [0.0] * 4
        for features, liked in samples:
            error = sigmoid(intercept + sum(weight * value for weight, value in zip(weights, features))) - liked
            intercept_gradient += error
            for index, value in enumerate(features):
                gradients[index] += error * value
        intercept -= 0.8 * intercept_gradient / len(samples)
        for index, gradient in enumerate(gradients):
            weights[index] -= 0.8 * (gradient / len(samples) + 0.008 * weights[index])
    return intercept, weights


def classification_metrics(labels, scores):
    positives = sum(labels)
    negatives = len(labels) - positives
    true_positive = false_positive = auc = average_precision = 0.0
    by_score = sorted(zip(scores, labels), reverse=True)

    for _, group in groupby(by_score, key=lambda point: point[0]):
        tied = [label for _, label in group]
        previous_tp = true_positive
        true_positive += sum(tied)
        false_positive += len(tied) - sum(tied)
        auc += (len(tied) - sum(tied)) / negatives * (previous_tp + true_positive) / (2 * positives)
        average_precision += (true_positive - previous_tp) / positives * true_positive / (true_positive + false_positive)

    return auc, average_precision


def build_report(rows, source):
    cutoff, train, holdout, late_labels, known_pairs = chronological_split(rows)
    intercept, weights = fit_logistic(train)
    predicted = [sigmoid(intercept + sum(weight * value for weight, value in zip(weights, row.features))) for row in holdout]
    labels = [row.liked for row in holdout]
    models = [
        ("Equal movie and genre overlap", [row.overlap() for row in holdout]),
        ("Weighted ranked films and genres", [row.weighted() for row in holdout]),
        ("Logistic regression", predicted),
    ]
    lines = [
        "# Discovery recommendation evaluation", "",
        f"**Source** · {source}", "",
        f"The holdout begins at {cutoff.isoformat()}. Training has {len(train)} responses and the holdout has {len(holdout)}.",
        f"Excluded {late_labels} training rows with responses at or after the cutoff and {known_pairs} holdout rows from earlier pairs.",
        f"Holdout like rate among explicit responses was {sum(labels) / len(labels):.1%}.", "",
        "| Model | ROC AUC | Average precision |", "| --- | ---: | ---: |",
    ]
    for name, scores in models:
        auc, precision = classification_metrics(labels, scores)
        lines.append(f"| {name} | {auc:.3f} | {precision:.3f} |")
    lines.extend(["", "## Learned coefficients", "", "| Feature | Weight |", "| --- | ---: |"])
    for name, value in zip(("Intercept", "Film overlap", "Ranked film overlap", "Genre overlap", "Genre overlap available"), (intercept, *weights)):
        lines.append(f"| {name} | {value:+.3f} |")
    lines.extend(["", "These metrics describe likes versus passes among observed responses. Exposure selection and unobserved responses limit what the holdout can tell us about a different live ranking policy."])
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", type=Path, help="Version-1 SQL evaluation export. Omit for generated synthetic data.")
    arguments = parser.parse_args()
    try:
        if arguments.csv:
            report = build_report(list(read_csv(arguments.csv)), "CSV export. Data provenance depends on the supplied file.")
        else:
            report = build_report(list(synthetic_exposures()), "Synthetic demonstration. All responses are simulated.")
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(report)


if __name__ == "__main__":
    main()
