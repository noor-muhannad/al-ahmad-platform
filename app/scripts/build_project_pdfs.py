from __future__ import annotations

import importlib.util
import math
import os
import sys
import types
from pathlib import Path

SYSTEM_SITE = "/Library/Frameworks/Python.framework/Versions/3.13/lib/python3.13/site-packages"
if SYSTEM_SITE not in sys.path:
    sys.path.append(SYSTEM_SITE)

import arabic_reshaper

BIDI_PATH = Path(SYSTEM_SITE) / "bidi"
if "bidi" not in sys.modules:
    package = types.ModuleType("bidi")
    package.__path__ = [str(BIDI_PATH)]
    sys.modules["bidi"] = package
    for module_name in ("mirror", "algorithm"):
        spec = importlib.util.spec_from_file_location(
            f"bidi.{module_name}", BIDI_PATH / f"{module_name}.py"
        )
        module = importlib.util.module_from_spec(spec)
        sys.modules[f"bidi.{module_name}"] = module
        assert spec.loader
        spec.loader.exec_module(module)

from bidi.algorithm import get_display
from reportlab.lib.colors import Color, HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "output" / "pdf"
TMP_DIR = ROOT / "tmp" / "pdfs"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
TMP_DIR.mkdir(parents=True, exist_ok=True)

MARKETING_PDF = OUTPUT_DIR / "Al-Ahmad-App-Profile-AR.pdf"
TECHNICAL_PDF = OUTPUT_DIR / "Al-Ahmad-Technical-Documentation-AR.pdf"

FONT_REGULAR = "/System/Library/Fonts/Supplemental/Tahoma.ttf"
FONT_BOLD = "/System/Library/Fonts/Supplemental/Tahoma Bold.ttf"
pdfmetrics.registerFont(TTFont("Tahoma", FONT_REGULAR))
pdfmetrics.registerFont(TTFont("Tahoma-Bold", FONT_BOLD))

PAGE_W, PAGE_H = A4
GREEN = HexColor("#063B33")
GREEN_2 = HexColor("#0B5B4C")
GREEN_3 = HexColor("#E7F1EC")
GOLD = HexColor("#E2B84D")
GOLD_PALE = HexColor("#FFF3CF")
RED = HexColor("#B42318")
RED_PALE = HexColor("#FFF0EC")
INK = HexColor("#10211D")
MUTED = HexColor("#52645F")
BG = HexColor("#F6F8F3")
LINE = HexColor("#D7DFD8")
BLUE = HexColor("#245B91")
BLUE_PALE = HexColor("#EAF2FA")
PURPLE = HexColor("#6A477E")
PURPLE_PALE = HexColor("#F3EBF7")

APP_ICON = ROOT / "assets" / "app-icon.png"
HOME_SCREEN = ROOT / "screenshots" / "home.png"
ALERTS_SCREEN = ROOT / "screenshots" / "alerts-dashboard.png"
HOME_PHONE = TMP_DIR / "home-phone.png"
ALERTS_PHONE = TMP_DIR / "alerts-phone.png"
PUBLIC_URL = "https://al-ahmad-iraq-demo-20260730.noormohand930.chatgpt.site"


def shaped(text: str) -> str:
    return get_display(arabic_reshaper.reshape(str(text)))


def has_arabic(text: str) -> bool:
    return any("\u0600" <= char <= "\u06ff" for char in str(text))


def text_width(text: str, font: str, size: float) -> float:
    value = shaped(text) if has_arabic(text) else str(text)
    return pdfmetrics.stringWidth(value, font, size)


def wrap_words(text: str, font: str, size: float, max_width: float) -> list[str]:
    words = str(text).split()
    if not words:
        return [""]
    lines: list[str] = []
    line = words[0]
    for word in words[1:]:
        candidate = f"{line} {word}"
        if text_width(candidate, font, size) <= max_width:
            line = candidate
        else:
            lines.append(line)
            line = word
    lines.append(line)
    return lines


def draw_text(c: canvas.Canvas, text: str, x: float, y: float, size: float = 11,
              font: str = "Tahoma", color=INK, align: str = "right") -> None:
    c.setFont(font, size)
    c.setFillColor(color)
    value = shaped(text) if has_arabic(text) else str(text)
    if align == "right":
        c.drawRightString(x, y, value)
    elif align == "center":
        c.drawCentredString(x, y, value)
    else:
        c.drawString(x, y, value)


def paragraph(c: canvas.Canvas, text: str, x_right: float, y_top: float, width: float,
              size: float = 11, leading: float | None = None, font: str = "Tahoma",
              color=INK, max_lines: int | None = None) -> float:
    leading = leading or size * 1.55
    lines = wrap_words(text, font, size, width)
    if max_lines:
        lines = lines[:max_lines]
    y = y_top
    for line in lines:
        draw_text(c, line, x_right, y, size, font, color, "right")
        y -= leading
    return y


def bullet_list(c: canvas.Canvas, items: list[str], x_right: float, y_top: float,
                width: float, size: float = 10.5, gap: float = 8, color=INK) -> float:
    y = y_top
    for item in items:
        lines = wrap_words(item, "Tahoma", size, width - 18)
        c.setFillColor(GOLD)
        c.circle(x_right - 4, y + 3, 2.7, fill=1, stroke=0)
        for index, line in enumerate(lines):
            draw_text(c, line, x_right - 14, y, size, "Tahoma", color, "right")
            y -= size * 1.5
        y -= gap
    return y


def rounded(c: canvas.Canvas, x: float, y: float, w: float, h: float,
            fill=white, stroke=LINE, radius: float = 8, line_width: float = 0.8) -> None:
    c.setFillColor(fill)
    c.setStrokeColor(stroke)
    c.setLineWidth(line_width)
    c.roundRect(x, y, w, h, radius, fill=1, stroke=1)


def page_base(c: canvas.Canvas, title: str, page_num: int, doc_label: str,
              accent=GREEN, dark: bool = False) -> None:
    c.setFillColor(GREEN if dark else BG)
    c.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
    if dark:
        return
    c.setFillColor(accent)
    c.rect(0, PAGE_H - 18, PAGE_W, 18, fill=1, stroke=0)
    c.setFillColor(GOLD)
    c.rect(PAGE_W - 116, PAGE_H - 18, 116, 18, fill=1, stroke=0)
    draw_text(c, f"AL AHMAD / {page_num:02d}", 42, PAGE_H - 52, 7.5, "Tahoma-Bold", MUTED, "left")
    draw_text(c, title, PAGE_W - 42, PAGE_H - 55, 21, "Tahoma-Bold", GREEN)
    c.setFillColor(GOLD)
    c.rect(PAGE_W - 112, PAGE_H - 68, 70, 3, fill=1, stroke=0)
    c.setStrokeColor(LINE)
    c.line(42, 34, PAGE_W - 42, 34)
    draw_text(c, doc_label, PAGE_W - 42, 18, 7.5, "Tahoma", MUTED)
    draw_text(c, f"{page_num:02d}", 42, 18, 8, "Tahoma-Bold", GREEN, "left")


