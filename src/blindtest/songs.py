"""Tools to build and check the blind test song list.

A song list is a JSON file in one of two shapes. The full form::

    {"songs": [{"url": "https://youtu.be/...", "answers": ["Naruto"], "start": 30}]}

or the shorthand dict, whose keys hold the accepted answers separated by "_"::

    {"Naruto": "https://...", "Attack on Titan_Shingeki no Kyojin": ["https://...", "https://..."]}

The web app (src/frontend/src/lib/songs/songs.ts) accepts the same shapes.
"""

from __future__ import annotations

import argparse
import json
import random
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from urllib.parse import quote, urlencode, urlparse

MEDIA_EXTENSIONS = {".mp3", ".mp4", ".m4a", ".ogg", ".oga", ".opus", ".wav", ".webm", ".flac"}
YOUTUBE_HOSTS = {"youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"}
USER_AGENT = "blindtest-songs"


class SongListError(ValueError):
    """The song list cannot be used."""


@dataclass
class Song:
    url: str
    answers: list[str]
    start: float | None = None

    def to_json(self) -> dict[str, Any]:
        data: dict[str, Any] = {"url": self.url, "answers": self.answers}
        if self.start is not None:
            data["start"] = self.start
        return data


def split_answers(key: str) -> list[str]:
    return [answer.strip() for answer in key.split("_") if answer.strip()]


def parse_song_list(data: Any) -> list[Song]:
    """Normalize either shape into a list of songs."""
    if not isinstance(data, dict):
        raise SongListError("expected a JSON object")
    if isinstance(data.get("songs"), list):
        return [_parse_entry(entry, i) for i, entry in enumerate(data["songs"])]

    songs: list[Song] = []
    for key, value in data.items():
        answers = split_answers(key)
        if not answers:
            raise SongListError(f"empty title {key!r}")
        urls = [value] if isinstance(value, str) else value
        if not isinstance(urls, list) or not urls or not all(isinstance(u, str) and u.strip() for u in urls):
            raise SongListError(f"{key!r}: expected a URL or a list of URLs")
        songs.extend(Song(url.strip(), answers) for url in urls)
    return songs


def _parse_entry(entry: Any, index: int) -> Song:
    where = f"songs[{index}]"
    if not isinstance(entry, dict):
        raise SongListError(f"{where}: expected an object")
    # "src" and "answer" are the field names of the old Flask songs.json.
    url = entry.get("url", entry.get("src"))
    answers = entry.get("answers", entry.get("answer"))
    start = entry.get("start")
    if not isinstance(url, str) or not url.strip():
        raise SongListError(f"{where}: missing 'url'")
    if isinstance(answers, str):
        answers = [answers]
    if (
        not isinstance(answers, list)
        or not answers
        or not all(isinstance(a, str) and a.strip() for a in answers)
    ):
        raise SongListError(f"{where}: 'answers' must be a non-empty list of strings")
    if start is not None and (isinstance(start, bool) or not isinstance(start, (int, float)) or start < 0):
        raise SongListError(f"{where}: 'start' must be a number of seconds >= 0")
    return Song(url.strip(), [a.strip() for a in answers], start)


def load_song_list(path: Path) -> list[Song]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as err:
        raise SongListError(f"{path} is not valid JSON: {err}") from err
    return parse_song_list(data)


def check_songs(songs: list[Song]) -> list[str]:
    """Problems that do not prevent loading the list but will break some songs."""
    warnings: list[str] = []
    seen: set[str] = set()
    for song in songs:
        name = song.answers[0]
        scheme = urlparse(song.url).scheme
        if scheme == "http":
            warnings.append(
                f"{name}: browsers block http:// media on an https site such as GitHub Pages: {song.url}"
            )
        elif scheme not in ("https", ""):
            warnings.append(f"{name}: unsupported link: {song.url}")
        if song.url in seen:
            warnings.append(f"{name}: duplicate link: {song.url}")
        seen.add(song.url)
    return warnings


def is_youtube(url: str) -> bool:
    return urlparse(url).hostname in YOUTUBE_HOSTS


