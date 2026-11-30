import hashlib
import os
import hmac
import re
import unicodedata
from datetime import date, datetime, time, timezone
from zoneinfo import ZoneInfo
import secrets
from contextlib import asynccontextmanager
from decimal import Decimal
from urllib.parse import quote

import httpx
from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from sqlalchemy import inspect, or_, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from .database import Base, SessionLocal, engine, get_db
from .models import Order, OrderItem, Product, User
from .payment import create_gateway_session, credentials, payment_matches_order, validate_payment
from .schemas import CustomerRegisterIn, LoginIn, OrderIn, ProductCostIn, ProductCreateIn, ProductOut, ProductPriceIn
from .seed import seed_products
from .auth import clear_session_cookie, hash_password, read_session, require_admin, set_session_cookie, verify_password


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_optional_cost_columns()
    with SessionLocal() as db:
        seed_products(db)
    yield


app = FastAPI(title="বিচিত্রShop. API", version="1.0.0", lifespan=lifespan)
frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Content-Type"],
)



def ensure_optional_cost_columns() -> None:
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    changes = {
        "products": ("cost_bdt", "NUMERIC(10, 2) NULL"),
        "order_items": ("unit_cost_bdt", "NUMERIC(10, 2) NULL"),
        "orders": ("user_id", "INTEGER NULL"),
    }
    for table, (column, definition) in changes.items():
        if table in tables and column not in {item["name"] for item in inspector.get_columns(table)}:
            with engine.begin() as connection:
                connection.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {definition}"))


def _serialize_order(order: Order, include_buyer: bool = True) -> dict:
    created_at = order.created_at
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    gross_profit = None
    if order.status == "paid" and all(item.unit_cost_bdt is not None for item in order.items):
        gross_profit = order.subtotal_bdt - sum(
            (item.unit_cost_bdt * item.quantity for item in order.items), Decimal("0.00")
        )
    result = {
        "id": order.id,
        "transaction_id": order.transaction_id,
        "status": order.status,
        "created_at": created_at.isoformat(),
        "subtotal_bdt": str(order.subtotal_bdt),
        "shipping_bdt": str(order.shipping_bdt),
        "total_bdt": str(order.total_bdt),
        "gross_profit_bdt": str(gross_profit) if gross_profit is not None else None,
        "items": [{
            "name": item.name_snapshot,
            "quantity": item.quantity,
            "unit_price_bdt": str(item.unit_price_bdt),
            "unit_cost_bdt": str(item.unit_cost_bdt) if item.unit_cost_bdt is not None else None,
        } for item in order.items],
    }
    if include_buyer:
        result.update({
            "customer_name": order.customer_name,
            "email": order.email,
            "phone": order.phone,
            "address": order.address,
            "city": order.city,
            "postcode": order.postcode,
        })
    return result


def _month_start(year: int, month: int) -> date:
    return date(year, month, 1)
@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/checkout/config")
def checkout_config():
    return {"shipping_fee_bdt": os.getenv("SHIPPING_FEE_BDT", "80.00")}


@app.get("/products", response_model=list[ProductOut])
def products(
    q: str = Query("", max_length=100),
    category: str = Query("", max_length=60),
    db: Session = Depends(get_db),
):
    query = select(Product).where(Product.active.is_(True))
    if q.strip():
        pattern = f"%{q.strip()}%"
        query = query.where(or_(Product.name.ilike(pattern), Product.description.ilike(pattern)))
    if category.strip():
        query = query.where(Product.category == category.strip())
    query = query.order_by(Product.featured.desc(), Product.id).limit(100)
    return db.scalars(query).all()


@app.get("/products/{slug}", response_model=ProductOut)
def product(slug: str, db: Session = Depends(get_db)):
    found = db.scalar(select(Product).where(Product.slug == slug, Product.active.is_(True)))
    if not found:
        raise HTTPException(404, "Product not found")
    return found


