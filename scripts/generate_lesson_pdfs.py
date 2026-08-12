from __future__ import annotations

import json
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.platypus import (
    HRFlowable,
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parents[1]
CONTENT_PATH = ROOT / "content" / "lesson-content.json"
OUTPUT_DIR = ROOT / "output" / "pdf"
PRIVATE_DIR = ROOT / "private" / "course-materials"

NAVY = colors.HexColor("#12243F")
BLUE = colors.HexColor("#2E67F7")
BLUE_SOFT = colors.HexColor("#EAF0FF")
INK = colors.HexColor("#13223A")
MUTED = colors.HexColor("#68758A")
LINE = colors.HexColor("#D9E2EF")
SURFACE_SOFT = colors.HexColor("#F3F6FB")
GREEN = colors.HexColor("#11885F")
LIME = colors.HexColor("#C7F45B")

LESSON_META = {
    "i-01": ("Imersão do zero", 1, "Apresentações e cumprimentos", "Listening + speaking"),
    "i-02": ("Imersão do zero", 2, "O verbo to be na vida real", "Padrões essenciais"),
    "i-03": ("Imersão do zero", 3, "Perguntas que iniciam conversas", "Speaking"),
    "i-04": ("Imersão do zero", 4, "Números, horas e informações pessoais", "Listening + recall"),
    "i-05": ("Imersão do zero", 5, "Objetos e lugares", "Vocabulário ativo"),
    "i-06": ("Imersão do zero", 6, "Pessoas e lugares", "Listening real"),
    "i-07": ("Imersão do zero", 7, "Minha casa e meu bairro", "Writing + speaking"),
    "i-08": ("Imersão do zero", 8, "Rotina e horários", "Present simple"),
    "i-09": ("Imersão do zero", 9, "Comida, compras e quantidades", "Inglês real"),
    "i-10": ("Imersão do zero", 10, "Descrevendo o que acontece agora", "Present continuous"),
    "i-11": ("Imersão do zero", 11, "Iniciando uma conversa sem travar", "Fluência guiada"),
    "i-12": ("Imersão do zero", 12, "Séries com legenda em inglês", "Listening A2"),
    "c-01": ("Inglês para carreira", 1, "Seu perfil profissional em inglês", "Speaking"),
    "c-02": ("Inglês para carreira", 2, "Apresentando sua experiência", "Speaking + writing"),
    "c-03": ("Inglês para carreira", 3, "Currículo e LinkedIn", "Writing"),
    "c-04": ("Inglês para carreira", 4, "Entrevistas: perguntas essenciais", "Listening + speaking"),
    "c-05": ("Inglês para carreira", 5, "E-mails claros e profissionais", "Writing"),
    "c-06": ("Inglês para carreira", 6, "Reuniões e opiniões", "Speaking"),
    "c-07": ("Inglês para carreira", 7, "Apresentações e resultados", "Fluência profissional"),
    "c-08": ("Inglês para carreira", 8, "Telefonemas e videochamadas", "Listening"),
    "c-09": ("Inglês para carreira", 9, "Estratégias de listening", "EF SET + TOEIC"),
    "c-10": ("Inglês para carreira", 10, "Leitura rápida e contexto", "EF SET + TOEIC"),
}


def create_styles():
    base = getSampleStyleSheet()
    return {
        "cover_kicker": ParagraphStyle(
            "cover_kicker", parent=base["Normal"], fontName="Helvetica-Bold",
            fontSize=10, leading=13, textColor=LIME, uppercase=True, spaceAfter=12,
        ),
        "cover_title": ParagraphStyle(
            "cover_title", parent=base["Title"], fontName="Helvetica-Bold",
            fontSize=29, leading=33, textColor=colors.white, alignment=TA_LEFT,
            spaceAfter=15,
        ),
        "cover_body": ParagraphStyle(
            "cover_body", parent=base["BodyText"], fontName="Helvetica",
            fontSize=12, leading=18, textColor=colors.HexColor("#D7E2F1"),
        ),
        "h1": ParagraphStyle(
            "h1", parent=base["Heading1"], fontName="Helvetica-Bold",
            fontSize=21, leading=25, textColor=INK, spaceAfter=12,
        ),
        "h2": ParagraphStyle(
            "h2", parent=base["Heading2"], fontName="Helvetica-Bold",
            fontSize=14, leading=18, textColor=INK, spaceBefore=5, spaceAfter=8,
        ),
        "body": ParagraphStyle(
            "body", parent=base["BodyText"], fontName="Helvetica",
            fontSize=10.2, leading=15, textColor=INK, spaceAfter=7,
        ),
        "muted": ParagraphStyle(
            "muted", parent=base["BodyText"], fontName="Helvetica",
            fontSize=9.2, leading=13.5, textColor=MUTED, spaceAfter=5,
        ),
        "label": ParagraphStyle(
            "label", parent=base["Normal"], fontName="Helvetica-Bold",
            fontSize=8, leading=10, textColor=BLUE, uppercase=True, spaceAfter=5,
        ),
        "english": ParagraphStyle(
            "english", parent=base["BodyText"], fontName="Helvetica-Bold",
            fontSize=10.2, leading=14, textColor=colors.HexColor("#173B71"),
        ),
        "table": ParagraphStyle(
            "table", parent=base["BodyText"], fontName="Helvetica",
            fontSize=8.2, leading=11, textColor=INK,
        ),
        "table_bold": ParagraphStyle(
            "table_bold", parent=base["BodyText"], fontName="Helvetica-Bold",
            fontSize=8.5, leading=11, textColor=colors.HexColor("#173B71"),
        ),
        "center": ParagraphStyle(
            "center", parent=base["BodyText"], fontName="Helvetica-Bold",
            fontSize=10, leading=14, textColor=INK, alignment=TA_CENTER,
        ),
    }


STYLES = create_styles()


def safe(text: str) -> str:
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def bullet_paragraph(text: str) -> Paragraph:
    return Paragraph(f"<font color='#2E67F7'>•</font>&nbsp;&nbsp;{safe(text)}", STYLES["body"])


def numbered_paragraph(index: int, text: str) -> Paragraph:
    return Paragraph(f"<b><font color='#2E67F7'>{index}.</font></b>&nbsp;&nbsp;{safe(text)}", STYLES["body"])


def section_header(label: str, title: str):
    return [Paragraph(label, STYLES["label"]), Paragraph(title, STYLES["h2"])]


def draw_header_footer(canvas, doc):
    canvas.saveState()
    width, height = A4
    if doc.page > 1:
        canvas.setFillColor(NAVY)
        canvas.rect(0, height - 1.25 * cm, width, 1.25 * cm, fill=1, stroke=0)
        canvas.setFillColor(colors.white)
        canvas.setFont("Helvetica-Bold", 9)
        canvas.drawString(1.6 * cm, height - 0.78 * cm, "ENGLISH FORWARD")
        canvas.setFillColor(LIME)
        canvas.drawRightString(width - 1.6 * cm, height - 0.78 * cm, "MÉTODO PDP")

    canvas.setStrokeColor(LINE)
    canvas.line(1.6 * cm, 1.25 * cm, width - 1.6 * cm, 1.25 * cm)
    canvas.setFillColor(MUTED)
    canvas.setFont("Helvetica", 8)
    canvas.drawString(1.6 * cm, 0.78 * cm, "English Forward · estudo individual")
    canvas.drawRightString(width - 1.6 * cm, 0.78 * cm, f"Página {doc.page}")
    canvas.restoreState()


def cover_block(course: str, lesson_number: int, title: str, focus: str, objective: str):
    width = A4[0] - 3.2 * cm
    course_row = Table(
        [[Paragraph(f"{course.upper()} · AULA {lesson_number:02d}", STYLES["cover_kicker"])],
         [Paragraph(safe(title), STYLES["cover_title"])],
         [Paragraph(safe(objective), STYLES["cover_body"])],
         [Spacer(1, 0.35 * cm)],
         [Paragraph(f"<b>FOCO</b>&nbsp;&nbsp; {safe(focus)}", STYLES["cover_body"])]],
        colWidths=[width],
        rowHeights=[None, None, None, 0.35 * cm, None],
    )
    course_row.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), NAVY),
        ("BOX", (0, 0), (-1, -1), 0, NAVY),
        ("LEFTPADDING", (0, 0), (-1, -1), 1.2 * cm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 1.2 * cm),
        ("TOPPADDING", (0, 0), (-1, 0), 1.1 * cm),
        ("BOTTOMPADDING", (0, -1), (-1, -1), 1.1 * cm),
    ]))
    return course_row


