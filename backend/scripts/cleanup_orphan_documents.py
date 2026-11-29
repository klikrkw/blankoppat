#!/usr/bin/env python3
"""Bersihkan file dokumen yatim di storage.

File dianggap yatim bila berada di `storage/documents` tetapi tidak ada
record `documents.generated_file` yang menunjuk ke file tersebut.

Default hanya menampilkan daftar (dry run). Tambahkan `--apply` untuk
menghapus. File yang baru dibuat (lebih muda dari `--min-age-minutes`)
dilewati agar tidak bentrok dengan proses generate yang sedang berjalan.

Contoh:
    .venv/bin/python scripts/cleanup_orphan_documents.py
    .venv/bin/python scripts/cleanup_orphan_documents.py --apply
    .venv/bin/python scripts/cleanup_orphan_documents.py --apply --min-age-minutes 0
"""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path
from typing import Set, Tuple

BACKEND_ROOT = Path(__file__).resolve().parents[1]

# Izinkan `python scripts/...` dijalankan dari mana saja.
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(BACKEND_ROOT / ".env")

from sqlalchemy import select  # noqa: E402

from app.db import get_engine  # noqa: E402
from app.models import Document  # noqa: E402


def storage_root() -> Path:
    """Folder storage, relatif dihitung dari root backend (sama seperti app)."""
    raw = Path(os.getenv("STORAGE_PATH", "./storage"))
    return raw if raw.is_absolute() else (BACKEND_ROOT / raw)


def resolve_stored(value: str) -> Path | None:
    """Ubah nilai generated_file menjadi path absolut."""
    if not value:
        return None
    path = Path(value)
    if not path.is_absolute():
        path = BACKEND_ROOT / path
    try:
        return path.resolve(strict=False)
    except OSError:
        return None


def human_size(num_bytes: int) -> str:
    size = float(num_bytes)
    for unit in ("B", "KB", "MB", "GB"):
        if size < 1024 or unit == "GB":
            return f"{size:.1f} {unit}" if unit != "B" else f"{int(size)} B"
        size /= 1024
    return f"{size:.1f} GB"


def referenced_files() -> Tuple[Set[Path], int]:
    """Kumpulkan semua path file yang masih tercatat di tabel documents."""
    engine = get_engine()
    if engine is None:
        raise SystemExit(
            "Database tidak dapat dihubungi. Periksa DATABASE_URL/MYSQL_* di .env."
        )
    referenced: Set[Path] = set()
    total = 0
    with engine.connect() as conn:
        rows = conn.execute(
            select(Document.id, Document.document_number, Document.generated_file)
        ).all()
        total = len(rows)
        for _doc_id, _number, generated_file in rows:
            path = resolve_stored(generated_file or "")
            if path is not None:
                referenced.add(path)
    return referenced, total


def find_orphans(
    root: Path, referenced: Set[Path], min_age_minutes: float
) -> Tuple[list[Path], list[Path]]:
    """Kembalikan (kandidat_yatim, file_baru_yang_dilewati)."""
    import time

    now = time.time()
    orphans: list[Path] = []
    skipped_fresh: list[Path] = []
    if not root.exists():
        return orphans, skipped_fresh

    for path in sorted(root.rglob("*")):
        if path.is_symlink() or not path.is_file():
            continue
        try:
            resolved = path.resolve()
        except OSError:
            continue
        if resolved in referenced:
            continue
        try:
            age_minutes = (now - path.stat().st_mtime) / 60
        except OSError:
            continue
        if age_minutes < min_age_minutes:
            skipped_fresh.append(path)
            continue
        orphans.append(path)
    return orphans, skipped_fresh


def prune_empty_dirs(root: Path) -> int:
    """Hapus folder kosong di bawah `documents` (root-nya dipertahankan)."""
    removed = 0
    if not root.exists():
        return 0
    for path in sorted(root.rglob("*"), key=lambda p: len(p.parts), reverse=True):
        if path.is_symlink() or not path.is_dir():
            continue
        try:
            next(path.iterdir())
            continue
        except StopIteration:
            pass
        except OSError:
            continue
        try:
            path.rmdir()
            removed += 1
        except OSError:
            pass
    return removed


def missing_recorded_files(referenced: Set[Path], root: Path) -> list[Path]:
    """Record yang menunjuk file di dalam documents tetapi filenya tidak ada."""
    missing: list[Path] = []
    for path in sorted(referenced):
        try:
            if root not in path.parents:
                continue
        except OSError:
            continue
        if not path.is_file():
            missing.append(path)
    return missing


def main() -> int:
    parser = argparse.ArgumentParser(description="Hapus file dokumen yatim di storage.")
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Benar-benar hapus file (default hanya menampilkan daftar).",
    )
    parser.add_argument(
        "--min-age-minutes",
        type=float,
        default=60,
        help="Lewati file yang lebih baru dari N menit (default 60).",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=20,
        help="Jumlah file yang dicetak pada ringkasan (default 20).",
    )
    parser.add_argument(
        "--no-prune-dirs",
        action="store_true",
        help="Jangan hapus folder kosong setelah pembersihan.",
    )
    args = parser.parse_args()

    root = storage_root() / "documents"
    print(f"Storage dokumen : {root}")
    if not root.exists():
        print("Folder dokumen tidak ditemukan — tidak ada yang dibersihkan.")
        return 0

    referenced, total_docs = referenced_files()
    print(f"Record dokumen  : {total_docs}")
    print(f"Path tercatat   : {len(referenced)}")

    orphans, fresh = find_orphans(root, referenced, args.min_age_minutes)
    orphan_bytes = 0
    for path in orphans:
        try:
            orphan_bytes += path.stat().st_size
        except OSError:
            pass

    print(f"File yatim      : {len(orphans)} ({human_size(orphan_bytes)})")
    if fresh:
        print(f"Dilewati (baru) : {len(fresh)} file (< {args.min_age_minutes:g} menit)")

    if orphans:
        print("\nDaftar file yatim:")
        for path in orphans[: args.limit]:
            try:
                size = human_size(path.stat().st_size)
            except OSError:
                size = "?"
            print(f"  - {path.relative_to(root)} ({size})")
        if len(orphans) > args.limit:
            print(f"  ... dan {len(orphans) - args.limit} file lainnya")

    missing = missing_recorded_files(referenced, root)
    if missing:
        print(f"\nPeringatan: {len(missing)} record menunjuk file yang tidak ada:")
        for path in missing[: args.limit]:
            print(f"  - {path}")

    if not orphans:
        print("\nTidak ada file yatim. Selesai.")
        return 0

    if not args.apply:
        print("\nDry run: tidak ada file yang dihapus. Jalankan dengan --apply untuk menghapus.")
        return 0

    deleted = 0
    failed = 0
    for path in orphans:
        try:
            path.unlink()
            deleted += 1
        except OSError as exc:
            failed += 1
            print(f"  gagal hapus {path}: {exc}")

    print(f"\nDihapus         : {deleted} file ({human_size(orphan_bytes)})")
    if failed:
        print(f"Gagal           : {failed} file")
    if not args.no_prune_dirs:
        dirs = prune_empty_dirs(root)
        if dirs:
            print(f"Folder kosong   : {dirs} dihapus")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