@app.post("/auth/register", status_code=201)
def register_customer(body: CustomerRegisterIn, response: Response, db: Session = Depends(get_db)):
    email = str(body.email).strip().lower()
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(409, "An account with this email already exists")
    user = User(email=email, full_name=body.full_name, password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(409, "An account with this email already exists") from exc
    set_session_cookie(response, user.email, "customer")
    return {"email": user.email, "full_name": user.full_name, "role": "customer"}


@app.post("/auth/login")
def login_customer(body: LoginIn, response: Response, db: Session = Depends(get_db)):
    email = str(body.email).strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Email or password is incorrect")
    set_session_cookie(response, user.email, "customer")
    return {"email": user.email, "full_name": user.full_name, "role": "customer"}


@app.post("/auth/admin/login")
def login_admin(body: LoginIn, response: Response):
    admin_email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    admin_password = os.getenv("ADMIN_PASSWORD", "")
    if not admin_email or not admin_password:
        raise HTTPException(503, "Admin login is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD.")
    email_ok = hmac.compare_digest(str(body.email).strip().lower(), admin_email)
    password_ok = hmac.compare_digest(body.password, admin_password)
    if not email_ok or not password_ok:
        raise HTTPException(401, "Email or password is incorrect")
    set_session_cookie(response, admin_email, "admin")
    return {"email": admin_email, "role": "admin"}


@app.get("/auth/session")
def auth_session(request: Request, db: Session = Depends(get_db)):
    session = read_session(request)
    if session["role"] == "admin":
        return {"email": session["email"], "role": "admin"}
    user = db.scalar(select(User).where(User.email == session["email"]))
    if not user:
        raise HTTPException(401, "Please sign in")
    return {"email": user.email, "full_name": user.full_name, "role": "customer"}


@app.post("/auth/logout")
def logout(response: Response):
    clear_session_cookie(response)
    return {"ok": True}


@app.get("/auth/orders")
def customer_orders(request: Request, db: Session = Depends(get_db)):
    session = read_session(request)
    if session["role"] != "customer":
        raise HTTPException(403, "Customer account required")
    user = db.scalar(select(User).where(User.email == session["email"]))
    if not user:
        raise HTTPException(401, "Please sign in")
    orders = db.scalars(
        select(Order).options(selectinload(Order.items)).where(Order.user_id == user.id)
        .order_by(Order.created_at.desc()).limit(100)
    ).all()
    return [_serialize_order(order) for order in orders]


@app.get("/admin/overview")
def admin_overview(request: Request, db: Session = Depends(get_db)):
    require_admin(request)
    orders = db.scalars(select(Order).options(selectinload(Order.items)).order_by(Order.created_at.desc())).all()
    products = db.scalars(select(Product).order_by(Product.name)).all()
    dhaka = ZoneInfo("Asia/Dhaka")
    now = datetime.now(dhaka)
    this_start = datetime.combine(_month_start(now.year, now.month), time.min, tzinfo=dhaka)
    previous_month = now.month - 1 or 12
    previous_year = now.year - (1 if now.month == 1 else 0)
    previous_start = datetime.combine(_month_start(previous_year, previous_month), time.min, tzinfo=dhaka)
    this_paid = []
    previous_paid = []
    monthly = {}
    for order in orders:
        created = order.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        local_created = created.astimezone(dhaka)
        key = local_created.strftime("%Y-%m")
        monthly.setdefault(key, Decimal("0.00"))
        if order.status == "paid":
            monthly[key] += order.total_bdt
            if local_created >= this_start:
                this_paid.append(order)
            elif local_created >= previous_start and local_created < this_start:
                previous_paid.append(order)
    paid = [order for order in orders if order.status == "paid"]
    current_profit_known = all(
        item.unit_cost_bdt is not None for order in this_paid for item in order.items
    )
    current_profit = sum((order.subtotal_bdt - sum(
        (item.unit_cost_bdt * item.quantity for item in order.items), Decimal("0.00")
    ) for order in this_paid), Decimal("0.00")) if current_profit_known else None
    months = []
    cursor = date(now.year, now.month, 1)
    for offset in range(5, -1, -1):
        absolute = cursor.year * 12 + cursor.month - 1 - offset
        month_date = date(absolute // 12, absolute % 12 + 1, 1)
        key = month_date.strftime("%Y-%m")
        months.append({"month": key, "revenue_bdt": str(monthly.get(key, Decimal("0.00")))})
    return {
        "admin_email": os.getenv("ADMIN_EMAIL", ""),
        "revenue_this_month_bdt": str(sum((order.total_bdt for order in this_paid), Decimal("0.00"))),
        "revenue_previous_month_bdt": str(sum((order.total_bdt for order in previous_paid), Decimal("0.00"))),
        "paid_orders_this_month": len(this_paid),
        "paid_orders_total": len(paid),
        "buyers_total": len({order.email.lower() for order in paid}),
        "gross_profit_this_month_bdt": str(current_profit) if current_profit is not None else None,
        "profit_costs_complete": current_profit_known,
        "profit_note": "Gross margin uses item purchase costs; shipping and overhead are excluded.",
        "monthly_revenue": months,
        "orders": [_serialize_order(order) for order in orders],
        "products": [{"id": p.id, "slug": p.slug, "name": p.name, "category": p.category, "price_bdt": str(p.price_bdt),
                      "cost_bdt": str(p.cost_bdt) if p.cost_bdt is not None else None,
                      "stock": p.stock} for p in products],
    }


@app.post("/admin/products", status_code=201)
def create_product(body: ProductCreateIn, request: Request, db: Session = Depends(get_db)):
    require_admin(request)
    normalized = unicodedata.normalize("NFKD", body.name.lower())
    ascii_name = normalized.encode("ascii", "ignore").decode()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_name).strip("-")[:90].rstrip("-")
    if not slug:
        slug = "product-" + hashlib.sha256(normalized.encode()).hexdigest()[:12]

    product = Product(
        slug=slug,
        name=body.name,
        category=body.category,
        description=body.description,
        stock=body.stock,
        price_bdt=body.price_bdt,
        cost_bdt=body.cost_bdt,
        image_url=body.image_url or "/product-placeholder.svg",
        active=True,
        featured=False,
    )
    db.add(product)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "A product with a similar name already exists. Choose a different name.") from exc

    return {
        "id": product.id, "slug": product.slug, "name": product.name, "category": product.category,
        "stock": product.stock, "price_bdt": f"{product.price_bdt:.2f}",
        "cost_bdt": f"{product.cost_bdt:.2f}" if product.cost_bdt is not None else None,
    }


