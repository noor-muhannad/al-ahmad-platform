from __future__ import annotations

from pathlib import Path
import sys

SYSTEM_SITE = "/Library/Frameworks/Python.framework/Versions/3.13/lib/python3.13/site-packages"
if SYSTEM_SITE not in sys.path:
    sys.path.append(SYSTEM_SITE)

from reportlab.lib.colors import Color, HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from build_project_pdfs import (  # noqa: E402
    ALERTS_PHONE,
    ALERTS_SCREEN,
    APP_ICON,
    BG,
    BLUE,
    GOLD,
    GOLD_PALE,
    GREEN,
    GREEN_2,
    GREEN_3,
    HOME_PHONE,
    HOME_SCREEN,
    INK,
    LINE,
    MUTED,
    PAGE_H,
    PAGE_W,
    PURPLE,
    RED,
    RED_PALE,
    bullet_list,
    draw_qr,
    draw_text,
    feature_card,
    flow_step,
    image_contain,
    page_base,
    paragraph,
    phone_mockup,
    prepare_phone_crop,
    qr_panel,
    rounded,
    section_kicker,
    stat_card,
)


ROOT = SCRIPT_DIR.parent
OUTPUT = ROOT / "output" / "pdf" / "Al-Ahmad-Comprehensive-Profile-AR.pdf"
DOC_LABEL = "الملف التعريفي الشامل | تطبيق الأحمد"
BROWN = HexColor("#8B5D35")
TEAL_PALE = HexColor("#EDF6F2")


def new_page(c: canvas.Canvas, title: str, number: int, accent=GREEN) -> None:
    page_base(c, title, number, DOC_LABEL, accent=accent)


def pill(c: canvas.Canvas, text: str, x: float, y: float, w: float, color=GREEN) -> None:
    rounded(c, x, y, w, 28, fill=color, stroke=color, radius=6)
    draw_text(c, text, x + w / 2, y + 9, 8.4, "Tahoma-Bold", white, "center")


def role_row(c: canvas.Canvas, y: float, number: str, title: str, body: str, color) -> None:
    rounded(c, 42, y, 511, 78, fill=white, stroke=LINE, radius=8)
    c.setFillColor(color)
    c.rect(533, y, 20, 78, fill=1, stroke=0)
    c.circle(507, y + 39, 16, fill=1, stroke=0)
    draw_text(c, number, 507, y + 34.5, 8.5, "Tahoma-Bold", white, "center")
    draw_text(c, title, 476, y + 47, 10.5, "Tahoma-Bold", INK)
    paragraph(c, body, 476, y + 24, 410, 8.3, 11.5, "Tahoma", MUTED, 2)


def value_row(c: canvas.Canvas, y: float, title: str, body: str, color) -> None:
    rounded(c, 42, y, 511, 85, fill=white, stroke=LINE, radius=8)
    c.setFillColor(color)
    c.rect(42, y, 9, 85, fill=1, stroke=0)
    draw_text(c, title, 525, y + 52, 11, "Tahoma-Bold", INK)
    paragraph(c, body, 525, y + 28, 455, 8.7, 12, "Tahoma", MUTED, 2)


