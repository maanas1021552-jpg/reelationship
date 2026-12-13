import unittest
from datetime import datetime, timedelta, timezone

from evaluate import Exposure, chronological_split, classification_metrics


class EvaluationTests(unittest.TestCase):
    def test_auc_and_average_precision_handle_ties(self):
        self.assertEqual(classification_metrics([1, 0], [0.5, 0.5]), (0.5, 0.5))
        self.assertEqual(classification_metrics([1, 0], [1, 0]), (1, 1))

    def test_split_purges_future_labels_and_reciprocal_pairs(self):
        start = datetime(2026, 1, 1, tzinfo=timezone.utc)

        def row(pair, day, liked, delay=0):
            displayed = start + timedelta(days=day)
            return Exposure(pair, displayed, displayed + timedelta(days=delay), 0.3, 0.2, None, liked)

        rows = [row(str(day), day, day % 2) for day in (0, 1, 2, 3, 4, 7, 8)]
        rows += [row("late", 5, 1, 3), row("reciprocal", 6, 0), row("reciprocal", 9, 1)]
        cutoff, train, holdout, late, repeated = chronological_split(rows)

        self.assertEqual(cutoff, start + timedelta(days=7))
        self.assertTrue(all(exposure.responded_at < cutoff for exposure in train))
        self.assertEqual({exposure.pair for exposure in holdout}, {"7", "8"})
        self.assertEqual((late, repeated), (1, 1))

    def test_absent_genres_do_not_penalize_the_baselines(self):
        now = datetime.now(timezone.utc)
        row = Exposure("1", now, now, 0.5, 0.6, None, 0)
        self.assertEqual(row.overlap(), 0.5)
        self.assertEqual(row.weighted(), 0.6)
        self.assertEqual(row.features[-2:], (0.0, 0.0))


if __name__ == "__main__":
    unittest.main()
