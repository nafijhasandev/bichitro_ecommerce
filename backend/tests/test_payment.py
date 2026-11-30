from decimal import Decimal
from types import SimpleNamespace

from app.payment import payment_matches_order


def test_validation_requires_matching_transaction_amount_currency_and_validation_id():
    order = SimpleNamespace(transaction_id="NK123", total_bdt=Decimal("970.00"))
    valid = {"APIConnect": "DONE", "status": "VALID", "tran_id": "NK123", "val_id": "V1",
             "amount": "970.00", "currency": "BDT"}
    assert payment_matches_order(valid, order, "V1")
    assert payment_matches_order({**valid, "status": "VALIDATED"}, order, "V1")
    for changed in (
        {"tran_id": "NKOTHER"}, {"amount": "97.00"},
        {"currency": "USD"}, {"val_id": "V2"}, {"status": "INVALID_TRANSACTION"},
        {"APIConnect": "FAILED"},
    ):
        assert not payment_matches_order({**valid, **changed}, order, "V1")


def test_malformed_amount_cannot_confirm_payment():
    order = SimpleNamespace(transaction_id="NK123", total_bdt=Decimal("970.00"))
    assert not payment_matches_order(
        {"APIConnect": "DONE", "status": "VALID", "tran_id": "NK123", "val_id": "V1",
         "amount": "not-a-number", "currency": "BDT"}, order, "V1"
    )