def cover_page(c: canvas.Canvas) -> None:
    c.setFillColor(GREEN)
    c.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
    c.setFillColor(GREEN_2)
    c.circle(78, PAGE_H - 88, 165, fill=1, stroke=0)
    c.setFillColor(Color(0.89, 0.72, 0.30, alpha=0.16))
    c.circle(PAGE_W - 12, 62, 218, fill=1, stroke=0)
    c.setFillColor(GOLD)
    c.rect(PAGE_W - 38, 0, 38, PAGE_H, fill=1, stroke=0)

    rounded(c, PAGE_W - 206, PAGE_H - 218, 146, 146, fill=white, stroke=GOLD, radius=18, line_width=2)
    image_contain(c, APP_ICON, PAGE_W - 194, PAGE_H - 206, 122, 122)

    pill(c, "الملف التعريفي الشامل", PAGE_W - 229, PAGE_H - 278, 169, GOLD)
    draw_text(c, "تطبيق الأحمد", PAGE_W - 60, PAGE_H - 344, 31, "Tahoma-Bold", white)
    paragraph(
        c,
        "منظومة متكاملة لإدارة حملات الحج والعمرة، حماية الحجاج، وتنظيم الاستجابة الميدانية من لحظة طلب المساعدة حتى الوصول وإغلاق الحالة.",
        PAGE_W - 60,
        PAGE_H - 390,
        450,
        13.3,
        22,
        "Tahoma",
        HexColor("#E9F3EE"),
        5,
    )

    rounded(c, 58, 188, PAGE_W - 116, 102, fill=Color(1, 1, 1, alpha=0.06), stroke=Color(1, 1, 1, alpha=0.2), radius=9)
    draw_text(c, "سلامة الحاج في المركز", PAGE_W - 80, 250, 13, "Tahoma-Bold", GOLD)
    paragraph(c, "إدارة أوضح. تنبيه أسرع. موقع أدق. ومسار مباشر يصل بالفريق إلى الحاج عند الحاجة.", PAGE_W - 80, 220, PAGE_W - 160, 10.2, 16, "Tahoma", white, 3)

    c.setStrokeColor(Color(1, 1, 1, alpha=0.25))
    c.line(58, 160, PAGE_W - 58, 160)
    draw_text(c, "إعداد وتصميم وتطوير التطبيق", PAGE_W - 58, 132, 9.5, "Tahoma", GOLD_PALE)
    draw_text(c, "نور مهند أحمد", PAGE_W - 58, 98, 20, "Tahoma-Bold", white)
    draw_text(c, "2026", 58, 44, 8, "Tahoma-Bold", GOLD, "left")


def overview_page(c: canvas.Canvas) -> None:
    new_page(c, "الفكرة باختصار", 2)
    section_kicker(c, "رؤية موحّدة للرحلة", PAGE_W - 42, PAGE_H - 92)
    paragraph(
        c,
        "تطبيق الأحمد يربط مديرة المنصة بالمتعهدين والمرشدين والحجاج ضمن بيئة واحدة منظمة. يمنح كل مستخدم واجهة تناسب دوره، ويحوّل البلاغ العاجل إلى خطوات واضحة تبدأ بطلب النجدة وتنتهي بوصول الفريق وتحديث الحالة.",
        PAGE_W - 42,
        PAGE_H - 136,
        PAGE_W - 84,
        12.1,
        20,
        "Tahoma",
        INK,
        5,
    )

    stats = [
        ("5", "أدوار مترابطة بصلاحيات واضحة", GREEN),
        ("2", "حالتان عاجلتان: التوهان والصحة", RED),
        ("1", "مركز موحّد للحملات والحسابات", BLUE),
    ]
    for i, (number, label, color) in enumerate(stats):
        stat_card(c, 42 + i * 174, 448, 164, 110, number, label, color)

    rounded(c, 42, 112, 511, 290, fill=GREEN, stroke=GREEN, radius=10)
    draw_text(c, "ما الذي يقدمه التطبيق؟", PAGE_W - 66, 364, 15, "Tahoma-Bold", GOLD)
    bullet_list(
        c,
        [
            "إدارة مركزية للحسابات والأدوار والحملات وبيانات الحجاج.",
            "طلب مساعدة مبسّط للحاج في حال التوهان أو العارض الصحي.",
            "إرسال الموقع مع البلاغ وإظهاره للفريق المسؤول عن الحملة.",
            "تنبيه عاجل وواضح يلفت انتباه المتعهد والمرشدين.",
            "فتح اتجاهات مباشرة تساعد الفريق على الوصول بأسرع وقت.",
            "متابعة مراحل البلاغ حتى اكتمال الاستجابة وإغلاق الحالة.",
            "جداول وإعلانات وإرشادات وخدمات يومية ترافق الحاج في رحلته.",
        ],
        PAGE_W - 66,
        326,
        PAGE_W - 132,
        9.4,
        7,
        white,
    )


