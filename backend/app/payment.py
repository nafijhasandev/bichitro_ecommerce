import os
from decimal import Decimal, InvalidOperation
from urllib.parse import urlparse

import httpx

from .models import Order


def gateway_base() -> str:
    return "https://sandbox.sslcommerz.com" if os.getenv("SSLCOMMERZ_SANDBOX", "true").lower() == "true" else "https://securepay.sslcommerz.com"


def credentials() -> tuple[str, str]:
    store_id = os.getenv("SSLCOMMERZ_STORE_ID", "")
    password = os.getenv("SSLCOMMERZ_STORE_PASSWORD", "")
    if not store_id or not password:
        raise RuntimeError("SSLCOMMERZ sandbox credentials are not configured")
    return store_id, password


def public_api_url() -> str:
    return os.getenv("API_PUBLIC_URL", "http://localhost:8000").rstrip("/")


async def create_gateway_session(order: Order) -> tuple[str, str | None]:
    store_id, password = credentials()
    url = public_api_url()
    product_names = ", ".join(item.name_snapshot for item in order.items)[:255]
    data = {
        "store_id": store_id, "store_passwd": password,
        "total_amount": str(order.total_bdt), "currency": "BDT",
        "tran_id": order.transaction_id,
        "success_url": f"{url}/payments/success",
        "fail_url": f"{url}/payments/fail",
        "cancel_url": f"{url}/payments/cancel",
        "ipn_url": f"{url}/payments/ipn",
        "cus_name": order.customer_name[:50], "cus_email": order.email[:50],
        "cus_add1": order.address[:50], "cus_city": order.city[:50],
        "cus_postcode": order.postcode, "cus_country": "Bangladesh",
        "cus_phone": order.phone, "shipping_method": "Courier",
        "ship_name": order.customer_name[:50], "ship_add1": order.address[:50],
        "ship_city": order.city[:50], "ship_postcode": order.postcode,
        "ship_country": "Bangladesh", "product_name": product_names,
        "product_category": "lifestyle", "product_profile": "physical-goods",
    }
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(f"{gateway_base()}/gwprocess/v4/api.php", data=data)
        response.raise_for_status()
        payload = response.json()
    gateway_url = payload.get("GatewayPageURL", "")
    parsed = urlparse(gateway_url)
    if parsed.scheme != "https" or parsed.hostname != urlparse(gateway_base()).hostname:
        raise RuntimeError("Payment gateway did not provide a usable checkout URL")
    session_key = payload.get("sessionkey")
    if order.discount_bdt and (not isinstance(session_key, str) or not 0 < len(session_key) <= 80):
        raise RuntimeError("Payment gateway did not provide a session key for the discounted order")
    return gateway_url, session_key if order.discount_bdt else None


async def check_gateway_session(session_key: str) -> dict:
    store_id, password = credentials()
    async with httpx.AsyncClient(timeout=3) as client:
        response = await client.get(
            f"{gateway_base()}/validator/api/merchantTransIDvalidationAPI.php",
            params={"sessionkey": session_key, "store_id": store_id,
                    "store_passwd": password, "v": "1", "format": "json"},
        )
        response.raise_for_status()
        return response.json()


async def validate_payment(validation_id: str) -> dict:
    store_id, password = credentials()
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.get(
            f"{gateway_base()}/validator/api/validationserverAPI.php",
            params={"val_id": validation_id, "store_id": store_id,
                    "store_passwd": password, "v": "1", "format": "json"},
        )
        response.raise_for_status()
        return response.json()


def payment_matches_order(payload: dict, order: Order, validation_id: str) -> bool:
    try:
        amount = Decimal(str(payload.get("amount", "")))
    except InvalidOperation:
        return False
    return (
        payload.get("APIConnect") == "DONE"
        and payload.get("status") in {"VALID", "VALIDATED"}
        and payload.get("tran_id") == order.transaction_id
        and payload.get("val_id") == validation_id
        and payload.get("currency") == "BDT"
        and amount == order.total_bdt
    )
