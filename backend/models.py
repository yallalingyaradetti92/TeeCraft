from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone

from database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    style = Column(String, nullable=False)          # round-neck | polo | oversized
    description = Column(Text, default="")
    base_price = Column(Float, nullable=False)      # INR
    colors = Column(Text, nullable=False)           # JSON list of hex strings
    sizes = Column(Text, nullable=False)            # JSON list e.g. ["S","M","L","XL"]


class Design(Base):
    __tablename__ = "designs"

    id = Column(Integer, primary_key=True)
    name = Column(String, default="My design")
    canvas_json = Column(Text, nullable=False)      # fabric.js canvas state
    preview_path = Column(String, nullable=False)   # rendered PNG of the print area
    created_at = Column(DateTime, default=utcnow)


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True)
    customer_name = Column(String, nullable=False)
    email = Column(String, nullable=False)
    phone = Column(String, default="")
    address = Column(Text, nullable=False)
    total = Column(Float, nullable=False)
    # MOCK_PAID -> PRINTING -> SHIPPED -> DELIVERED (payment gateway comes later)
    status = Column(String, default="MOCK_PAID")
    created_at = Column(DateTime, default=utcnow)

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    design_id = Column(Integer, ForeignKey("designs.id"), nullable=True)  # null = plain shirt
    color = Column(String, nullable=False)
    size = Column(String, nullable=False)
    quantity = Column(Integer, default=1)
    unit_price = Column(Float, nullable=False)

    order = relationship("Order", back_populates="items")
    product = relationship("Product")
    design = relationship("Design")