@app.patch("/admin/products/{product_id}/cost")
def update_product_cost(product_id: int, body: ProductCostIn, request: Request, db: Session = Depends(get_db)):
    require_admin(request)
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "Product not found")
    product.cost_bdt = body.cost_bdt
    db.commit()
    return {"id": product.id, "cost_bdt": str(product.cost_bdt)}


@app.patch("/admin/products/{product_id}/price")
def update_product_price(product_id: int, body: ProductPriceIn, request: Request, db: Session = Depends(get_db)):
    require_admin(request)
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "Product not found")
    product.price_bdt = body.price_bdt
    db.commit()
    return {"id": product.id, "price_bdt": f"{product.price_bdt:.2f}"}


@app.post("/orders", status_code=201)
async def create_order(body: OrderIn, request: Request, db: Session = Depends(get_db)):
    try:
        credentials()
    except RuntimeError as exc:
        raise HTTPException(503, str(exc)) from exc

    item_ids = [item.product_id for item in body.items]
    if len(item_ids) != len(set(item_ids)):
        raise HTTPException(400, "Duplicate products in cart")
    found = db.scalars(select(Product).where(Product.id.in_(item_ids), Product.active.is_(True))).all()
    catalog = {item.id: item for item in found}
    if len(catalog) != len(item_ids):
        raise HTTPException(400, "A product is no longer available")

    subtotal = Decimal("0.00")
    lines = []
    for item in body.items:
        current = catalog[item.product_id]
        if current.stock < item.quantity:
            raise HTTPException(409, f"Only {current.stock} left of {current.name}")
        subtotal += current.price_bdt * item.quantity
        lines.append(OrderItem(product_id=current.id, name_snapshot=current.name,
                               unit_price_bdt=current.price_bdt, unit_cost_bdt=current.cost_bdt, quantity=item.quantity))

    try:
        shipping = Decimal(os.getenv("SHIPPING_FEE_BDT", "80.00"))
        if not shipping.is_finite() or shipping < 0 or shipping.as_tuple().exponent < -2:
            raise ValueError("Shipping fee must be a nonnegative BDT amount")
    except Exception as exc:
        raise HTTPException(500, "Shipping fee is misconfigured") from exc
    total = subtotal + shipping
    if total < 10 or total > 500000:
        raise HTTPException(400, "Order total is outside the payment gateway's BDT range")
    if total != body.expected_total_bdt:
        raise HTTPException(409, "Cart total changed. Please review the updated prices and try again.")

    account_user_id = None
    if request.cookies.get("aishop_session"):
        try:
            account_session = read_session(request)
            if account_session["role"] == "customer":
                account_user_id = db.scalar(select(User.id).where(User.email == account_session["email"]))
        except HTTPException:
            account_user_id = None

    order = Order(
        user_id=account_user_id,
        public_token=secrets.token_urlsafe(32),
        transaction_id=f"NK{secrets.token_hex(12)}",
        customer_name=body.customer_name,
        email=str(body.email), phone=body.phone, address=body.address,
        city=body.city, postcode=body.postcode,
        subtotal_bdt=subtotal, shipping_bdt=shipping, total_bdt=total,
        status="pending", items=lines,
    )
    db.add(order)
    db.commit()
    try:
        gateway_url = await create_gateway_session(order)
    except (httpx.HTTPError, ValueError, RuntimeError) as exc:
        # No shopper has been sent to the provider yet, so remove the unusable order.
        db.delete(order)
        db.commit()
        raise HTTPException(502, "Could not start payment. Please try again.") from exc
    return {"order_token": order.public_token, "checkout_url": gateway_url}


