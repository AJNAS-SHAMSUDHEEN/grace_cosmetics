"""Utilities for large-scale 1-click product imports from .xlsx (with embedded photos) and .csv files."""
from __future__ import annotations

import csv
import io
import json
import re
import uuid
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Callable, Dict, List, Optional, Tuple


SUPPORTED_IMAGE_MAGIC = (b"\x89PNG\r\n\x1a\n", b"\xff\xd8\xff", b"RIFF")
PLACEHOLDER_DASHES = {"", "-", "—", "–", "n/a", "na", "none"}


def _col_letters_to_index(cell_ref: str) -> int:
    """Convert Excel cell coordinate like 'D5' or 'AA12' to a 0-based column index."""
    letters = "".join(ch for ch in cell_ref if ch.isalpha()).upper()
    idx = 0
    for ch in letters:
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return max(0, idx - 1)


def _strip_ns(tag: str) -> str:
    return tag.split("}", 1)[-1] if "}" in tag else tag


def _split_list_cell(raw: str, default: Optional[List[str]] = None, split_commas: bool = False) -> List[str]:
    """Parse newline- or bullet-separated Excel cells into a clean list of strings."""
    cleaned = (raw or "").strip()
    if cleaned.lower() in PLACEHOLDER_DASHES:
        return list(default or [])
    parts = re.split(r"[\r\n]+|[•▪●]" + (r"|," if split_commas else ""), cleaned)
    items = [p.strip(" -\t") for p in parts if p and p.strip(" -\t").lower() not in PLACEHOLDER_DASHES]
    return items if items else list(default or [])


def _extract_detail_value(details_text: str, keys: Tuple[str, ...]) -> Optional[str]:
    for line in (details_text or "").splitlines():
        if ":" not in line:
            continue
        k, v = line.split(":", 1)
        if k.strip().lower() in keys and v.strip():
            return v.strip()
    return None


def _infer_category(name: str, explicit_cat: Optional[str]) -> str:
    if explicit_cat and explicit_cat.strip().lower() not in PLACEHOLDER_DASHES:
        return explicit_cat.strip()
    low = (name or "").lower()
    if any(k in low for k in ("shampoo", "conditioner", "hair", "skala", "scalp", "cachos")):
        return "Hair Care"
    if any(k in low for k in ("booster pro", "age-r", "dryer", "straightener", "curler", "device", "machine")):
        return "Machines"
    if any(k in low for k in ("eye patch", "eye cream", "mascara", "eyeliner", "eyeshadow", "lash")):
        return "Eye Care"
    if any(k in low for k in ("body wash", "body peeling", "body lotion", "deodorant", "fragrance mist")):
        return "Bath & Body"
    if any(k in low for k in ("serum", "ampoule", "drop", "shot")):
        return "Serums"
    if any(k in low for k in ("cream", "moistur", "jelly cream", "lotion", "balm")):
        return "Moisturizers"
    if any(k in low for k in ("cleans", "foam", "oil mild", "powder wash")):
        return "Cleansers"
    if any(k in low for k in ("sunscreen", "sun cream", "spf")):
        return "Sunscreen"
    if any(k in low for k in ("mask", "pad")):
        return "Face Masks"
    return "Skincare"


def _resolve_zip_path(base_xml: str, rel_target: str) -> str:
    target = rel_target.strip()
    if target.startswith("/"):
        return target.lstrip("/")
    base_dir = Path(base_xml).parent
    combined = (base_dir / target).as_posix()
    parts: List[str] = []
    for seg in combined.split("/"):
        if seg in ("", "."):
            continue
        if seg == "..":
            if parts:
                parts.pop()
        else:
            parts.append(seg)
    return "/".join(parts)


def _read_shared_strings(zf: zipfile.ZipFile) -> List[str]:
    if "xl/sharedStrings.xml" not in zf.namelist():
        return []
    root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
    strings: List[str] = []
    for si in root:
        if _strip_ns(si.tag) != "si":
            continue
        parts = [elem.text or "" for elem in si.iter() if _strip_ns(elem.tag) == "t"]
        strings.append("".join(parts))
    return strings


