"""建立壓力測試帳號（只用於壓測資料庫）：python -m tests.load.prepare"""

from datetime import UTC, datetime

from sqlalchemy import select

from app import create_app
from app.extensions import db
from app.models import User, UserPassword
from app.security.passwords import hash_password
from tests.load.locustfile import ACCOUNTS, PASSWORD


def main() -> None:
    app = create_app()
    with app.app_context():
        if not db.engine.url.database.endswith("_load"):
            raise SystemExit("只能在名稱以 _load 結尾的資料庫建立壓測帳號")
        existing = set(db.session.scalars(select(User.email)))
        hash_hex, salt_hex = hash_password(PASSWORD)
        for i in range(ACCOUNTS):
            email = f"load{i}@judian.local"
            if email not in existing:
                user = User(email=email, name=f"壓測{i}", email_verified_at=datetime.now(UTC))
                user.password = UserPassword(password_hash=hash_hex, password_salt=salt_hex)
                db.session.add(user)
        db.session.commit()
        print("壓測帳號就緒", ACCOUNTS)


if __name__ == "__main__":
    main()
