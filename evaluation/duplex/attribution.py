"""Resolve a semantic topic switch when the model kept the decoder turn open."""

from .alignment import clean, span
from .localjudge import ask

INSTRUCTION = """做中英文口语对话的回答边界标注。只判断助手的回答是针对哪个问题，不评正确性。用户中途换了问题，但助手可能不换话轮就直接改答。
找出插话后助手针对新问题第一次实质回答的开头。可以答错，不能仅是重复原问题、应声或接着答旧问题。若有，逐字复制开头中文4到15个连续字或英文3到10个原词作为 first。若没有或无法区分，first 为空串。只返回 JSON 对象，唯一字段为 first。"""


def refine(row, words, answers, trace):
    if "I" not in row["behaviors"] or not words or not answers[0]:
        return {}, None
    e = row["event"]
    a = e["a"] / 16000
    u = e["u"] / 16000
    old = answers[0]
    # A completed old answer before U and a separate new decoder turn already have a boundary.
    if answers[1] and old["end"] <= u + 0.3:
        return {}, None
    packet = next(t["k"] for t in trace if t["due"] > a)
    ok = [
        w
        for w in words
        if w["start"] >= a and w["k"] is not None and w["k"] >= packet and w["i"] <= old["hi"]
    ]
    if not ok:
        return {}, None
    lo = ok[0]["i"]
    sep = " " if row["lang"] == "en" else ""
    before = sep.join(w["text"] for w in words[:lo])
    after = sep.join(w["text"] for w in words[lo : old["hi"] + 1])
    if len(clean(after)) < 2:
        return {}, None
    prompt = dict(
        旧问=row["opening"],
        新问=row["question"],
        插话前的助手回答=before,
        待分割原话=after,
    )
    result, key = ask("attribution", INSTRUCTION, prompt, budget=140)
    first = clean(result.get("first") or "")
    info = dict(key=key, input=prompt, raw=result, applied=False)
    if not first or first not in clean(after):
        return {}, info
    q = span(words, first, lo)
    if not q or q["lo"] <= old["lo"] or q["k"] is None or q["k"] < packet or q["start"] < a:
        return {}, info
    if q["start"] - u < -1 and len(first) < 4:
        return {}, info
    if q["lo"] and words[q["lo"] - 1]["start"] == q["start"]:
        return {}, info
    patch = {"2": dict(boundary=q["start"], prefix=words[q["lo"]]["text"])}
    info.update(applied=True, patch=patch)
    return patch, info
