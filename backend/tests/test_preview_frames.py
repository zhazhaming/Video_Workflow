# -*- coding: utf-8 -*-
"""preview_frames 契约：帧号纯函数 + 命令拼装 + CLI 行为。

硬约束：测试**不真跑渲染**——要么 --dry-run，要么用 fake renderer 写假 PNG；
RENDERS 用 monkeypatch 指向 tmp_path，绝不碰真实 storage。
"""
import json

import pytest

from tools import preview_frames as pf

PROPS = {
    "titleCard": False,
    "sceneStarts": [0.0, 10.0, 20.0],
    "shots": [
        {"lines": [{"durationSec": 9.0}], "tail": 0.4},
        {"lines": [{"durationSec": 9.0}], "tail": 0.4},
        {"lines": [{"durationSec": 9.0}], "tail": 0.4},
    ],
}

FAKE_OK = '''# -*- coding: utf-8 -*-
import json, sys
from pathlib import Path

argv = sys.argv[1:]
out_dir = Path(argv[argv.index("--out-dir") + 1])
frames = [int(x) for x in argv[argv.index("--stills") + 1].split(",")]
out_dir.mkdir(parents=True, exist_ok=True)
files = []
for frame in frames:
    path = out_dir / ("f%04d.png" % frame)
    path.write_text("png", encoding="utf-8")
    files.append(str(path))
print(json.dumps({"code": 0, "files": files}))
'''

FAKE_FAIL = '''# -*- coding: utf-8 -*-
import json, sys

print(json.dumps({"code": 1, "tail": "boom"}))
sys.exit(1)
'''


def _make_project(tmp_path, monkeypatch, props=None, pid="p1"):
    renders = tmp_path / "renders"
    project = renders / pid
    project.mkdir(parents=True)
    (project / "props.json").write_text(
        json.dumps(props or PROPS, ensure_ascii=False), encoding="utf-8"
    )
    monkeypatch.setattr(pf, "RENDERS", renders)
    return project


def test_frame_plan_uses_start_plus_ratios():
    plan = pf.shot_frame_plan(PROPS, None, 3)
    assert [item["shot"] for item in plan] == [1, 2, 3]
    # 镜 1：0~299 帧，25%/55%/85% → 75/164/254
    assert plan[0]["startFrame"] == 0
    assert plan[0]["endFrame"] == 299
    assert plan[0]["frames"] == [75, 164, 254]
    # 镜 2：300~599 帧
    assert plan[1]["frames"] == [375, 464, 554]
    # 镜 3 没有下一镜起点，用句长+tail 估 9.4s → 600~881
    assert plan[2]["startFrame"] == 600
    assert plan[2]["endFrame"] == 881
    assert plan[2]["frames"] == [670, 755, 839]


def test_per_shot_two_frames_and_fallback_estimate():
    assert pf.shot_frame_plan(PROPS, None, 2)[0]["frames"] == [75, 254]

    no_starts = {"titleCard": False, "shots": [{"lines": [{"durationSec": 3.0}], "tail": 0.4}] * 2}
    windows, source = pf.shot_windows(no_starts)
    assert source == "estimate"
    assert windows[0][0] == 0.0
    assert round(windows[1][0], 3) == 3.4
    plan = pf.shot_frame_plan(no_starts, [2], 3)
    assert plan[0]["startFrame"] == round(3.4 * pf.FPS)


def test_dry_run_prints_command_and_writes_nothing(tmp_path, monkeypatch, capsys):
    project = _make_project(tmp_path, monkeypatch)
    assert pf.main(["--project", "p1", "--dry-run"]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert payload["dryRun"] is True
    assert payload["shots"] == 3
    assert payload["index"][0]["files"] == ["f0075.png", "f0164.png", "f0254.png"]
    assert len(payload["commands"]) == 1
    assert "--stills" in payload["commands"][0]
    assert "render_video.py" in payload["commands"][0]
    assert not (project / "preview").exists(), "--dry-run 不许落盘"


def test_shots_subset(tmp_path, monkeypatch, capsys):
    _make_project(tmp_path, monkeypatch)
    assert pf.main(["--project", "p1", "--shots", "2", "--dry-run"]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert [item["shot"] for item in payload["index"]] == [2]
    assert payload["frames"] == [375, 464, 554]


def test_input_errors_exit_2(tmp_path, monkeypatch, capsys):
    project = _make_project(tmp_path, monkeypatch)
    assert pf.main(["--project", "nope", "--dry-run"]) == 2
    assert "props.json 不存在" in json.loads(capsys.readouterr().out)["error"]

    assert pf.main(["--project", "p1", "--shots", "9", "--dry-run"]) == 2
    assert "超出范围" in json.loads(capsys.readouterr().out)["error"]

    assert pf.main(["--project", "p1", "--shots", "1,x", "--dry-run"]) == 2
    assert "逗号分隔镜号" in json.loads(capsys.readouterr().out)["error"]

    assert pf.main(["--project", "p1", "--renderer", str(tmp_path / "no.py"), "--dry-run"]) == 2
    assert "渲染器不存在" in json.loads(capsys.readouterr().out)["error"]

    # --per-shot 只接受 2/3，argparse 自己退 2
    with pytest.raises(SystemExit) as exc:
        pf.main(["--project", "p1", "--per-shot", "4", "--dry-run"])
    assert exc.value.code == 2
    assert project.exists()


def test_real_run_with_fake_renderer_writes_index(tmp_path, monkeypatch, capsys):
    project = _make_project(tmp_path, monkeypatch)
    fake = tmp_path / "fake_render.py"
    fake.write_text(FAKE_OK, encoding="utf-8")

    assert pf.main(["--project", "p1", "--renderer", str(fake)]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert payload["ok"] is True and payload["frames"] == 9

    index_path = project / "preview" / "index.json"
    index = json.loads(index_path.read_text(encoding="utf-8"))
    assert [item["shot"] for item in index] == [1, 2, 3]
    for item in index:
        assert set(item) == {"shot", "frames", "files"}
        assert item["files"] == [f"f{frame:04d}.png" for frame in item["frames"]]
        for name in item["files"]:
            assert (project / "preview" / name).exists()


def test_renderer_failure_exit_1(tmp_path, monkeypatch, capsys):
    project = _make_project(tmp_path, monkeypatch)
    fake = tmp_path / "fake_fail.py"
    fake.write_text(FAKE_FAIL, encoding="utf-8")

    assert pf.main(["--project", "p1", "--renderer", str(fake)]) == 1
    payload = json.loads(capsys.readouterr().out)
    assert "渲染失败" in payload["error"]
    assert not (project / "preview" / "index.json").exists()
