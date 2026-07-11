from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class ProductOut(BaseModel):
    id: int
    name: str
    style: str
    description: str
    base_price: float
    colors: list[str]
    sizes: list[str]

    class Config:
        from_attributes = True


class DesignCreate(BaseModel):
    name: str = "My design"
    canvas_json: str
    preview_data_url: str  # "data:image/png;base64,..." from the editor


class DesignOut(BaseModel):
    id: int
    name: str
    preview_url: str


class OrderItemIn(BaseModel):
    product_id: int
    design_id: Optional[int] = None
    color: str
    size: str
    quantity: int = 1


class OrderCreate(BaseModel):
    customer_name: str
    email: str
    phone: str = ""
    address: str
    items: list[OrderItemIn]


class OrderItemOut(BaseModel):
    product_name: str
    design_preview_url: Optional[str]
    color: str
    size: str
    quantity: int
    unit_price: float


class OrderOut(BaseModel):
    id: int
    customer_name: str
    email: str
    address: str
    total: float
    status: str
    created_at: datetime
    items: list[OrderItemOut]
