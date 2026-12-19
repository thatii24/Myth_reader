from pathlib import Path
from PIL import Image, ImageOps


def forge_pages_to_pdf(
    page_paths: list[Path],
    output_pdf_path: Path,
    *,
    dpi: int = 300,
    cover_path: Path | None = None,
) -> tuple[int, int]:
    """
    Combine ordered scanned page images (plus optional AI-generated cover)
    into a real multi-page PDF document using Pillow.
    Returns (total_pages_written, file_size_bytes).
    """
    all_paths: list[Path] = []
    if cover_path and cover_path.exists():
        all_paths.append(cover_path)
    all_paths.extend(p for p in page_paths if p.exists())

    if not all_paths:
        raise ValueError("No valid image files found to forge into a PDF")

    images: list[Image.Image] = []
    try:
        for p in all_paths:
            with Image.open(p) as im:
                im = ImageOps.exif_transpose(im).convert("RGB")
                images.append(im.copy())

        output_pdf_path.parent.mkdir(parents=True, exist_ok=True)
        first, rest = images[0], images[1:]
        first.save(
            output_pdf_path,
            format="PDF",
            resolution=float(dpi),
            save_all=True,
            append_images=rest,
        )
    finally:
        for im in images:
            im.close()

    return len(all_paths), output_pdf_path.stat().st_size
