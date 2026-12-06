#!/usr/bin/env python3
"""
Batch-generate ElevenLabs MP3 audio clips for Articles of Faith Quest.

Parses js/data.js, extracts all 13 full Article texts and every unique
normalized word (across all 13 verses and distractor pools), and generates:
  - assets/audio/verses/aof_01.mp3 .. aof_13.mp3
  - assets/audio/words/<lowercase_alpha_only>.mp3

Skips files that already exist on disk.
Requires ELEVENLABS_API_KEY environment variable.
"""

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

DEFAULT_VOICE_ID = os.environ.get("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM")  # Rachel (default)
DEFAULT_MODEL_ID = "eleven_turbo_v2_5"

WORD_TTS_OVERRIDES = {
    "holy": "Hoh-lee.",
    "son": "Sun.",
    "immersion": {
        "text": "Immersion.",
        "previous_text": "Baptism by",
        "next_text": "for the remission of sins."
    },
    "conscience": {
        "text": "Conscience.",
        "previous_text": "According to the dictates of our own",
        "next_text": "and allow all men the same privilege."
    },
    "literal": "Lit-er-ul.",
    "ten": "Ten.",
    "zion": {
        "text": "Zion.",
        "previous_text": "The city of",
        "next_text": "will be built upon the American continent."
    },
    "them": "Them.",
    "our": "Hour.",
    "let": "Let.",
    "the": {
        "text": "The",
        "previous_text": "We believe in",
        "next_text": "Holy Ghost."
    }
}


def load_env_file(env_path: Path) -> None:
    """Load key=value pairs from a .env file into os.environ if not already set."""
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def parse_aof_data(data_js_path: Path) -> list[dict]:
    """Parse window.AOF_DATA array from js/data.js into Python dicts."""
    content = data_js_path.read_text(encoding="utf-8")
    match = re.search(r"window\.AOF_DATA\s*=\s*(\[\s*\{.*?\}\s*\]);", content, re.DOTALL)
    if not match:
        raise ValueError(f"Could not locate window.AOF_DATA array in {data_js_path}")

    js_array = match.group(1)
    # Quote unquoted JS object keys at the start of lines (never inside strings)
    json_like = re.sub(r'^(\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:', r'\1"\2":', js_array, flags=re.MULTILINE)
    return json.loads(json_like)


def normalize_word(word: str) -> str:
    return re.sub(r"[^a-z]", "", word.lower())


def extract_unique_words(articles: list[dict]) -> list[str]:
    """Extract sorted unique normalized words across all verses and distractor pools."""
    words = set()
    for article in articles:
        sources = [article.get("text", "")]
        sources.extend(article.get("keyWords", []))
        sources.extend(article.get("distractorWords", []))
        sources.extend(article.get("distractorChunks", []))

        for src in sources:
            for token in re.split(r"[\s—–-]+", src):
                norm = normalize_word(token)
                if norm:
                    words.add(norm)
    return sorted(words)


def synthesize_elevenlabs(
    text: str,
    out_path: Path,
    api_key: str,
    voice_id: str,
    model_id: str,
    previous_text: str | None = None,
    next_text: str | None = None,
) -> None:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    body_dict = {
        "text": text,
        "model_id": model_id,
        "language_code": "en",
        "voice_settings": {
            "stability": 0.68,
            "similarity_boost": 0.80,
            "style": 0.0,
            "use_speaker_boost": True
        }
    }
    if previous_text:
        body_dict["previous_text"] = previous_text
    if next_text:
        body_dict["next_text"] = next_text
    payload = json.dumps(body_dict).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        method="POST",
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg"
        }
    )

    with urllib.request.urlopen(req, timeout=45) as resp:
        audio_bytes = resp.read()
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_bytes(audio_bytes)


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate ElevenLabs audio for Articles of Faith Quest.")
    parser.add_argument("--voice-id", default=DEFAULT_VOICE_ID, help="ElevenLabs Voice ID")
    parser.add_argument("--model-id", default=DEFAULT_MODEL_ID, help="ElevenLabs Model ID")
    parser.add_argument("--dry-run", action="store_true", help="List files to generate without calling API")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    load_env_file(repo_root / ".env")
    load_env_file(Path("E:/AITools/MusicalTableRead/.env"))

    data_js_path = repo_root / "js" / "data.js"
    verses_dir = repo_root / "assets" / "audio" / "verses"
    words_dir = repo_root / "assets" / "audio" / "words"

    articles = parse_aof_data(data_js_path)
    unique_words = extract_unique_words(articles)

    print(f"Parsed {len(articles)} Articles of Faith and {len(unique_words)} unique normalized words.")

    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key and not args.dry_run:
        print("Error: ELEVENLABS_API_KEY environment variable is not set.", file=sys.stderr)
        return 1

    tasks: list[tuple[str, Path, str, str | None, str | None]] = []
    for article in articles:
        aid = int(article["id"])
        out_file = verses_dir / f"aof_{aid:02d}.mp3"
        tasks.append((f"Verse {aid}", out_file, article["text"], None, None))

    for word in unique_words:
        out_file = words_dir / f"{word}.mp3"
        override = WORD_TTS_OVERRIDES.get(word)
        if isinstance(override, dict):
            prompt_text = override["text"]
            prev_text = override.get("previous_text")
            nxt_text = override.get("next_text")
        elif isinstance(override, str):
            prompt_text = override
            prev_text = None
            nxt_text = None
        else:
            prompt_text = f"{word.capitalize()}."
            prev_text = None
            nxt_text = None
        tasks.append((f"Word '{word}'", out_file, prompt_text, prev_text, nxt_text))

    generated = 0
    skipped = 0

    for label, out_path, text, prev_text, nxt_text in tasks:
        if out_path.exists():
            skipped += 1
            continue

        if args.dry_run:
            print(f"[DRY RUN] Would generate {out_path.relative_to(repo_root)} ({label})")
            generated += 1
            continue

        try:
            print(f"Generating {out_path.relative_to(repo_root)} ({label})...")
            synthesize_elevenlabs(text, out_path, api_key, args.voice_id, args.model_id, prev_text, nxt_text)
            generated += 1
            time.sleep(0.15)
        except urllib.error.HTTPError as err:
            body = err.read().decode("utf-8", errors="replace")
            print(f"HTTP error {err.code} for {label}: {body}", file=sys.stderr)
            return 1
        except Exception as err:
            print(f"Error generating {label}: {err}", file=sys.stderr)
            return 1

    print(f"Done. Generated: {generated}, Skipped (already exists): {skipped}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
