from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
RENDER_DIR = ROOT / "tmp" / "pdfs" / "renders"
SHEET_DIR = ROOT / "tmp" / "pdfs" / "contact-sheets"
SHEET_DIR.mkdir(parents=True, exist_ok=True)

groups: dict[str, list[Path]] = {}
for path in sorted(RENDER_DIR.glob("*.png")):
    lesson_id = "-".join(path.stem.split("-")[:2])
    groups.setdefault(lesson_id, []).append(path)

font = ImageFont.load_default()
lesson_ids = sorted(groups)
for sheet_index in range(0, len(lesson_ids), 5):
    batch = lesson_ids[sheet_index:sheet_index + 5]
    canvas = Image.new("RGB", (1080, 1940), "#E9EEF6")
    draw = ImageDraw.Draw(canvas)
    draw.text((24, 16), f"English Forward PDF QA - set {sheet_index // 5 + 1}", fill="#13223A", font=font)

    for row, lesson_id in enumerate(batch):
        row_y = 52 + row * 375
        draw.text((24, row_y), lesson_id, fill="#2E67F7", font=font)
        for column, image_path in enumerate(groups[lesson_id]):
            with Image.open(image_path) as source:
                page = source.convert("RGB")
                page.thumbnail((242, 336))
                x = 24 + column * 260
                y = row_y + 20
                canvas.paste(page, (x, y))
                draw.rectangle((x - 1, y - 1, x + page.width, y + page.height), outline="#B9C6D8", width=1)
                draw.text((x, y + 340), f"page {column + 1}", fill="#68758A", font=font)

    output = SHEET_DIR / f"qa-set-{sheet_index // 5 + 1}.jpg"
    canvas.save(output, quality=90, optimize=True)
    print(output)