def section_kicker(c: canvas.Canvas, text: str, x_right: float, y: float, color=GREEN_2) -> None:
    rounded(c, x_right - 116, y - 8, 116, 24, fill=color, stroke=color, radius=5)
    draw_text(c, text, x_right - 58, y, 8.5, "Tahoma-Bold", white, "center")


def stat_card(c: canvas.Canvas, x: float, y: float, w: float, h: float,
              number: str, label: str, color=GREEN) -> None:
    rounded(c, x, y, w, h, fill=white, stroke=LINE, radius=8)
    draw_text(c, number, x + w - 16, y + h - 30, 22, "Tahoma-Bold", color)
    paragraph(c, label, x + w - 16, y + h - 52, w - 32, 8.5, 12, "Tahoma", MUTED, 2)


def feature_card(c: canvas.Canvas, x: float, y: float, w: float, h: float,
                 index: str, title: str, body: str, accent=GREEN) -> None:
    rounded(c, x, y, w, h, fill=white, stroke=LINE, radius=8)
    c.setFillColor(accent)
    c.circle(x + w - 28, y + h - 27, 15, fill=1, stroke=0)
    draw_text(c, index, x + w - 28, y + h - 31, 9, "Tahoma-Bold", white, "center")
    draw_text(c, title, x + w - 52, y + h - 25, 11, "Tahoma-Bold", INK)
    paragraph(c, body, x + w - 18, y + h - 52, w - 36, 8.5, 12, "Tahoma", MUTED, 5)


def image_contain(c: canvas.Canvas, path: Path, x: float, y: float, w: float, h: float) -> None:
    image = ImageReader(str(path))
    iw, ih = image.getSize()
    scale = min(w / iw, h / ih)
    dw, dh = iw * scale, ih * scale
    c.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh, mask="auto")


def draw_qr(c: canvas.Canvas, x: float, y: float, size: float) -> None:
    qr = QrCodeWidget(PUBLIC_URL)
    qr.barFillColor = GREEN
    qr.barStrokeColor = GREEN
    bounds = qr.getBounds()
    width = bounds[2] - bounds[0]
    height = bounds[3] - bounds[1]
    scale = min(size / width, size / height)
    drawing = Drawing(size, size, transform=[scale, 0, 0, scale, 0, 0])
    drawing.add(qr)
    renderPDF.draw(drawing, c, x, y)


def qr_panel(c: canvas.Canvas, x: float, y: float, w: float = 215, h: float = 106,
             dark_background: bool = True) -> None:
    fill = Color(1, 1, 1, alpha=0.08) if dark_background else white
    stroke = Color(1, 1, 1, alpha=0.24) if dark_background else GOLD
    rounded(c, x, y, w, h, fill=fill, stroke=stroke, radius=8)
    rounded(c, x + 10, y + 11, 84, 84, fill=white, stroke=white, radius=5)
    draw_qr(c, x + 17, y + 18, 70)
    label_color = white if dark_background else GREEN
    muted_color = HexColor("#DDEBE5") if dark_background else MUTED
    draw_text(c, "جرّب التطبيق الآن", x + w - 13, y + 70, 10, "Tahoma-Bold", GOLD if dark_background else GREEN)
    paragraph(c, "امسح الرمز بكاميرا الهاتف", x + w - 13, y + 47, w - 120, 7.8, 11, "Tahoma", muted_color, 2)
    draw_text(c, "LIVE", x + w - 13, y + 18, 7, "Tahoma-Bold", label_color)


def phone_mockup(c: canvas.Canvas, path: Path, x: float, y: float, w: float, h: float) -> None:
    c.setFillColor(HexColor("#13201D"))
    c.roundRect(x, y, w, h, 22, fill=1, stroke=0)
    c.setFillColor(white)
    c.roundRect(x + 6, y + 6, w - 12, h - 12, 17, fill=1, stroke=0)
    image_contain(c, path, x + 9, y + 17, w - 18, h - 34)
    c.setFillColor(HexColor("#13201D"))
    c.roundRect(x + w / 2 - 25, y + h - 12, 50, 5, 2.5, fill=1, stroke=0)


def prepare_phone_crop(source: Path, destination: Path, aspect: float) -> None:
    with Image.open(source) as image:
        image = image.convert("RGB")
        target_width = min(image.width, int(image.height * aspect))
        content_right = min(image.width, int(image.width * 0.885))
        left = max(0, content_right - target_width)
        image.crop((left, 0, left + target_width, image.height)).save(destination, quality=94)


def flow_step(c: canvas.Canvas, x: float, y: float, w: float, number: str,
              title: str, body: str, accent=GREEN) -> None:
    rounded(c, x, y, w, 94, fill=white, stroke=LINE, radius=8)
    c.setFillColor(accent)
    c.circle(x + w - 28, y + 66, 16, fill=1, stroke=0)
    draw_text(c, number, x + w - 28, y + 61.5, 9, "Tahoma-Bold", white, "center")
    draw_text(c, title, x + w - 52, y + 69, 10, "Tahoma-Bold", INK)
    paragraph(c, body, x + w - 18, y + 46, w - 36, 8, 11.5, "Tahoma", MUTED, 4)


def cover(c: canvas.Canvas, document_title: str, subtitle: str, label: str) -> None:
    page_base(c, "", 0, "", dark=True)
    c.setFillColor(GREEN_2)
    c.circle(82, PAGE_H - 90, 150, fill=1, stroke=0)
    c.setFillColor(Color(0.89, 0.72, 0.30, alpha=0.16))
    c.circle(PAGE_W - 20, 70, 210, fill=1, stroke=0)
    c.setFillColor(GOLD)
    c.rect(PAGE_W - 40, 0, 40, PAGE_H, fill=1, stroke=0)
    rounded(c, PAGE_W - 205, PAGE_H - 220, 145, 145, fill=white, stroke=GOLD, radius=18, line_width=2)
    image_contain(c, APP_ICON, PAGE_W - 195, PAGE_H - 210, 125, 125)
    section_kicker(c, label, PAGE_W - 60, PAGE_H - 265, GOLD)
    draw_text(c, document_title, PAGE_W - 60, PAGE_H - 330, 30, "Tahoma-Bold", white)
    paragraph(c, subtitle, PAGE_W - 60, PAGE_H - 375, 445, 14, 23, "Tahoma", HexColor("#E8F1EC"), 4)
    c.setStrokeColor(Color(1, 1, 1, alpha=0.25))
    c.line(60, 170, PAGE_W - 60, 170)
    draw_text(c, "إعداد وتصميم وتطوير التطبيق", PAGE_W - 60, 137, 10, "Tahoma", GOLD_PALE)
    draw_text(c, "نور مهند أحمد", PAGE_W - 60, 102, 20, "Tahoma-Bold", white)
    qr_panel(c, 58, 48)
    draw_text(c, "EDITION 2026", 58, 31, 7, "Tahoma-Bold", GOLD, "left")


