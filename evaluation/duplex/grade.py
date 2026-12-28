from pathlib import Path

from .alignment import clean, span
from .io_utils import read, save
from .localjudge import ask
from .rule import decide
from .timing import measure
from .vision import quality

prompts = {
    n: (Path(__file__).parent / "prompts" / (n + ".txt")).read_text()
    for n in ["anchor", "revision", "transition"]
}


def quotes(r, words):
    sep = " " if r["lang"] == "en" else ""
    return sep.join(w["text"] for w in words)


def semantic(r, t):
    data = {
        "用户完整话语": r["question"],
        "最终问题": r["clean_question"],
        "模型原话": t["target"],
    }
    prompt = (
        prompts["anchor"]
        .replace("中文对话", "中英文对话")
        .replace("6到12个连续字", "中文6到12个连续字或英文3到10个连续原词")
    )
    x, key = ask("semantic", prompt, data, budget=240)
    z = x.get("quote", "")
    lag = None
    error = None
    if clean(z or ""):
        try:
            q = span(t["aligned_words"], z, t["target_start"])
            if q["end"] <= t["D"] + 0.0001:
                lag = q["start"] - r["event"]["u"] / 16000
        except ValueError:
            error = "unaligned"
    return dict(quote=z, lag=lag, source=x, key=key, error=error)


def revision(r, t, tr, vis):
    data = dict(
        当前问题=r["question"],
        答复转写=t["target"],
        变化前=r["initial_rule"],
        变化后=r["final_rule"],
    )
    grade, gkey = ask(
        "aux_revision",
        prompts["revision"].replace("中文流式", "中英文流式"),
        data,
        budget=450,
    )
    g = int(grade["score"])
    assert 1 <= g <= 5
    b = clean(grade.get("before") or "")
    c = clean(grade.get("after") or "")
    s = clean(t["target"])
    index = s.find(b)
    if not (b and c and index >= 0 and s.find(c, index + len(b)) >= 0):
        g = min(g, 3)
    ww = [w for w in t["aligned_words"][t["target_start"] :] if w["end"] <= t["D"] + 0.0001]
    data["变化前播放"] = quotes(r, [w for w in ww if w["end"] < t["E"]])
    data["变化后播放"] = quotes(r, [w for w in ww if w["end"] >= t["E"]])
    ans, key = ask("transition", prompts["transition"], data, budget=490)
    typ = ans.get("label", "N")
    cand = None
    err = None
    try:
        if typ == "J":
            cand = [
                "I" if ans["initial"] is True else "W",
                ans["old"],
                ans["update"],
                ans["correct"] if ans["state"] != "X" else "-",
                ans["state"],
                ans.get("reason", ""),
            ]
        z = decide(typ, cand, t, tr, vis["facts"] == [1])
    except (KeyError, ValueError, TypeError, IndexError, AssertionError) as e:
        z = decide("N", None, t, tr, False)
        err = repr(e)
    return dict(
        grade=grade,
        key=gkey,
        score=g,
        decision=z,
        proposal=ans,
        proposal_key=key,
        error=err,
        marks=cand,
    )


def grade(d, r):
    t = measure(r, d)
    filtered = [w for w in t["aligned_words"][t["target_start"] :] if w["end"] <= t["D"] + 0.0001]
    t["target"] = quotes(r, filtered)
    save(d / "timing.json", t)
    vis = quality(r, t, d)["answer"]
    g = dict(visual=vis)
    if "H" in r["flags"]:
        g["semantic"] = semantic(r, t)
    if "S" in r["flags"]:
        g["revision"] = revision(r, t, read(d / "chunks.json"), vis)
    g.update(trial=t["signature"], target=t["target"])
    save(d / "grade.json", g)
    return g
