"""在主機執行：python backend/tests/load/run_load.py <輸出資料夾>

使用獨立的 judian_load 資料庫，於 api 容器內以 3 個 sync worker（關閉登入限流）啟動受測應用並用 Locust 加壓：
階梯（每級 3 次）、瞬間尖峰（各 3 次）與恢復、耐久測試。執行中抽查是否出現重疊的有效訂單。
"""

import csv
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
LEVELS = [50, 100, 200, 300, 500, 800, 1000]
REPEAT, STAGE_SECONDS, SPAWN = 3, 90, 25
SPIKES, SPIKE_SECONDS = [200, 800], 60
SOAK_USERS, SOAK_SECONDS = 100, 1800
DB = "postgresql+psycopg://app:app@db:5432/judian_load"
ENV = ["-e", f"DATABASE_URL={DB}", "-e", "UPLOAD_DIR=/tmp/load-uploads"]
OVERLAP = (
    "SELECT count(*) FROM bookings a JOIN bookings b ON a.space_id=b.space_id AND a.booking_id<b.booking_id "
    "AND a.status IN ('PENDING_PAYMENT','CONFIRMED') AND b.status IN ('PENDING_PAYMENT','CONFIRMED') "
    "AND a.start_at<b.end_at AND b.start_at<a.end_at"
)


def compose(*args: str, check: bool = True) -> str:
    res = subprocess.run(
        ["docker", "compose", *args],
        cwd=ROOT,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if check and res.returncode:
        raise RuntimeError(f"{args}: {res.stderr[-2000:]}")
    return res.stdout


def api(command: str, check: bool = True) -> str:
    return compose(
        "exec", "-T", *ENV, "-w", "/app/backend", "api", "sh", "-c", command, check=check
    )


def psql(statement: str, database: str = "judian_load") -> str:
    return compose(
        "exec", "-T", "db", "psql", "-U", "app", "-d", database, "-tAc", statement
    ).strip()


class Monitor(threading.Thread):
    """每 20 秒記錄重疊訂單數、資料庫連線數與容器記憶體。"""

    def __init__(self, path: Path):
        super().__init__(daemon=True)
        self.path, self.stop_flag = path, threading.Event()

    def run(self):
        with self.path.open("w", newline="", encoding="utf-8") as f:
            out = csv.writer(f)
            out.writerow(["time", "label", "overlaps", "db_connections", "memory"])
            while not self.stop_flag.wait(20):
                try:
                    memory = (
                        subprocess.run(
                            [
                                "docker",
                                "stats",
                                "--no-stream",
                                "--format",
                                "{{.Name}}={{.MemUsage}}",
                                "bmad-api-1",
                                "bmad-db-1",
                            ],
                            capture_output=True,
                            text=True,
                        )
                        .stdout.strip()
                        .replace("\n", "; ")
                    )
                    out.writerow(
                        [
                            time.strftime("%H:%M:%S"),
                            LABEL[0],
                            psql(OVERLAP),
                            psql(
                                "SELECT count(*) FROM pg_stat_activity WHERE datname='judian_load'"
                            ),
                            memory,
                        ]
                    )
                    f.flush()
                except Exception as exc:  # 抽樣失敗不中斷測試
                    out.writerow([time.strftime("%H:%M:%S"), LABEL[0], "ERR", str(exc)[:100], ""])


LABEL = ["setup"]


def locust(out: Path, label: str, users: int, spawn: int, seconds: int):
    LABEL[0] = label
    # 上一輪結束時被中斷的流程會留下待付款訂單；不清掉的話，重用的帳號會撞到 BR-06 上限
    psql("UPDATE bookings SET status='EXPIRED' WHERE status='PENDING_PAYMENT'")
    api(
        f"locust -f tests/load/locustfile.py --host http://localhost:8001 --headless -u {users} -r {spawn} "
        f"-t {seconds}s --csv /tmp/load/{label} --only-summary > /tmp/load/{label}.log 2>&1",
        check=False,
    )
    compose("cp", f"api:/tmp/load/{label}_stats.csv", str(out / f"{label}_stats.csv"))
    compose("cp", f"api:/tmp/load/{label}_failures.csv", str(out / f"{label}_failures.csv"))
    rows = list(csv.DictReader((out / f"{label}_stats.csv").open(encoding="utf-8")))
    total = next(r for r in rows if r["Name"] == "Aggregated")
    print(
        label,
        "req",
        total["Request Count"],
        "fail",
        total["Failure Count"],
        "p95",
        total["95%"],
        flush=True,
    )


def main():
    out = Path(sys.argv[1]).resolve()
    out.mkdir(parents=True, exist_ok=True)
    psql("DROP DATABASE IF EXISTS judian_load WITH (FORCE)", "judian")
    psql("CREATE DATABASE judian_load", "judian")
    psql("CREATE EXTENSION IF NOT EXISTS btree_gist")
    api("mkdir -p /tmp/load && flask db upgrade && flask seed && python -m tests.load.prepare")
    compose(
        "exec",
        "-d",
        *ENV,
        "-w",
        "/app/backend",
        "api",
        "sh",
        "-c",
        "gunicorn -w 3 -b 0.0.0.0:8001 --pid /tmp/load/gunicorn.pid tests.load.wsgi_load:app > /tmp/load/api.log 2>&1",
    )
    time.sleep(8)
    monitor = Monitor(out / "monitor.csv")
    monitor.start()
    try:
        for users in LEVELS:
            for n in range(1, REPEAT + 1):
                locust(out, f"step-{users}-{n}", users, SPAWN, STAGE_SECONDS)
                time.sleep(5)
        for users in SPIKES:
            for n in range(1, REPEAT + 1):
                locust(out, f"spike-{users}-{n}", users, users, SPIKE_SECONDS)
                time.sleep(5)
        locust(out, "recovery-50", 50, SPAWN, 60)
        locust(out, "soak-100", SOAK_USERS, SPAWN, SOAK_SECONDS)
    finally:
        monitor.stop_flag.set()
        monitor.join()
        (out / "final-overlaps.txt").write_text(psql(OVERLAP) + "\n", encoding="utf-8")
        api("kill $(cat /tmp/load/gunicorn.pid)", check=False)
        compose("cp", "api:/tmp/load/api.log", str(out / "api.log"))
    print("DONE", flush=True)


if __name__ == "__main__":
    main()