def creator_page(c: canvas.Canvas, page_num: int, doc_label: str) -> None:
    page_base(c, "", page_num, doc_label, dark=True)
    c.setFillColor(GOLD)
    c.rect(0, PAGE_H - 18, PAGE_W, 18, fill=1, stroke=0)
    c.setFillColor(GREEN_2)
    c.circle(PAGE_W - 30, 40, 220, fill=1, stroke=0)
    image_contain(c, APP_ICON, 62, PAGE_H - 202, 118, 118)
    draw_text(c, "صاحبة الفكرة ومطوّرة تطبيق الأحمد", PAGE_W - 58, PAGE_H - 145, 13, "Tahoma", GOLD_PALE)
    draw_text(c, "نور مهند أحمد", PAGE_W - 58, PAGE_H - 202, 32, "Tahoma-Bold", white)
    c.setStrokeColor(GOLD)
    c.setLineWidth(2)
    c.line(58, PAGE_H - 232, PAGE_W - 58, PAGE_H - 232)
    credentials = [
        "خريجة الأمن السيبراني - جامعة بابل",
        "باحثة في الذكاء الاصطناعي والأمن السيبراني | عضوة IEEE | مُراجِعة علمية ضمن اللجان الفنية للبرامج (TPC)",
        "مؤلفة منشورة لدى IEEE | سفيرة IEEE Region 8 Entrepreneurship Week 2026 - العراق | سفيرة IEEE WIE - العراق",
    ]
    y = PAGE_H - 286
    for index, item in enumerate(credentials, 1):
        c.setFillColor(GOLD)
        c.circle(PAGE_W - 78, y + 5, 5, fill=1, stroke=0)
        y = paragraph(c, item, PAGE_W - 98, y, PAGE_W - 166, 12 if index == 1 else 10.2,
                      18, "Tahoma-Bold" if index == 1 else "Tahoma", white, 3) - 20
    rounded(c, 58, 70, PAGE_W - 116, 112, fill=Color(1, 1, 1, alpha=0.06),
            stroke=Color(1, 1, 1, alpha=0.20), radius=8)
    rounded(c, 70, 82, 82, 82, fill=white, stroke=white, radius=5)
    draw_qr(c, 77, 89, 68)
    draw_text(c, "تطبيق الأحمد", PAGE_W - 82, 145, 14, "Tahoma-Bold", GOLD)
    paragraph(c, "تقنية إنسانية توظّف التحول الرقمي لحماية الحاج، تمكين فرق الخدمة، وتقديم رحلة أكثر أماناً وتنظيماً.",
              PAGE_W - 82, 118, PAGE_W - 260, 9.2, 14, "Tahoma", HexColor("#E8F1EC"), 3)
    draw_text(c, "امسح الرمز لتجربة التطبيق", PAGE_W - 82, 84, 8, "Tahoma-Bold", white)


