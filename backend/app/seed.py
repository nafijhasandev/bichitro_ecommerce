from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Product


PRODUCTS = [
    ("market-carry-bag", "Market Carry Bag", "A simple, roomy carry bag for gifts and everyday errands.", "Accessories", "390.00", 18, "https://images.unsplash.com/photo-1544816155-12df9643f363?w=900&q=85", True),
    ("ceramic-morning-mug", "Ceramic Morning Mug", "Hand-finished ceramic with a comfortable handle and a calm matte glaze.", "Home", "650.00", 24, "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=900&q=85", True),
    ("everyday-backpack", "Everyday Backpack", "A sturdy companion for short trips, with room for the essentials.", "Accessories", "2450.00", 12, "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&q=85", True),
    ("soft-cover-journal", "Soft Cover Journal", "Unlined pages for lists, sketches and ideas on the move.", "Stationery", "490.00", 31, "https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=900&q=85", False),
    ("amber-glass-vase", "Amber Glass Vase", "A warm accent piece for fresh stems or a quiet shelf.", "Home", "1150.00", 9, "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=900&q=85", False),
    ("minimal-desk-lamp", "Minimal Desk Lamp", "Soft focused light for a slower evening and a clearer desk.", "Home", "2890.00", 7, "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900&q=85", False),
    ("cotton-throw", "Cotton Woven Throw", "A breathable textured layer for the sofa or the end of a bed.", "Home", "1790.00", 14, "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900&q=85", False),
    ("daily-planner", "The Daily Planner", "A simple structure for your priorities, notes and small wins.", "Stationery", "590.00", 26, "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=900&q=85", False),
    ("watercolor-pan-set", "Watercolor Pan Set", "A pocket set of watercolor pans and brushes for sketches, washes and weekend painting.", "Art Supplies", "850.00", 22, "https://images.unsplash.com/photo-1723763877779-9b66e5f569be?w=900&q=85", False),
    ("color-pencil-set", "Color Pencil Set", "Wooden colored pencils for drawing, coloring and blending soft layers.", "Art Supplies", "520.00", 28, "https://images.unsplash.com/photo-1762542531647-9afc2ad5cbc8?w=900&q=85", False),
    ("wooden-pen-stand", "Wooden Pen Stand", "An upright wooden organizer for pens, pencils and other desk tools.", "Desk Essentials", "690.00", 17, "https://images.unsplash.com/photo-1751107756601-66fa542b0e3c?w=900&q=85", False),
    ("desktop-calculator", "Desktop Calculator", "A compact calculator with clear number keys for school, budgets and everyday totals.", "Desk Essentials", "750.00", 15, "https://images.unsplash.com/photo-1762831063004-bbd3ea38ba3a?w=900&q=85", False),
    ("compact-mechanical-keyboard", "Compact Mechanical Keyboard", "A green and cream keyboard with tactile mechanical keys for a compact desk setup.", "Tech Accessories", "3990.00", 8, "https://images.unsplash.com/photo-1781120199829-824818a2383d?w=900&q=85", False),
    ("wireless-mouse", "Wireless Mouse", "A white wireless mouse with a low profile for a tidy desk or travel bag.", "Tech Accessories", "1390.00", 16, "https://images.unsplash.com/photo-1772531606450-0dd023c265d7?w=900&q=85", False),
]


def seed_products(db: Session) -> None:
    if db.scalar(select(Product.id).limit(1)) is not None:
        return
    for slug, name, description, category, price, stock, image_url, featured in PRODUCTS:
        db.add(Product(slug=slug, name=name, description=description, category=category,
                       price_bdt=Decimal(price), stock=stock, image_url=image_url, featured=featured))
    db.commit()