def roles_page(c: canvas.Canvas) -> None:
    new_page(c, "منظومة الأدوار", 3)
    paragraph(
        c,
        "لا يختار المستخدم دوره بنفسه. تنشئ مديرة المنصة الحساب وتحدد الدور والحملة، ثم يفتح التطبيق تلقائياً على الواجهة المناسبة بعد تسجيل الدخول.",
        PAGE_W - 42,
        PAGE_H - 94,
        PAGE_W - 84,
        11,
        18,
        "Tahoma",
        MUTED,
        4,
    )
    roles = [
        ("01", "مديرة المنصة", "تحكم شامل بالحسابات والأدوار والحملات والبيانات، مع إمكان التعديل والإيقاف والحذف.", GREEN),
        ("02", "المتعهد", "متابعة حجاج حملته، استقبال الحالات العاجلة، فتح الموقع والمسار، وتحديث حالة البلاغ.", BLUE),
        ("03", "المرشد", "استلام التنبيهات الميدانية ومساندة الحجاج والوصول إليهم ضمن الحملة المرتبطة بحسابه.", PURPLE),
        ("04", "المرشدة", "واجهة مستقلة للاستجابة والمتابعة والتواصل مع الحجاج بحسب مسؤوليات الحملة.", BROWN),
        ("05", "الحاج أو المعتمر", "واجهة بسيطة لطلب المساعدة، متابعة الحالة، الاطلاع على الجداول والإعلانات والإرشادات.", RED),
    ]
    y = 566
    for role in roles:
        role_row(c, y, *role)
        y -= 94
    rounded(c, 42, 85, 511, 60, fill=GOLD_PALE, stroke=GOLD, radius=8)
    draw_text(c, "النتيجة: كل شخص يرى ما يحتاجه فقط، ويصل إلى مهامه بلا تعقيد", PAGE_W / 2, 108, 9.7, "Tahoma-Bold", GREEN, "center")