def build_marketing() -> None:
    c = canvas.Canvas(str(MARKETING_PDF), pagesize=A4)
    c.setTitle("تطبيق الأحمد")
    c.setAuthor("نور مهند أحمد")

    cover(c, "تطبيق الأحمد", "منصة رقمية ذكية لإدارة رحلات الحج والعمرة، تعزّز سلامة الحجاج وتربطهم بالفرق الميدانية في لحظة الحاجة.", "منصة ذكية لخدمة الحجاج")
    c.showPage()

    page_base(c, "الفكرة والرؤية", 2, "تطبيق الأحمد")
    section_kicker(c, "قيمة إنسانية مدعومة بالتقنية", PAGE_W - 42, PAGE_H - 92)
    paragraph(c, "الأحمد هو منظومة تشغيل ميدانية تضع سلامة الحاج في المركز. يجمع التطبيق بين الاستجابة للطوارئ، إدارة الحملات، تحديد الموقع، التواصل، والمحتوى الإرشادي ضمن تجربة واحدة واضحة وسهلة.", PAGE_W - 42, PAGE_H - 135, PAGE_W - 84, 13, 21, "Tahoma", INK, 5)
    cards_y = 410
    gap = 10
    card_w = (PAGE_W - 84 - 3 * gap) / 4
    stats = [
        ("5", "أدوار بصلاحيات وتجارب مخصصة"),
        ("2", "أنواع بلاغات عاجلة للتوهان والصحة"),
        ("24/7", "جاهزية رقمية لمتابعة الرحلة"),
        ("AR/EN", "واجهة عربية وإنجليزية"),
    ]
    for index, (number, label) in enumerate(stats):
        stat_card(c, 42 + index * (card_w + gap), cards_y, card_w, 106, number, label, [GREEN, RED, BLUE, PURPLE][index])
    rounded(c, 42, 105, PAGE_W - 84, 258, fill=GREEN, stroke=GREEN, radius=10)
    draw_text(c, "الرؤية", PAGE_W - 66, 323, 16, "Tahoma-Bold", GOLD)
    paragraph(c, "أن تصبح منصة الأحمد رفيقاً رقمياً موثوقاً لكل حاج وفريق خدمة، بحيث تقلّ مدة الاستجابة، تتحسن الرؤية التشغيلية، وتصبح المعلومة الصحيحة متاحة للشخص الصحيح في الوقت الصحيح.", PAGE_W - 66, 289, PAGE_W - 132, 12, 20, "Tahoma", white, 5)
    draw_text(c, "الوعد الأساسي", PAGE_W - 66, 198, 13, "Tahoma-Bold", GOLD_PALE)
    bullet_list(c, ["طلب مساعدة واضح من الحاج بضغطة واحدة.", "تنبيه فوري للفريق المرتبط بالحملة.", "موقع ومسار وصول سريع عبر خرائط Google.", "إدارة مركزية للحسابات والحملات والبيانات."], PAGE_W - 66, 168, PAGE_W - 132, 9.5, 5, white)
    c.showPage()

    page_base(c, "منظومة أدوار متكاملة", 3, "تطبيق الأحمد")
    paragraph(c, "كل مستخدم يدخل باسمه وكلمة مروره، ثم يفتح التطبيق تلقائياً على الواجهة والصلاحيات المناسبة لدوره.", PAGE_W - 42, PAGE_H - 92, PAGE_W - 84, 11.5, 18, "Tahoma", MUTED, 3)
    roles = [
        ("01", "مديرة المنصة", "تحكم كامل بالحسابات، الأدوار، الحملات، بيانات الحجاج، التعديل والإيقاف والحذف.", GREEN),
        ("02", "المتعهد", "رؤية بلاغات الحملة، مواقع الحجاج، تحديث الحالة، إنهاء البلاغ وفتح مسار الوصول.", BLUE),
        ("03", "المرشد", "متابعة الحجاج والبلاغات والتنبيهات الميدانية والتواصل السريع ضمن حملته.", PURPLE),
        ("04", "المرشدة", "نفس أدوات الاستجابة الميدانية مع حساب مستقل وصلاحيات مرتبطة بالحملة.", HexColor("#9A5C36")),
        ("05", "الحاج أو المعتمر", "طلب النجدة، مشاركة الموقع بموافقة، متابعة حالة البلاغ، الإرشادات والجداول.", RED),
    ]
    positions = [(302, 520), (42, 520), (302, 365), (42, 365), (172, 210)]
    for (idx, title, body, color), (x, y) in zip(roles, positions):
        feature_card(c, x, y, 251, 128, idx, title, body, color)
    c.setStrokeColor(GOLD)
    c.setLineWidth(2)
    c.line(PAGE_W / 2, 205, PAGE_W / 2, 176)
    rounded(c, 142, 93, PAGE_W - 284, 78, fill=GOLD_PALE, stroke=GOLD, radius=8)
    draw_text(c, "إدارة مركزية - استجابة ميدانية - تجربة حاج مبسطة", PAGE_W / 2, 129, 11, "Tahoma-Bold", GREEN, "center")
    c.showPage()

    page_base(c, "سلامة الحاج أولاً", 4, "تطبيق الأحمد", accent=RED)
    paragraph(c, "في الموقف الطارئ، كل ثانية مهمة. لذلك صُمّم مسار البلاغ ليكون مباشراً، مفهوماً، وقابلاً للمتابعة حتى الإغلاق.", PAGE_W - 42, PAGE_H - 92, PAGE_W - 84, 11.5, 18, "Tahoma", MUTED, 3)
    steps = [
        ("1", "إطلاق البلاغ", "الحاج يختار: أنا تائه أو حالة صحية، ويضيف ملاحظة عند الحاجة.", RED),
        ("2", "التقاط الموقع", "التطبيق يطلب الإذن ويلتقط الإحداثيات والدقة من الجهاز.", BLUE),
        ("3", "تنبيه الفريق", "إشعار عاجل يصل للمتعهد والمرشدين المرتبطين بالحملة.", GREEN),
        ("4", "الوصول والمتابعة", "فتح مسار Google Maps وتحديث المراحل حتى إنهاء البلاغ.", PURPLE),
    ]
    y = 548
    for i, item in enumerate(steps):
        flow_step(c, 42 + (i % 2) * 261, y - (i // 2) * 116, 251, *item)
    rounded(c, 42, 115, 511, 240, fill=GREEN, stroke=GREEN, radius=10)
    draw_text(c, "طبقات الاستجابة", PAGE_W - 66, 320, 16, "Tahoma-Bold", GOLD)
    bullet_list(c, [
        "Web Push بعنوان تنبيه عاجل مع بقاء الإشعار واهتزاز مدعوم.",
        "صوت متكرر داخل التطبيق للبلاغ الجديد حتى تحديث حالته.",
        "عرض اسم الحاج ونوع الحالة وموقعها ووقت الإنشاء.",
        "مسار قيادة واضح من موقع الفريق إلى موقع الحاج.",
        "اتصال مباشر وSMS كقنوات احتياطية من الجهاز.",
    ], PAGE_W - 66, 280, PAGE_W - 132, 9.4, 6, white)
    c.showPage()

    page_base(c, "قوة الإدارة والسيطرة", 5, "تطبيق الأحمد")
    section_kicker(c, "لوحة مديرة المنصة", PAGE_W - 42, PAGE_H - 92)
    paragraph(c, "تتحكم مديرة المنصة بهوية كل مستخدم ودوره وحملته. لا يختار المستخدم صلاحياته، بل يستلم حساباً مُداراً يفتح له تجربته الصحيحة تلقائياً.", PAGE_W - 42, PAGE_H - 136, PAGE_W - 84, 12, 19, "Tahoma", INK, 4)
    features = [
        ("01", "إدارة الحسابات", "إنشاء وتعديل وإيقاف وحذف الحسابات وتغيير الأدوار والحملات.", GREEN),
        ("02", "توليد كلمات المرور", "مُولّد عشوائي يساعد المديرة على إنشاء بيانات دخول قوية بسرعة.", BLUE),
        ("03", "البيانات الاختيارية", "رقم الهاتف، العمر، الجنس، المرض، والأدوية لدعم القرار الميداني.", RED),
        ("04", "إدارة الحملات", "إنشاء الحملة وتعديل الاسم والرمز والفندق ونقطة التجمع وحالتها.", PURPLE),
        ("05", "رؤية تشغيلية", "عرض الحجاج والبلاغات النشطة وطابور المزامنة ضمن لوحة واحدة.", HexColor("#9A5C36")),
        ("06", "حوكمة الصلاحيات", "واجهات وصلاحيات مختلفة بحسب الدور والحملة المرتبطة بالحساب.", GREEN_2),
    ]
    for index, item in enumerate(features):
        x = 42 + (index % 2) * 261
        y = 480 - (index // 2) * 135
        feature_card(c, x, y, 251, 116, *item)
    c.showPage()

    page_base(c, "تجربة رحلة متكاملة", 6, "تطبيق الأحمد")
    paragraph(c, "الأحمد لا يبدأ عند الطوارئ فقط؛ بل يرافق الحاج والفريق قبل الحركة وأثناءها وحتى نهاية الرحلة.", PAGE_W - 42, PAGE_H - 92, PAGE_W - 84, 11.5, 18, "Tahoma", MUTED, 3)
    feature_card(c, 302, 540, 251, 122, "01", "الجداول والإعلانات", "مواعيد الحركة والتجمع وتعليمات الحملة مع تتبع القراءة.", GREEN)
    feature_card(c, 42, 540, 251, 122, "02", "الفندق ونقطة التجمع", "فتح اتجاهات Google Maps إلى المواقع الأساسية للحملة.", BLUE)
    feature_card(c, 302, 397, 251, 122, "03", "مكتبة المحتوى", "المناسك، الأدعية، الصحة والسلامة ضمن أقسام منظمة.", PURPLE)
    feature_card(c, 42, 397, 251, 122, "04", "وضع كبار السن", "حجم أوضح وأزرار أكبر ومسارات استخدام بسيطة.", HexColor("#9A5C36"))
    feature_card(c, 302, 254, 251, 122, "05", "عمل دون اتصال", "تخزين محلي وكاش للتطبيق مع طابور مزامنة عند عودة الشبكة.", RED)
    feature_card(c, 42, 254, 251, 122, "06", "خصوصية وتحكم", "موافقة مشاركة الموقع وخيارات حذف البيانات والحساب.", GREEN_2)
    rounded(c, 42, 100, 511, 116, fill=GOLD_PALE, stroke=GOLD, radius=10)
    draw_text(c, "واجهة عربية RTL + English", PAGE_W - 66, 173, 15, "Tahoma-Bold", GREEN)
    paragraph(c, "لغة واضحة، ألوان عالية التباين، عناصر متجاوبة، وتثبيت كتطبيق مستقل على الشاشة الرئيسية.", PAGE_W - 66, 142, PAGE_W - 132, 10, 16, "Tahoma", INK, 3)
    c.showPage()

    page_base(c, "التطبيق كما يراه المستخدم", 7, "تطبيق الأحمد")
    phone_mockup(c, ALERTS_PHONE, 50, 142, 235, 505)
    phone_mockup(c, HOME_PHONE, 310, 142, 235, 505)
    rounded(c, 50, 86, 235, 42, fill=GREEN, stroke=GREEN, radius=8)
    draw_text(c, "لوحة البلاغات والاستجابة", 167.5, 102, 9.5, "Tahoma-Bold", white, "center")
    rounded(c, 310, 86, 235, 42, fill=GOLD_PALE, stroke=GOLD, radius=8)
    draw_text(c, "تجربة الحاج", 427.5, 102, 10, "Tahoma-Bold", GREEN, "center")
    c.showPage()

    page_base(c, "قيمة قابلة للقياس", 8, "تطبيق الأحمد")
    paragraph(c, "القيمة الحقيقية للمنصة تظهر عندما تتحول المعلومة إلى قرار، والبلاغ إلى استجابة، والإدارة إلى رؤية لحظية.", PAGE_W - 42, PAGE_H - 92, PAGE_W - 84, 11.5, 18, "Tahoma", MUTED, 3)
    rows = [
        ("الحاج", "وصول أسرع للمساعدة، طمأنينة، وإرشاد واضح طوال الرحلة."),
        ("المتعهد والمرشد", "بلاغات منظمة، موقع دقيق، مسار وصول، وحالة قابلة للتحديث."),
        ("إدارة الحملة", "سيطرة على الحسابات والبيانات وتوزيع الأدوار وربط الفرق."),
        ("الجهة المنظمة", "نموذج رقمي قابل للتوسع وتحسين جودة الخدمة والسلامة."),
    ]
    y = 570
    colors = [RED, BLUE, GREEN, PURPLE]
    for index, ((role, value), color) in enumerate(zip(rows, colors), 1):
        rounded(c, 42, y, 511, 92, fill=white, stroke=LINE, radius=8)
        c.setFillColor(color)
        c.rect(533, y, 20, 92, fill=1, stroke=0)
        draw_text(c, role, 513, y + 57, 12, "Tahoma-Bold", INK)
        paragraph(c, value, 513, y + 31, 430, 9.5, 14, "Tahoma", MUTED, 2)
        y -= 108
    rounded(c, 42, 96, 511, 80, fill=GREEN, stroke=GREEN, radius=8)
    draw_text(c, "النتيجة: رحلة أكثر أمناً، فريق أسرع، وإدارة أذكى", PAGE_W / 2, 128, 13, "Tahoma-Bold", white, "center")
    c.showPage()

    page_base(c, "جاهزية متعددة المنصات", 9, "تطبيق الأحمد")
    section_kicker(c, "من المتصفح إلى الهاتف", PAGE_W - 42, PAGE_H - 92)
    paragraph(c, "بنية الأحمد تسمح بتشغيل واجهة واحدة على الويب وتغليفها كتطبيق iPhone وAndroid، مع الاستفادة من خصائص الجهاز وروابط الخرائط والاتصال والإشعارات.", PAGE_W - 42, PAGE_H - 136, PAGE_W - 84, 12, 19, "Tahoma", INK, 4)
    platforms = [
        ("WEB", "PWA", "تثبيت مباشر من المتصفح، كاش، وعمل بواجهة مستقلة.", GREEN),
        ("iOS", "Capacitor + Xcode", "مشروع iPhone جاهز للمزامنة والبناء والتوقيع.", BLUE),
        ("AND", "Android", "تهيئة Capacitor ومسارات بناء Debug وRelease.", PURPLE),
    ]
    for index, (badge, title, body, color) in enumerate(platforms):
        x = 42 + index * 174
        rounded(c, x, 402, 164, 180, fill=white, stroke=LINE, radius=8)
        rounded(c, x + 16, 530, 55, 30, fill=color, stroke=color, radius=5)
        draw_text(c, badge, x + 43.5, 541, 8, "Tahoma-Bold", white, "center")
        draw_text(c, title, x + 148, 500, 12, "Tahoma-Bold", INK)
        paragraph(c, body, x + 148, 469, 132, 8.5, 13, "Tahoma", MUTED, 5)
    rounded(c, 42, 112, 511, 240, fill=GREEN_3, stroke=GREEN_2, radius=10)
    draw_text(c, "فرص التوسع", PAGE_W - 66, 316, 15, "Tahoma-Bold", GREEN)
    bullet_list(c, [
        "لوحات مؤشرات متقدمة لقياس زمن الاستجابة والحالات المتكررة.",
        "تكامل بوابات SMS والاتصال ومزودي الخرائط حسب الجهة.",
        "إطلاق رسمي عبر TestFlight وApp Store وGoogle Play.",
        "دعم حملات متعددة ومدن ومواسم ضمن نفس البنية.",
        "تقارير تشغيلية وتحليلات تساعد على التخطيط والوقاية.",
    ], PAGE_W - 66, 278, PAGE_W - 132, 9.5, 7, INK)
    c.showPage()

    creator_page(c, 10, "تطبيق الأحمد")
    c.save()


def tech_table(c: canvas.Canvas, rows: list[tuple[str, str, str]], x: float, y_top: float,
               widths: tuple[float, float, float], row_h: float = 52) -> float:
    headers = ("المكوّن", "التقنية", "وظيفتها في المشروع")
    total_w = sum(widths)
    x_positions = [x, x + widths[0], x + widths[0] + widths[1]]
    c.setFillColor(GREEN)
    c.rect(x, y_top - 34, total_w, 34, fill=1, stroke=0)
    for i, header in enumerate(headers):
        draw_text(c, header, x_positions[i] + widths[i] - 9, y_top - 21, 8.5, "Tahoma-Bold", white)
    y = y_top - 34
    for row_index, row in enumerate(rows):
        y -= row_h
        c.setFillColor(white if row_index % 2 == 0 else GREEN_3)
        c.rect(x, y, total_w, row_h, fill=1, stroke=0)
        c.setStrokeColor(LINE)
        c.rect(x, y, total_w, row_h, fill=0, stroke=1)
        for i, cell in enumerate(row):
            paragraph(c, cell, x_positions[i] + widths[i] - 9, y + row_h - 17, widths[i] - 18,
                      7.7 if i == 2 else 8.2, 11, "Tahoma-Bold" if i == 0 else "Tahoma", INK, 3)
    for xp in x_positions[1:]:
        c.setStrokeColor(LINE)
        c.line(xp, y, xp, y_top)
    return y


def build_technical() -> None:
    c = canvas.Canvas(str(TECHNICAL_PDF), pagesize=A4)
    c.setTitle("الأحمد - الوثيقة التقنية الشاملة")
    c.setAuthor("نور مهند أحمد")

    cover(c, "الوثيقة التقنية الشاملة", "توثيق بنية تطبيق الأحمد، لغات البرمجة، الواجهات، الخادم، قاعدة البيانات، الأمان، الإشعارات، الخرائط، التشغيل والاختبارات.", "الإصدار التقني")
    c.showPage()

    page_base(c, "نظرة معمارية", 2, "الوثيقة التقنية | تطبيق الأحمد")
    paragraph(c, "يعتمد التطبيق بنية متعددة الطبقات تشارك واجهة ويب واحدة بين المتصفح وiOS وAndroid، وتتصل بخادم Worker وقاعدة بيانات D1 عبر واجهات API محمية.", PAGE_W - 42, PAGE_H - 92, PAGE_W - 84, 11.5, 18, "Tahoma", MUTED, 4)
    layers = [
        ("واجهة المستخدم", "HTML + CSS + JavaScript", GREEN),
        ("طبقة الجهاز", "PWA + Service Worker + Capacitor", BLUE),
        ("واجهة الخدمات", "REST-like JSON API", PURPLE),
        ("الخادم", "JavaScript Worker Runtime", HexColor("#9A5C36")),
        ("البيانات", "D1 / SQLite + Drizzle Schema", RED),
    ]
    y = 590
    for index, (title, tech, color) in enumerate(layers):
        rounded(c, 105, y, 385, 68, fill=white, stroke=LINE, radius=8)
        c.setFillColor(color)
        c.rect(470, y, 20, 68, fill=1, stroke=0)
        draw_text(c, title, 450, y + 40, 11, "Tahoma-Bold", INK)
        draw_text(c, tech, 450, y + 19, 8.5, "Tahoma", MUTED)
        if index < len(layers) - 1:
            c.setStrokeColor(GOLD)
            c.setLineWidth(2)
            c.line(PAGE_W / 2, y, PAGE_W / 2, y - 24)
        y -= 92
    rounded(c, 42, 96, 511, 70, fill=GREEN, stroke=GREEN, radius=8)
    draw_text(c, "الهدف المعماري: مشاركة أكبر قدر من الكود مع فصل الصلاحيات والبيانات ومسارات النشر", PAGE_W / 2, 124, 10.5, "Tahoma-Bold", white, "center")
    c.showPage()

    page_base(c, "اللغات والتقنيات المستخدمة", 3, "الوثيقة التقنية | تطبيق الأحمد")
    rows = [
        ("الواجهة", "HTML5", "هيكل التطبيق، العناصر الدلالية، ونقطة تحميل الواجهة."),
        ("التصميم", "CSS3", "RTL، التجاوب، التباين، وضع كبار السن، وتنسيق المكونات."),
        ("المنطق", "JavaScript ES Modules", "الحالة، العرض، الأحداث، API، الخرائط، GPS والصوت."),
        ("المخطط", "TypeScript", "تعريف جداول Drizzle وأنواع حقول قاعدة البيانات."),
        ("البيانات", "SQL / SQLite", "المخططات، الفهارس، الترحيلات، والاستعلامات المستمرة."),
        ("iPhone", "Swift", "مضيف Capacitor الأصلي وتهيئة دورة حياة تطبيق iOS."),
        ("الأتمتة", "Shell + Node.js", "البناء، النسخ، المزامنة، التهيئة والاختبارات."),
    ]
    tech_table(c, rows, 42, PAGE_H - 92, (95, 145, 271), 67)
    rounded(c, 42, 82, 511, 60, fill=GOLD_PALE, stroke=GOLD, radius=8)
    draw_text(c, "Capacitor 7.6.8 | Drizzle ORM 0.45.2 | Node Test Runner", PAGE_W / 2, 105, 9.5, "Tahoma-Bold", GREEN, "center")
    c.showPage()

    page_base(c, "طبقة الواجهة وتجربة الاستخدام", 4, "الوثيقة التقنية | تطبيق الأحمد")
    feature_card(c, 302, 542, 251, 120, "01", "عرض قائم على الحالة", "دالة عرض مركزية تولّد الشاشة حسب الجلسة والدور والحالة الحالية.", GREEN)
    feature_card(c, 42, 542, 251, 120, "02", "واجهة ثنائية اللغة", "قاموس عربي/إنجليزي واتجاه RTL افتراضي مع تبديل مباشر.", BLUE)
    feature_card(c, 302, 402, 251, 120, "03", "نماذج محفوظة", "الحفاظ على مسودات الحقول أثناء إعادة العرض لمنع فقدان المدخلات.", PURPLE)
    feature_card(c, 42, 402, 251, 120, "04", "تصميم متجاوب", "تخطيط Mobile-first، عناصر عالية التباين، وأبعاد لمس مناسبة.", HexColor("#9A5C36"))
    feature_card(c, 302, 262, 251, 120, "05", "حالة محلية", "localStorage للبيانات غير الحساسة وsessionStorage لرمز الجلسة.", RED)
    feature_card(c, 42, 262, 251, 120, "06", "تكامل خصائص الجهاز", "Geolocation، Notification، PushManager وروابط التطبيقات الخارجية.", GREEN_2)
    rounded(c, 42, 100, 511, 120, fill=GREEN_3, stroke=GREEN_2, radius=8)
    draw_text(c, "ملفات الواجهة الأساسية", PAGE_W - 64, 185, 13, "Tahoma-Bold", GREEN)
    bullet_list(c, ["index.html - غلاف التطبيق ونقاط التحميل.", "src/styles.css - نظام التصميم والاستجابة.", "src/app.js - الحالة والواجهات والأحداث والتكاملات.", "manifest.webmanifest - تعريف التطبيق القابل للتثبيت."], PAGE_W - 64, 157, PAGE_W - 128, 8.8, 4, INK)
    c.showPage()

    page_base(c, "الخادم وواجهات API", 5, "الوثيقة التقنية | تطبيق الأحمد")
    paragraph(c, "الخادم يعمل كـ Worker متوافق مع بيئة Cloudflare، ويقدّم JSON APIs مرتبطة بجلسة المستخدم ودوره وحملته.", PAGE_W - 42, PAGE_H - 92, PAGE_W - 84, 11, 17, "Tahoma", MUTED, 3)
    endpoints = [
        ("المصادقة", "/auth/login | /auth/change-password", "دخول، إصدار جلسة، وتغيير كلمة المرور."),
        ("المزامنة", "/state | /health", "حالة النظام والبيانات المصرح بها للمستخدم."),
        ("الإدارة", "/admin/accounts | /admin/campaigns", "CRUD للحسابات والحملات بصلاحية Admin."),
        ("البلاغات", "/alerts | /alerts/:id", "إنشاء البلاغ وتحديث المرحلة وإنهاؤه."),
        ("الإشعارات", "/push/public-key | /push/subscription", "تسجيل وإلغاء اشتراك Web Push."),
        ("الحاج", "/profiles | /reads | /account", "الملف، تتبع القراءة، وحذف الحساب."),
    ]
    tech_table(c, endpoints, 42, PAGE_H - 138, (100, 205, 206), 70)
    c.showPage()

    page_base(c, "قاعدة البيانات ونموذج المعلومات", 6, "الوثيقة التقنية | تطبيق الأحمد")
    paragraph(c, "تُدار البنية باستخدام Drizzle ORM وترحيلات SQL، وتُخزّن في D1 المتوافق مع SQLite. الفهارس مركّزة على الأدوار والحملات والبلاغات والاشتراكات.", PAGE_W - 42, PAGE_H - 92, PAGE_W - 84, 10.5, 17, "Tahoma", MUTED, 4)
    tables = [
        ("accounts", "بيانات الدخول والدور والحملة والهاتف والحقول الصحية وحالة الحساب."),
        ("campaigns", "اسم الحملة ورمزها والفندق ونقطة التجمع وإحداثياتهما."),
        ("alerts", "النوع والمالك والحملة والموقع والدقة والمرحلة وحالة الإغلاق."),
        ("profiles", "اسم الحاج وجوازه وغرفته وبيانات الاتصال والحالة."),
        ("push_subscriptions", "نقاط Web Push ومفاتيح التشفير مرتبطة بالمستخدم."),
        ("reads", "سجل قراءة الإعلانات بمفتاح مركب للمستخدم والإعلان."),
        ("users", "سجل دخول مبسط وتاريخ آخر دخول ورمز المجموعة."),
    ]
    for index, (name, desc) in enumerate(tables):
        col = index % 2
        row = index // 2
        x = 42 + col * 261
        y = 548 - row * 118
        rounded(c, x, y, 251, 98, fill=white, stroke=LINE, radius=8)
        rounded(c, x + 16, y + 54, 104, 25, fill=GREEN if col == 0 else BLUE, stroke=GREEN if col == 0 else BLUE, radius=4)
        draw_text(c, name, x + 68, y + 63, 8, "Tahoma-Bold", white, "center")
        paragraph(c, desc, x + 233, y + 43, 215, 8.2, 11.5, "Tahoma", MUTED, 3)
    c.showPage()

    page_base(c, "المصادقة والأمان", 7, "الوثيقة التقنية | تطبيق الأحمد", accent=BLUE)
    security = [
        ("01", "تجزئة كلمات المرور", "PBKDF2-SHA256 مع Salt عشوائي منفصل و100,000 دورة اشتقاق.", BLUE),
        ("02", "جلسات موقعة", "رمز جلسة موقّع HMAC-SHA256 بصلاحية سبعة أيام.", GREEN),
        ("03", "مقاومة التخمين", "قفل الحساب عشر دقائق بعد خمس محاولات دخول فاشلة.", RED),
        ("04", "تحكم بالأدوار", "إعادة قراءة الحساب النشط والدور من قاعدة البيانات لكل طلب محمي.", PURPLE),
        ("05", "قيود الإدخال", "تحقق من الاسم والدور والعمر والإحداثيات وحجم الطلب حتى 128KB.", HexColor("#9A5C36")),
        ("06", "حماية النقل", "CORS محدد، no-store للـAPI، وأسرار التشغيل خارج ملفات المصدر.", GREEN_2),
    ]
    for index, item in enumerate(security):
        feature_card(c, 302 if index % 2 == 0 else 42, 542 - (index // 2) * 142, 251, 122, *item)
    rounded(c, 42, 90, 511, 102, fill=BLUE_PALE, stroke=BLUE, radius=8)
    draw_text(c, "مبدأ الصلاحية الأقل", PAGE_W - 64, 155, 12.5, "Tahoma-Bold", BLUE)
    paragraph(c, "الحاج يرى بياناته وبلاغاته فقط، الفريق يرى حملة حسابه، والمديرة وحدها تصل إلى إدارة الحسابات والحملات.", PAGE_W - 64, 127, PAGE_W - 128, 9.5, 15, "Tahoma", INK, 3)
    c.showPage()

    page_base(c, "دورة البلاغ والموقع والخرائط", 8, "الوثيقة التقنية | تطبيق الأحمد", accent=RED)
    steps = [
        ("1", "موافقة الموقع", "لا تُلتقط الإحداثيات إلا مع تفعيل موافقة المشاركة.", BLUE),
        ("2", "إنشاء البلاغ", "POST /alerts يحمل النوع والملاحظات والموقع والحملة.", RED),
        ("3", "توزيع التنبيه", "استعلام اشتراكات متعهدي ومرشدي الحملة وإرسال Push عالي الأولوية.", GREEN),
        ("4", "معالجة ميدانية", "PUT /alerts/:id يرفع المرحلة أو ينهي البلاغ.", PURPLE),
    ]
    for index, item in enumerate(steps):
        flow_step(c, 42 + (index % 2) * 261, 542 - (index // 2) * 116, 251, *item)
    rounded(c, 42, 175, 511, 215, fill=GREEN, stroke=GREEN, radius=10)
    draw_text(c, "تفاصيل تقنية للاستجابة", PAGE_W - 66, 354, 14, "Tahoma-Bold", GOLD)
    bullet_list(c, [
        "Google Maps Universal Directions: destination + origin الاختياري + travelmode=driving.",
        "تشفير حمولة Push بتنسيق aes128gcm عبر ECDH P-256 وAES-GCM.",
        "توثيق VAPID بتوقيع ES256 وTTL لمدة 24 ساعة وUrgency عالية.",
        "Service Worker يعرض إشعاراً ثابتاً مع renotify والاهتزاز المدعوم.",
        "Web Audio يولّد نغمة متكررة داخل التطبيق حتى استلام البلاغ.",
    ], PAGE_W - 66, 320, PAGE_W - 132, 8.7, 5, white)
    rounded(c, 42, 92, 511, 62, fill=RED_PALE, stroke=RED, radius=8)
    paragraph(c, "قيد منصة: استمرار الصوت على شاشة قفل iPhone يحتاج تطبيقاً أصلياً وصلاحية Apple Critical Alerts؛ نسخة PWA تعرض إشعار النظام وتشغّل التكرار داخل التطبيق.", PAGE_W - 64, 126, PAGE_W - 128, 8.5, 13, "Tahoma", RED, 3)
    c.showPage()

    page_base(c, "العمل دون اتصال والمزامنة", 9, "الوثيقة التقنية | تطبيق الأحمد")
    paragraph(c, "تستخدم المنصة استراتيجية Offline-first للحفاظ على الوصول إلى الواجهة وتسجيل الإجراءات عند ضعف الشبكة، ثم محاولة مزامنتها عند عودة الاتصال.", PAGE_W - 42, PAGE_H - 92, PAGE_W - 84, 11, 18, "Tahoma", MUTED, 4)
    flow = [
        ("واجهة محلية", "حالة التطبيق واللغة والمسودات محفوظة محلياً."),
        ("Service Worker", "كاش للأصول الأساسية وإدارة النسخة v23."),
        ("طابور إجراءات", "يحفظ POST/PUT/DELETE غير المرسلة مؤقتاً."),
        ("عودة الشبكة", "حدث online يشغّل المزامنة وتحديث الحالة."),
        ("الخادم", "يعيد النسخة المصرح بها للمستخدم والحملة."),
    ]
    y = 590
    for index, (title, body) in enumerate(flow, 1):
        rounded(c, 86, y, 423, 72, fill=white, stroke=LINE, radius=8)
        c.setFillColor(GREEN if index % 2 else BLUE)
        c.circle(478, y + 36, 17, fill=1, stroke=0)
        draw_text(c, str(index), 478, y + 31.5, 9, "Tahoma-Bold", white, "center")
        draw_text(c, title, 447, y + 43, 10.5, "Tahoma-Bold", INK)
        paragraph(c, body, 447, y + 20, 335, 8.3, 11.5, "Tahoma", MUTED, 2)
        y -= 90
    rounded(c, 42, 98, 511, 70, fill=GOLD_PALE, stroke=GOLD, radius=8)
    draw_text(c, "المزامنة تعزز الاستمرارية، ولا تستبدل اتصال الشبكة عند إرسال Push أو تحديث البيانات بين الأجهزة.", PAGE_W / 2, 126, 8.7, "Tahoma-Bold", GREEN, "center")
    c.showPage()

    page_base(c, "iOS وAndroid والنشر", 10, "الوثيقة التقنية | تطبيق الأحمد")
    rows = [
        ("PWA", "manifest + service worker", "تثبيت على الشاشة الرئيسية وتشغيل Standalone."),
        ("Capacitor", "com.alahmad.app", "غلاف أصلي ينسخ واجهة webDir إلى مشاريع الأجهزة."),
        ("iOS", "Xcode Workspace + Swift", "أيقونة، Launch Screen، Info.plist، وتوقيع فريق Apple."),
        ("Android", "Gradle project", "مسارات Debug وRelease وفتح المشروع في Android Studio."),
        ("Hosting", "Sites Worker + D1", "نشر HTTPS للواجهة والخادم وقاعدة البيانات."),
        ("Build", "npm scripts", "prepare:web، site:build، ios:sync وبناء المنصات."),
    ]
    tech_table(c, rows, 42, PAGE_H - 92, (90, 180, 241), 72)
    rounded(c, 42, 92, 511, 96, fill=GREEN_3, stroke=GREEN_2, radius=8)
    draw_text(c, "متطلبات المتاجر", PAGE_W - 64, 154, 12, "Tahoma-Bold", GREEN)
    paragraph(c, "Apple Developer وGoogle Play Console، توقيع Release، سياسة خصوصية عامة، بيانات المالك، وصف وصور المتجر، ومراجعة صلاحيات الموقع والإشعارات.", PAGE_W - 64, 126, PAGE_W - 128, 9, 14, "Tahoma", INK, 3)
    c.showPage()

    page_base(c, "الجودة والاختبارات وحدود الإصدار", 11, "الوثيقة التقنية | تطبيق الأحمد")
    section_kicker(c, "اختبارات آلية حالية", PAGE_W - 42, PAGE_H - 92)
    tests = [
        ("API", "إدارة الحملات مع عزل بلاغات الحاج داخل الحملة."),
        ("Web Push", "تشفير وفك حمولة aes128gcm بصورة صحيحة."),
        ("VAPID", "التحقق من توقيع رمز P-256 المستخدم للإرسال."),
    ]
    for index, (title, body) in enumerate(tests):
        stat_card(c, 42 + index * 174, 524, 164, 110, title, body, [GREEN, BLUE, PURPLE][index])
    draw_text(c, "حدود معروفة وخطوات التحويل إلى منتج تجاري", PAGE_W - 42, 475, 13, "Tahoma-Bold", INK)
    limits = [
        "التوقيع والنشر الرسمي في App Store وGoogle Play يحتاجان حسابات المطور والمواد القانونية.",
        "الاتصال وSMS يستخدمان روابط الجهاز حالياً؛ التكامل الآلي يحتاج مزود اتصالات وبوابة رسائل.",
        "Google Maps يعمل عبر رابط اتجاهات عالمي؛ SDK مخصص يحتاج مفتاحاً وسياسة فوترة.",
        "تنبيه شاشة القفل في PWA تحكمه أنظمة التشغيل؛ Critical Alerts على iOS يتطلب موافقة Apple.",
        "يوصى بإضافة مراقبة، نسخ احتياطية، سجل تدقيق، اختبارات واجهة E2E، وخطة استجابة للحوادث.",
    ]
    bullet_list(c, limits, PAGE_W - 42, 440, PAGE_W - 84, 9.2, 10, INK)
    rounded(c, 42, 98, 511, 92, fill=GREEN, stroke=GREEN, radius=8)
    draw_text(c, "الحالة الحالية", PAGE_W - 64, 158, 12, "Tahoma-Bold", GOLD)
    paragraph(c, "نسخة منشورة قابلة للتجربة، مع خادم وقاعدة بيانات وإشعارات Web Push ومشروع iOS متزامن، ومهيأة لاستكمال إجراءات المتاجر والتوسع التشغيلي.", PAGE_W - 64, 130, PAGE_W - 128, 9.2, 14, "Tahoma", white, 3)
    c.showPage()

    page_base(c, "خريطة ملفات المشروع", 12, "الوثيقة التقنية | تطبيق الأحمد")
    file_rows = [
        ("index.html", "نقطة دخول الواجهة وتحميل الأصول."),
        ("src/app.js", "منطق التطبيق، الأدوار، البلاغات والتكاملات."),
        ("src/styles.css", "نظام التصميم والتجاوب والوصول."),
        ("service-worker.js", "الكاش واستقبال وإظهار Web Push."),
        ("server/sites-worker.js", "API الإنتاج، الأمان، D1 وWeb Push."),
        ("db/schema.ts", "جداول Drizzle والفهارس والحقول."),
        ("drizzle/*.sql", "ترحيلات قاعدة البيانات المتعاقبة."),
        ("ios/App", "مشروع Xcode والغلاف الأصلي والأصول."),
        ("scripts", "البناء والمزامنة وتجهيز المنصات."),
        ("tests", "اختبارات API والتشفير والتوقيع."),
    ]
    y = 638
    for index, (path, desc) in enumerate(file_rows):
        x = 42 if index % 2 == 0 else 302
        if index % 2 == 0 and index:
            y -= 102
        rounded(c, x, y - 80, 251, 82, fill=white, stroke=LINE, radius=8)
        draw_text(c, path, x + 233, y - 26, 8.7, "Tahoma-Bold", GREEN)
        paragraph(c, desc, x + 233, y - 48, 215, 7.9, 11, "Tahoma", MUTED, 2)
    rounded(c, 42, 86, 511, 54, fill=GOLD_PALE, stroke=GOLD, radius=8)
    draw_text(c, f"الرابط التشغيلي: {PUBLIC_URL}", PAGE_W / 2, 107, 8.3, "Tahoma-Bold", GREEN, "center")
    c.showPage()

    creator_page(c, 13, "الوثيقة التقنية | تطبيق الأحمد")
    c.save()


if __name__ == "__main__":
    prepare_phone_crop(HOME_SCREEN, HOME_PHONE, 0.52)
    prepare_phone_crop(ALERTS_SCREEN, ALERTS_PHONE, 0.55)
    build_marketing()
    build_technical()
    print(MARKETING_PDF)
    print(TECHNICAL_PDF)