@app.get("/orders/{token}")
def get_order(token: str, db: Session = Depends(get_db)):
    order = db.scalar(select(Order).options(selectinload(Order.items)).where(Order.public_token == token))
    if not order:
        raise HTTPException(404, "Order not found")
    return {
        "transaction_id": order.transaction_id,
        "status": order.status,
        "customer_name": order.customer_name,
        "subtotal_bdt": order.subtotal_bdt,
        "shipping_bdt": order.shipping_bdt,
        "total_bdt": order.total_bdt,
        "created_at": order.created_at,
        "items": [{"name": item.name_snapshot, "quantity": item.quantity,
                   "unit_price_bdt": item.unit_price_bdt} for item in order.items],
    }


async def callback_data(request: Request) -> dict:
    if request.method == "POST":
        return dict(await request.form())
    return dict(request.query_params)


async def settle_payment(db: Session, transaction_id: str, validation_id: str) -> tuple[str | None, bool]:
    order = db.scalar(select(Order).where(Order.transaction_id == transaction_id))
    if not order:
        return None, False
    token = order.public_token
    if order.status in {"paid", "needs_review"}:
        return token, order.provider_validation_id == validation_id
    try:
        verified = await validate_payment(validation_id)
    except (httpx.HTTPError, ValueError, RuntimeError):
        return token, False
    if not payment_matches_order(verified, order, validation_id):
        return token, False

    # A row lock makes duplicate IPNs safe and serializes inventory updates.
    locked = db.scalar(select(Order).options(selectinload(Order.items))
                       .where(Order.id == order.id).with_for_update()
                       .execution_options(populate_existing=True))
    if locked.status in {"paid", "needs_review"}:
        return token, True
    if str(verified.get("risk_level", "")) != "0":
        locked.status = "needs_review"
    else:
        ids = sorted(item.product_id for item in locked.items)
        stock_rows = db.scalars(select(Product).where(Product.id.in_(ids))
                                .order_by(Product.id).with_for_update()).all()
        stock = {product.id: product for product in stock_rows}
        if any(item.product_id not in stock or stock[item.product_id].stock < item.quantity
               for item in locked.items):
            locked.status = "needs_review"
        else:
            for item in locked.items:
                stock[item.product_id].stock -= item.quantity
            locked.status = "paid"
    locked.provider_validation_id = validation_id
    db.commit()
    return token, True


@app.post("/payments/ipn")
async def ipn(request: Request, db: Session = Depends(get_db)):
    data = await callback_data(request)
    transaction_id = str(data.get("tran_id", ""))
    validation_id = str(data.get("val_id", ""))
    if not transaction_id:
        raise HTTPException(400, "Missing payment identifiers")
    if data.get("status") in {"FAILED", "CANCELLED"}:
        known = db.scalar(select(Order.id).where(Order.transaction_id == transaction_id))
        if not known:
            raise HTTPException(404, "Unknown transaction")
        return {"received": True, "payment_confirmed": False}
    if not validation_id:
        raise HTTPException(400, "Missing payment identifiers")
    token, accepted = await settle_payment(db, transaction_id, validation_id)
    if not token:
        raise HTTPException(404, "Unknown transaction")
    if not accepted:
        raise HTTPException(503, "Payment not verified")
    return {"received": True}


async def payment_redirect(request: Request, db: Session, outcome: str):
    data = await callback_data(request)
    transaction_id = str(data.get("tran_id", ""))
    order = db.scalar(select(Order).where(Order.transaction_id == transaction_id))
    if not order:
        return RedirectResponse(f"{frontend_url}/checkout?error=unknown-order", status_code=303)
    if outcome == "success" and data.get("val_id"):
        await settle_payment(db, transaction_id, str(data["val_id"]))
    return RedirectResponse(
        f"{frontend_url}/order/{quote(order.public_token)}?return={outcome}",
        status_code=303,
    )


@app.api_route("/payments/{outcome}", methods=["GET", "POST"])
async def payment_return(outcome: str, request: Request, db: Session = Depends(get_db)):
    if outcome not in {"success", "fail", "cancel"}:
        raise HTTPException(404)
    return await payment_redirect(request, db, outcome)
