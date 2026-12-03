"""Render the complete Kami visitor system message as UTF-8."""

from pathlib import Path
import sys


def render_prompt(directory: Path) -> str:
    files = (
        "system-prompt.txt",
        "knowledge/programme.md",
        "knowledge/exhibits.md",
        "knowledge/sanctuary-tech.md",
        "knowledge/faq.md",
    )
    documents = []
    for relative_path in files:
        content = (directory / relative_path).read_text(encoding="utf-8").strip()
        if not content:
            raise ValueError(f"{relative_path} is empty")
        documents.append(content)

    system_prompt, *reference_documents = documents
    references = (
        f"--- {Path(relative_path).name} ---\n{content}"
        for relative_path, content in zip(files[1:], reference_documents)
    )
    return "\n\n".join([system_prompt, "PUBLIC REFERENCE", *references]) + "\n"


if __name__ == "__main__":
    try:
        prompt = render_prompt(Path(__file__).resolve().parent)
    except (OSError, ValueError) as error:
        sys.exit(f"Cannot load Kami visitor context: {error}")
    sys.stdout.buffer.write(prompt.encode("utf-8"))
