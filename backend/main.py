import json
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from database import Base, engine, SessionLocal
from models import Product
from routers import products, designs, orders

Base.metadata.create_all(bind=engine)

app = FastAPI(title="T-Shirt Store API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products.router)
app.include_router(designs.router)
app.include_router(orders.router)

UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


SEED_PRODUCTS = [
    {
        "name": "Classic Round Neck",
        "style": "round-neck",
        "description": "180 GSM combed cotton, regular fit.",
        "base_price": 399.0,
        "colors": ["#ffffff", "#1a1a1a", "#1e3a5f", "#7a1f2b", "#2d5a3d"],
        "sizes": ["S", "M", "L", "XL", "XXL"],
    },
    {
        "name": "Premium Polo",
        "style": "polo",
        "description": "220 GSM pique cotton with collar.",
        "base_price": 649.0,
        "colors": ["#ffffff", "#1a1a1a", "#1e3a5f", "#4a4a4a"],
        "sizes": ["S", "M", "L", "XL"],
    },
    {
        "name": "Oversized Street Tee",
        "style": "oversized",
        "description": "240 GSM heavy cotton, drop shoulder.",
        "base_price": 549.0,
        "colors": ["#1a1a1a", "#e8e4d8", "#6b7a5e", "#4a4a4a"],
        "sizes": ["M", "L", "XL", "XXL"],
    },
]


@app.on_event("startup")
def seed():
    db = SessionLocal()
    try:
        if db.query(Product).count() == 0:
            for p in SEED_PRODUCTS:
                db.add(Product(
                    name=p["name"], style=p["style"], description=p["description"],
                    base_price=p["base_price"], colors=json.dumps(p["colors"]),
                    sizes=json.dumps(p["sizes"]),
                ))
            db.commit()
    finally:
        db.close()


@app.get("/api/health")
def health():
    return {"status": "ok"}
