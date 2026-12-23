
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
import os

from fastapi import UploadFile

MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))
MAX_TEXT_CHARS = 250_000
MAX_PDF_PAGES = 150
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".md"}
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "text/markdown",
    "application/octet-stream",
}


def _pdf_text(source: BytesIO) -> str:
    from pypdf import PdfReader

    reader = PdfReader(source)
    if reader.is_encrypted:
        raise ValueError("Remove PDF encryption before submitting the document")
    if len(reader.pages) > MAX_PDF_PAGES:
        raise ValueError("PDF exceeds the page limit")
    pages = []
    total = 0
    for page in reader.pages:
        contents = page.get_contents()
        if contents is not None and len(contents.get_data()) > 8 * 1024 * 1024:
            raise ValueError("PDF page exceeds extraction limits")
        text = (page.extract_text() or "").strip()
        if not text:
            raise ValueError("Some PDF pages had no readable text. Upload a text-searchable version.")
        total += len(text)
        if total > MAX_TEXT_CHARS:
            raise ValueError("Contract text exceeds extraction limits")
        pages.append(text)
    return "\n".join(pages)


def _docx_text(source: BytesIO) -> str:
    from docx import Document
    from docx.table import Table
    from docx.text.paragraph import Paragraph

    with ZipFile(source) as archive:
        entries = archive.infolist()
        if len(entries) > 1000 or sum(entry.file_size for entry in entries) > 40 * 1024 * 1024:
            raise ValueError("DOCX exceeds extraction limits")
        if "word/document.xml" not in archive.namelist():
            raise ValueError("Invalid Word document")
    source.seek(0)

    def blocks(container):
        for item in container.iter_inner_content():
            if isinstance(item, Paragraph):
                yield item.text
            elif isinstance(item, Table):
                for row in item.rows:
                    yield " | ".join(" ".join(blocks(cell)) for cell in row.cells)

    return "\n".join(blocks(Document(source)))


def extract_upload_text(file: UploadFile) -> str:
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise ValueError("Supported file types are PDF, DOCX, TXT and Markdown")
    if file.content_type and file.content_type.lower() not in ALLOWED_MIME_TYPES:
        raise ValueError("Unsupported upload content type")
    content = file.file.read(MAX_UPLOAD_BYTES + 1)
    if not content or len(content) > MAX_UPLOAD_BYTES:
        raise ValueError("File is empty or exceeds the upload size limit")
    try:
        if suffix == ".pdf":
            if b"%PDF-" not in content[:1024]:
                raise ValueError("Invalid PDF file")
            text = _pdf_text(BytesIO(content))
        elif suffix == ".docx":
            if not content.startswith(b"PK\x03\x04"):
                raise ValueError("Invalid Word document")
            text = _docx_text(BytesIO(content))
        else:
            text = content.decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise ValueError("Upload a UTF-8 text document") from error
    except ValueError:
        raise
    except Exception as error:
        raise ValueError("Document is damaged or could not be read") from error
    if not text.strip():
        raise ValueError("Document has no readable text")
    if len(text) > MAX_TEXT_CHARS:
        raise ValueError("Contract text exceeds extraction limits")
    return text.strip()
