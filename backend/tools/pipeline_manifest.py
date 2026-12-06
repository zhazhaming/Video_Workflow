# -*- coding: utf-8 -*-
"""stdlib-only manifest and artifact fingerprint helpers.

The helpers in this module deliberately have no project or pipeline knowledge.  They
are suitable for build records that need content based identity and crash-safe JSON
updates.
"""
from __future__ import annotations

import hashlib
import json
import os
import tempfile
from pathlib import Path
from typing import Any, Iterable


DEFAULT_CHUNK_SIZE = 1024 * 1024


def file_sha256(path: str | os.PathLike[str], *, chunk_size: int = DEFAULT_CHUNK_SIZE) -> str:
    """Return the SHA-256 digest of *path* as lowercase hexadecimal text."""
    source = Path(path)
    digest = hashlib.sha256()
    with source.open("rb") as stream:
        while True:
            chunk = stream.read(chunk_size)
            if not chunk:
                break
            digest.update(chunk)
    return digest.hexdigest()


# Descriptive alias for callers that use the algorithm name first.
sha256_file = file_sha256


def directory_fingerprint(path: str | os.PathLike[str]) -> str:
    """Return a stable content fingerprint for every file below a directory.

    Relative POSIX paths and file SHA-256 digests are hashed in sorted path order;
    mtimes, permissions, and directory enumeration order are intentionally ignored.
    """
    root = Path(path)
    if not root.is_dir():
        raise NotADirectoryError(root)
    digest = hashlib.sha256()
    files = sorted((item for item in root.rglob("*") if item.is_file()),
                   key=lambda item: item.relative_to(root).as_posix())
    for item in files:
        relative = item.relative_to(root).as_posix().encode("utf-8")
        digest.update(relative)
        digest.update(b"\0")
        digest.update(file_sha256(item).encode("ascii"))
        digest.update(b"\n")
    return digest.hexdigest()


# The longer name reads better at call sites and is kept as a public alias.
stable_directory_fingerprint = directory_fingerprint


def path_fingerprint(path: str | os.PathLike[str]) -> str:
    """Fingerprint a file or directory using content only.

    Missing paths are represented by ``"missing"`` so a build record remains
    serializable and callers can distinguish them without catching an exception.
    """
    target = Path(path)
    if target.is_file():
        return file_sha256(target)
    if target.is_dir():
        return directory_fingerprint(target)
    return "missing"


def missing_required_artifacts(
    paths: Iterable[str | os.PathLike[str]],
) -> list[str]:
    """Return required paths that do not exist (as stable display strings)."""
    return [str(Path(path)) for path in paths if not Path(path).exists()]


def validate_required_artifacts(
    paths: Iterable[str | os.PathLike[str]],
) -> list[str]:
    """Validate required artifacts and return a list of missing paths.

    Returning the missing paths keeps the helper useful for both CLI diagnostics
    and tests while avoiding exceptions for an expected precondition failure.
    """
    return missing_required_artifacts(paths)


def required_artifacts_ok(paths: Iterable[str | os.PathLike[str]]) -> bool:
    """Return whether every required artifact exists."""
    return not missing_required_artifacts(paths)


def write_json_atomic(
    path: str | os.PathLike[str],
    value: Any,
    *,
    indent: int = 2,
    ensure_ascii: bool = False,
) -> None:
    """Write JSON beside *path* and atomically replace the destination."""
    destination = Path(path)
    destination.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary_name = tempfile.mkstemp(
        prefix=f".{destination.name}.", suffix=".tmp", dir=str(destination.parent)
    )
    temporary = Path(temporary_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as stream:
            json.dump(value, stream, ensure_ascii=ensure_ascii, indent=indent)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, destination)
    finally:
        try:
            temporary.unlink()
        except FileNotFoundError:
            pass


__all__ = [
    "directory_fingerprint",
    "file_sha256",
    "missing_required_artifacts",
    "path_fingerprint",
    "required_artifacts_ok",
    "sha256_file",
    "stable_directory_fingerprint",
    "validate_required_artifacts",
    "write_json_atomic",
]
