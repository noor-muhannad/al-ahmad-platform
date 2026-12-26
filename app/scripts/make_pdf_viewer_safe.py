from __future__ import annotations

import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
PDF = ROOT / "output" / "pdf" / "Al-Ahmad-Comprehensive-Profile-AR.pdf"
POPPLER = Path(shutil.which("pdftoppm") or "pdftoppm")


def build_viewer_safe_pdf() -> None:
    if not PDF.exists():
        raise FileNotFoundError(PDF)

    with tempfile.TemporaryDirectory(prefix="al-ahmad-pdf-") as temp_name:
        temp_dir = Path(temp_name)
        source_copy = temp_dir / "source.pdf"
        output_pdf = temp_dir / "viewer-safe.pdf"
        shutil.copy2(PDF, source_copy)

        subprocess.run(
            [
                str(POPPLER),
                "-png",
                "-r",
                "220",
                str(source_copy),
                str(temp_dir / "page"),
            ],
            check=True,
        )

        page_paths = sorted(temp_dir.glob("page-*.png"))
        if not page_paths:
            raise RuntimeError("No rendered pages were created")

        pages: list[Image.Image] = []
        for page_path in page_paths:
            with Image.open(page_path) as image:
                pages.append(image.convert("RGB"))

        first, *rest = pages
        first.save(
            output_pdf,
            "PDF",
            save_all=True,
            append_images=rest,
            resolution=220,
            quality=95,
            subsampling=0,
            title="تطبيق الأحمد - الملف التعريفي الشامل",
            author="نور مهند أحمد",
            subject="شرح شامل لتطبيق الأحمد ومزاياه وأدوار المستخدمين",
        )
        os.replace(output_pdf, PDF)

    print(PDF)


if __name__ == "__main__":
    build_viewer_safe_pdf()