def admin_page(c: canvas.Canvas) -> None:
    new_page(c, "لوحة مديرة المنصة", 4)
    section_kicker(c, "مركز القيادة والإدارة", PAGE_W - 42, PAGE_H - 92)
    paragraph(
        c,
        "توفر لوحة الإدارة صورة موحّدة عن المستخدمين والحملات والحجاج والحالات. منها تبدأ دورة العمل، لأن المديرة هي صاحبة قرار إنشاء الحساب وتحديد الصلاحية وربط المستخدم بالحملة المناسبة.",
        PAGE_W - 42,
        PAGE_H - 136,
        PAGE_W - 84,
        11.5,
        18.5,
        "Tahoma",
        INK,
        5,
    )
    features = [
        ("01", "إنشاء الحسابات", "تحديد الاسم واسم المستخدم وكلمة المرور والدور والحملة المرتبطة بالحساب.", GREEN),
        ("02", "توليد كلمة مرور", "اقتراح كلمة مرور عشوائية لتسريع إنشاء الحساب وتقليل الأخطاء.", BLUE),
        ("03", "تعديل وإدارة الحالة", "تحديث المعلومات، نقل الحساب بين الحملات، إيقافه، إعادة تفعيله أو حذفه.", PURPLE),
        ("04", "بيانات الحاج", "إضافة رقم الهاتف والعمر والجنس والمرض والأدوية عند توفرها.", RED),
        ("05", "إدارة الحملات", "إنشاء الحملة وتعديل بياناتها ومواقع الفندق والتجمع ومتابعة الحسابات التابعة لها.", BROWN),
        ("06", "متابعة البلاغات", "رؤية الحالات النشطة ومراحل الاستجابة والجهة المسؤولة عن كل طلب.", GREEN_2),
    ]
    for i, item in enumerate(features):
        x = 302 if i % 2 == 0 else 42
        y = 486 - (i // 2) * 135
        feature_card(c, x, y, 251, 116, *item)
    rounded(c, 42, 92, 511, 92, fill=GREEN_3, stroke=GREEN_2, radius=8)
    draw_text(c, "مبدأ الإدارة", PAGE_W - 64, 150, 12, "Tahoma-Bold", GREEN)
    paragraph(c, "الحسابات والأدوار لا تُترك للاجتهاد الشخصي؛ بل تُدار من جهة واحدة لضمان وضوح المسؤوليات ودقة الوصول إلى البيانات.", PAGE_W - 64, 122, PAGE_W - 128, 9.2, 14, "Tahoma", INK, 3)


def pilgrim_page(c: canvas.Canvas) -> None:
    new_page(c, "تجربة الحاج", 5, accent=GOLD)
    paragraph(
        c,
        "صُممت واجهة الحاج لتكون مباشرة ومطمئنة، مع أزرار واضحة وإجراءات قصيرة تناسب لحظات التوتر والحاجة السريعة للمساعدة.",
        PAGE_W - 42,
        PAGE_H - 94,
        PAGE_W - 84,
        11.5,
        18,
        "Tahoma",
        MUTED,
        4,
    )
    feature_card(c, 302, 536, 251, 122, "01", "أنا تائه", "يرسل طلباً عاجلاً مع الموقع الحالي وملاحظة اختيارية لتوضيح الحالة.", RED)
    feature_card(c, 42, 536, 251, 122, "02", "حالة صحية", "ينبّه الفريق إلى عارض صحي مع إتاحة بيانات الحاج الصحية المسجلة.", GOLD)
    feature_card(c, 302, 394, 251, 122, "03", "متابعة البلاغ", "يشاهد الحاج حالة الطلب وتقدم الفريق من الاستلام حتى اكتمال المساعدة.", GREEN)
    feature_card(c, 42, 394, 251, 122, "04", "الملف الشخصي", "رقم الهاتف والعمر والجنس والمرض والأدوية ومعلومات الرحلة الأساسية.", BLUE)
    feature_card(c, 302, 252, 251, 122, "05", "خدمات الرحلة", "الجداول والإعلانات والفندق ونقطة التجمع والمحتوى الإرشادي.", PURPLE)
    feature_card(c, 42, 252, 251, 122, "06", "سهولة الاستخدام", "وضع أوضح لكبار السن، خيارات لغة، وأزرار كبيرة عالية الوضوح.", BROWN)
    rounded(c, 42, 96, 511, 108, fill=GREEN, stroke=GREEN, radius=9)
    draw_text(c, "مشاركة الموقع بموافقة الحاج", PAGE_W - 66, 165, 13, "Tahoma-Bold", GOLD)
    paragraph(c, "يُفعّل الحاج مشاركة موقعه عند الحاجة، فيُرفق الموقع بالبلاغ حتى يستطيع الفريق تحديد مكانه وفتح الاتجاهات نحوه.", PAGE_W - 66, 136, PAGE_W - 132, 9.3, 14, "Tahoma", white, 3)


def emergency_page(c: canvas.Canvas) -> None:
    new_page(c, "مسار الاستجابة العاجلة", 6, accent=RED)
    paragraph(
        c,
        "البلاغ ليس مجرد إشعار؛ بل رحلة عمل واضحة ومترابطة تمنع ضياع التفاصيل وتساعد الفريق على التصرف بسرعة.",
        PAGE_W - 42,
        PAGE_H - 94,
        PAGE_W - 84,
        11.5,
        18,
        "Tahoma",
        MUTED,
        3,
    )
    steps = [
        ("1", "إرسال الطلب", "الحاج يختار نوع الحالة ويضيف وصفاً مختصراً عند الحاجة.", RED),
        ("2", "تثبيت الموقع", "يُرفق موقع الحاج الحالي مع البلاغ بعد موافقته.", BLUE),
        ("3", "تنبيه الفريق", "يصل تنبيه عاجل إلى المتعهد والمرشدين المرتبطين بالحملة.", GREEN),
        ("4", "فتح الاتجاهات", "يفتح المسؤول مساراً واضحاً من موقعه إلى موقع الحاج.", PURPLE),
        ("5", "تحديث الحالة", "تنتقل الحالة بين الاستلام والمعالجة والوصول والإنهاء.", BROWN),
        ("6", "إغلاق البلاغ", "تُحفظ النتيجة ويظهر للحاج أن المساعدة اكتملت.", GREEN_2),
    ]
    for i, step in enumerate(steps):
        x = 42 + (i % 2) * 261
        y = 528 - (i // 2) * 112
        flow_step(c, x, y, 251, *step)

    rounded(c, 42, 92, 511, 102, fill=RED_PALE, stroke=RED, radius=8)
    draw_text(c, "تنبيه يصعب تجاهله", PAGE_W - 64, 157, 12, "Tahoma-Bold", RED)
    paragraph(c, "يظهر التنبيه بصورة عاجلة، ويستمر صوت الإنذار داخل التطبيق إلى أن يتولى الفريق الحالة ويحدّثها، ما يقلل احتمال بقاء البلاغ بلا متابعة.", PAGE_W - 64, 128, PAGE_W - 128, 9.1, 14, "Tahoma", INK, 3)


def team_page(c: canvas.Canvas) -> None:
    new_page(c, "تجربة المتعهد والمرشدين", 7)
    section_kicker(c, "قرار ميداني واضح", PAGE_W - 42, PAGE_H - 92)
    paragraph(
        c,
        "عند وصول الحالة، يرى الفريق المعلومات التي تساعده على التحرك: هوية الحاج، نوع البلاغ، وقت الإرسال، الموقع، الملاحظة، وبيانات الاتصال والمعلومات الصحية المتاحة.",
        PAGE_W - 42,
        PAGE_H - 136,
        PAGE_W - 84,
        11.2,
        18,
        "Tahoma",
        INK,
        5,
    )
    features = [
        ("01", "لوحة الحالات النشطة", "ترتيب البلاغات العاجلة وإظهار نوع الحالة ووقت إنشائها.", RED),
        ("02", "موقع الحاج", "عرض موقع واضح يساعد الفريق على فهم مكان الحالة فوراً.", BLUE),
        ("03", "مسار الوصول", "فتح اتجاهات مباشرة من موقع المسؤول إلى الحاج بأقصر خطوات ممكنة.", GREEN),
        ("04", "بيانات مساندة", "رقم الهاتف والملاحظات والمرض والأدوية عندما تكون مسجلة.", PURPLE),
        ("05", "تواصل سريع", "أزرار اتصال ورسائل لاختصار الوقت أثناء الاستجابة.", BROWN),
        ("06", "تحديث المراحل", "توثيق الاستلام والتحرك والوصول ثم إنهاء الحالة.", GREEN_2),
    ]
    for i, item in enumerate(features):
        x = 302 if i % 2 == 0 else 42
        y = 486 - (i // 2) * 135
        feature_card(c, x, y, 251, 116, *item)
    rounded(c, 42, 90, 511, 92, fill=GOLD_PALE, stroke=GOLD, radius=8)
    draw_text(c, "تنسيق أفضل بين أفراد الحملة", PAGE_W - 64, 148, 12, "Tahoma-Bold", GREEN)
    paragraph(c, "يشاهد أعضاء الفريق الحالات المرتبطة بحملتهم، فيتحرك الشخص المناسب ضمن نطاق مسؤولياته من دون تشتيت أو معلومات غير ضرورية.", PAGE_W - 64, 120, PAGE_W - 128, 9, 14, "Tahoma", INK, 3)


def journey_page(c: canvas.Canvas) -> None:
    new_page(c, "خدمات الرحلة اليومية", 8, accent=BLUE)
    paragraph(
        c,
        "قيمة التطبيق لا تقتصر على الطوارئ. فهو يجمع احتياجات الرحلة اليومية في مكان واحد، ويجعل التواصل بين إدارة الحملة والحجاج أكثر وضوحاً.",
        PAGE_W - 42,
        PAGE_H - 94,
        PAGE_W - 84,
        11.4,
        18,
        "Tahoma",
        MUTED,
        4,
    )
    feature_card(c, 302, 530, 251, 124, "01", "الجداول اليومية", "عرض مواعيد الحركة والتجمع والفعاليات بصورة مرتبة وسهلة المتابعة.", GREEN)
    feature_card(c, 42, 530, 251, 124, "02", "الإعلانات", "إرسال التعليمات المهمة للحجاج مع معرفة ما تم الاطلاع عليه.", BLUE)
    feature_card(c, 302, 384, 251, 124, "03", "الفندق والتجمع", "الوصول إلى مواقع الحملة الأساسية وفتح الاتجاهات إليها.", RED)
    feature_card(c, 42, 384, 251, 124, "04", "الإرشادات", "محتوى منظم للمناسك والأدعية والصحة والسلامة خلال الرحلة.", PURPLE)
    feature_card(c, 302, 238, 251, 124, "05", "الانضمام للحملة", "ربط الحاج بالحملة الصحيحة من خلال الحساب أو رمز المجموعة المعتمد.", BROWN)
    feature_card(c, 42, 238, 251, 124, "06", "استمرارية الاستخدام", "الاحتفاظ بالمعلومات الأساسية والإجراءات المؤجلة عند ضعف الاتصال ثم تحديثها لاحقاً.", GREEN_2)
    rounded(c, 42, 93, 511, 102, fill=TEAL_PALE, stroke=GREEN_2, radius=8)
    draw_text(c, "تجربة أكثر هدوءاً", PAGE_W - 64, 157, 12, "Tahoma-Bold", GREEN)
    paragraph(c, "بدلاً من توزيع التعليمات بين رسائل متعددة ومصادر مختلفة، يجد الحاج والفريق المعلومات المهمة داخل تجربة واحدة مرتبطة بالحملة.", PAGE_W - 64, 128, PAGE_W - 128, 9.1, 14, "Tahoma", INK, 3)


def screens_page(c: canvas.Canvas) -> None:
    new_page(c, "التطبيق كما يراه المستخدم", 9, accent=GOLD)
    paragraph(c, "واجهات عربية واضحة تضع الإجراء الأهم في مكان بارز، وتعرض الحالة والموقع والمعلومات المساندة من دون ازدحام.", PAGE_W - 42, PAGE_H - 92, PAGE_W - 84, 10.8, 17, "Tahoma", MUTED, 3)
    phone_mockup(c, ALERTS_PHONE, 50, 148, 235, 492)
    phone_mockup(c, HOME_PHONE, 310, 148, 235, 492)
    rounded(c, 50, 88, 235, 44, fill=GREEN, stroke=GREEN, radius=8)
    draw_text(c, "لوحة الحالات والاستجابة", 167.5, 105, 9.2, "Tahoma-Bold", white, "center")
    rounded(c, 310, 88, 235, 44, fill=GOLD_PALE, stroke=GOLD, radius=8)
    draw_text(c, "واجهة الحاج", 427.5, 105, 10, "Tahoma-Bold", GREEN, "center")


def trust_page(c: canvas.Canvas) -> None:
    new_page(c, "الخصوصية وسهولة الاستخدام", 10, accent=PURPLE)
    paragraph(
        c,
        "لأن التطبيق يتعامل مع معلومات شخصية وصحية وموقع الحاج، ترتكز التجربة على وضوح الموافقة، تحديد الصلاحيات، وتقليل الوصول إلى ما لا يحتاجه المستخدم.",
        PAGE_W - 42,
        PAGE_H - 94,
        PAGE_W - 84,
        11.3,
        18,
        "Tahoma",
        MUTED,
        4,
    )
    values = [
        ("موافقة مشاركة الموقع", "لا يُستخدم موقع الحاج في البلاغ إلا بعد تفعيل الموافقة المخصصة لذلك.", BLUE),
        ("صلاحيات بحسب الدور", "تظهر لكل مستخدم البيانات والمهام المرتبطة بدوره وحملته فقط.", GREEN),
        ("حسابات تحت إدارة المنصة", "المديرة تنشئ الحسابات وتعدّلها وتوقفها، ما يمنع اختيار صلاحيات غير معتمدة.", PURPLE),
        ("خيارات للخصوصية", "شاشة واضحة للخصوصية مع إمكان إنهاء الحساب وحذف بياناته عند الحاجة.", RED),
        ("مناسب لكبار السن", "خطوط وأزرار أوضح، تباين مرتفع، وخطوات قصيرة تقلل الالتباس.", BROWN),
        ("لغة مفهومة", "واجهة عربية واتجاه قراءة طبيعي، مع خيار لغة إضافي عند الحاجة.", GREEN_2),
    ]
    y = 554
    for title, body, color in values:
        value_row(c, y, title, body, color)
        y -= 98


def impact_page(c: canvas.Canvas) -> None:
    new_page(c, "القيمة والأثر", 11)
    paragraph(
        c,
        "يحوّل تطبيق الأحمد إدارة الحملة من معلومات متفرقة وردود فعل متأخرة إلى منظومة مترابطة تساعد على الوقاية، الاستجابة، والمتابعة.",
        PAGE_W - 42,
        PAGE_H - 94,
        PAGE_W - 84,
        11.5,
        18,
        "Tahoma",
        MUTED,
        4,
    )
    impact = [
        ("للحاج", "طمأنينة أكبر، وصول أسرع للمساعدة، ومرجع واحد لمعلومات الرحلة.", RED),
        ("للفريق الميداني", "بلاغ واضح، موقع مباشر، بيانات مساندة، ومسار منظّم للوصول.", BLUE),
        ("لإدارة الحملة", "سيطرة على الحسابات والأدوار والحجاج والحالات ضمن رؤية واحدة.", GREEN),
        ("للجهة المنظمة", "تحسين جودة الخدمة، وضوح المسؤوليات، وتجربة قابلة للتوسع بين الحملات.", PURPLE),
    ]
    y = 532
    for title, body, color in impact:
        value_row(c, y, title, body, color)
        y -= 99

    rounded(c, 42, 93, 511, 146, fill=GREEN, stroke=GREEN, radius=10)
    rounded(c, 58, 108, 100, 100, fill=white, stroke=white, radius=6)
    draw_qr(c, 68, 118, 80)
    draw_text(c, "جرّب تطبيق الأحمد", PAGE_W - 66, 190, 14, "Tahoma-Bold", GOLD)
    paragraph(c, "امسح الرمز بكاميرا الهاتف للوصول إلى النسخة التجريبية واستكشاف الواجهات والأدوار.", PAGE_W - 66, 157, 330, 9.4, 15, "Tahoma", white, 3)
    draw_text(c, "تجربة مباشرة", PAGE_W - 66, 116, 8, "Tahoma-Bold", GOLD_PALE)


def creator_page(c: canvas.Canvas) -> None:
    c.setFillColor(GREEN)
    c.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
    c.setFillColor(GREEN_2)
    c.circle(PAGE_W - 25, 48, 225, fill=1, stroke=0)
    c.setFillColor(GOLD)
    c.rect(0, PAGE_H - 18, PAGE_W, 18, fill=1, stroke=0)

    image_contain(c, APP_ICON, 60, PAGE_H - 205, 120, 120)
    draw_text(c, "صاحبة الفكرة ومطوّرة تطبيق الأحمد", PAGE_W - 58, PAGE_H - 138, 12.5, "Tahoma", GOLD_PALE)
    draw_text(c, "نور مهند أحمد", PAGE_W - 58, PAGE_H - 195, 31, "Tahoma-Bold", white)
    c.setStrokeColor(GOLD)
    c.setLineWidth(2)
    c.line(58, PAGE_H - 225, PAGE_W - 58, PAGE_H - 225)

    credentials = [
        "خريجة الأمن السيبراني - جامعة بابل",
        "باحثة في الذكاء الاصطناعي والأمن السيبراني | عضوة IEEE | مُراجِعة علمية ضمن اللجان الفنية للبرامج (TPC)",
        "مؤلفة منشورة لدى IEEE | سفيرة IEEE Region 8 Entrepreneurship Week 2026 - العراق | سفيرة IEEE WIE - العراق",
    ]
    y = PAGE_H - 286
    for i, item in enumerate(credentials):
        c.setFillColor(GOLD)
        c.circle(PAGE_W - 78, y + 5, 5, fill=1, stroke=0)
        y = paragraph(c, item, PAGE_W - 98, y, PAGE_W - 166, 11.7 if i == 0 else 10, 18, "Tahoma-Bold" if i == 0 else "Tahoma", white, 4) - 24

    rounded(c, 58, 86, PAGE_W - 116, 144, fill=Color(1, 1, 1, alpha=0.06), stroke=Color(1, 1, 1, alpha=0.20), radius=9)
    rounded(c, 73, 102, 104, 104, fill=white, stroke=white, radius=6)
    draw_qr(c, 84, 113, 82)
    draw_text(c, "تطبيق الأحمد", PAGE_W - 84, 184, 15, "Tahoma-Bold", GOLD)
    paragraph(c, "مشروع عراقي يضع سلامة الحاج ووضوح الإدارة وسرعة الاستجابة في قلب كل رحلة.", PAGE_W - 84, 151, PAGE_W - 285, 10, 16, "Tahoma", HexColor("#E8F1EC"), 4)
    draw_text(c, "الملف التعريفي الشامل | 2026", PAGE_W - 84, 107, 8, "Tahoma-Bold", white)


def build() -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    prepare_phone_crop(HOME_SCREEN, HOME_PHONE, 0.52)
    prepare_phone_crop(ALERTS_SCREEN, ALERTS_PHONE, 0.55)

    c = canvas.Canvas(str(OUTPUT), pagesize=A4)
    c.setTitle("تطبيق الأحمد - الملف التعريفي الشامل")
    c.setAuthor("نور مهند أحمد")
    c.setSubject("شرح شامل لتطبيق الأحمد ومزاياه وأدوار المستخدمين")

    pages = [
        cover_page,
        overview_page,
        roles_page,
        admin_page,
        pilgrim_page,
        emergency_page,
        team_page,
        journey_page,
        screens_page,
        trust_page,
        impact_page,
        creator_page,
    ]
    for index, page in enumerate(pages):
        page(c)
        if index < len(pages) - 1:
            c.showPage()
    c.save()
    print(OUTPUT)


if __name__ == "__main__":
    build()
