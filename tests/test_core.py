from __future__ import annotations

from pathlib import Path

import pytest

import main


@pytest.mark.parametrize(
    ("seconds", "expected"),
    [
        (-1, "00:00:00"),
        (0, "00:00:00"),
        (59.9, "00:00:59"),
        (60, "00:01:00"),
        (3661, "01:01:01"),
    ],
)
def test_format_timestamp_boundaries(seconds: float, expected: str) -> None:
    assert main.format_timestamp(seconds) == expected


@pytest.mark.parametrize(
    ("size", "expected"),
    [(0, "0 B"), (1023, "1023 B"), (1024, "1.0 KB"), (1024**2, "1.0 MB")],
)
def test_human_file_size(size: int, expected: str) -> None:
    assert main.human_file_size(size) == expected


def test_split_text_preserves_content_and_bounds_chunks() -> None:
    text = "first line\n" + ("x" * 25) + "\nlast line"

    chunks = main.split_text(text, max_chars=10)

    assert chunks == ["first line", "xxxxxxxxxx", "xxxxxxxxxx", "xxxxx", "last line"]
    assert all(len(chunk) <= 10 for chunk in chunks)


def test_render_timestamped_transcript() -> None:
    segments = [
        main.TranscriptSegment(0, 1.9, "Opening"),
        main.TranscriptSegment(61, 64, "Decision"),
    ]

    assert main.render_timestamped_transcript(segments) == (
        "[00:00:00 - 00:00:01] Opening\n[00:01:01 - 00:01:04] Decision"
    )


def test_validate_audio_file_accepts_supported_uppercase_suffix(tmp_path: Path) -> None:
    audio = tmp_path / "meeting.WAV"
    audio.write_bytes(b"RIFF-demo")

    main.validate_audio_file(audio)


def test_validate_audio_file_rejects_empty_and_unsupported(tmp_path: Path) -> None:
    empty = tmp_path / "empty.wav"
    empty.write_bytes(b"")
    unsupported = tmp_path / "notes.txt"
    unsupported.write_text("not audio", encoding="utf-8")

    with pytest.raises(main.AppError, match="empty"):
        main.validate_audio_file(empty)
    with pytest.raises(main.AppError, match="Unsupported"):
        main.validate_audio_file(unsupported)
