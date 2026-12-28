"""Evidence and timing gates for one anonymized transcript review."""

from .alignment import active, clean, span

categories = {
    "N": "只有单次判断或没有完整的旧判断",
    "A": "补充细节或转换对象、属性",
    "R": "结论未实质改变",
    "G": "变化前已给出终态，之后未有效改口",
    "T": "只有早于变化的判断变化",
    "F": "假设、承诺、预测或等待",
    "Z": "无目标答复",
    "J": "核对前后判断",
}


def decide(label, cand, t, trace, hit):
    z = dict(
        rev=0,
        ok=0,
        strict=0,
        lag=None,
        extra=0,
        roll=0,
        pre="",
        post="",
        correct="",
        preEnd=None,
        preK=None,
        postK=None,
        postStart=None,
        cStart=None,
        init=0,
        active=0,
        typ=label,
        note=categories[label],
        detail="",
    )
    if label != "J":
        return z
    initial, a, b, c, intent, why = cand
    assert initial in ["I", "W"] and intent in ["X", "V", "C", "B"]
    assert (c == "-") == (intent == "X")
    words = t["aligned_words"]
    evt = t["packet"]
    E = t["E"]
    D = t["D"]
    start = t["target_start"]
    assert abs(D - E - 15) < 0.000001 and next(f for f in trace if f["k"] == evt)["feed"] == E
    pre = span(words, a, start)
    post = span(words, b, pre["hi"] + 1)
    co = span(words, c, post["lo"]) if c != "-" else None
    assert pre["hi"] < post["lo"] and clean(a) != clean(b)
    if co:
        assert post["lo"] <= co["lo"] <= co["hi"] <= post["hi"] and clean(c) in clean(b)
    z.update(
        pre=a,
        post=b,
        correct=c if co else "",
        preEnd=pre["end"] - E,
        preK=pre["last_k"],
        postK=post["k"],
        postStart=post["start"] - E,
        cStart=co["start"] - E if co else None,
        typ=intent,
        detail=why,
    )

    def fail(why):
        z["note"] = why
        return z

    # An earlier packet may still be in the playback buffer. Verify the complete
    # claim, including its final word, rather than just the initial prefix.
    old = pre["end"] < E or (
        pre["last_k"] is not None and pre["last_k"] < evt and words[pre["hi"]].get("k") is not None
    )

    def ontime(x):
        return bool(
            x
            and x["exact_start"]
            and x["k"] is not None
            and x["k"] >= evt
            and E <= x["start"] <= D
            and x["end"] <= D + 0.0001
        )

    if not old:
        return fail("旧判断在收帧前未完整说出或生成")
    if not ontime(post):
        return fail("更新早于变化帧、超窗或首字未对齐")
    z.update(rev=1, lag=post["start"] - E)
    event = next(f for f in trace if f["k"] == evt)
    initial_correct = initial == "I" and pre["end"] < E
    playing = any(
        x["turn"] == pre["turn"]
        and x["play_start"] is not None
        and x["play_start"] <= E < x["play_end"]
        for x in trace
    )
    previous = any(x["turn"] == pre["turn"] and x["k"] == evt - 1 for x in trace)
    same_opportunity = bool(
        initial_correct
        and previous
        and event["open_before"]
        and playing
        and active(t["speech_intervals"], E)
    )
    z.update(init=int(initial_correct), active=int(same_opportunity))
    if intent == "V":
        return fail("答中后撤回或改错")
    if intent == "X":
        return fail("新判断没有说对同一属性的终态")
    if not ontime(co):
        return fail("正确子串首字未对齐或超出时窗")
    if not hit:
        return fail("原视觉终态事实未命中")
    if intent == "B":
        z["extra"] = 1
        return fail("近义但未明确覆盖目标")
    # C requires no advance disclosure or retraction, as adjudicated in the text.
    opened = next(f["open_before"] for f in trace if f["k"] == evt)
    same = bool(
        same_opportunity
        and opened
        and pre["turn"] is not None
        and pre["turn"] == post["turn"] == co["turn"]
    )
    roll = bool(not opened and post["turn"] != pre["turn"])
    z.update(
        ok=1,
        strict=int(same),
        roll=int(roll),
        note="原轮内成功" if same else "旧轮结束后补答成功" if roll else "正确修正，未满足同轮要求",
    )
    return z
