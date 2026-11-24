# -*- coding: utf-8 -*-
"""CosyVoice 克隆配音：参数映射与 CLI 判定（不联网）。"""
from pathlib import Path

import pytest

from app.services.voice_clone import _pitch_multiplier, _rate_multiplier
from tools.clone_voice import (
    _audio_info,
    BEST_MAX,
    BEST_MIN,
    MAX_SECONDS,
    MIN_SECONDS,
    MIN_SR,
)


class TestRateMultiplier:
    def test_plus6_is_106(self):
        assert _rate_multiplier("+6%") == 1.06

    def test_zero_and_empty_and_none(self):
        assert _rate_multiplier("+0%") == 1.0
        assert _rate_multiplier("") == 1.0
        assert _rate_multiplier(None) == 1.0
        assert _rate_multiplier("abc") == 1.0

    def test_minus5_is_095(self):
        assert _rate_multiplier("-5%") == 0.95

    def test_out_of_range_clamped(self):
        assert _rate_multiplier("+500%") == 2.0
        assert _rate_multiplier("-90%") == 0.5


class TestPitchMultiplier:
    def test_question_and_exclaim(self):
        assert _pitch_multiplier("+2Hz") == 1.02
        assert _pitch_multiplier("+1Hz") == 1.01

    def test_flat_and_garbage(self):
        assert _pitch_multiplier("+0Hz") == 1.0
        assert _pitch_multiplier(None) == 1.0
        assert _pitch_multiplier("+2dB") == 1.0

    def test_clamped(self):
        assert _pitch_multiplier("+10Hz") == 1.1
        assert _pitch_multiplier("+500Hz") == 2.0


class TestCloneAudioCheck:
    @pytest.fixture()
    def wav_factory(self, tmp_path: Path):
        import wave

        def make(seconds: float, sample_rate: int = 24000) -> Path:
            path = tmp_path / f"v_{seconds}_{sample_rate}.wav"
            with wave.open(str(path), "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(sample_rate)
                w.writeframes(b"\x00\x00" * int(seconds * sample_rate))
            return path

        return make

    def test_good_sample(self, wav_factory):
        path = wav_factory(15)
        info = _audio_info(path)
        assert info["format"] == "wav"
        assert info["seconds"] == 15
        assert BEST_MIN <= info["seconds"] <= BEST_MAX
        assert info["sample_rate"] >= MIN_SR

    def test_too_short_and_low_sr(self, wav_factory):
        info = _audio_info(wav_factory(3, 8000))
        assert info["seconds"] < MIN_SECONDS
        assert info["sample_rate"] < MIN_SR

    def test_over_max(self, wav_factory):
        info = _audio_info(wav_factory(MAX_SECONDS + 5))
        assert info["seconds"] > MAX_SECONDS
