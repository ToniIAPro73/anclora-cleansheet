import uuid
import pytest

from models import SessionLocal, User, AuthWhitelist, init_db
from scripts.provision_qa_identity_users import Refused, check_target, provision

init_db()
PW = "SyntheticPassword1!"


def email():
    return f"qa.cleansheet.t{uuid.uuid4().hex[:6]}@anclora.local"


def test_creates_user_and_active_whitelist_idempotently():
    db = SessionLocal()
    try:
        e = email()
        first = provision(db, e, "QA", PW, "test")
        assert first["outcome"] == "CREATED"
        assert db.query(AuthWhitelist).filter(AuthWhitelist.email == e).first().status == "active"
        assert db.query(User).filter(User.email == e).first().identity_sub is None  # never linked by the script
        assert provision(db, e, "QA", PW, "test")["outcome"] == "ALREADY_EXISTS"
    finally:
        db.close()


@pytest.mark.parametrize("bad", ["someone@example.com", "qa.cleansheet@evil.com", "admin@anclora.local", "qa.impulso.a@anclora.local"])
def test_only_synthetic_qa_emails(bad):
    db = SessionLocal()
    try:
        with pytest.raises(Refused):
            provision(db, bad, "x", PW, "test")
    finally:
        db.close()


def test_short_password_and_wrong_target_are_refused():
    db = SessionLocal()
    try:
        with pytest.raises(Refused):
            provision(db, email(), "x", "short", "test")
    finally:
        db.close()
    with pytest.raises(Refused):
        check_target("postgresql://u:p@ep-other-1.region.aws.neon.tech/db", "ep-bitter-heart-avgwicbw")
    with pytest.raises(Refused):
        check_target(None, "ep-bitter-heart-avgwicbw")
    check_target("postgresql://u:p@ep-bitter-heart-avgwicbw.c-11.us-east-1.aws.neon.tech/db", "ep-bitter-heart-avgwicbw")