def _find_first_sheet_path(zf: zipfile.ZipFile) -> str:
    names = set(zf.namelist())
    if "xl/worksheets/sheet1.xml" in names:
        return "xl/worksheets/sheet1.xml"
    sheet_candidates = sorted(n for n in names if n.startswith("xl/worksheets/sheet") and n.endswith(".xml"))
    if not sheet_candidates:
        raise ValueError("No worksheet XML found inside .xlsx archive.")
    return sheet_candidates[0]


def _extract_row_images(zf: zipfile.ZipFile, sheet_path: str) -> Dict[int, Tuple[bytes, str]]:
    """Map 1-based worksheet row numbers to embedded (image_bytes, extension) inside .xlsx."""
    names = set(zf.namelist())
    sheet_dir = Path(sheet_path).parent.as_posix()
    sheet_rels_path = f"{sheet_dir}/_rels/{Path(sheet_path).name}.rels"
    if sheet_rels_path not in names:
        return {}

    sheet_rels_root = ET.fromstring(zf.read(sheet_rels_path))
    drawing_paths: List[str] = []
    for rel in sheet_rels_root:
        rel_type = rel.attrib.get("Type", "")
        target = rel.attrib.get("Target", "")
        if "drawing" in rel_type.lower() and target:
            drawing_paths.append(_resolve_zip_path(sheet_path, target))

    row_images: Dict[int, Tuple[bytes, str]] = {}
    for d_path in drawing_paths:
        if d_path not in names:
            continue
        d_rels_path = f"{Path(d_path).parent.as_posix()}/_rels/{Path(d_path).name}.rels"
        rid_to_media: Dict[str, str] = {}
        if d_rels_path in names:
            d_rels_root = ET.fromstring(zf.read(d_rels_path))
            for rel in d_rels_root:
                rid = rel.attrib.get("Id")
                target = rel.attrib.get("Target", "")
                if rid and target:
                    rid_to_media[rid] = _resolve_zip_path(d_path, target)

        d_root = ET.fromstring(zf.read(d_path))
        for anchor in d_root:
            anchor_tag = _strip_ns(anchor.tag)
            if anchor_tag not in ("oneCellAnchor", "twoCellAnchor"):
                continue
            from_row: Optional[int] = None
            embed_rid: Optional[str] = None
            for elem in anchor.iter():
                t = _strip_ns(elem.tag)
                if t == "from":
                    for child in elem:
                        if _strip_ns(child.tag) == "row" and child.text and child.text.strip().isdigit():
                            from_row = int(child.text.strip()) + 1  # DrawingML rows are 0-based
                elif t == "blip":
                    for attr_k, attr_v in elem.attrib.items():
                        if attr_k.endswith("embed") or attr_k == "embed":
                            embed_rid = attr_v
                            break
            if from_row is None or not embed_rid:
                continue
            media_path = rid_to_media.get(embed_rid)
            if not media_path or media_path not in names:
                continue
            img_bytes = zf.read(media_path)
            ext = Path(media_path).suffix.lstrip(".").lower() or "jpeg"
            if ext == "jpg":
                ext = "jpeg"
            # Keep first image per row (column B primary product photo)
            if from_row not in row_images and any(img_bytes.startswith(sig) for sig in SUPPORTED_IMAGE_MAGIC):
                row_images[from_row] = (img_bytes, ext)
    return row_images


