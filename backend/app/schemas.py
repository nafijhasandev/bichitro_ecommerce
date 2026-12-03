from base64 import b64decode
from binascii import Error as Base64Error
from decimal import Decimal
import re
from urllib.parse import urlsplit

from pydantic import BaseModel, EmailStr, Field, field_validator


def validate_phone(value: str) -> str:
    if not re.fullmatch(r"(?:\+?88)?01[3-9]\d{8}", value):
        raise ValueError("Enter a Bangladesh mobile number, such as 01XXXXXXXXX")
    return value


def validate_postcode(value: str) -> str:
    if not re.fullmatch(r"\d{4}", value):
        raise ValueError("Enter a four-digit Bangladesh postcode")
    return value


class CartItemIn(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(ge=1, le=20)


class OrderIn(BaseModel):
    customer_name: str = Field(min_length=2, max_length=100)
    email: EmailStr = Field(max_length=150)
    phone: str = Field(min_length=8, max_length=25)
    address: str = Field(min_length=5, max_length=255)
    city: str = Field(min_length=2, max_length=100)
    postcode: str = Field(min_length=3, max_length=20)
    expected_total_bdt: Decimal = Field(ge=10, le=500000, max_digits=10, decimal_places=2)
    redeem_coins: bool = False
    items: list[CartItemIn] = Field(min_length=1, max_length=30)

    @field_validator("customer_name", "phone", "address", "city", "postcode")
    @classmethod
    def strip_nonempty(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field is required")
        return value

    @field_validator("phone")
    @classmethod
    def valid_bangladesh_phone(cls, value: str) -> str:
        return validate_phone(value)

    @field_validator("postcode")
    @classmethod
    def valid_postcode(cls, value: str) -> str:
        return validate_postcode(value)


class DeliveryProfileIn(BaseModel):
    customer_name: str | None = Field(default=None, min_length=2, max_length=100)
    email: EmailStr | None = Field(default=None, max_length=150)
    phone: str | None = Field(default=None, max_length=25)
    address: str | None = Field(default=None, min_length=5, max_length=255)
    city: str | None = Field(default=None, min_length=2, max_length=100)
    postcode: str | None = Field(default=None, max_length=4)

    @field_validator("*", mode="before")
    @classmethod
    def normalize(cls, value):
        return value.strip() or None if isinstance(value, str) else value

    @field_validator("phone")
    @classmethod
    def check_phone(cls, value: str | None) -> str | None:
        return validate_phone(value) if value is not None else None

    @field_validator("postcode")
    @classmethod
    def check_postcode(cls, value: str | None) -> str | None:
        return validate_postcode(value) if value is not None else None


class ProductOut(BaseModel):
    id: int
    slug: str
    name: str
    description: str
    category: str
    price_bdt: Decimal
    stock: int
    image_url: str
    featured: bool

    model_config = {"from_attributes": True}


class CustomerRegisterIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr = Field(max_length=150)
    password: str = Field(min_length=10, max_length=128)

    @field_validator("full_name")
    @classmethod
    def strip_full_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Enter your name")
        return value


class LoginIn(BaseModel):
    email: EmailStr = Field(max_length=150)
    password: str = Field(min_length=1, max_length=128)


class ProfilePhotoIn(BaseModel):
    avatar: str | None = Field(max_length=60000)

    @field_validator("avatar")
    @classmethod
    def validate_avatar(cls, value: str | None) -> str | None:
        if value is None:
            return None
        prefix = "data:image/jpeg;base64,"
        if value.startswith(prefix):
            try:
                image = b64decode(value[len(prefix):], validate=True)
                if image.startswith(b"\xff\xd8\xff") and image.endswith(b"\xff\xd9"):
                    return value
            except (Base64Error, ValueError):
                pass
        raise ValueError("Upload a valid profile photo")


class ProductCostIn(BaseModel):
    cost_bdt: Decimal = Field(ge=0, le=500000, max_digits=10, decimal_places=2)


class ProductPriceIn(BaseModel):
    price_bdt: Decimal = Field(gt=0, le=500000, max_digits=10, decimal_places=2)


class ProductCreateIn(ProductPriceIn):
    name: str = Field(min_length=1, max_length=150)
    category: str = Field(min_length=1, max_length=60)
    description: str = Field(min_length=1, max_length=2000)
    stock: int = Field(ge=0, le=1000000)
    cost_bdt: Decimal | None = Field(default=None, ge=0, le=500000, max_digits=10, decimal_places=2)
    image_url: str = Field(default="", max_length=500)

    model_config = {"str_strip_whitespace": True}

    @field_validator("image_url")
    @classmethod
    def public_image_url(cls, value: str) -> str:
        if not value:
            return value
        url = urlsplit(value)
        if url.scheme not in {"http", "https"} or not url.hostname or url.username or url.password:
            raise ValueError("Enter a public HTTP or HTTPS image URL")
        return value
