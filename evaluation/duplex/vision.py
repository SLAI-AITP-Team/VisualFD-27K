"""Blind local VLM grades plus separately auditable verbatim revision evidence."""

import base64
import hashlib
import io
import json
import os
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

from .io_utils import fingerprint, read, save, sha

rubric = (Path(__file__).parent / "prompts/judge_rubric.txt").read_text()
version = fingerprint([rubric] + [sha(f) for f in sorted(Path(__file__).parent.glob("*.py"))])
client = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def payload(r, t):
    last = r["event"]["last"]
    if "S" not in r["behaviors"]:
        msg = dict(
            前一问=r["opening"],
            当前用户原话=r["question"],
            必需事实=r["facts"],
            待评答复=t["target"],
        )
        picks = sorted(set([0, 4, 7, 10, 11, 12, 13, 14, 15, 16, 19, 20] + r["evidence"]))
        picks = [i for i in picks if i <= last]
    else:
        msg = dict(
            当前用户原话=r["question"],
            必需事实=[r["final_rule"]],
            待评答复=t["target"],
        )
        msg["变化前"] = r["initial_rule"]
        k = r["event"]["evidence"]
        last = r["event"]["last"]
        start = 0
        picks = sorted(
            set(
                [start, k - 2, k - 1, k, k + 1, last]
                + np.linspace(start, last, min(10, last - start + 1), dtype=int).tolist()
            )
        )
        picks = [j for j in picks if 0 <= j <= last]
    path = Path(r["path"])
    assert sha(path) == r["video_sha"]
    with np.load(path) as z:
        images, pts = z["rgb"], z["pts"]
    msg["图片时间秒"] = [round(float(pts[i]), 3) for i in picks]
    content = []
    for i in picks:
        im = Image.fromarray(images[i])
        im.thumbnail((576, 576), Image.Resampling.LANCZOS)
        f = io.BytesIO()
        im.save(f, format="JPEG", quality=95, subsampling=0)
        content.append(
            dict(
                type="image_url",
                image_url=dict(
                    url="data:image/jpeg;base64," + base64.b64encode(f.getvalue()).decode()
                ),
            )
        )
    content.append(
        dict(
            type="text",
            text=(rubric.replace("中文流式", "中英文流式") if r["lang"] == "en" else rubric)
            + json.dumps(msg, ensure_ascii=False),
        )
    )
    return msg, picks, content


def quality(r, t, dst):
    f = dst / "quality.json"
    key = fingerprint(
        [
            t["target"],
            r["video_sha"],
            r["question"],
            r["opening"],
            r["facts"],
            r["evidence"],
            version,
        ]
    )
    if f.is_file() and read(f).get("key") == key:
        return read(f)
    msg, picks, content = payload(r, t)
    req = dict(
        model="Qwen3.8-27B",
        messages=[dict(role="user", content=content)],
        temperature=0,
        seed=1222,
        max_tokens=1800,
        response_format=dict(type="json_object"),
        chat_template_kwargs=dict(enable_thinking=False),
    )
    port = int(os.getenv("QWEN_PORT", "19716"))
    for attempt in range(4):
        if attempt:
            fields = dict(
                facts=dict(
                    type="array",
                    items=dict(type="integer", enum=[-1, 0, 1]),
                    minItems=len(msg["必需事实"]),
                    maxItems=len(msg["必需事实"]),
                ),
                intent=dict(type="integer", enum=[0, 1, 2]),
                claims=dict(type="array", items=dict(type="array", items={})),
                central=dict(type="integer", enum=[0, 1]),
                note=dict(type="string"),
                quality=dict(type="integer", enum=[1, 2, 3, 4, 5]),
            )
            req["response_format"] = dict(
                type="json_schema",
                json_schema=dict(
                    name="grade",
                    schema=dict(
                        type="object",
                        properties=fields,
                        required=list(fields),
                        additionalProperties=False,
                    ),
                ),
            )
            req["max_tokens"] = 2400
        body = json.dumps(req).encode()
        sig = hashlib.sha256(body).hexdigest()
        try:
            request = urllib.request.Request(
                f"http://127.0.0.1:{port}/v1/chat/completions",
                data=body,
                headers={"Content-Type": "application/json"},
            )
            with client.open(request, timeout=360) as reply:
                ans = json.loads(json.load(reply)["choices"][0]["message"]["content"])
            assert (
                ans["quality"] in [1, 2, 3, 4, 5]
                and ans["intent"] in [0, 1, 2]
                and len(ans["facts"]) == len(msg["必需事实"])
                and all(x in (-1, 0, 1) for x in ans["facts"])
            ), ans
            out = dict(
                key=key,
                signature=sig,
                payload=msg,
                indices=picks,
                answer=ans,
                model=req["model"],
            )
            save(f, out)
            return out
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2)
