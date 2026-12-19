import base64
from io import BytesIO
from pathlib import Path
import textwrap
import httpx
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

from ..config import settings
from ..models import AppSettings


def _resolve_api_key(app_settings: AppSettings | None, provider: str) -> str:
    if provider == "openai":
        return (app_settings.openai_api_key if app_settings and app_settings.openai_api_key else settings.openai_api_key).strip()
    if provider == "gemini":
        return (app_settings.gemini_api_key if app_settings and app_settings.gemini_api_key else settings.gemini_api_key).strip()
    if provider == "replicate":
        return (app_settings.replicate_api_key if app_settings and app_settings.replicate_api_key else settings.replicate_api_key).strip()
    return ""


def enhance_scan_page_local(
    input_path: Path,
    output_path: Path,
    *,
    lift_shadows: bool = True,
    sharpen_print: bool = True,
    grayscale: bool = False,
) -> tuple[str, str]:
    """High-quality local Pillow pipeline for physical book scan cleanup."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(input_path) as img:
        img = ImageOps.exif_transpose(img)
        if grayscale:
            img = ImageOps.grayscale(img).convert("RGB")
        else:
            img = img.convert("RGB")

        # Normalize paper background and lift gutter shadows
        if lift_shadows:
            img = ImageOps.autocontrast(img, cutoff=1)
            img = ImageEnhance.Brightness(img).enhance(1.06)
            img = ImageEnhance.Contrast(img).enhance(1.18)

        # Crisp typography without harsh halos
        if sharpen_print:
            img = img.filter(ImageFilter.UnsharpMask(radius=1.4, percent=140, threshold=3))

        img.save(output_path, format="PNG", optimize=True)

    ops = []
    if lift_shadows:
        ops.append("auto-contrast & shadow lift")
    if sharpen_print:
        ops.append("unsharp-mask print clarity")
    if grayscale:
        ops.append("archival grayscale")
    note = "Local Pillow enhancement: " + (", ".join(ops) if ops else "normalized PNG")
    return "local-pillow", note


async def enhance_scan_page(
    input_path: Path,
    output_path: Path,
    *,
    app_settings: AppSettings | None = None,
    provider_override: str | None = None,
    lift_shadows: bool = True,
    sharpen_print: bool = True,
    grayscale: bool = False,
) -> tuple[str, str]:
    """
    Enhance a scanned book page using the configured cloud AI provider
    (OpenAI / Gemini / Replicate), with automatic local Pillow fallback
    when no API key is configured or provider is 'local'.
    """
    provider = (provider_override or (app_settings.ai_provider if app_settings else settings.ai_provider) or "local").lower()
    api_key = _resolve_api_key(app_settings, provider)
    enhance_model = (app_settings.ai_enhance_model if app_settings else "gpt-image-1") or "gpt-image-1"

    if provider == "local" or not api_key:
        return enhance_scan_page_local(
            input_path,
            output_path,
            lift_shadows=lift_shadows,
            sharpen_print=sharpen_print,
            grayscale=grayscale,
        )

    prompt_parts = [
        "Restore and enhance this photographed physical book page for archival digital reading.",
        "Preserve every word and layout faithfully without inventing text.",
    ]
    if lift_shadows:
        prompt_parts.append("Flatten uneven lighting, remove page-gutter shadows, and whiten yellowed paper cleanly.")
    if sharpen_print:
        prompt_parts.append("Sharpen printed ink for crisp high-contrast readability.")
    if grayscale:
        prompt_parts.append("Convert to clean monochrome archival print.")
    prompt = " ".join(prompt_parts)

    try:
        if provider == "openai":
            raw_bytes = input_path.read_bytes()
            async with httpx.AsyncClient(timeout=90.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/images/edits",
                    headers={"Authorization": f"Bearer {api_key}"},
                    data={"model": enhance_model, "prompt": prompt},
                    files={"image": (input_path.name, raw_bytes, "image/png")},
                )
                resp.raise_for_status()
                data = resp.json()
                item = data["data"][0]
                if item.get("b64_json"):
                    img_bytes = base64.b64decode(item["b64_json"])
                else:
                    dl = await client.get(item["url"])
                    dl.raise_for_status()
                    img_bytes = dl.content
            output_path.parent.mkdir(parents=True, exist_ok=True)
            output_path.write_bytes(img_bytes)
            return f"openai:{enhance_model}", "Enhanced via OpenAI Images Edit API"

        if provider == "gemini":
            model = enhance_model if "gemini" in enhance_model.lower() else "gemini-2.0-flash-exp-image-generation"
            b64_img = base64.b64encode(input_path.read_bytes()).decode("ascii")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
            payload = {
                "contents": [
                    {
                        "parts": [
                            {"text": prompt},
                            {"inlineData": {"mimeType": "image/png", "data": b64_img}},
                        ]
                    }
                ],
                "generationConfig": {"responseModalities": ["IMAGE", "TEXT"]},
            }
            async with httpx.AsyncClient(timeout=90.0) as client:
                resp = await client.post(url, json=payload)
                resp.raise_for_status()
                body = resp.json()
                for cand in body.get("candidates", []):
                    for part in cand.get("content", {}).get("parts", []):
                        inline = part.get("inlineData") or part.get("inline_data")
                        if inline and inline.get("data"):
                            output_path.parent.mkdir(parents=True, exist_ok=True)
                            output_path.write_bytes(base64.b64decode(inline["data"]))
                            return f"gemini:{model}", "Enhanced via Google Gemini Image API"

        if provider == "replicate":
            model = enhance_model if "/" in enhance_model else "sczhou/codeformer"
            b64_uri = "data:image/png;base64," + base64.b64encode(input_path.read_bytes()).decode("ascii")
            async with httpx.AsyncClient(timeout=90.0) as client:
                resp = await client.post(
                    f"https://api.replicate.com/v1/models/{model}/predictions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Prefer": "wait=60",
                        "Content-Type": "application/json",
                    },
                    json={"input": {"image": b64_uri, "prompt": prompt}},
                )
                resp.raise_for_status()
                pred = resp.json()
                out = pred.get("output")
                out_url = out[0] if isinstance(out, list) and out else (out if isinstance(out, str) else None)
                if out_url:
                    dl = await client.get(out_url)
                    dl.raise_for_status()
                    output_path.parent.mkdir(parents=True, exist_ok=True)
                    output_path.write_bytes(dl.content)
                    return f"replicate:{model}", "Enhanced via Replicate API"
    except Exception as exc:
        used, local_note = enhance_scan_page_local(
            input_path,
            output_path,
            lift_shadows=lift_shadows,
            sharpen_print=sharpen_print,
            grayscale=grayscale,
        )
        return f"{used} (fallback)", f"{local_note}; cloud provider '{provider}' error: {exc}"

    return enhance_scan_page_local(
        input_path,
        output_path,
        lift_shadows=lift_shadows,
        sharpen_print=sharpen_print,
        grayscale=grayscale,
    )


def generate_cover_local(
    output_path: Path,
    *,
    title: str,
    author: str,
    style: str = "",
) -> tuple[str, str]:
    """Generate a handsome classic clothbound cover PNG locally when no cloud AI key is set."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    w, h = 800, 1200
    img = Image.new("RGB", (w, h), (16, 26, 38))  # Deep Night Sea navy
    draw = ImageDraw.Draw(img)

    # Subtle vertical gradient bands
    for y in range(h):
        ratio = y / h
        r = int(14 + ratio * 10)
        g = int(24 + ratio * 16)
        b = int(38 + ratio * 18)
        draw.line([(0, y), (w, y)], fill=(r, g, b))

    # Spine shadow on left
    for x in range(44):
        shade = int(8 + (x / 44) * 14)
        draw.line([(x, 0), (x, h)], fill=(shade, shade + 6, shade + 14))

    gold = (212, 175, 106)
    muted_gold = (158, 130, 82)
    cream = (242, 236, 224)

    # Double gold foil frame
    draw.rectangle([76, 66, w - 56, h - 66], outline=gold, width=3)
    draw.rectangle([90, 80, w - 70, h - 80], outline=muted_gold, width=1)

    # Corner ornaments
    for cx, cy in [(90, 80), (w - 70, 80), (90, h - 80), (w - 70, h - 80)]:
        draw.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=gold)

    # Load font safely
    try:
        title_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", 52)
        author_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf", 30)
        label_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
    except Exception:
        title_font = ImageFont.load_default()
        author_font = ImageFont.load_default()
        label_font = ImageFont.load_default()

    # Header edition mark
    draw.text((w // 2, 145), "READINGLIFE ARCHIVE EDITION", fill=gold, font=label_font, anchor="mm")
    draw.line([(240, 175), (w - 220, 175)], fill=muted_gold, width=1)

    # Wrapped Title
    wrapped = textwrap.wrap(title.strip() or "Untitled Volume", width=18)[:5]
    y_cursor = 380
    for line in wrapped:
        draw.text((w // 2 + 10, y_cursor), line, fill=cream, font=title_font, anchor="mm")
        y_cursor += 70

    # Ornamental diamond divider
    div_y = max(y_cursor + 45, 720)
    draw.line([(220, div_y), (w - 200, div_y)], fill=gold, width=2)
    draw.polygon([(w // 2 + 10, div_y - 10), (w // 2 + 20, div_y), (w // 2 + 10, div_y + 10), (w // 2, div_y)], fill=gold)

    # Author
    draw.text((w // 2 + 10, div_y + 70), author.strip() or "Unknown Author", fill=gold, font=author_font, anchor="mm")

    # Footer colophon
    draw.text((w // 2 + 10, h - 135), "ODYSSEY PERSONAL STUDY", fill=muted_gold, font=label_font, anchor="mm")

    img.save(output_path, format="PNG", optimize=True)
    return "local-studio", f"Generated local clothbound edition cover ({style or 'classic navy & gold'})"


async def generate_book_cover(
    output_path: Path,
    *,
    title: str,
    author: str,
    description: str = "",
    prompt_override: str | None = None,
    style_override: str | None = None,
    app_settings: AppSettings | None = None,
    provider_override: str | None = None,
) -> tuple[str, str]:
    """
    Generate an AI book cover using OpenAI, Google Gemini, or Replicate,
    with automatic local Pillow studio cover fallback when no API key is configured.
    """
    provider = (provider_override or (app_settings.ai_provider if app_settings else settings.ai_provider) or "local").lower()
    api_key = _resolve_api_key(app_settings, provider)
    cover_model = (app_settings.ai_cover_model if app_settings else "gpt-image-1") or "gpt-image-1"
    style = style_override or (app_settings.ai_cover_style if app_settings else "classic clothbound literary edition with gold foil")

    prompt = (
        prompt_override
        or f"Design a refined vertical book cover for '{title}' by {author}. "
        f"Style: {style}. "
        f"{('Theme: ' + description[:240]) if description else ''} "
        "Clean literary typography, balanced composition, no watermarks."
    )

    if provider == "local" or not api_key:
        used, _ = generate_cover_local(output_path, title=title, author=author, style=style)
        return used, prompt

    try:
        if provider == "openai":
            async with httpx.AsyncClient(timeout=90.0) as client:
                body: dict = {"model": cover_model, "prompt": prompt, "size": "1024x1536" if cover_model == "gpt-image-1" else "1024x1792"}
                if cover_model != "gpt-image-1":
                    body["response_format"] = "b64_json"
                resp = await client.post(
                    "https://api.openai.com/v1/images/generations",
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json=body,
                )
                resp.raise_for_status()
                item = resp.json()["data"][0]
                if item.get("b64_json"):
                    img_bytes = base64.b64decode(item["b64_json"])
                else:
                    dl = await client.get(item["url"])
                    dl.raise_for_status()
                    img_bytes = dl.content
            output_path.parent.mkdir(parents=True, exist_ok=True)
            output_path.write_bytes(img_bytes)
            return f"openai:{cover_model}", prompt

        if provider == "gemini":
            model = cover_model if ("imagen" in cover_model.lower() or "gemini" in cover_model.lower()) else "imagen-3.0-generate-002"
            async with httpx.AsyncClient(timeout=90.0) as client:
                if "imagen" in model.lower():
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:predict?key={api_key}"
                    resp = await client.post(
                        url,
                        json={
                            "instances": [{"prompt": prompt}],
                            "parameters": {"sampleCount": 1, "aspectRatio": "3:4"},
                        },
                    )
                    resp.raise_for_status()
                    b64 = resp.json()["predictions"][0]["bytesBase64Encoded"]
                    img_bytes = base64.b64decode(b64)
                else:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
                    resp = await client.post(
                        url,
                        json={
                            "contents": [{"parts": [{"text": prompt}]}],
                            "generationConfig": {"responseModalities": ["IMAGE", "TEXT"]},
                        },
                    )
                    resp.raise_for_status()
                    img_bytes = b""
                    for cand in resp.json().get("candidates", []):
                        for part in cand.get("content", {}).get("parts", []):
                            inline = part.get("inlineData") or part.get("inline_data")
                            if inline and inline.get("data"):
                                img_bytes = base64.b64decode(inline["data"])
                                break
                if img_bytes:
                    output_path.parent.mkdir(parents=True, exist_ok=True)
                    output_path.write_bytes(img_bytes)
                    return f"gemini:{model}", prompt

        if provider == "replicate":
            model = cover_model if "/" in cover_model else "black-forest-labs/flux-schnell"
            async with httpx.AsyncClient(timeout=90.0) as client:
                resp = await client.post(
                    f"https://api.replicate.com/v1/models/{model}/predictions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Prefer": "wait=60",
                        "Content-Type": "application/json",
                    },
                    json={"input": {"prompt": prompt, "aspect_ratio": "2:3"}},
                )
                resp.raise_for_status()
                out = resp.json().get("output")
                out_url = out[0] if isinstance(out, list) and out else (out if isinstance(out, str) else None)
                if out_url:
                    dl = await client.get(out_url)
                    dl.raise_for_status()
                    output_path.parent.mkdir(parents=True, exist_ok=True)
                    output_path.write_bytes(dl.content)
                    return f"replicate:{model}", prompt
    except Exception:
        used, _ = generate_cover_local(output_path, title=title, author=author, style=style)
        return f"{used} (fallback)", prompt

    used, _ = generate_cover_local(output_path, title=title, author=author, style=style)
    return used, prompt
