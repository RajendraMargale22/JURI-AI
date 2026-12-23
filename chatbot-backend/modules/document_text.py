
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile, ZipFile

from fastapi import UploadFile

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_TEXT_CHARS = 120_000
MAX_PDF_PAGES = 100
SUPPORTED_SUFFIXES = {".pdf", ".docx", ".txt", ".md"}


async def read_document(upload: UploadFile) -> tuple[str, bytes]:
    suffix = Path(upload.filename or "").suffix.lower()
    if suffix not in SUPPORTED_SUFFIXES:
        raise ValueError("Supported files are PDF, DOCX, TXT and Markdown")
    content = await upload.read(MAX_UPLOAD_BYTES + 1)
    if not content or len(content) > MAX_UPLOAD_BYTES:
        raise ValueError("File must be nonempty and at most 10 MB")
    if suffix == ".pdf" and b"%PDF-" not in content[:1024]:
        raise ValueError("Invalid PDF file")
    if suffix == ".docx" and not content.startswith(b"PK\x03\x04"):
        raise ValueError("Invalid DOCX file")
    return suffix, content


def _docx_text(content: bytes) -> str:
    from docx import Document
    from docx.table import Table
    from docx.text.paragraph import Paragraph

    with ZipFile(BytesIO(content)) as archive:
        entries = archive.infolist()
        if len(entries) > 1000 or sum(entry.file_size for entry in entries) > 40 * 1024 * 1024:
            raise ValueError("DOCX exceeds extraction limits")
        if "word/document.xml" not in archive.namelist():
            raise ValueError("Invalid Word document")

    def blocks(container):
        for item in container.iter_inner_content():
            if isinstance(item, Paragraph):
                yield item.text
            elif isinstance(item, Table):
                for row in item.rows:
                    yield " | ".join(" ".join(blocks(cell)) for cell in row.cells)

    return "\n".join(blocks(Document(BytesIO(content))))


def extract_document_text(suffix: str, content: bytes) -> str:
    try:
        if suffix == ".pdf":
            from pypdf import PdfReader
            reader = PdfReader(BytesIO(content))
            if len(reader.pages) > MAX_PDF_PAGES:
                raise ValueError("PDF exceeds the page limit")
            pages = [(page.extract_text() or "").strip() for page in reader.pages]
            if not all(pages):
                raise ValueError("Some PDF pages had no readable text. Upload a text-searchable version.")
            text = "\n".join(pages)
        elif suffix == ".docx":
            text = _docx_text(content)
        else:
            text = content.decode("utf-8-sig")
    except (BadZipFile, UnicodeError) as error:
        raise ValueError("The document could not be decoded") from error
    text = text.strip()
    if not text or len(text) > MAX_TEXT_CHARS:
        raise ValueError("Document is empty or exceeds the text extraction limit")
    return text