def pdp_table():
    data = [
        [Paragraph("PRE", STYLES["center"]), Paragraph("DURING", STYLES["center"]), Paragraph("POST", STYLES["center"])],
        [Paragraph("Ative o que já sabe e preveja o contexto.", STYLES["muted"]),
         Paragraph("Compreenda em camadas, sem traduzir tudo.", STYLES["muted"]),
         Paragraph("Produza com suas palavras e recupere depois.", STYLES["muted"])],
    ]
    table = Table(data, colWidths=[5.25 * cm] * 3)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BLUE_SOFT),
        ("BOX", (0, 0), (-1, -1), 0.7, LINE),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
    ]))
    return table


def vocabulary_table(items):
    rows = [[Paragraph("BLOCO", STYLES["table_bold"]), Paragraph("SIGNIFICADO", STYLES["table_bold"]), Paragraph("EXEMPLO REAL", STYLES["table_bold"])]]
    for item in items:
        rows.append([
            Paragraph(safe(item["term"]), STYLES["table_bold"]),
            Paragraph(safe(item["meaning"]), STYLES["table"]),
            Paragraph(safe(item["example"]), STYLES["table"]),
        ])
    table = Table(rows, colWidths=[4.0 * cm, 4.3 * cm, 7.45 * cm], repeatRows=1)
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("BOX", (0, 0), (-1, -1), 0.7, LINE),
        ("INNERGRID", (0, 0), (-1, -1), 0.45, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]
    for row in range(1, len(rows)):
        if row % 2 == 0:
            style.append(("BACKGROUND", (0, row), (-1, row), SURFACE_SOFT))
    table.setStyle(TableStyle(style))
    return table


