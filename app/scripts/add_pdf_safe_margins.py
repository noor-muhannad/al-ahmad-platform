from __future__ import annotations

from pathlib import Path

from pypdf import PdfReader, PdfWriter, Transformation
from pypdf._page import PageObject


PDF_DIR = Path(__file__).resolve().parents[1] / "output" / "pdf"
SOURCE = PDF_DIR / "Al-Ahmad-App-Profile-AR.pdf"
OUTPUT = PDF_DIR / "Al-Ahmad-App-Profile-AR-15mm-Margins.pdf"
MARGIN_POINTS = 15 * 72 / 25.4


def add_margins() -> None:
    reader = PdfReader(str(SOURCE))
    writer = PdfWriter()

    for source_page in reader.pages:
        width = float(source_page.mediabox.width)
        height = float(source_page.mediabox.height)
        scale = min(
            (width - 2 * MARGIN_POINTS) / width,
            (height - 2 * MARGIN_POINTS) / height,
        )
        scaled_width = width * scale
        scaled_height = height * scale
        translate_x = (width - scaled_width) / 2
        translate_y = (height - scaled_height) / 2

        page = PageObject.create_blank_page(width=width, height=height)
        page.merge_transformed_page(
            source_page,
            Transformation().scale(scale).translate(translate_x, translate_y),
            over=True,
        )
        writer.add_page(page)

    metadata = dict(reader.metadata or {})
    metadata.update(
        {
            "/Title": "تطبيق الأحمد - ملف تعريفي بهوامش 1.5 سم",
            "/Author": "نور مهند أحمد",
        }
    )
    writer.add_metadata(metadata)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT.open("wb") as stream:
        writer.write(stream)
    print(OUTPUT)


if __name__ == "__main__":
    add_margins()
