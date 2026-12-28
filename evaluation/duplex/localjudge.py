"""Local-only, content-addressed Qwen calls. No remote fallback."""

import json
import os
import time
import urllib.request
from pathlib import Path
from threading import RLock

from .io_utils import fingerprint, read, save

# One request per content key, even when different conditions have identical audio.
_cache_locks = [RLock() for _ in range(256)]


def ask(stage, instruction, payload, budget=650):
    model = "Qwen3.8-27B"
    txt = instruction + "\n" + json.dumps(payload, ensure_ascii=False)
    content = [dict(type="text", text=txt)]
    settings = dict(
        model=model,
        temperature=0,
        max_tokens=budget,
        seed=413,
        response_format=dict(type="json_object"),
        chat_template_kwargs=dict(enable_thinking=False),
    )
    details = dict(prompt=txt, images=[], settings=settings)
    key = fingerprint(details)
    cache = Path(os.environ["VISUALFD_JUDGE_CACHE"]) / stage / (key + ".json")
    with _cache_locks[int(key[:2], 16)]:
        if cache.exists():
            record = read(cache)
            if fingerprint(record["input"]) != key:
                raise ValueError(cache)
            return record["output"], key
        if os.getenv("OFFLINE"):
            raise FileNotFoundError(cache)
        port = int(os.getenv("QWEN_PORT", "19716"))
        req = urllib.request.Request(
            f"http://127.0.0.1:{port}/v1/chat/completions",
            data=json.dumps(dict(settings, messages=[dict(role="user", content=content)])).encode(),
            headers={"Content-Type": "application/json"},
        )
        client = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        for attempt in range(2):
            try:
                with client.open(req, timeout=150) as f:
                    response = json.load(f)
                answer = json.loads(response["choices"][0]["message"]["content"])
                if not isinstance(answer, dict):
                    raise ValueError("Expected an object")
                save(cache, dict(input=details, output=answer))
                return answer, key
            except (json.JSONDecodeError, ValueError):
                if attempt == 1:
                    if instruction.endswith("请简短作答并严格输出一个合法的JSON对象。"):
                        raise
                    # Release the per-key lock before retrying with a clearer instruction.
                    break
                time.sleep(2)
            except Exception:
                if attempt == 1:
                    raise
                time.sleep(2)
    return ask(
        stage,
        instruction + "\n请简短作答并严格输出一个合法的JSON对象。",
        payload,
        budget,
    )