def callout(label: str, title: str, body: str, accent=BLUE):
    data = [[Paragraph(label, STYLES["label"]), Paragraph(safe(title), STYLES["english"])],
            ["", Paragraph(safe(body), STYLES["muted"])]]
    table = Table(data, colWidths=[2.4 * cm, 13.35 * cm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), SURFACE_SOFT),
        ("BOX", (0, 0), (-1, -1), 0.7, LINE),
        ("LINEBEFORE", (0, 0), (0, -1), 4, accent),
        ("SPAN", (0, 0), (0, 1)),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
    ]))
    return table


def build_story(lesson_id: str, lesson: dict):
    course, number, title, focus = LESSON_META[lesson_id]
    story = [
        cover_block(course, number, title, focus, lesson["objective"]),
        Spacer(1, 1.0 * cm),
        Paragraph("COMO USAR ESTA APOSTILA", STYLES["label"]),
        Paragraph("Uma aula curta, três passagens e produção real", STYLES["h1"]),
        Paragraph("Faça o PRE sem consultar respostas, o DURING com atenção ao contexto e o POST produzindo em voz alta. Volte ao material em 24 horas e novamente em sete dias.", STYLES["body"]),
        Spacer(1, 0.35 * cm),
        pdp_table(),
        Spacer(1, 0.55 * cm),
        callout("META", "Ao final da aula, você consegue:", lesson["objective"], GREEN),
        PageBreak(),
        Paragraph("BASE DA AULA", STYLES["label"]),
        Paragraph("Teoria essencial e vocabulário ativo", STYLES["h1"]),
    ]

    story.extend(bullet_paragraph(item) for item in lesson["theory"])
    story.extend([Spacer(1, 0.25 * cm), Paragraph("VOCABULÁRIO EM BLOCOS", STYLES["label"]), vocabulary_table(lesson["vocabulary"]), Spacer(1, 0.45 * cm)])
    story.extend(section_header("EXEMPLOS", "Inglês que você pode usar hoje"))
    for example in lesson["examples"]:
        story.append(callout("EN", example, "Leia, cubra a frase e tente recuperá-la sem consultar."))
        story.append(Spacer(1, 0.15 * cm))

    story.extend([
        PageBreak(),
        Paragraph("PRÁTICA PDP", STYLES["label"]),
        Paragraph("Escuta em camadas e desafio de fala", STYLES["h1"]),
        *section_header("LISTENING", "Três camadas"),
        numbered_paragraph(1, "Antecipe o assunto usando somente estas palavras-chave: " + ", ".join(lesson["listening"]["keywords"]) + "."),
        numbered_paragraph(2, "Ouça sem ler e responda: " + lesson["listening"]["question"]),
        numbered_paragraph(3, "Confira a transcrição, ouça novamente e faça shadowing de uma frase."),
        Spacer(1, 0.2 * cm),
        callout("ÁUDIO", lesson["listening"]["text"], "Tradução de apoio: " + lesson["listening"]["translation"], GREEN),
        Spacer(1, 0.45 * cm),
        *section_header("SPEAKING", "Produza sem copiar"),
        Paragraph(safe(lesson["speaking"]["prompt"]), STYLES["body"]),
        callout("MODELO", lesson["speaking"]["target"], lesson["speaking"]["tip"], BLUE),
        Spacer(1, 0.45 * cm),
        *section_header("RECALL", "Recupere o aprendizado"),
    ])
    story.extend(numbered_paragraph(index, item) for index, item in enumerate(lesson["practice"], start=1))

    music_url = lesson["music"]["url"]
    music_title = safe(lesson["music"]["title"])
    music_artist = safe(lesson["music"]["artist"])
    music_body = safe(lesson["music"]["study"])
    story.extend([
        PageBreak(),
        Paragraph("IMERSÃO REAL", STYLES["label"]),
        Paragraph("Música, revisão e registro", STYLES["h1"]),
        callout("MÚSICA", f"{music_title} · {music_artist}", music_body, GREEN),
        Spacer(1, 0.2 * cm),
        Paragraph(f"<link href='{music_url}' color='#2E67F7'><u>Abrir busca da música no YouTube</u></link>", STYLES["body"]),
        Spacer(1, 0.5 * cm),
        *section_header("GABARITO", "Compreensão da escuta"),
        Paragraph(f"<b>Pergunta:</b> {safe(lesson['listening']['question'])}", STYLES["body"]),
        Paragraph(f"<b>Resposta:</b> {safe(lesson['listening']['answer'])}", STYLES["body"]),
        HRFlowable(width="100%", thickness=0.7, color=LINE, spaceBefore=10, spaceAfter=14),
        *section_header("REGISTRO", "Fechamento da aula"),
        Paragraph("Data: ____ / ____ / ______&nbsp;&nbsp;&nbsp;&nbsp; Tempo estudado: ______ min", STYLES["body"]),
        Paragraph("Minha frase nova: ____________________________________________________________", STYLES["body"]),
        Paragraph("O que ainda preciso revisar: __________________________________________________", STYLES["body"]),
        Spacer(1, 0.4 * cm),
        callout("PRÓXIMO", "Revisão espaçada", "Repita a frase-modelo amanhã e refaça a escuta em velocidade natural daqui a sete dias.", BLUE),
    ])
    return story