def _parse_sheet_rows(zf: zipfile.ZipFile, sheet_path: str) -> List[Tuple[int, List[str]]]:
    shared_strings = _read_shared_strings(zf)
    root = ET.fromstring(zf.read(sheet_path))
    parsed_rows: List[Tuple[int, List[str]]] = []

    for row_elem in root.iter():
        if _strip_ns(row_elem.tag) != "row":
            continue
        r_attr = row_elem.attrib.get("r", "")
        row_cells: Dict[int, str] = {}
        max_col = -1
        for cell in row_elem:
            if _strip_ns(cell.tag) != "c":
                continue
            ref = cell.attrib.get("r", "")
            col_idx = _col_letters_to_index(ref) if ref else (max_col + 1)
            max_col = max(max_col, col_idx)
            cell_type = cell.attrib.get("t", "")

            value = ""
            if cell_type == "inlineStr":
                value = "".join(t.text or "" for t in cell.iter() if _strip_ns(t.tag) == "t")
            else:
                v_elem = next((ch for ch in cell if _strip_ns(ch.tag) == "v"), None)
                if v_elem is not None and v_elem.text is not None:
                    raw_val = v_elem.text
                    if cell_type == "s" and raw_val.isdigit():
                        idx = int(raw_val)
                        value = shared_strings[idx] if 0 <= idx < len(shared_strings) else ""
                    else:
                        value = raw_val
            row_cells[col_idx] = value

        if not row_cells:
            continue
        width = max_col + 1
        dense = [row_cells.get(i, "") for i in range(width)]
        excel_row_num = int(r_attr) if r_attr.isdigit() else (len(parsed_rows) + 1)
        parsed_rows.append((excel_row_num, dense))
    return parsed_rows


def _build_header_map(rows: List[Tuple[int, List[str]]]) -> Tuple[int, Dict[str, int]]:
    """Locate the column-header row and return (data_start_idx, normalized_header_indices)."""
    alias_groups = {
        "no": {"no", "no.", "sr", "sr.", "s.no", "#"},
        "image": {"image", "photo", "image url", "picture", "img"},
        "brand": {"brand", "brand name"},
        "name": {"product name", "name", "title", "item name"},
        "description": {"description", "details", "summary"},
        "benefits": {"key benefits", "benefits", "highlights"},
        "ingredients": {"key ingredients", "ingredients", "active ingredients", "inci"},
        "suitable": {"suitable for", "skin type", "skin types", "for"},
        "usage": {"how to use", "usage", "directions", "usage directions"},
        "product_details": {"product details", "specifications", "specs"},
        "category": {"category", "product category"},
        "price": {"price", "selling price", "mrp", "usd price"},
        "original_price": {"original price", "list price", "compare price"},
        "stock": {"stock", "stock count", "qty", "inventory"},
        "volume": {"volume", "size", "weight", "quantity"},
    }

    for list_idx, (_, cells) in enumerate(rows[:20]):
        found: Dict[str, int] = {}
        for col_idx, raw_h in enumerate(cells):
            h = (raw_h or "").strip().lower()
            for key, aliases in alias_groups.items():
                if h in aliases and key not in found:
                    found[key] = col_idx
        if "name" in found or ("no" in found and "brand" in found):
            # Fill default positional mapping for the 10-column template if omitted
            found.setdefault("no", 0)
            found.setdefault("image", 1)
            found.setdefault("brand", 2)
            found.setdefault("name", 3)
            found.setdefault("description", 4)
            found.setdefault("benefits", 5)
            found.setdefault("ingredients", 6)
            found.setdefault("suitable", 7)
            found.setdefault("usage", 8)
            found.setdefault("product_details", 9)
            return list_idx + 1, found

    return 0, {
        "no": 0,
        "image": 1,
        "brand": 2,
        "name": 3,
        "description": 4,
        "benefits": 5,
        "ingredients": 6,
        "suitable": 7,
        "usage": 8,
        "product_details": 9,
    }


def _save_embedded_image(
    img_bytes: bytes,
    ext: str,
    product_name: str,
    public_products_dir: Path,
    optimize_fn: Optional[Callable[[bytes, str], Tuple[bytes, str]]] = None,
) -> str:
    public_products_dir.mkdir(parents=True, exist_ok=True)
    if optimize_fn:
        img_bytes, ext = optimize_fn(img_bytes, ext)
    slug = re.sub(r"[^a-z0-9]+", "-", (product_name or "item").lower()).strip("-")[:36] or "item"
    filename = f"excel-{slug}-{uuid.uuid4().hex[:6]}.{ext}"
    dest = (public_products_dir / filename).resolve()
    if dest.parent != public_products_dir.resolve():
        raise ValueError("Invalid image output path")
    dest.write_bytes(img_bytes)
    return f"/products/{filename}"


