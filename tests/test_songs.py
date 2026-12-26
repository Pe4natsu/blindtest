import json
import random

import pytest

from blindtest.songs import (
    Song,
    SongListError,
    check_songs,
    dump_song_list,
    main,
    parse_song_list,
    songs_from_folders,
)


def test_full_form():
    songs = parse_song_list({"songs": [{"url": " https://a/1.mp3 ", "answers": ["Naruto"], "start": 12}]})
    assert songs == [Song("https://a/1.mp3", ["Naruto"], 12)]


def test_old_flask_field_names():
    songs = parse_song_list({"songs": [{"src": "https://a/1.mp4", "answer": ["A", "B"]}]})
    assert songs == [Song("https://a/1.mp4", ["A", "B"])]


def test_shorthand_dict():
    songs = parse_song_list(
        {
            "Naruto": "https://youtu.be/aaaaaaaaaaa",
            "Attack on Titan_Shingeki no Kyojin": ["https://a/1.mp3", "https://a/2.mp3"],
        }
    )
    assert [s.answers for s in songs] == [
        ["Naruto"],
        ["Attack on Titan", "Shingeki no Kyojin"],
        ["Attack on Titan", "Shingeki no Kyojin"],
    ]


@pytest.mark.parametrize(
    ("data", "message"),
    [
        ([], "object"),
        ({"songs": [{"answers": ["x"]}]}, "url"),
        ({"songs": [{"url": "u", "answers": []}]}, "answers"),
        ({"songs": [{"url": "u", "answers": ["a"], "start": -1}]}, "start"),
        ({"songs": [{"url": "u", "answers": ["a"], "start": True}]}, "start"),
        ({"Naruto": 42}, "Naruto"),
    ],
)
def test_rejects_malformed_lists(data, message):
    with pytest.raises(SongListError, match=message):
        parse_song_list(data)


def test_check_songs_warns_about_http_and_duplicates():
    warnings = check_songs(
        [
            Song("http://a/1.mp3", ["A"]),
            Song("https://a/2.mp3", ["B"]),
            Song("https://a/2.mp3", ["C"]),
            Song("songs/local.mp3", ["D"]),
        ]
    )
    assert len(warnings) == 2
    assert "http://" in warnings[0]
    assert "duplicate" in warnings[1]


def test_songs_from_folders(tmp_path):
    for name in ["op1.mp4", "op2.mp3", "cover.jpg"]:
        (tmp_path / "Attack on Titan_Shingeki no Kyojin").mkdir(exist_ok=True)
        (tmp_path / "Attack on Titan_Shingeki no Kyojin" / name).write_bytes(b"")
    (tmp_path / "Naruto").mkdir()
    (tmp_path / "Naruto" / "R★O★C★K★S.mp4").write_bytes(b"")

    songs = songs_from_folders(tmp_path, "https://cdn.example.com/songs/")
    assert songs == [
        Song(
            "https://cdn.example.com/songs/Attack%20on%20Titan_Shingeki%20no%20Kyojin/op1.mp4",
            ["Attack on Titan", "Shingeki no Kyojin"],
        ),
        Song(
            "https://cdn.example.com/songs/Attack%20on%20Titan_Shingeki%20no%20Kyojin/op2.mp3",
            ["Attack on Titan", "Shingeki no Kyojin"],
        ),
        Song(
            "https://cdn.example.com/songs/Naruto/R%E2%98%85O%E2%98%85C%E2%98%85K%E2%98%85S.mp4", ["Naruto"]
        ),
    ]

    limited = songs_from_folders(tmp_path, "https://x", limit=1, rng=random.Random(0))
    assert len(limited) == 2


def test_cli_round_trip(tmp_path, capsys):
    (tmp_path / "media" / "Naruto").mkdir(parents=True)
    (tmp_path / "media" / "Naruto" / "op.mp3").write_bytes(b"")
    out = tmp_path / "songs.json"

    assert main(["from-folders", str(tmp_path / "media"), "--base-url", "https://x", "-o", str(out)]) == 0
    assert json.loads(out.read_text(encoding="utf-8")) == {
        "songs": [{"url": "https://x/Naruto/op.mp3", "answers": ["Naruto"]}]
    }

    assert main(["validate", str(out)]) == 0
    assert "1 songs, 1 titles" in capsys.readouterr().out


def test_cli_validate_reports_errors(tmp_path, capsys):
    bad = tmp_path / "bad.json"
    bad.write_text("{not json", encoding="utf-8")
    assert main(["validate", str(bad)]) == 1
    assert "not valid JSON" in capsys.readouterr().err


def test_dump_is_readable_by_parse():
    songs = [Song("https://a", ["Ça"], 3)]
    assert parse_song_list(json.loads(dump_song_list(songs))) == songs
