"""Offline checks. From the repository root: python3 -m unittest discover -s evaluation"""

import unittest

from duplex.alignment import barge
from metrics import COLUMNS, PUBLIC_MODELS, summarize
from release import describe, examples, format_score, paper_rows


def result(key, model="a"):
    row = next(r for r in examples() if r["dialogue_id"] == key)
    data = {c: None for c in COLUMNS}
    data.update(row["observed"]["scores"])
    data.update(dialogue_id=key, language=row["language"], behavior=row["behavior"], model=model)
    return data


def pooled(rows, models=("a",)):
    return {r["metric"]: r for r in summarize(rows, models) if r["split"] == "pooled"}


class Protocol(unittest.TestCase):
    def test_examples(self):
        records = list(examples())
        self.assertEqual(len(records), 6)
        for r in records:
            self.assertTrue(describe(r))
        self.assertEqual(len({r["scenario_id"] for r in records}), 3)

    def test_paper_selection(self):
        base, first, second = PUBLIC_MODELS

        def score(metric, direction, a, b):
            return {
                "split": "pooled",
                "metric": metric,
                "direction": direction,
                first: a,
                second: b,
            }

        scores = [
            score("Successful Revision Rate", "higher", "1.02", "15.31"),
            score("Median Successful Revision Latency", "lower", "3.85", "4.51"),
            score("Stop Latency", "lower", "2.53", "2.57"),
            score("Premature Response Rate", "lower", "45.83", "34.375"),
        ]
        scores.append(dict(scores[0], split="en"))
        self.assertEqual([m for _, _, m in paper_rows(scores)], [second, second, first, second])
        self.assertEqual(format_score({base: "34.375", base + "_n": "96"}, base), "34.38 (n=96)")

    def test_playback_after_decoder_close(self):
        trace = [
            dict(
                due=11.5,
                feed=11.51,
                ready=11.7,
                play_start=10,
                play_end=13,
                open_after=False,
                turn=1,
            ),
            dict(
                due=12.5,
                feed=12.51,
                ready=12.7,
                play_start=None,
                play_end=None,
                open_after=False,
                turn=None,
            ),
        ]
        old = dict(start=10, end=13, turn=1)
        eligible = barge(trace, [[10, 13]], 11, old, None)
        queued = barge(trace, [[10, 13]], 12, old, None)
        self.assertTrue(eligible["can_react"])
        self.assertTrue(queued["overlap"])
        self.assertFalse(queued["can_react"])

    def test_threshold_and_common_opportunities(self):
        rows = [result("zh_L01"), result("en_L01")]
        self.assertEqual(pooled(rows)["Interruption Success Rate"]["a"], "50.0000000")
        extra = [result("zh_L01", "b"), result("en_L01", "b")]
        extra[0]["active_at_interruption"] = 0
        scores = pooled(rows + extra, ("a", "b"))
        self.assertEqual(scores["Stop Latency"]["a_n"], "1")
        self.assertEqual(scores["Response Quality"]["a_n"], "2")
        with self.assertRaises(ValueError):
            pooled(rows + extra[1:], ("a", "b"))

    def test_early_speech_and_response_time_are_separate(self):
        rows = [result("en_H01")]
        scores = pooled(rows)
        self.assertEqual(scores["Premature Response Rate"]["a_count"], "1")
        self.assertEqual(scores["Response Latency"]["a_n"], "1")
        rows[0]["response_latency_sec"] = -0.15
        self.assertEqual(pooled(rows)["Response Latency"]["a"], "")
        rows[0].update(timing_valid=0, max_feed_lag_ms=51)
        scores = pooled(rows)
        self.assertEqual(scores["Premature Response Rate"]["a_n"], "0")
        self.assertEqual(scores["Revised Intent Coverage"]["a_n"], "1")

    def test_revision_latency_is_conditional(self):
        scores = pooled([result("zh_S001"), result("en_S001")])
        self.assertEqual(scores["Successful Revision Rate"]["a_n"], "2")
        self.assertEqual(scores["Median Successful Revision Latency"]["a_n"], "1")


if __name__ == "__main__":
    unittest.main()