def parse_excel_or_csv_upload(
    file_bytes: bytes,
    filename: str,
    public_products_dir: Path,
    optimize_fn: Optional[Callable[[bytes, str], Tuple[bytes, str]]] = None,
) -> Tuple[List[dict], int]:
    """Parse an uploaded .xlsx or .csv file into normalized product dicts + embedded image count."""
    lower_name = (filename or "").lower()
    row_images: Dict[int, Tuple[bytes, str]] = {}

    if lower_name.endswith(".xlsx") or file_bytes.startswith(b"PK"):
        try:
            with zipfile.ZipFile(io.BytesIO(file_bytes)) as zf:
                sheet_path = _find_first_sheet_path(zf)
                rows = _parse_sheet_rows(zf, sheet_path)
                row_images = _extract_row_images(zf, sheet_path)
        except zipfile.BadZipFile as exc:
            raise ValueError("Uploaded file is not a valid .xlsx Excel workbook.") from exc
    else:
        text = file_bytes.decode("utf-8-sig", errors="replace")
        reader = csv.reader(io.StringIO(text))
        rows = [(idx + 1, r) for idx, r in enumerate(reader) if any(cell.strip() for cell in r)]

    if not rows:
        return [], 0

    data_start_idx, col_map = _build_header_map(rows)
    items: List[dict] = []
    extracted_photo_count = 0

    def _cell(cells: List[str], key: str) -> str:
        idx = col_map.get(key)
        if idx is None or idx >= len(cells):
            return ""
        return (cells[idx] or "").strip()

    for excel_row_num, cells in rows[data_start_idx:]:
        name = _cell(cells, "name")
        if not name or name.lower() in PLACEHOLDER_DASHES:
            continue

        details_raw = _cell(cells, "product_details")
        brand = _cell(cells, "brand") or _extract_detail_value(details_raw, ("brand",)) or "Grace Beauty"
        variant_hint = _extract_detail_value(details_raw, ("variant", "shade", "edition"))
        volume = (
            _cell(cells, "volume")
            or _extract_detail_value(details_raw, ("quantity", "volume", "size", "net weight"))
            or "Standard Size"
        )
        explicit_cat = _cell(cells, "category") or _extract_detail_value(details_raw, ("category",))
        category = _infer_category(name, explicit_cat)

        price_raw = _cell(cells, "price") or _extract_detail_value(details_raw, ("price",)) or "26"
        try:
            price = max(0.01, float(re.sub(r"[^\d.]", "", price_raw) or "26"))
        except ValueError:
            price = 26.0

        orig_raw = _cell(cells, "original_price")
        original_price: Optional[float] = None
        if orig_raw:
            try:
                parsed_orig = float(re.sub(r"[^\d.]", "", orig_raw) or "0")
                if parsed_orig > price:
                    original_price = parsed_orig
            except ValueError:
                original_price = None

        stock_raw = _cell(cells, "stock")
        try:
            stock_count = max(0, int(float(re.sub(r"[^\d.]", "", stock_raw) or "50")))
        except ValueError:
            stock_count = 50

        desc = _cell(cells, "description")
        if desc.lower() in PLACEHOLDER_DASHES:
            desc = f"{name} by {brand}."

        benefits = _split_list_cell(
            _cell(cells, "benefits"),
            default=[f"Authentic {brand} skincare formulation", "Dermatologically tested daily care"],
        )
        ingredients = _split_list_cell(
            _cell(cells, "ingredients"),
            default=["Active Botanical Extracts", "Hydrating Humectants"],
            split_commas=True,
        )
        suitable_for = _split_list_cell(
            _cell(cells, "suitable"),
            default=["All Skin Types"],
            split_commas=True,
        )
        usage_raw = _cell(cells, "usage")
        usage_directions = (
            usage_raw
            if usage_raw and usage_raw.lower() not in PLACEHOLDER_DASHES
            else "Apply evenly to clean skin or hair as directed on the packaging."
        )

        # Resolve product image: prioritize embedded .xlsx drawing image, then Image URL cell, then brand SVG placeholder
        image_url = ""
        if excel_row_num in row_images:
            img_bytes, ext = row_images[excel_row_num]
            image_url = _save_embedded_image(img_bytes, ext, name, public_products_dir, optimize_fn=optimize_fn)
            extracted_photo_count += 1
        else:
            cell_img = _cell(cells, "image")
            if cell_img.startswith(("http://", "https://", "/")):
                image_url = cell_img
            else:
                b_key = brand.lower()
                slug_brand = b_key if b_key in ("abib", "anua", "skala", "medicube") else "abib"
                image_url = f"/products/placeholder-{slug_brand}.svg"

        sub_title = f"{brand} • {variant_hint}" if variant_hint else f"{brand} Formulation"
        normalized_details = (
            details_raw
            if details_raw and details_raw.lower() not in PLACEHOLDER_DASHES
            else f"Brand: {brand}\nProduct: {name}\nVolume: {volume}"
        )

        items.append(
            {
                "brand": brand,
                "name": name,
                "sub_title": sub_title,
                "category": category,
                "price": price,
                "original_price": original_price,
                "rating": 4.9,
                "review_count": 45,
                "volume": volume,
                "tag": "New",
                "image": image_url,
                "gallery": [image_url],
                "description": desc,
                "short_description": desc[:150],
                "key_benefits": benefits,
                "ingredients_list": ingredients,
                "active_compounds": [],
                "usage_directions": usage_directions,
                "skin_type": suitable_for,
                "texture": f"Brand: {brand}",
                "product_details": normalized_details,
                "in_stock": stock_count > 0,
                "stock_count": stock_count,
                "variants": [],
            }
        )

    return items, extracted_photo_count


