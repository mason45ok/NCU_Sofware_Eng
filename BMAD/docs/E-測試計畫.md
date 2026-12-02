> 課程文件 (e) 測試計畫。章節結構與 `docs/course/E-測試計畫.docx` 相同；測試個案與結果見文件 (f)。

# 壹、測試目的

本計畫為聚點空間租借系統期末階段的測試計畫（課程文件 e）：說明測試什麼、如何測、在哪裡測、何時算完成。依據 PRD 的 FR／BR 與驗收條件、ARCHITECTURE.md 第 10 節與 CLAUDE.md 測試規則；測試個案與結果見文件 (f)。

1. 驗證 P0／P1 功能需求（FR）的驗收條件，每個 Story 含失敗情境。
2. 驗證每條業務規則（BR-01～BR-26）至少有一個成功與一個失敗測試。
3. 驗證資料一致性：同時段不可重複預約（資料庫排除約束 `ex_bookings_no_overlap`）、付款冪等、退款不重複。
4. 驗證非功能需求：搜尋 95 百分位 < 500 ms（NFR-04）、登入限流（NFR-02）、權限與資料所有權（規則 4）。
5. 找出系統在高併發下的效能瓶頸與承載極限。

# 貳、測試範圍

| 納入 | 說明 |
|---|---|
| 帳號（FR-01～08） | 註冊、驗證、登入鎖定、Google 登入（mock）、忘記與設定密碼、個人資料 |
| 搜尋與瀏覽（FR-10～15） | 條件搜尋、定位、詳細頁、可預約時段、收藏 |
| 預約與付款（FR-20～23） | 建立訂單、模擬付款（冪等、失敗重付、逾時）、確認信與房間密碼 |
| 訂單管理（FR-30～34） | 列表、詳細、取消與退款、改期、評論 |
| 後台（FR-40～48） | 場館、空間、照片、設備、訂單、會員、評論、通知 |
| 排程（FR-50～55） | 逾時轉 EXPIRED、轉 COMPLETED、清除密碼與權杖、180 天凍結、重試寄信 |

| 排除 | 原因 |
|---|---|
| 真實 Google OAuth、真實金流與簡訊 | 以 mock／模擬 Adapter 取代，不連外部服務 |
| 資安滲透測試 | 超出課程範圍；僅檢查 CSRF、權限、SQL 參數化等已實作的防護 |
| 原生行動 App | 系統為響應式網頁，以手機視窗（360×740）做 e2e |

# 參、測試方法：黑箱與白箱

## 一、分類與對應

| 分類 | 定義 | 使用的技術 | 對應測試 | 工具 |
|---|---|---|---|---|
| **黑箱** | 只依 PRD 的輸入與預期輸出設計，不看程式內部 | 等價分割、邊界值分析、決策表、狀態轉換、使用案例（情境）測試 | API 測試（`tests/api`）、e2e（`e2e/tests`）、壓力測試（Locust） | pytest + Flask test client、Playwright、Locust |
| **白箱** | 依程式結構與邏輯設計，追求語句與分支覆蓋 | 語句覆蓋、分支覆蓋、路徑（狀態轉換表全覆蓋）、併發與鎖定行為 | 單元測試（`tests/unit`）、併發測試（`tests/concurrency`）、架構測試（`test_architecture.py`） | pytest、pytest-cov（`--cov-branch`） |

## 二、設計說明

- Service 單元測試同時涉及黑箱與白箱。依 BR 條文設計輸入的案例視為黑箱（技術欄位註明「邊界值」「決策表」等）；為覆蓋特定分支而補的案例視為白箱。文件 (f) 的每個案例都標註類別與技術。
- 白箱目標：後端整體分支覆蓋率 ≥ 85%（`pytest --cov=app --cov-branch`）；`policies/`、`models/booking.py`、`repositories/` 目標 100%。
- 黑箱技術舉例：
  - 邊界值：取消退款 BR-12 的 24 小時、3 小時；預約範圍 BR-02 的下一個整點與 60 天；待付款上限 BR-06 的第 3 與第 4 筆。
  - 決策表：BR-05（帳號狀態 × email 是否驗證 → 可否預約）。
  - 狀態轉換：訂單 PENDING_PAYMENT → CONFIRMED／EXPIRED／CANCELLED → COMPLETED，含不合法轉換。

# 肆、測試階段（測試金字塔）

![測試金字塔：由下而上測試數量遞減、範圍遞增](test-evidence/figs/pyramid.png)

| 階段 | 目標 | 工具 | 資料庫 |
|---|---|---|---|
| 單元 | 純函式與 Service 規則 | pytest | 純函式不需；Service 用 PostgreSQL |
| 整合／API | Blueprint → Service → DB 完整路徑、錯誤格式、CSRF、權限 | pytest + Flask test client | PostgreSQL |
| 併發 | 同時段搶訂、重複付款、重複退款 | pytest + threads | PostgreSQL（不可用 SQLite 或 mock） |
| 前端單元 | 元件與邏輯 | Vitest + Testing Library | — |
| 端對端 | 使用者旅程（含桌面與手機視窗） | Playwright | PostgreSQL（種子資料） |
| 壓力 | 找出安全負載與崩潰點 | Locust | PostgreSQL |

# 伍、測試環境

| 項目 | 內容 |
|---|---|
| 執行方式 | Docker Compose：web（nginx）、api（Flask + Gunicorn）、scheduler、db（PostgreSQL 16 + btree_gist）、mailpit |
| 後端 | Python 3.12、Flask 3、SQLAlchemy 2、pytest 9.2、pytest-cov |
| 前端 | Node 24、React 18、Vite、Vitest 2.1、Playwright |
| 壓力測試 | Locust 2.47，於 api 容器內對 `http://web`（nginx）加壓 |
| 時間 | 測試以固定時間的 `Clock` 注入，不依賴系統時間 |
| 測試資料 | `flask seed`（3 間場館、50 筆空間、測試帳號，密碼 `Passw0rd!`） |
| 機器 | 單機 Windows 11、Docker Desktop；壓力測試結果受單機資源影響，只作為相對參考 |

# 陸、進入與完成條件

| 條件 | 內容 |
|---|---|
| 進入 | 該 Story 程式完成並通過 ruff、tsc |
| 完成 | ① 該 Story 驗收條件皆有自動化測試（含失敗情境）；② 測試全數通過；③ 每條 BR 有成功與失敗測試；④ 後端分支覆蓋率達標；⑤ e2e 主流程通過 |
| 回報規則 | 只回報實際執行過的結果；未執行者標示「未執行」（CLAUDE.md） |

# 柒、風險與對策

| 風險 | 對策 |
|---|---|
| 併發測試偶發失敗 | 重複執行、記錄次數與原因；不得以 mock 取代實際資料庫 |
| e2e 受種子資料變動影響 | 不依賴特定空間名稱；測試後還原狀態 |
| 單機壓力測試數字不能代表正式環境 | 報告註明環境，只比較各負載的相對變化 |
| AI 產生的測試過度 mock 或假設錯誤 | 人工審查，使用實際 PostgreSQL；記錄於 AI 使用紀錄（文件 g） |

# 捌、角色與時程

| 工作 | 負責 | 日期 |
|---|---|---|
| 基準測試與覆蓋率 | 測試 | 12/02 |
| 補測試（BR 成功／失敗、e2e） | 開發、測試 | 12/03～12/08 |
| 壓力測試 | 測試 | 12/02～12/08 |
| 文件 (e)(f)(g) | 全組 | 12/06～12/12 |
| 錄影 demo、簡報 | 全組 | 12/12～12/15 |
