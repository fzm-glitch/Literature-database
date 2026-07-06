#!/usr/bin/env python3
import re
import sys


def is_page_noise(line):
    value = line.strip()
    if not value:
        return False
    if re.fullmatch(r"\d+", value):
        return True
    if re.search(r"\.{4,}\s*\d+$", value):
        return True
    if re.fullmatch(r"\d{4}-\d{4}\]\s+[A-Z][A-Z\s-]+\s+\d+", value):
        return True
    if re.fullmatch(r"\d+\s+[A-Z][A-Za-z\s.]+\[Vol\.\s*\d+", value):
        return True
    return False


def is_heading(line):
    value = line.strip()
    if not value:
        return False
    if re.fullmatch(r"(ABSTRACT|INTRODUCTION|CONCLUSION|APPENDIX|REFERENCES|BIBLIOGRAPHY)", value, re.I):
        return True
    if re.fullmatch(r"([IVX]+\.|[A-Z]\.|\d+\.)(\s+.+)?", value):
        return True
    if len(value) <= 90 and value.upper() == value and re.search(r"[A-Z]", value):
        return True
    return False


def starts_structural_line(line):
    value = line.strip()
    return bool(
        re.match(r"^(\[\d+\]|\d+\.|[A-Z]\.|[IVX]+\.|\*+)\s+", value)
        or re.match(r"^(Figure|Table|Appendix|Observation|Proof|Section)\b", value)
    )


def is_standard_section_heading(line):
    value = line.strip()
    return bool(
        re.fullmatch(r"(ABSTRACT|INTRODUCTION|CONCLUSION|APPENDIX|REFERENCES|BIBLIOGRAPHY)", value, re.I)
        or re.fullmatch(r"([IVX]+\.|[A-Z]\.|\d+\.)(\s+.+)?", value)
    )


def is_title_fragment(line):
    value = line.strip()
    looks_like_author_line = bool(
        re.search(r"\bAND\b", value)
        and re.search(r"[*†‡]|\d", value)
    )
    return (
        8 <= len(value) <= 120
        and value.upper() == value
        and re.search(r"[A-Z]", value)
        and not is_standard_section_heading(value)
        and not looks_like_author_line
    )


def merge_adjacent_title_fragments(paragraphs):
    merged = []
    for paragraph in paragraphs:
        if merged and is_title_fragment(merged[-1]) and is_title_fragment(paragraph):
            merged[-1] = f"{merged[-1]} {paragraph}"
        else:
            merged.append(paragraph)
    return merged


def join_lines(lines):
    paragraphs = []
    current = ""

    def flush():
        nonlocal current
        if current.strip():
            paragraphs.append(current.strip())
        current = ""

    for raw in lines:
        line = re.sub(r"\s+", " ", raw.strip())
        if not line or is_page_noise(line):
            flush()
            continue
        if is_heading(line):
            flush()
            paragraphs.append(line)
            continue
        if not current:
            current = line
            continue
        if starts_structural_line(line):
            flush()
            current = line
            continue
        if current.endswith("-"):
            if line[:1].islower():
                current = current + line
            else:
                current = current[:-1] + " " + line
        else:
            current = current + " " + line
    flush()
    paragraphs = merge_adjacent_title_fragments(paragraphs)
    return "\n\n".join(paragraphs)


def remove_toc_lines(lines):
    dotleader_indexes = {i for i, line in enumerate(lines) if re.search(r"\.{4,}\s*\d+\s*$", line.strip())}
    if len(dotleader_indexes) < 4:
        return lines

    remove = set(dotleader_indexes)
    for index in dotleader_indexes:
        previous = index - 1
        if previous >= 0:
            prev_line = lines[previous].strip()
            if re.match(r"^([IVX]+\.|[A-Z]\.|\d+\.)\s+", prev_line) or len(prev_line) < 80:
                remove.add(previous)
    return [line for i, line in enumerate(lines) if i not in remove]


def repair_pdf_artifacts(text):
    replacements = {
        "\ufb00": "ff",
        "\ufb01": "fi",
        "\ufb02": "fl",
        "\ufb03": "ffi",
        "\ufb04": "ffl",
        "\u2212": "-",
        "\u00a0": " ",
        "\u2022": "-",
        "\u25cf": "-",
    }
    for old, new in replacements.items():
        text = text.replace(old, new)

    text = re.sub(r"\(cid:\d+\)", "", text)
    text = re.sub(r"\s+([,.;:?!])", r"\1", text)
    text = re.sub(r"([(\[{])\s+", r"\1", text)
    text = re.sub(r"\s+([)\]}])", r"\1", text)

    # Common word breaks introduced by PDF line wrapping. Keep real compounds such as
    # "long-term", "input-output", and "supply-chain" intact.
    word_breaks = [
        ("longterm", "long-term"),
        ("Longterm", "Long-term"),
        ("selfreliance", "self-reliance"),
        ("Selfreliance", "Self-reliance"),
        ("collabora-tion", "collaboration"),
        ("Collabora-tion", "Collaboration"),
        ("sci-ence", "science"),
        ("Sci-ence", "Science"),
        ("check-ing", "checking"),
        ("Check-ing", "Checking"),
        ("pro-vides", "provides"),
        ("Pro-vides", "Provides"),
        ("dis-rupted", "disrupted"),
        ("Dis-rupted", "Disrupted"),
        ("produc-tion", "production"),
        ("Produc-tion", "Production"),
        ("asym-metric", "asymmetric"),
        ("Asym-metric", "Asymmetric"),
        ("de-mand", "demand"),
        ("De-mand", "Demand"),
        ("af-fected", "affected"),
        ("Af-fected", "Affected"),
        ("ear-lier", "earlier"),
        ("Ear-lier", "Earlier"),
        ("con-temporary", "contemporary"),
        ("Con-temporary", "Contemporary"),
        ("spend-ing", "spending"),
        ("Spend-ing", "Spending"),
    ]
    for old, new in word_breaks:
        text = text.replace(old, new)

    text = re.sub(r"(?<![.!?;:])\n\n([a-z])", r" \1", text)
    text = re.sub(r"(?<![.!?;:])\n\n([A-Z]{2,}(?:\([a-z]\))?\.?)\n\n", r" \1\n\n", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def clean_page_text(text):
    text = text.replace("\r", "\n")
    text = text.replace("\u00ad", "")
    text = re.sub(r"[ \t]+", " ", text)
    lines = remove_toc_lines(text.splitlines())
    cleaned = join_lines(lines)
    cleaned = repair_pdf_artifacts(cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def extract_with_pdfplumber(path):
    import pdfplumber

    chunks = []
    with pdfplumber.open(path) as pdf:
        for index, page in enumerate(pdf.pages, start=1):
            text = page.extract_text(x_tolerance=1, y_tolerance=3) or ""
            cleaned = clean_page_text(text)
            if cleaned:
                chunks.append(cleaned)
    return repair_pdf_artifacts("\n\n".join(chunks)).strip()


def extract_with_pypdf(path):
    from pypdf import PdfReader

    reader = PdfReader(path)
    chunks = []
    for index, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        cleaned = clean_page_text(text)
        if cleaned:
            chunks.append(cleaned)
    return repair_pdf_artifacts("\n\n".join(chunks)).strip()


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: extract-pdf-text.py INPUT.pdf")
    path = sys.argv[1]
    try:
        text = extract_with_pdfplumber(path)
    except Exception:
        text = extract_with_pypdf(path)
    sys.stdout.write(text)


if __name__ == "__main__":
    main()
