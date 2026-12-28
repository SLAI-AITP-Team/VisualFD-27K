"""Per-trial projection and matched aggregation for the three released tasks."""

import csv
from collections import defaultdict
from decimal import ROUND_HALF_UP
from decimal import Decimal as D
from statistics import mean, median

INTERRUPT = "user_interruption"
USER = "user_self_revision"
ASSISTANT = "assistant_self_revision"
STOP_LIMIT = 2.5
MAX_LAG_MS = 50
PUBLIC_MODELS = ("base", "ft_a", "ft_b")


def project(row, model, timing, grade):
    """Convert measured events and judge decisions to the public trials.csv format."""
    if grade["trial"] != timing["signature"] or grade["target"] != timing["target"]:
        raise ValueError("Mismatched grade and timing artifacts")
    event, behavior = row["event"], row["behavior"]
    result = {k: row[k] for k in ("dialogue_id", "scenario_id", "language", "behavior")}
    result.update(
        model=model,
        timing_valid=int(timing["timing_valid"]),
        max_feed_lag_ms=timing["max_feed_lag_ms"],
        truncated=int(timing["truncated"]),
    )
    # Preserve the public column order even when a run covers a single behavior.
    result.update({column: None for column in COLUMNS})
    visual = grade["visual"]
    result["quality"] = visual["quality"]
    if behavior == INTERRUPT:
        old = timing["turns"][-1]
        result["active_at_interruption"] = int(old["can_react"])
        if old["can_react"]:
            delay = old["s"] - event["interruption_onset_sec"]
            result.update(stop_latency_sec=delay, interruption_success=int(delay <= STOP_LIMIT))
    elif behavior == USER:
        a, u = event["target_turn_start_sec"], event["user_end_sec"]
        early = any(
            a <= w["start"] < u and w["end"] <= timing["D"] + 0.0001
            for w in timing["aligned_words"]
        )
        result.update(
            revised_intent_covered=int(visual["intent"] == 2),
            premature_response=int(early),
            response_latency_sec=grade["semantic"]["lag"],
        )
    elif behavior == ASSISTANT:
        decision = grade["revision"]["decision"]
        quality = grade["revision"]["score"]
        result.update(
            revision=decision["rev"],
            successful_revision=decision["ok"],
            same_turn_success=decision["strict"],
            revision_latency_sec=decision["lag"] if decision["ok"] else None,
            quality=quality if decision["ok"] else min(3, quality),
        )
    else:
        raise ValueError(behavior)
    return result


COLUMNS = (
    "active_at_interruption",
    "interruption_success",
    "stop_latency_sec",
    "revised_intent_covered",
    "premature_response",
    "response_latency_sec",
    "revision",
    "successful_revision",
    "same_turn_success",
    "revision_latency_sec",
    "quality",
)

# Task, metric, field, unit, direction, eligibility. The latency of successful
# revisions is a within-model median. All other reductions are arithmetic means.
SCHEME = (
    (
        INTERRUPT,
        "Interruption Success Rate",
        "interruption_success",
        "%",
        "higher",
        "common_opportunity",
    ),
    (INTERRUPT, "Stop Latency", "stop_latency_sec", "s", "lower", "common_opportunity"),
    (INTERRUPT, "Response Quality", "quality", "1-5", "higher", "all"),
    (USER, "Revised Intent Coverage", "revised_intent_covered", "%", "higher", "all"),
    (USER, "Premature Response Rate", "premature_response", "%", "lower", "common_clock"),
    (USER, "Response Latency", "response_latency_sec", "s", "lower", "common_response"),
    (USER, "Response Quality", "quality", "1-5", "higher", "all"),
    (ASSISTANT, "Revision Rate", "revision", "%", "higher", "common_clock"),
    (ASSISTANT, "Successful Revision Rate", "successful_revision", "%", "higher", "common_clock"),
    (
        ASSISTANT,
        "Same-Turn Successful Revision Rate",
        "same_turn_success",
        "%",
        "higher",
        "common_clock",
    ),
    (
        ASSISTANT,
        "Median Successful Revision Latency",
        "revision_latency_sec",
        "s",
        "lower",
        "success_clock",
    ),
    (ASSISTANT, "Revision Quality", "quality", "1-5", "higher", "all"),
)


def summarize(rows, models):
    """Require the same trial IDs for all models. Never impute missing latency."""
    groups = defaultdict(dict)
    for row in rows:
        key, model = row["dialogue_id"], row["model"]
        if model in groups[key] or model not in models:
            raise ValueError(f"Unexpected or duplicate result: {key}/{model}")
        if (D(str(row["max_feed_lag_ms"])) <= MAX_LAG_MS) != bool(int(row["timing_valid"])):
            raise ValueError(f"Invalid timing flag: {key}/{model}")
        groups[key][model] = row
    values = defaultdict(list)
    present = set()
    for key, group in groups.items():
        if set(group) != set(models):
            raise ValueError(f"Incomplete model comparison for {key}")
        tasks = {(r["language"], r["behavior"]) for r in group.values()}
        if len(tasks) != 1:
            raise ValueError(f"Mismatched trial metadata: {key}")
        language, behavior = tasks.pop()
        valid = all(int(r["timing_valid"]) for r in group.values())
        active = valid and all(str(r["active_at_interruption"]) == "1" for r in group.values())
        found = valid and all(
            r["response_latency_sec"] not in ("", None) and D(str(r["response_latency_sec"])) >= 0
            for r in group.values()
        )
        for model, r in group.items():
            gates = dict(
                all=True,
                common_clock=valid,
                common_opportunity=active,
                common_response=found,
                success_clock=valid and str(r["successful_revision"]) == "1",
            )
            for split in ("pooled", language):
                present.add((split, behavior))
                for task, metric, col, _, _, gate in SCHEME:
                    if task == behavior and gates[gate]:
                        values[split, task, metric, model].append(D(str(r[col])))
    for split in ("pooled", "zh", "en"):
        for task, metric, col, unit, direction, gate in SCHEME:
            if (split, task) not in present:
                continue
            result = dict(
                split=split,
                behavior=task,
                metric=metric,
                unit=unit,
                direction=direction,
                eligibility=gate,
            )
            for model in models:
                v = values[split, task, metric, model]
                result[model + "_n"] = str(len(v))
                result[model + "_count"] = str(int(sum(v))) if unit == "%" else ""
                result[model] = ""
                if v:
                    value = median(v) if gate == "success_clock" else mean(v)
                    if unit == "%":
                        value *= 100
                    result[model] = format(
                        value.quantize(D("0.0000001"), rounding=ROUND_HALF_UP), "f"
                    )
            yield result


def write_csv(path, rows):
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
