"""壓力測試專用入口：關閉登入限流（NFR-02）。

所有虛擬使用者來自同一 IP，限流（每 IP 每分鐘 10 次）會擋掉登入而讓測試失真；
限流本身由 tests/unit 的 test_nfr02 驗證。僅供壓力測試，不可用於正式環境。

    gunicorn -w 3 -b 0.0.0.0:8001 tests.load.wsgi_load:app
"""

from app import create_app
from app.extensions import limiter

app = create_app()
limiter.enabled = False
