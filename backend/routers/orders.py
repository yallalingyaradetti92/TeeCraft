from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Order, OrderItem, Product, Design
from schemas import OrderCreate, OrderOut, OrderItemOut

router = APIRouter(prefix="/api/orders", tags=["orders"])

DESIGN_PRINT_CHARGE = 199.0  # flat print charge per customised shirt (INR)
VALID_STATUSES = ["MOCK_PAID", "PRINTING", "SHIPPED", "DELIVERED", "CANCELLED"]


def to_out(order: Order) -> OrderOut:
    return OrderOut(
        id=order.id,
        customer_name=order.customer_name,
        email=order.email,
        address=order.address,
        total=order.total,
        status=order.status,
        created_at=order.created_at,
        items=[
            OrderItemOut(
                product_name=i.product.name,
                design_preview_url=f"/uploads/{i.design.preview_path}" if i.design else None,
                color=i.color,
                size=i.size,
                quantity=i.quantity,
                unit_price=i.unit_price,
            )
            for i in order.items
        ],
    )


@router.post("", response_model=OrderOut)
def create_order(payload: OrderCreate, db: Session = Depends(get_db)):
    """Creates the order with a mock-paid status. Razorpay integration replaces this later."""
    if not payload.items:
        raise HTTPException(400, "Cart is empty")

    order = Order(customer_name=payload.customer_name, email=payload.email,
                  phone=payload.phone, address=payload.address, total=0.0)
    total = 0.0
    for item in payload.items:
        product = db.get(Product, item.product_id)
        if not product:
            raise HTTPException(400, f"Unknown product {item.product_id}")
        if item.design_id is not None and not db.get(Design, item.design_id):
            raise HTTPException(400, f"Unknown design {item.design_id}")
        unit = product.base_price + (DESIGN_PRINT_CHARGE if item.design_id else 0.0)
        total += unit * item.quantity
        order.items.append(OrderItem(
            product_id=product.id, design_id=item.design_id, color=item.color,
            size=item.size, quantity=item.quantity, unit_price=unit,
        ))

    order.total = round(total, 2)
    db.add(order)
    db.commit()
    db.refresh(order)
    return to_out(order)


@router.get("", response_model=list[OrderOut])
def list_orders(db: Session = Depends(get_db)):
    orders = db.query(Order).order_by(Order.created_at.desc()).all()
    return [to_out(o) for o in orders]


@router.patch("/{order_id}/status", response_model=OrderOut)
def update_status(order_id: int, status: str, db: Session = Depends(get_db)):
    if status not in VALID_STATUSES:
        raise HTTPException(400, f"Status must be one of {VALID_STATUSES}")
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(404, "Order not found")
    order.status = status
    db.commit()
    db.refresh(order)
    return to_out(order)