def check_online(url: str, timeout: float = 10) -> str | None:
    """Returns why a song cannot be played, or None if it looks playable."""
    if is_youtube(url):
        # oEmbed answers 401/403 for videos that forbid embedding and 404 for removed ones.
        request_url = "https://www.youtube.com/oembed?" + urlencode({"url": url, "format": "json"})
        method = "GET"
    else:
        request_url = url
        method = "HEAD"
    request = urllib.request.Request(request_url, method=method, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=timeout):
            return None
    except urllib.error.HTTPError as err:
        if is_youtube(url) and err.code in (401, 403):
            return "embedding is disabled by the video owner"
        if is_youtube(url) and err.code in (400, 404):
            return "video not found (removed or private)"
        if err.code == 405:  # Some servers refuse HEAD requests.
            return None
        return f"HTTP {err.code}"
    except (urllib.error.URLError, TimeoutError, ValueError) as err:
        return f"unreachable ({getattr(err, 'reason', err)})"


def songs_from_folders(
    root: Path,
    base_url: str,
    limit: int | None = None,
    rng: random.Random | None = None,
) -> list[Song]:
    """Build a song list from the old layout: one folder per title, named "Answer 1_Answer 2".

    Each media file becomes `<base_url>/<folder>/<file>`, so upload the folders as they are.
    """
    rng = rng or random.Random()
    base = base_url.rstrip("/") + "/"
    songs: list[Song] = []
    for folder in sorted(p for p in root.iterdir() if p.is_dir()):
        answers = split_answers(folder.name)
        if not answers:
            continue
        files = sorted(f for f in folder.iterdir() if f.is_file() and f.suffix.lower() in MEDIA_EXTENSIONS)
        if limit is not None and len(files) > limit:
            files = sorted(rng.sample(files, limit))
        songs.extend(Song(base + quote(f"{folder.name}/{f.name}"), answers) for f in files)
    return songs


def dump_song_list(songs: list[Song]) -> str:
    return json.dumps({"songs": [s.to_json() for s in songs]}, indent=2, ensure_ascii=False) + "\n"


def _cmd_validate(args: argparse.Namespace) -> int:
    try:
        songs = load_song_list(args.file)
    except (OSError, SongListError) as err:
        print(f"error: {err}", file=sys.stderr)
        return 1
    titles = {s.answers[0].casefold() for s in songs}
    youtube = sum(is_youtube(s.url) for s in songs)
    print(
        f"{len(songs)} songs, {len(titles)} titles ({youtube} YouTube links, {len(songs) - youtube} direct links)"
    )

    problems = check_songs(songs)
    if args.online:
        for i, song in enumerate(songs, 1):
            print(f"\rchecking links {i}/{len(songs)}", end="", file=sys.stderr, flush=True)
            reason = check_online(song.url)
            if reason:
                problems.append(f"{song.answers[0]}: {reason}: {song.url}")
        print(file=sys.stderr)
    for problem in problems:
        print(f"warning: {problem}")
    return 1 if problems and args.strict else 0


def _cmd_from_folders(args: argparse.Namespace) -> int:
    if not args.folder.is_dir():
        print(f"error: {args.folder} is not a folder", file=sys.stderr)
        return 1
    songs = songs_from_folders(args.folder, args.base_url, args.limit)
    output = dump_song_list(songs)
    if args.output:
        args.output.write_text(output, encoding="utf-8")
        titles = len({s.answers[0] for s in songs})
        print(f"{len(songs)} songs from {titles} titles written to {args.output}")
    else:
        sys.stdout.write(output)
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="blindtest-songs", description=__doc__.split("\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)

    validate = sub.add_parser("validate", help="check a song list")
    validate.add_argument("file", type=Path)
    validate.add_argument("--online", action="store_true", help="also check that every link plays (slow)")
    validate.add_argument("--strict", action="store_true", help="exit with an error on warnings")
    validate.set_defaults(func=_cmd_validate)

    folders = sub.add_parser(
        "from-folders",
        help="build a song list from one folder per title, uploaded under BASE_URL",
    )
    folders.add_argument("folder", type=Path)
    folders.add_argument("--base-url", required=True, help="URL where the folders are hosted")
    folders.add_argument("--limit", type=int, help="maximum songs per title")
    folders.add_argument("-o", "--output", type=Path, help="output file (default: stdout)")
    folders.set_defaults(func=_cmd_from_folders)

    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
