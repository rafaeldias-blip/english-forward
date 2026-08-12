from pathlib import Path
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1]
output_dir = root / "output" / "pdf"
private_dir = root / "private" / "course-materials"
files = sorted(output_dir.glob("*.pdf"))

if len(files) != 22:
    raise SystemExit(f"Expected 22 PDFs, found {len(files)}")

for path in files:
    private_path = private_dir / path.name
    if not private_path.exists() or private_path.read_bytes() != path.read_bytes():
        raise SystemExit(f"Private copy mismatch: {path.name}")

    reader = PdfReader(path)
    if len(reader.pages) != 4:
        raise SystemExit(f"Unexpected page count in {path.name}: {len(reader.pages)}")

    extracted = "\n".join(page.extract_text() or "" for page in reader.pages)
    required = ["ENGLISH FORWARD", "Teoria essencial", "Escuta em camadas", "Música, revisão e registro"]
    missing = [text for text in required if text not in extracted]
    if missing:
        raise SystemExit(f"Missing text in {path.name}: {missing}")

print("22 PDFs validated: 4 pages, text layer present, private copies identical")
