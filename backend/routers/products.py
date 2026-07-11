import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Product
from schemas import ProductOut

router = APIRouter(prefix="/api/products", tags=["products"])


def to_out(p: Product) -> ProductOut:
    return ProductOut(
        id=p.id,
        name=p.name,
        style=p.style,
        description=p.description,
        base_price=p.base_price,
        colors=json.loads(p.colors),
        sizes=json.loads(p.sizes),
    )


@router.get("", response_model=list[ProductOut])
def list_products(db: Session = Depends(get_db)):
    return [to_out(p) for p in db.query(Product).all()]


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(404, "Product not found")
    return to_out(p)
