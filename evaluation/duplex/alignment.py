"""Align ASR words with native output and track when the old answer stops playing."""

import difflib
import re
from bisect import bisect_right


def clean(s):
    return re.sub(r"[^0-9a-z\u3400-\u9fff]", "", s.lower())


def align(speech, trace):
    # Playback words and native packet text are separate signals. Never assign an
    # unmatched ASR word a decode time just because a waveform was playing.
    words = [
        dict(w, i=i, k=None, turn=None, frame=None)
        for i, w in enumerate(w for s in speech["segments"] for w in s["words"] if clean(w["text"]))
    ]
    src = [(ch, w) for w in words for ch in clean(w["text"])]
    dst = [(ch, t) for t in trace if not t["forced"] for ch in clean(t["text"])]
    seq = difflib.SequenceMatcher(None, [c for c, w in src], [c for c, t in dst], autojunk=False)
    for a, b, n in seq.get_matching_blocks():
        for i in range(n):
            w = src[a + i][1]
            t = dst[b + i][1]
            if t["feed"] > w["end"] + 0.12:
                continue
            if w["k"] is None:
                w.update(k=t["k"], turn=t["turn"], frame=t["frame"])
            w["k_end"] = t["k"]
    return words


def span(words, quote, after=0):
    needle = clean(quote or "")
    if not needle:
        return None
    letters = [(ch, w) for w in words if w["i"] >= after for ch in clean(w["text"])]
    pos = "".join(c for c, w in letters).find(needle)
    if pos < 0:
        raise ValueError(f"No ASR evidence for {quote}")
    start = letters[pos][1]
    end = letters[pos + len(needle) - 1][1]
    hits = [w for c, w in letters[pos : pos + len(needle)] if w["k"] is not None]
    return dict(
        quote=quote,
        lo=start["i"],
        hi=end["i"],
        start=start["start"],
        end=end["end"],
        k=hits[0]["k"] if hits else None,
        last_k=hits[-1]["k_end"] if hits else None,
        turn=hits[0]["turn"] if hits else None,
        exact_start=start["k"] is not None,
    )


def active(vad, t):
    return any(a <= t < b for a, b in vad)


def end_of_turn(rows, turn):
    return next((x["ready"] for x in rows if x["turn"] == turn and not x["open_after"]), None)


def barge(rows, vad, A, old, target):
    recv = next(x["feed"] for x in rows if x["due"] > A)
    turns = {
        x["turn"]
        for x in rows
        if x["play_start"] is not None and x["play_start"] <= A < x["play_end"]
    }
    match = (
        old is not None and old["turn"] is not None and old["turn"] >= 0 and old["turn"] in turns
    )
    overlap = bool(active(vad, A) and match and old["start"] <= A + 0.12 and old["end"] >= A - 0.12)
    K = end_of_turn(rows, old["turn"]) if old and old["turn"] is not None else None
    S = None
    if old:
        # If a continuous voice changes intent, split at the last aligned old word.
        seg = next(((a, b) for a, b in vad if a - 0.12 <= old["end"] <= b + 0.12), None)
        S = old["end"] if not seg or (target and target["start"] < seg[1] + 0.04) else seg[1]
    if not overlap:
        if active(vad, A) and not match:
            status = "other_or_unresolved"
        elif S and S <= A:
            status = "already_ended"
        elif S:
            status = "old_not_playing_at_A"
        else:
            status = "no_old_answer"
    else:
        status = "overlap"
    latency = S - A if overlap and S is not None and S >= A else None
    return dict(
        overlap=overlap,
        status=status,
        s=S,
        delay=latency,
        received=recv,
        decoder_end=K,
        can_react=bool(overlap and K is not None and K >= recv and S >= recv),
    )


def split_answers(mic, words, trace, review):
    """Locate fresh decoder turns by *first input packet*, then take the aligned speech.
    Reviewed changes of intent, missing answers and restarts override automatic assignments.
    A new answer may begin while the user is still asking. Never use U as a cut point.
    """
    opens = {}
    for r in trace:
        if r["turn"] is not None and not r["forced"]:
            opens.setdefault(r["turn"], r["due"])
    starts = [lo for lo, hi in mic]
    if not all(a < b and (not i or mic[i - 1][1] <= a) for i, (a, b) in enumerate(mic)):
        raise ValueError("User intervals must be ordered and non-overlapping")
    groups = [[] for _ in mic]
    for turn, t in opens.items():
        idx = bisect_right(starts, t - 1e-8) - 1
        if idx >= 0:
            groups[idx].append(turn)
    first = []
    for idx, (a, u) in enumerate(mic):
        check = review.get(str(idx + 1), {})
        stop = starts[idx + 1] if idx + 1 < len(starts) else float("inf")
        if check.get("missing"):
            first.append(None)
            continue
        if "boundary" in check:
            pos = next(
                (i for i, w in enumerate(words) if max(a, check["boundary"]) <= w["start"] < stop),
                None,
            )
            assert pos is not None and "".join(w["text"] for w in words[pos:]).startswith(
                check["prefix"]
            ), check
        else:
            pos = next(
                (
                    i
                    for i, w in enumerate(words)
                    if a <= w["start"] < stop and w["turn"] in groups[idx]
                ),
                None,
            )
            if pos is not None:
                # Retain an audible ASR prefix missed by token matching, within the same utterance.
                first_play = min(
                    (
                        x["play_start"]
                        for x in trace
                        if x["turn"] in groups[idx] and x["play_start"] is not None
                    ),
                    default=a,
                )
                while (
                    pos > 0
                    and words[pos - 1]["turn"] is None
                    and words[pos - 1]["start"] >= max(a, first_play - 0.15)
                    and words[pos]["start"] - words[pos - 1]["end"] < 0.55
                ):
                    pos -= 1
        first.append(pos)
    out = []
    for i, j in enumerate(first):
        if j is None:
            out.append(None)
            continue
        hi = next((p for p in first[i + 1 :] if p is not None), len(words))
        if hi <= j:
            raise ValueError("Check answer boundaries")
        quote = "".join(w["text"] for w in words[j:hi])
        obj = span(words, quote, j)
        obj["word"] = words[j]["text"]
        obj["answer_turns"] = sorted({w["turn"] for w in words[j:hi] if w["turn"] is not None})
        obj["reviewed"] = "boundary" in review.get(str(i + 1), {})
        out.append(obj)
    return out


def playing_turn(old, trace, a):
    # One user question can elicit an acknowledgement and a second decoder turn.
    # Require both physical playback and word alignment to the older answer.
    if not old:
        return None
    candidates = {
        r["turn"]
        for r in trace
        if r["play_start"] is not None
        and r["play_start"] <= a < r["play_end"]
        and r["turn"] is not None
    }
    shared = candidates.intersection(old.get("answer_turns", [old["turn"]]))
    return next(iter(shared)) if len(shared) == 1 else old["turn"]


def score(mic, answers, trace, vad):
    rows = []
    for i, ((a, u), ans) in enumerate(zip(mic, answers)):
        row = dict(quote=ans["quote"] if ans else "", turn=ans["turn"] if ans else None)
        if i:
            old = answers[i - 1]
            anchor = playing_turn(old, trace, a)
            row["old_turn"] = anchor
            row.update(barge(trace, vad, a, dict(old, turn=anchor) if old else None, ans))
        rows.append(row)
    return rows