def _xml_escape(text: str) -> str:
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def build_sample_excel_bytes() -> bytes:
    """Create a valid minimal .xlsx product import template with all 10 standard columns + Category/Price/Stock."""
    headers = [
        "No.",
        "Image",
        "Brand",
        "Product Name",
        "Description",
        "Key Benefits",
        "Key Ingredients",
        "Suitable For",
        "How to Use",
        "Product Details",
        "Category",
        "Price",
        "Stock",
    ]
    sample_row = [
        "1",
        "/products/abib-glutathiosome-dark-spot-pad.jpg",
        "Abib",
        "Sample Glutathione Dark Spot Toner",
        "Brightening daily hydrating toner formulated to calm skin and fade dullness.",
        "Fades dark spots\nBoosts radiance\nHydrates barrier",
        "Glutathione, Niacinamide, Panthenol",
        "Dull Skin, Sensitive Skin, All Skin Types",
        "Gently sweep over cleansed face morning and evening.",
        "Brand: Abib\nVariant: Brightening Glow\nQuantity: 150 ml",
        "Skincare",
        "28",
        "50",
    ]

    def _row_xml(r_num: int, vals: List[str]) -> str:
        cells = []
        for idx, val in enumerate(vals):
            col = chr(ord("A") + idx)
            cells.append(f'<c r="{col}{r_num}" t="inlineStr"><is><t>{_xml_escape(val)}</t></is></c>')
        return f'<row r="{r_num}">{"".join(cells)}</row>'

    sheet_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f'<sheetData>{_row_xml(1, headers)}{_row_xml(2, sample_row)}</sheetData>'
        "</worksheet>"
    )
    workbook_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        '<sheets><sheet name="Products" sheetId="1" r:id="rId1"/></sheets>'
        "</workbook>"
    )
    wb_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        "</Relationships>"
    )
    root_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        "</Relationships>"
    )
    content_types = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        "</Types>"
    )

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("_rels/.rels", root_rels)
        zf.writestr("xl/workbook.xml", workbook_xml)
        zf.writestr("xl/_rels/workbook.xml.rels", wb_rels)
        zf.writestr("xl/worksheets/sheet1.xml", sheet_xml)
    return buf.getvalue()
