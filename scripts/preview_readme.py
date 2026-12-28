"""Preview this repository's Markdown locally using Pandoc's GFM reader."""
import argparse
import html
import io
import shutil
import subprocess
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
PAGES = ("README.md", "README_zh.md", "schema/DATA_CARD.md", "DEPLOYMENT.md",
         "evaluation/README.md", "evaluation/README_zh.md", "evaluation/RUNNING.md")
TEMPLATE = Path(__file__).with_name("preview_readme.html")


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def list_directory(self, path):
        self.send_error(404)

    def send_head(self):
        path = urlsplit(self.path).path
        source = Path(self.translate_path(path)).resolve()
        if source == ROOT:
            source = ROOT / "README.md"
        if not source.is_relative_to(ROOT):
            return self.send_error(404)
        name = source.relative_to(ROOT).as_posix()
        if name not in PAGES:
            if name in ("docs", "schema/sample_dialogue.json", "CITATION.cff") or name.startswith(("docs/", "assets/")):
                return super().send_head()
            if (name.startswith("evaluation/") and source.is_file()
                    and source.suffix in (".jsonl", ".py", ".txt", ".sh")):
                return super().send_head()
            return self.send_error(404)
        try:
            result = subprocess.run(
                ["pandoc", "--from=gfm", "--to=html5", "--wrap=none", str(source)],
                capture_output=True, text=True, check=True, timeout=10,
            )
            body = result.stdout.replace('href="http://127.0.0.1:8080/', 'href="/docs/')
            section = "evaluation/" if name.startswith("evaluation/") else ""
            page = TEMPLATE.read_text(encoding="utf-8").replace(
                "{{language}}", "zh-CN" if source.name == "README_zh.md" else "en"
            ).replace("{{section}}", section).replace("{{name}}", html.escape(name))
            page = page.replace("{{article}}", body).encode()
        except (OSError, subprocess.SubprocessError):
            return self.send_error(500, "Could not render Markdown")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(page)))
        self.end_headers()
        return io.BytesIO(page)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=18083)
    args = parser.parse_args()
    if not shutil.which("pandoc"):
        parser.error("Install Pandoc to render GitHub Flavored Markdown.")
    with ThreadingHTTPServer(("127.0.0.1", args.port), Preview) as server:
        print(f"http://127.0.0.1:{server.server_port}/", flush=True)
        server.serve_forever()