def generate_pdf(lesson_id: str, lesson: dict, output_path: Path):
    course, number, title, _focus = LESSON_META[lesson_id]
    doc = SimpleDocTemplate(
        str(output_path), pagesize=A4,
        rightMargin=1.6 * cm, leftMargin=1.6 * cm,
        topMargin=1.75 * cm, bottomMargin=1.6 * cm,
        title=f"English Forward - Aula {number} - {title}",
        author="English Forward",
        subject=f"Apostila {course} - Método PDP",
    )
    doc.build(build_story(lesson_id, lesson), onFirstPage=draw_header_footer, onLaterPages=draw_header_footer)


def main():
    data = json.loads(CONTENT_PATH.read_text(encoding="utf-8"))
    lessons = data["lessons"]
    missing = set(LESSON_META) - set(lessons)
    extra = set(lessons) - set(LESSON_META)
    if missing or extra:
        raise ValueError(f"Content mismatch. Missing={sorted(missing)} extra={sorted(extra)}")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    PRIVATE_DIR.mkdir(parents=True, exist_ok=True)
    for lesson_id in LESSON_META:
        output_path = OUTPUT_DIR / f"{lesson_id}.pdf"
        generate_pdf(lesson_id, lessons[lesson_id], output_path)
        (PRIVATE_DIR / output_path.name).write_bytes(output_path.read_bytes())
        print(f"generated {output_path.name}")


if __name__ == "__main__":
    main()
