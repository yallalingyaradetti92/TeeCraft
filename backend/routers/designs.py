import base64
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from database import get_db
from models import Design
from schemas import DesignCreate, DesignOut

router = APIRouter(prefix="/api/designs", tags=["designs"])

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
ALLOWED_TYPES = {"image/png", "image/jpeg", "image/webp"}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


@router.post("/upload-image")
async def upload_image(file: UploadFile = File(...)):
    """User uploads artwork to place on the shirt. Returns a URL the editor can load."""
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(400, "Only PNG, JPEG or WebP images are allowed")
    data = await file.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(400, "Image too large (max 10 MB)")
    ext = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp"}[file.content_type]
    name = f"art_{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / name).write_bytes(data)
    return {"url": f"/uploads/{name}"}


@router.post("", response_model=DesignOut)
def save_design(payload: DesignCreate, db: Session = Depends(get_db)):
    """Persist the fabric.js canvas state plus a PNG preview rendered by the editor."""
    try:
        header, b64 = payload.preview_data_url.split(",", 1)
        if "image/png" not in header:
            raise ValueError
        png = base64.b64decode(b64)
    except (ValueError, IndexError):
        raise HTTPException(400, "preview_data_url must be a PNG data URL")

    name = f"design_{uuid.uuid4().hex}.png"
    (UPLOAD_DIR / name).write_bytes(png)

    design = Design(name=payload.name, canvas_json=payload.canvas_json,
                    preview_path=name)
    db.add(design)
    db.commit()
    db.refresh(design)
    return DesignOut(id=design.id, name=design.name,
                     preview_url=f"/uploads/{design.preview_path}")


@router.get("/{design_id}", response_model=DesignOut)
def get_design(design_id: int, db: Session = Depends(get_db)):
    d = db.get(Design, design_id)
    if not d:
        raise HTTPException(404, "Design not found")
    return DesignOut(id=d.id, name=d.name, preview_url=f"/uploads/{d.preview_path}")
