> 課程文件 (f) 專案測試報告。章節結構與 `docs/course/F-測試個案與測試報告.docx` 相同；只記錄實際執行過的結果，原始輸出存於 `docs/test-evidence/`。

# 壹、測試概述

## 一、文件目的

本文件為聚點空間租借系統的專案測試報告（課程文件 f）：列出測試個案、實際執行結果、發現的缺陷與其修正，以及改善後的重測結果。測試依文件 (e) 的計畫執行，執行日期 2026-12-02～2026-12-06（2026-12-05 起補強測試並修正缺陷，結果以最新一次執行為準）；本文件只記錄實際執行過的結果，未執行者標示「未執行」。

## 二、測試環境

| 項目 | 內容 |
|---|---|
| 執行方式 | Docker Compose：web（nginx）、api（Flask + Gunicorn）、scheduler、db（PostgreSQL 16）、redis（登入限流計數）、mailpit |
| 後端測試 | Python 3.12、pytest、pytest-cov（`--cov-branch`），實際 PostgreSQL |
| 前端測試 | Vitest、Testing Library |
| 端對端 | Playwright（桌面 1280×800、手機 360×740） |
| 壓力測試 | Locust；單機 Intel i5-1135G7（4 核 8 緒）、16 GB、Windows 11（Docker Desktop VM 8 個 CPU），Gunicorn 3 個 sync worker，Locust 與系統同機；12-16 瓶頸實驗另以 6 個 worker 對照 |

## 三、結果總覽

**測試結果總覽**
| 階段 | 類別 | 數量 | 結果 | 證據 |
|---|---|---|---|---|
| 後端單元＋API＋併發 | 白箱＋黑箱＋灰箱 | 269 | 269 通過、0 失敗 | `test-evidence/final-2026-12-05/backend-pytest.txt` |
| 後端覆蓋率 | 白箱 | 語句＋分支 94%（3020 語句、454 分支） | 達標（≥85%） | `test-evidence/final-2026-12-05/backend-pytest.txt` |
| 前端單元（Vitest） | 白箱 | 40（5 個檔案：SlotGrid、format、api client、共用元件、頁面與表單） | 40 通過；tsc、ESLint 無錯誤 | `test-evidence/final-2026-12-05/frontend-vitest.txt` |
| 端對端（Playwright，桌面＋手機） | 黑箱 | 13 個情境 × 2 視窗 = 26 | 26 通過 | `test-evidence/final-2026-12-05/e2e.txt` |
| 壓力（Locust） | 黑箱 | 見第伍章 | 見第伍章 | `test-evidence/load-2026-12-06/` |

> 後端測試數 269：2026-12-02 為 243 個；2026-12-05 起新增 26 個：BR／FR 驗收缺口與失敗情境 15、排程與寄信 5、登入限流與金額防竄改 3、併發與鎖定 3。

## 四、測試方法分類

測試分為黑箱（只依 PRD 輸入輸出設計）與白箱（依程式結構設計、追求覆蓋）。下圖說明各階段的數量與範圍關係，分類細節見第參章。

![測試金字塔](test-evidence/figs/pyramid.png)

# 貳、系統功能測試個案（使用者介面操作）

本章的 18 個個案由 Playwright 腳本（`e2e/capture/capture.mjs`）實際操作系統並截圖，截圖即為「實際結果」。18 個個案全數通過（18/18，結果檔 `docs/test-evidence/screens/results.json`）。

> 說明：排程（FR-50～55）沒有使用者介面，其測試個案為後端自動化測試，見第參章 BR／FR 對照表。

## 一、帳號（TC_1.0）

**TC_1.0-1 註冊成功**

|項目|內容|
|---|---|
|測試個案編號|TC_1.0-1|
|測試個案名稱|註冊成功|
|對應需求|FR-01、BR-22|
|測試類別／技術|黑箱（等價分割：有效輸入）|
|前置條件|未登入；使用從未註冊的 Email|
|測試步驟|1. 開啟 /register<br>2. 填入 Email、姓名、符合規則的密碼<br>3. 按「註冊」|
|預期結果|顯示「請查收信件」，帳號建立為未驗證狀態|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_1.0-1](test-evidence/screens/TC_1.0-1.png)|

**TC_1.0-2 註冊：密碼不符規則**

|項目|內容|
|---|---|
|測試個案編號|TC_1.0-2|
|測試個案名稱|註冊：密碼不符規則|
|對應需求|FR-01、BR-22|
|測試類別／技術|黑箱（等價分割：無效輸入）|
|前置條件|未登入|
|測試步驟|1. 開啟 /register<br>2. 密碼填入 abc（少於 8 碼且無數字）<br>3. 按「註冊」|
|預期結果|不建立帳號，畫面提示密碼規則|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_1.0-2](test-evidence/screens/TC_1.0-2.png)|

**TC_1.0-3 登入：錯誤密碼**

|項目|內容|
|---|---|
|測試個案編號|TC_1.0-3|
|測試個案名稱|登入：錯誤密碼|
|對應需求|FR-03、BR-22|
|測試類別／技術|黑箱（無效輸入）|
|前置條件|種子帳號 user1@judian.local|
|測試步驟|1. 開啟 /login<br>2. 輸入正確 Email 與錯誤密碼<br>3. 按「登入」|
|預期結果|顯示「帳號或密碼錯誤」，不洩漏是帳號或密碼錯|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_1.0-3](test-evidence/screens/TC_1.0-3.png)|

**TC_1.0-4 登入：正確帳密**

|項目|內容|
|---|---|
|測試個案編號|TC_1.0-4|
|測試個案名稱|登入：正確帳密|
|對應需求|FR-03|
|測試類別／技術|黑箱（有效輸入）|
|前置條件|種子帳號 user1@judian.local|
|測試步驟|1. 開啟 /login<br>2. 輸入正確 Email 與密碼<br>3. 按「登入」|
|預期結果|登入成功，導覽列顯示會員功能（我的訂單等）|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_1.0-4](test-evidence/screens/TC_1.0-4.png)|

**TC_1.0-5 修改個人資料**

|項目|內容|
|---|---|
|測試個案編號|TC_1.0-5|
|測試個案名稱|修改個人資料|
|對應需求|FR-07|
|測試類別／技術|黑箱（使用案例）|
|前置條件|以 user2@judian.local 登入|
|測試步驟|1. 開啟 /me/profile<br>2. 修改姓名為「使用者二號」<br>3. 按「儲存」|
|預期結果|儲存成功並顯示更新後的姓名|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_1.0-5](test-evidence/screens/TC_1.0-5.png)|

## 二、搜尋與空間（TC_2.0）

**TC_2.0-1 搜尋：依縣市篩選**

|項目|內容|
|---|---|
|測試個案編號|TC_2.0-1|
|測試個案名稱|搜尋：依縣市篩選|
|對應需求|FR-10|
|測試類別／技術|黑箱（等價分割）|
|前置條件|未登入|
|測試步驟|1. 開啟 /spaces?city=台北市|
|預期結果|結果列表中的空間皆屬台北市|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_2.0-1](test-evidence/screens/TC_2.0-1.png)|

**TC_2.0-2 空間詳細頁與可預約時段**

|項目|內容|
|---|---|
|測試個案編號|TC_2.0-2|
|測試個案名稱|空間詳細頁與可預約時段|
|對應需求|FR-13、FR-14、BR-01、BR-02|
|測試類別／技術|黑箱（使用案例）|
|前置條件|未登入|
|測試步驟|1. 開啟 /spaces，點選第一個空間<br>2. 檢視詳細頁|
|預期結果|顯示空間資訊與可預約時段（可預約／已被預約），時段由後端計算|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_2.0-2](test-evidence/screens/TC_2.0-2.png)|

**TC_2.0-3 收藏與取消收藏**

|項目|內容|
|---|---|
|測試個案編號|TC_2.0-3|
|測試個案名稱|收藏與取消收藏|
|對應需求|FR-15|
|測試類別／技術|黑箱（狀態切換）|
|前置條件|以 user2 登入|
|測試步驟|1. 進入空間詳細頁<br>2. 按「加入收藏」<br>3. 再按「取消收藏」|
|預期結果|按鈕狀態在「加入收藏」與「取消收藏」之間切換|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_2.0-3](test-evidence/screens/TC_2.0-3.png)|

## 三、預約與付款（TC_3.0）

**TC_3.0-1 建立預約：顯示時數、金額與付款期限**

|項目|內容|
|---|---|
|測試個案編號|TC_3.0-1|
|測試個案名稱|建立預約：顯示時數、金額與付款期限|
|對應需求|FR-20、FR-21、BR-07、BR-08|
|測試類別／技術|黑箱（使用案例）|
|前置條件|以 user1 登入；空間有可預約時段|
|測試步驟|1. 進入空間詳細頁並選取時段<br>2. 按「預約」<br>3. 確認金額與時數後按「送出預約並前往付款」|
|預期結果|金額由後端計算並顯示，訂單為待付款並顯示 15 分鐘付款期限|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_3.0-1](test-evidence/screens/TC_3.0-1.png)<br>![TC_3.0-1b](test-evidence/screens/TC_3.0-1b.png)|

**TC_3.0-2 付款：測試卡號被拒，訂單仍待付款**

|項目|內容|
|---|---|
|測試個案編號|TC_3.0-2|
|測試個案名稱|付款：測試卡號被拒，訂單仍待付款|
|對應需求|FR-22、BR-09|
|測試類別／技術|黑箱（失敗情境）|
|前置條件|已建立待付款訂單|
|測試步驟|1. 於付款頁輸入拒付測試卡號 4000 0000 0000 0002<br>2. 按「確認付款」|
|預期結果|顯示「卡片遭拒」，訂單維持待付款，可重新付款|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_3.0-2](test-evidence/screens/TC_3.0-2.png)|

**TC_3.0-3 付款：重付成功並顯示房間密碼**

|項目|內容|
|---|---|
|測試個案編號|TC_3.0-3|
|測試個案名稱|付款：重付成功並顯示房間密碼|
|對應需求|FR-22、FR-23、BR-09、BR-10|
|測試類別／技術|黑箱（使用案例）|
|前置條件|訂單仍為待付款|
|測試步驟|1. 輸入成功測試卡號 4242 4242 4242 4242<br>2. 按「確認付款」|
|預期結果|訂單轉為已確認，顯示 6 位數房間密碼|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_3.0-3](test-evidence/screens/TC_3.0-3.png)|

**TC_3.0-4 同一時段已被預約：他人看到該時段不可選**

|項目|內容|
|---|---|
|測試個案編號|TC_3.0-4|
|測試個案名稱|同一時段已被預約：他人看到該時段不可選|
|對應需求|FR-14、BR-03|
|測試類別／技術|黑箱（狀態轉換）|
|前置條件|user1 已確認該時段；以 user2 登入|
|測試步驟|1. 進入同一空間詳細頁<br>2. 檢視該時段|
|預期結果|該時段顯示為已被預約，不可選取|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_3.0-4](test-evidence/screens/TC_3.0-4.png)|

## 四、我的訂單（TC_4.0）

**TC_4.0-1 我的訂單：分頁籤與訂單列表**

|項目|內容|
|---|---|
|測試個案編號|TC_4.0-1|
|測試個案名稱|我的訂單：分頁籤與訂單列表|
|對應需求|FR-30|
|測試類別／技術|黑箱（使用案例）|
|前置條件|以 user1 登入，已有訂單|
|測試步驟|1. 開啟 /me/bookings|
|預期結果|依狀態分頁顯示訂單列表|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_4.0-1](test-evidence/screens/TC_4.0-1.png)|

**TC_4.0-2 取消訂單：顯示預計退款，確認後轉為已取消**

|項目|內容|
|---|---|
|測試個案編號|TC_4.0-2|
|測試個案名稱|取消訂單：顯示預計退款，確認後轉為已取消|
|對應需求|FR-32、BR-12|
|測試類別／技術|黑箱（使用案例）|
|前置條件|以 user1 登入，已有已確認訂單|
|測試步驟|1. 開啟訂單詳細頁<br>2. 按「取消訂單」，檢視預計退款<br>3. 按「確認取消」|
|預期結果|先顯示後端計算的退款金額（或不退款說明），確認後狀態變為已取消|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_4.0-2](test-evidence/screens/TC_4.0-2.png)<br>![TC_4.0-2b](test-evidence/screens/TC_4.0-2b.png)|

## 五、管理後台（TC_5.0）

**TC_5.0-1 後台：訂單查詢**

|項目|內容|
|---|---|
|測試個案編號|TC_5.0-1|
|測試個案名稱|後台：訂單查詢|
|對應需求|FR-44|
|測試類別／技術|黑箱（使用案例）|
|前置條件|以 admin@judian.local 登入|
|測試步驟|1. 開啟 /admin/bookings|
|預期結果|顯示全站訂單列表與篩選|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_5.0-1](test-evidence/screens/TC_5.0-1.png)|

**TC_5.0-2 後台：凍結會員需填原因，解除後恢復**

|項目|內容|
|---|---|
|測試個案編號|TC_5.0-2|
|測試個案名稱|後台：凍結會員需填原因，解除後恢復|
|對應需求|FR-44、FR-46、BR-20|
|測試類別／技術|黑箱（決策表）|
|前置條件|以 admin 登入|
|測試步驟|1. 開啟 /admin/users 並查詢 user2<br>2. 變更狀態為「凍結」並填寫原因<br>3. 確認後再解除凍結|
|預期結果|凍結須填原因；凍結後列表顯示原因；解除後恢復正常|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_5.0-2](test-evidence/screens/TC_5.0-2.png)<br>![TC_5.0-2b](test-evidence/screens/TC_5.0-2b.png)|

**TC_5.0-3 權限：一般會員不能進入後台**

|項目|內容|
|---|---|
|測試個案編號|TC_5.0-3|
|測試個案名稱|權限：一般會員不能進入後台|
|對應需求|規則 4|
|測試類別／技術|黑箱（權限）|
|前置條件|以 user1（一般會員）登入|
|測試步驟|1. 直接輸入網址 /admin/users|
|預期結果|被導離後台，不顯示後台資料|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_5.0-3](test-evidence/screens/TC_5.0-3.png)|

## 六、通知（TC_6.0）

**TC_6.0-1 確認信：Mailpit 收到預約成功信**

|項目|內容|
|---|---|
|測試個案編號|TC_6.0-1|
|測試個案名稱|確認信：Mailpit 收到預約成功信|
|對應需求|FR-23、BR-26|
|測試類別／技術|黑箱（使用案例）|
|前置條件|已完成付款|
|測試步驟|1. 開啟 Mailpit（localhost:8025）<br>2. 開啟最新「預約成功」信件|
|預期結果|信件含空間、時段、金額與房間密碼|
|實際結果|與預期一致|
|測試結果|成功|
|測試畫面|![TC_6.0-1](test-evidence/screens/TC_6.0-1.png)|

# 參、整合測試（後端 API 與服務）

## 一、黑箱、白箱與灰箱分類

| 測試檔 | 類別 | 主要技術 | 測試函式數 |
|---|---|---|---|
| `tests/unit/test_policies.py` | 灰箱 | 語句／分支覆蓋、邊界值 | 8 |
| `tests/unit/test_booking_rules.py` | 灰箱 | 分支覆蓋、邊界值 | 5 |
| `tests/unit/test_slot_validation.py` | 黑箱 | 邊界值分析 | 5 |
| `tests/unit/test_booking_model.py` | 白箱 | 狀態轉換全覆蓋 | 5 |
| `tests/unit/test_passwords.py` | 白箱 | 語句覆蓋 | 3 |
| `tests/unit/test_payment_gateway.py` | 白箱 | 分支覆蓋（Adapter／Factory） | 8 |
| `tests/unit/test_identity_provider.py` | 白箱 | 分支覆蓋（Adapter／Factory） | 9 |
| `tests/unit/test_architecture.py` | 白箱 | 靜態依賴規則檢查 | 4 |
| `tests/unit/test_booking_repository.py` | 白箱 | 查詢與鎖定行為（實際 PostgreSQL） | 9 |
| `tests/unit/test_booking_create.py` | 灰箱 | 等價分割、邊界值、決策表（BR-01～06） | 15 |
| `tests/unit/test_booking_pay_cancel.py` | 灰箱 | 邊界值（BR-12）、冪等、狀態轉換 | 30 |
| `tests/unit/test_booking_reschedule_review.py` | 灰箱 | 決策表（BR-14、16、19） | 19 |
| `tests/unit/test_accounts.py` | 灰箱 | 等價分割（BR-20～24）、鎖定時間邊界 | 27 |
| `tests/unit/test_catalog_admin.py` | 灰箱 | 等價分割、使用案例 | 12 |
| `tests/api/test_api.py` | 黑箱 | 使用案例、錯誤格式、CSRF、權限（HTTP 介面） | 24 |
| `tests/concurrency/test_concurrency.py` | 灰箱 | 併發與鎖定（實際 PostgreSQL） | 12 |
| `tests/unit/test_rule_gaps.py` | 灰箱 | 決策表、邊界值、失敗情境（BR-05、11、14、17、18、19）與 FR 驗收條件 | 11 |
| `tests/unit/test_jobs_and_mail.py` | 灰箱 | 排程設定與工作、SMTP 寄信（FR-23、FR-50～55） | 4 |

表中「測試函式數」為函式個數；含 `parametrize` 展開後 pytest 實際執行 269 個案例。

## 二、業務規則（BR）與功能需求（FR）對照

規則：每條 BR 至少一個成功與一個失敗測試（CLAUDE.md）。「測試名稱標註」由測試函式名稱、docstring 或其上方註解的 BR 編號自動擷取。

| BR | 規則摘要 | 標註測試數 | 代表測試 |
|---|---|---|---|
| BR-01 | 租借以 1 小時為單位，整點開始，連續時段；不跨日，須在場館當日營業時間內 | 4 | `test_br01_outside_hours_and_br02_range_via_create`<br>`test_br01_closing_hour_boundary_is_allowed` |
| BR-02 | 可預約範圍：從下一個整點起，到 60 天內 | 3 | `test_br01_outside_hours_and_br02_range_via_create`<br>`test_br02_next_full_hour_boundary` |
| BR-03 | 同一空間的待付款與已確認訂單時段不可重疊；相鄰時段（例如 10–12 與 12–13 | 3 | `test_br03_cancelled_booking_releases_slot`<br>`test_br03_overlap_rejected_but_adjacent_allowed` |
| BR-04 | 使用人數不可超過空間容量；空間須為 AVAILABLE、場館須為 OPEN | 2 | `test_br04_capacity_and_unavailable_space`<br>`test_br04_disabled_branch_is_unavailable` |
| BR-05 | 新預約、付款、改期須：帳號 ACTIVE 且 email 已驗證 | 3 | `test_br05_unverified_and_restricted_users_cannot_book`<br>`test_br05_frozen_user_cannot_pay_but_can_cancel` |
| BR-06 | 每人同時最多 3 筆待付款訂單 | 4 | `test_br06_same_user_concurrent_requests_cannot_exceed_pending_limit`<br>`test_br06_at_most_three_pending_bookings` |
| BR-07 | 金額由後端計算：時租 × 時數，下訂時快照；之後調價不影響既有訂單 | 4 | `test_br07_price_change_does_not_affect_existing_booking`<br>`test_br07_quote_matches_create` |
| BR-08 | 付款期限為建立後 15 分鐘。逾時轉為 EXPIRED 並釋出時段；建立新訂單時會先 | 4 | `test_br08_overdue_pending_does_not_count_toward_limit`<br>`test_br08_overdue_pending_is_expired_and_slot_released` |
| BR-09 | 付款以冪等鍵防重複；重送同一請求回傳原結果，不會重複扣款。模擬卡號 `4000 00 | 7 | `test_br09_concurrent_payments_with_different_keys_confirm_once`<br>`test_br09_concurrent_payments_with_same_key_charge_once` |
| BR-10 | 付款成功：訂單轉 CONFIRMED，產生 6 位數房間密碼，寄送確認信 | 3 | `test_br10_pay_success_confirms_issues_code_and_sends_mail`<br>`test_br10_booking_pay_goes_through_the_registered_gateway` |
| BR-11 | 房間密碼在開始前 10 分鐘至結束時有效；取消時立即撤銷；有效性於查詢時即時判斷 | 3 | `test_br11_access_code_visible_only_while_valid`<br>`test_br11_cancel_revokes_access_code_immediately` |
| BR-12 | 會員取消已確認訂單的退款比例：開始前 ≥24 小時 100%；3–24 小時 50% | 6 | `test_br12_cancel_pending_has_no_refund`<br>`test_br12_cancel_uses_injected_member_refund_policy` |
| BR-13 | 管理員因場地因素取消訂單一律全額退款，須填寫原因 | 2 | `test_br13_admin_cancel_refunds_in_full_and_requires_reason`<br>`test_br13_admin_policy_is_full_refund_at_any_time` |
| BR-14 | 會員改期：已確認訂單、**原訂單**開始時間距今 24 小時以上、同一空間、最多 1 | 17 | `test_br14_declined_card_keeps_original_booking`<br>`test_br14_longer_slot_charges_difference_and_syncs_access_code` |
| BR-15 | 結束時間到達後，已確認訂單自動轉 COMPLETED | 1 | `test_br15_fr51_complete_finished` |
| BR-16 | 評論限本人、已完成的訂單，自訂單 end_at 起 30 天內，每單一則，評分 1– | 6 | `test_br16_rejections`<br>`test_br16_review_after_completion` |
| BR-17 | 管理員可對成功付款申請全額或部分退款，退款總額不得超過實收金額 | 4 | `test_br17_cancel_after_partial_refund_uses_net_paid`<br>`test_br17_partial_refund_within_paid_amount` |
| BR-18 | 場館停用，或空間改為維修中、停用後：不再出現在搜尋、不能新預約，**待付款訂單也不能 | 2 | `test_br18_disabled_space_blocks_payment_and_lists_affected` |
| BR-19 | 管理員對訂單只能取消或代為改期，不能直接修改金額或狀態。管理員代為改期：須填原因、* | 3 | `test_br19_admin_cannot_use_member_method`<br>`test_br19_admin_reschedule_same_hours_only_without_count` |
| BR-20 | 帳號凍結或列入黑名單須填寫原因；管理員可解除，解除時清除原因（不另外記錄） | 3 | `test_br20_non_admin_and_admin_targets_are_rejected`<br>`test_br20_restricting_requires_reason_and_unrestricting_clears_it` |
| BR-21 | 角色為 USER 且狀態 ACTIVE、`COALESCE(last_login_a | 1 | `test_br21_freeze_inactive_users_after_180_days` |
| BR-22 | 密碼至少 8 碼且含英文與數字；連續登入失敗 5 次鎖定 15 分鐘 | 5 | `test_nfr02_login_is_rate_limited`<br>`test_br22_five_failures_lock_for_fifteen_minutes` |
| BR-23 | email 驗證信 24 小時有效；重設密碼、設定密碼連結 30 分鐘有效；皆為單次 | 4 | `test_br23_reset_token_expires_after_30_minutes`<br>`test_br23_verification_token_expires_after_24_hours` |
| BR-24 | Google 登入不以相同 email 自動合併帳號（見 FR-04） | 3 | `test_br24_fr04_case3_existing_email_requires_password_to_link`<br>`test_fr04_case1_bound_google_logs_in` |
| BR-25 | 每次訂單狀態變動（含改期、退款）都記錄時間、操作者與原因 | 3 | `test_fr21_create_success_snapshots_price_and_deadline`<br>`test_br25_legal_transitions_write_log` |
| BR-26 | 確認、取消、改期都寄送通知；寄送結果記錄於通知紀錄，失敗可由管理員重試 | 3 | `test_br26_cancel_sends_notification_with_refund`<br>`test_br26_mail_failure_is_logged_and_retried` |

- 26 條 BR 皆有標註測試；2026-12-05 人工審查後，補齊 BR-05、07、14、17、18、19 的失敗情境（`tests/unit/test_rule_gaps.py`、`test_api.py`）。

- BR-15、BR-18、BR-21 各只有 1 個測試函式，但函式內同時包含成功與失敗（邊界／冪等）斷言。

測試名稱或 docstring 已標註的 FR：FR-01、FR-02、FR-03、FR-04、FR-05、FR-06、FR-07、FR-08、FR-10、FR-11、FR-12、FR-13、FR-14、FR-15、FR-20、FR-21、FR-22、FR-23、FR-30、FR-31、FR-32、FR-33、FR-34、FR-40、FR-41、FR-42、FR-43、FR-44、FR-45、FR-46、FR-47、FR-48、FR-50、FR-51、FR-52、FR-53、FR-54、FR-55。

名稱未標註 FR 編號的需求：無。2026-12-05 對照 PRD 驗收條件，補了重設密碼連結失效、搜尋分頁與定位排序、收藏順序、會員查詢，以及前端頁面與表單驗證、登入鎖定剩餘時間等測試。

## 三、白箱：覆蓋率

後端以 `pytest --cov=app --cov-branch` 量測，語句加分支覆蓋率 **94%**（3020 語句、454 分支），高於目標 85%；`policies/`、`repositories/`、`models/booking.py`、排程（`jobs/`）與寄信（`mail/sender.py`）皆為 100%。覆蓋率低於 100% 的檔案如下圖；未覆蓋的行數與原因整理於 `docs/白箱測試未覆蓋清單.md`（主要為管理端目錄管理失敗分支、冪等鍵競態分支、登入與密碼重設的部分 API 路徑、CLI 與 500 錯誤處理）。

![覆蓋率報告（僅列未達 100% 的檔案與總計）](test-evidence/figs-2026-12-06/cov.png)

## 四、執行結果

![後端 pytest 執行結果（269 通過）](test-evidence/figs-2026-12-06/pytest.png)

![前端 Vitest 執行結果（40 通過）](test-evidence/figs-2026-12-06/vitest.png)

## 五、後端自動化測試個案明細

本節列出後端 pytest 實際執行的全部 269 個測試案例（參數化案例各算一個）。「測試內容」為依測試程式整理的說明；結果欄取自 2026-12-05 的 pytest 逐項輸出（`docs/test-evidence/final-2026-12-05/backend-pytest.txt`），269 個皆為通過。

> 編號規則：BE-檔案序號-流水號。對應需求由測試函式名稱中的 BR／FR／NFR 編號擷取，名稱沒有標註者以「—」表示。

### （一）tests/unit/test_policies.py

測試類別／技術：灰箱（語句／分支覆蓋、邊界值）；共 21 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-01-01|`test_br07_amount_is_hourly_price_times_hours`|金額＝時租 × 時數（純函式）|BR-07|通過|
|BE-01-02|`test_br14_reschedule_diff_uses_snapshot`<br>`[2-3-300]`|改期價差以金額快照計算（純函式）|BR-14|通過|
|BE-01-03|`test_br14_reschedule_diff_uses_snapshot`<br>`[3-2--300]`|改期價差以金額快照計算（純函式）|BR-14|通過|
|BE-01-04|`test_br14_reschedule_diff_uses_snapshot`<br>`[2-2-0]`|改期價差以金額快照計算（純函式）|BR-14|通過|
|BE-01-05|`test_br14_reschedule_diff_uses_snapshot`<br>`[1-4-900]`|改期價差以金額快照計算（純函式）|BR-14|通過|
|BE-01-06|`test_br12_member_ratio_boundaries`<br>`[lead0-1]`|會員退款比例在 24 小時與 3 小時邊界的值（邊界值）|BR-12|通過|
|BE-01-07|`test_br12_member_ratio_boundaries`<br>`[lead1-1]`|會員退款比例在 24 小時與 3 小時邊界的值（邊界值）|BR-12|通過|
|BE-01-08|`test_br12_member_ratio_boundaries`<br>`[lead2-0.5]`|會員退款比例在 24 小時與 3 小時邊界的值（邊界值）|BR-12|通過|
|BE-01-09|`test_br12_member_ratio_boundaries`<br>`[lead3-0.5]`|會員退款比例在 24 小時與 3 小時邊界的值（邊界值）|BR-12|通過|
|BE-01-10|`test_br12_member_ratio_boundaries`<br>`[lead4-0]`|會員退款比例在 24 小時與 3 小時邊界的值（邊界值）|BR-12|通過|
|BE-01-11|`test_br12_member_ratio_boundaries`<br>`[lead5-0]`|會員退款比例在 24 小時與 3 小時邊界的值（邊界值）|BR-12|通過|
|BE-01-12|`test_br12_member_ratio_boundaries`<br>`[lead6-0]`|會員退款比例在 24 小時與 3 小時邊界的值（邊界值）|BR-12|通過|
|BE-01-13|`test_br13_admin_policy_is_full_refund_at_any_time`|管理員取消的退款策略任何時間都是 100%|BR-13|通過|
|BE-01-14|`test_br12_pending_cancel_uses_no_refund_policy`|待付款取消使用「不退款」策略|BR-12|通過|
|BE-01-15|`test_new_refund_rule_is_just_a_new_class`|新增退款規則只需新增 RefundPolicy 子類別（Strategy）|—|通過|
|BE-01-16|`test_cancel_policy_text_matches_member_tiers`|取消政策說明文字與會員退款級距一致|—|通過|
|BE-01-17|`test_br12_refund_amount_rounds_half_up`<br>`[600-1-600]`|退款金額四捨五入（0.5 進位）|BR-12|通過|
|BE-01-18|`test_br12_refund_amount_rounds_half_up`<br>`[600-0.5-300]`|退款金額四捨五入（0.5 進位）|BR-12|通過|
|BE-01-19|`test_br12_refund_amount_rounds_half_up`<br>`[601-0.5-301]`|退款金額四捨五入（0.5 進位）|BR-12|通過|
|BE-01-20|`test_br12_refund_amount_rounds_half_up`<br>`[0-1-0]`|退款金額四捨五入（0.5 進位）|BR-12|通過|
|BE-01-21|`test_br12_refund_amount_rounds_half_up`<br>`[600-0-0]`|退款金額四捨五入（0.5 進位）|BR-12|通過|

### （二）tests/unit/test_booking_rules.py

測試類別／技術：灰箱（分支覆蓋、邊界值）；共 11 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-02-01|`test_can_cancel_pending_until_deadline_and_confirmed_until_end`|待付款訂單到付款期限前可取消；已確認訂單到結束前可取消（純函式，邊界值）|—|通過|
|BE-02-02|`test_br14_reschedule_denial`<br>`[CONFIRMED-lead0-0-None]`|改期條件判斷：各種不可改期的原因回傳對應錯誤碼（純函式）|BR-14|通過|
|BE-02-03|`test_br14_reschedule_denial`<br>`[CONFIRMED-lead1-0-TOO_LATE]`|改期條件判斷：各種不可改期的原因回傳對應錯誤碼（純函式）|BR-14|通過|
|BE-02-04|`test_br14_reschedule_denial`<br>`[CONFIRMED-lead2-1-LIMIT_REACHED]`|改期條件判斷：各種不可改期的原因回傳對應錯誤碼（純函式）|BR-14|通過|
|BE-02-05|`test_br14_reschedule_denial`<br>`[PENDING_PAYMENT-lead3-0-NOT_CONFIRMED]`|改期條件判斷：各種不可改期的原因回傳對應錯誤碼（純函式）|BR-14|通過|
|BE-02-06|`test_br14_reschedule_denial`<br>`[CANCELLED-lead4-0-NOT_CONFIRMED]`|改期條件判斷：各種不可改期的原因回傳對應錯誤碼（純函式）|BR-14|通過|
|BE-02-07|`test_br14_reschedule_denial`<br>`[PENDING_PAYMENT-lead5-1-NOT_CONFIRMED]`|改期條件判斷：各種不可改期的原因回傳對應錯誤碼（純函式）|BR-14|通過|
|BE-02-08|`test_br14_reschedule_denial`<br>`[CONFIRMED-lead6-1-TOO_LATE]`|改期條件判斷：各種不可改期的原因回傳對應錯誤碼（純函式）|BR-14|通過|
|BE-02-09|`test_br16_review_window_is_30_days_after_end_inclusive`|評論期限為結束後 30 天且含當天（純函式，邊界值）|BR-16|通過|
|BE-02-10|`test_br16_can_review_requires_completed_and_no_existing_review`|可評論須為已完成且尚未評論（純函式）|BR-16|通過|
|BE-02-11|`test_whole_hours`|時數計算：整點時段換算為小時數（純函式）|—|通過|

### （三）tests/unit/test_slot_validation.py

測試類別／技術：黑箱（邊界值分析）；共 10 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-03-01|`test_br01_valid_slot_passes`|符合規則的時段通過驗證|BR-01|通過|
|BE-03-02|`test_br01_invalid_slots`<br>`[start0-end0-INVALID_TIME_SLOT]`|各類無效時段被拒絕並回對應的錯誤碼（參數化，等價分割）|BR-01|通過|
|BE-03-03|`test_br01_invalid_slots`<br>`[start1-end1-INVALID_TIME_SLOT]`|各類無效時段被拒絕並回對應的錯誤碼（參數化，等價分割）|BR-01|通過|
|BE-03-04|`test_br01_invalid_slots`<br>`[start2-end2-INVALID_TIME_SLOT]`|各類無效時段被拒絕並回對應的錯誤碼（參數化，等價分割）|BR-01|通過|
|BE-03-05|`test_br01_invalid_slots`<br>`[start3-end3-OUTSIDE_OPENING_HOURS]`|各類無效時段被拒絕並回對應的錯誤碼（參數化，等價分割）|BR-01|通過|
|BE-03-06|`test_br01_invalid_slots`<br>`[start4-end4-OUTSIDE_OPENING_HOURS]`|各類無效時段被拒絕並回對應的錯誤碼（參數化，等價分割）|BR-01|通過|
|BE-03-07|`test_br01_invalid_slots`<br>`[start5-end5-INVALID_TIME_SLOT]`|各類無效時段被拒絕並回對應的錯誤碼（參數化，等價分割）|BR-01|通過|
|BE-03-08|`test_br01_closing_hour_boundary_is_allowed`|結束時間剛好等於打烊時間是允許的（邊界值）|BR-01|通過|
|BE-03-09|`test_br02_next_full_hour_boundary`|最早可預約為下一個整點，之前的被拒絕（邊界值）|BR-02|通過|
|BE-03-10|`test_br02_sixty_day_boundary`|最晚可預約為 60 天內，超過被拒絕（邊界值）|BR-02|通過|

### （四）tests/unit/test_booking_model.py

測試類別／技術：白箱（狀態轉換全覆蓋）；共 26 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-04-01|`test_br25_legal_transitions_write_log`<br>`[None-PENDING_PAYMENT-CREATE]`|合法的狀態轉換都成功，並寫入狀態紀錄（狀態轉換全覆蓋）|BR-25|通過|
|BE-04-02|`test_br25_legal_transitions_write_log`<br>`[PENDING_PAYMENT-CONFIRMED-PAY]`|合法的狀態轉換都成功，並寫入狀態紀錄（狀態轉換全覆蓋）|BR-25|通過|
|BE-04-03|`test_br25_legal_transitions_write_log`<br>`[PENDING_PAYMENT-EXPIRED-EXPIRE]`|合法的狀態轉換都成功，並寫入狀態紀錄（狀態轉換全覆蓋）|BR-25|通過|
|BE-04-04|`test_br25_legal_transitions_write_log`<br>`[PENDING_PAYMENT-CANCELLED-CANCEL]`|合法的狀態轉換都成功，並寫入狀態紀錄（狀態轉換全覆蓋）|BR-25|通過|
|BE-04-05|`test_br25_legal_transitions_write_log`<br>`[CONFIRMED-CANCELLED-CANCEL]`|合法的狀態轉換都成功，並寫入狀態紀錄（狀態轉換全覆蓋）|BR-25|通過|
|BE-04-06|`test_br25_legal_transitions_write_log`<br>`[CONFIRMED-COMPLETED-COMPLETE]`|合法的狀態轉換都成功，並寫入狀態紀錄（狀態轉換全覆蓋）|BR-25|通過|
|BE-04-07|`test_illegal_transitions_raise_invalid_state`<br>`[PENDING_PAYMENT-COMPLETED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-08|`test_illegal_transitions_raise_invalid_state`<br>`[CONFIRMED-PENDING_PAYMENT]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-09|`test_illegal_transitions_raise_invalid_state`<br>`[CONFIRMED-EXPIRED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-10|`test_illegal_transitions_raise_invalid_state`<br>`[CANCELLED-PENDING_PAYMENT]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-11|`test_illegal_transitions_raise_invalid_state`<br>`[CANCELLED-CONFIRMED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-12|`test_illegal_transitions_raise_invalid_state`<br>`[CANCELLED-EXPIRED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-13|`test_illegal_transitions_raise_invalid_state`<br>`[CANCELLED-COMPLETED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-14|`test_illegal_transitions_raise_invalid_state`<br>`[EXPIRED-PENDING_PAYMENT]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-15|`test_illegal_transitions_raise_invalid_state`<br>`[EXPIRED-CONFIRMED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-16|`test_illegal_transitions_raise_invalid_state`<br>`[EXPIRED-CANCELLED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-17|`test_illegal_transitions_raise_invalid_state`<br>`[EXPIRED-COMPLETED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-18|`test_illegal_transitions_raise_invalid_state`<br>`[COMPLETED-PENDING_PAYMENT]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-19|`test_illegal_transitions_raise_invalid_state`<br>`[COMPLETED-CONFIRMED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-20|`test_illegal_transitions_raise_invalid_state`<br>`[COMPLETED-CANCELLED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-21|`test_illegal_transitions_raise_invalid_state`<br>`[COMPLETED-EXPIRED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-22|`test_illegal_transitions_raise_invalid_state`<br>`[CANCELLED-CANCELLED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-23|`test_illegal_transitions_raise_invalid_state`<br>`[COMPLETED-COMPLETED]`|不合法的狀態轉換拋出 INVALID_STATE|—|通過|
|BE-04-24|`test_record_keeps_status_but_writes_log`|record() 只寫紀錄，不改變訂單狀態（改期、部分退款使用）|—|通過|
|BE-04-25|`test_net_paid_is_payments_minus_refunds_and_ignores_failed`|實收金額＝成功付款總額－退款總額，失敗的付款不計|—|通過|
|BE-04-26|`test_is_active_matches_exclusion_constraint_condition`|「有效訂單」判斷與資料庫排除約束的條件一致|—|通過|

### （五）tests/unit/test_passwords.py

測試類別／技術：白箱（語句覆蓋）；共 7 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-05-01|`test_br22_password_strength`<br>`[Passw0rd!-True]`|密碼強度規則：長度與英文數字組合的有效與無效輸入（等價分割）|BR-22|通過|
|BE-05-02|`test_br22_password_strength`<br>`[abcdefg1-True]`|密碼強度規則：長度與英文數字組合的有效與無效輸入（等價分割）|BR-22|通過|
|BE-05-03|`test_br22_password_strength`<br>`[short1A-False]`|密碼強度規則：長度與英文數字組合的有效與無效輸入（等價分割）|BR-22|通過|
|BE-05-04|`test_br22_password_strength`<br>`[onlyletters-False]`|密碼強度規則：長度與英文數字組合的有效與無效輸入（等價分割）|BR-22|通過|
|BE-05-05|`test_br22_password_strength`<br>`[12345678-False]`|密碼強度規則：長度與英文數字組合的有效與無效輸入（等價分割）|BR-22|通過|
|BE-05-06|`test_hash_verify_and_unique_salt`|雜湊後可驗證，且相同密碼每次的雜湊結果不同（隨機 salt）|—|通過|
|BE-05-07|`test_tokens_are_hashed_and_codes_are_six_digits`|權杖只儲存雜湊值；房間密碼為 6 位數字|—|通過|

### （六）tests/unit/test_payment_gateway.py

測試類別／技術：白箱（分支覆蓋）；共 8 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-06-01|`test_br09_card_adapter_declines_only_the_magic_card`|信用卡 Adapter 只拒絕指定的測試卡號 4000 0000 0000 0002，其餘成功|BR-09|通過|
|BE-06-02|`test_br10_linepay_adapter_succeeds`|LINE Pay 模擬 Adapter 付款成功|BR-10|通過|
|BE-06-03|`test_default_factory_covers_every_payment_method`|預設 Factory 涵蓋每一種付款方式（新增付款方式卻忘記註冊時會失敗）|—|通過|
|BE-06-04|`test_factory_rejects_unregistered_method`|Factory 對未註冊的付款方式拒絕|—|通過|
|BE-06-05|`test_factory_register_adds_method_without_modifying_existing_code`|新增付款方式只需註冊新 Adapter，不必修改既有程式（開放封閉原則）|—|通過|
|BE-06-06|`test_br10_booking_pay_goes_through_the_registered_gateway`|訂單付款經由已註冊的金流 Adapter 處理|BR-10|通過|
|BE-06-07|`test_br09_gateway_failure_reason_is_returned_and_booking_stays_pending`|金流失敗時回傳失敗原因，訂單維持待付款|BR-09|通過|
|BE-06-08|`test_unregistered_method_is_rejected_before_any_payment_is_written`|付款方式未註冊時，在寫入任何付款紀錄前就被拒絕|—|通過|

### （七）tests/unit/test_identity_provider.py

測試類別／技術：白箱（分支覆蓋）；共 9 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-07-01|`test_fr04_mock_adapter_reads_identity_from_query`|Mock 供應者從網址參數讀取 Google 身分|FR-04|通過|
|BE-07-02|`test_fr04_mock_adapter_requires_sub_and_email`|Mock 供應者缺少 sub 或 email 時拒絕|FR-04|通過|
|BE-07-03|`test_fr04_mock_adapter_begin_redirects_to_mock_page`|Mock 供應者開始登入時導向模擬頁面|FR-04|通過|
|BE-07-04|`test_fr04_authlib_adapter_maps_userinfo_to_identity`|Authlib 供應者把 Google 使用者資訊轉為系統的身分物件|FR-04|通過|
|BE-07-05|`test_fr04_authlib_adapter_treats_missing_email_verified_as_false`|Google 回傳缺少 email_verified 時視為未驗證|FR-04|通過|
|BE-07-06|`test_fr04_authlib_adapter_begin_delegates_with_callback_url`|Authlib 供應者以 callback 網址發起登入|FR-04|通過|
|BE-07-07|`test_factory_returns_mock_provider_when_google_mock_is_on`|設定開啟 mock 時，Factory 回傳 Mock 供應者|—|通過|
|BE-07-08|`test_factory_returns_authlib_provider_when_google_mock_is_off`|設定關閉 mock 時，Factory 回傳 Authlib 供應者|—|通過|
|BE-07-09|`test_fr04_controller_uses_whatever_provider_is_registered`|Controller 使用已註冊的供應者，不依賴具體實作|FR-04|通過|

### （八）tests/unit/test_architecture.py

測試類別／技術：白箱（靜態依賴規則）；共 4 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-08-01|`test_layers_do_not_import_infrastructure_sdks`|靜態檢查：各分層不得匯入規定禁用的基礎設施 SDK|—|通過|
|BE-08-02|`test_payment_services_use_the_gateway_factory_not_concrete_adapters`|靜態檢查：Service 只經 PaymentGatewayFactory 取得金流，不直接匯入具體 Adapter|—|通過|
|BE-08-03|`test_booking_thresholds_are_defined_only_in_booking_rules`|靜態檢查：改期、評論、待付款上限等門檻只在 booking_rules.py 定義一次|—|通過|
|BE-08-04|`test_booking_service_accesses_data_only_through_repository`|靜態檢查：BookingService 只經 Repository 存取資料，不直接用 db.session|—|通過|

### （九）tests/unit/test_booking_repository.py

測試類別／技術：白箱（查詢與鎖定，實際 PostgreSQL）；共 9 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-09-01|`test_get_and_get_locked_return_none_for_missing_booking`|查詢不存在的訂單（含加鎖查詢）回傳空值|—|通過|
|BE-09-02|`test_fr30_list_by_tab_splits_and_paginates`|依分頁籤（進行中、已完成等）分類並分頁列出訂單|FR-30|通過|
|BE-09-03|`test_fr30_list_by_tab_only_returns_own_bookings`|訂單列表只包含本人的訂單|FR-30|通過|
|BE-09-04|`test_br06_count_pending_ignores_overdue_and_confirmed`|待付款計數不含已逾時與已確認的訂單|BR-06|通過|
|BE-09-05|`test_br08_lock_overdue_pending_finds_only_expired`|加鎖查詢逾時訂單，只找出已超過期限者|BR-08|通過|
|BE-09-06|`test_fr51_lock_finished_finds_confirmed_bookings_past_end`|加鎖查詢已結束的已確認訂單，只找出已超過結束時間者|FR-51|通過|
|BE-09-07|`test_has_slot_conflict_ignores_self_and_adjacent_slots`|時段衝突判斷排除自己與相鄰時段|—|通過|
|BE-09-08|`test_list_active_in_spaces_returns_future_active_bookings`|列出指定空間尚未結束的有效訂單|—|通過|
|BE-09-09|`test_next_id_is_increasing`|訂單編號遞增|—|通過|

### （十）tests/unit/test_booking_create.py

測試類別／技術：灰箱（等價分割、邊界值、決策表）；共 16 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-10-01|`test_fr21_create_success_snapshots_price_and_deadline`|建立訂單成功：快照金額、設定 15 分鐘付款期限、狀態為待付款|FR-21|通過|
|BE-10-02|`test_br07_price_change_does_not_affect_existing_booking`|空間調價後，既有訂單金額不變|BR-07|通過|
|BE-10-03|`test_br07_quote_matches_create`|試算金額與正式建立訂單的金額一致|BR-07|通過|
|BE-10-04|`test_br03_overlap_rejected_but_adjacent_allowed`|重疊時段被拒絕；相鄰時段（如 10–12 與 12–13）允許|BR-03|通過|
|BE-10-05|`test_br03_cancelled_booking_releases_slot`|訂單取消後，該時段可再被預約|BR-03|通過|
|BE-10-06|`test_br04_capacity_and_unavailable_space`|人數超過容量、空間非可預約狀態時被拒絕|BR-04|通過|
|BE-10-07|`test_br04_disabled_branch_is_unavailable`|場館停用時，其空間不可預約|BR-04|通過|
|BE-10-08|`test_br01_outside_hours_and_br02_range_via_create`|建立訂單時，營業時間外、跨日、超出預約範圍的時段被拒絕|BR-01、BR-02|通過|
|BE-10-09|`test_br05_unverified_and_restricted_users_cannot_book`|Email 未驗證、凍結、黑名單的會員不能預約|BR-05|通過|
|BE-10-10|`test_br06_at_most_three_pending_bookings`|待付款訂單最多 3 筆，第 4 筆被拒絕（邊界值）|BR-06|通過|
|BE-10-11|`test_br06_paid_booking_does_not_count_toward_limit`|已付款（已確認）的訂單不計入待付款上限|BR-06|通過|
|BE-10-12|`test_br08_overdue_pending_is_expired_and_slot_released`|逾時未付款的訂單轉為逾時並釋出時段|BR-08|通過|
|BE-10-13|`test_br08_overdue_pending_does_not_count_toward_limit`|已逾時的待付款訂單不計入待付款上限|BR-08|通過|
|BE-10-14|`test_fr14_availability_marks_booked_and_past_slots`|可預約時段計算：已被預約與已過去的時段標示為不可選|FR-14|通過|
|BE-10-15|`test_br03_deadlock_at_exclusion_check_is_slot_taken`<br>`[40P01-SLOT_TAKEN]`|白箱：排除約束檢查時的死結（40P01）視為時段被搶，回 SLOT_TAKEN（409）；其他資料庫錯誤不被吞掉|BR-03|通過|
|BE-10-16|`test_br03_deadlock_at_exclusion_check_is_slot_taken`<br>`[23P01-None]`|白箱：排除約束檢查時的死結（40P01）視為時段被搶，回 SLOT_TAKEN（409）；其他資料庫錯誤不被吞掉|BR-03|通過|

### （十一）tests/unit/test_booking_pay_cancel.py

測試類別／技術：灰箱（邊界值、冪等、狀態轉換）；共 34 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-11-01|`test_br10_pay_success_confirms_issues_code_and_sends_mail`|付款成功：訂單轉已確認、產生 6 位數房間密碼、寄出確認信|BR-10|通過|
|BE-11-02|`test_fr23_confirmation_mail_contains_all_required_fields`|確認信包含訂單編號、空間、場館地址、時段、金額、房間密碼與有效時間、進入方式、支援電話|FR-23|通過|
|BE-11-03|`test_fr23_declined_payment_sends_no_confirmation_mail`|付款失敗時不寄確認信|FR-23|通過|
|BE-11-04|`test_br09_declined_card_keeps_pending_and_allows_retry`|付款被拒，訂單維持待付款，可再次付款|BR-09|通過|
|BE-11-05|`test_br09_same_idempotency_key_charges_once`|重送相同冪等鍵只扣款一次，回傳原結果|BR-09|通過|
|BE-11-06|`test_br09_key_used_for_another_booking_is_rejected`|冪等鍵已用於另一張訂單時被拒絕|BR-09|通過|
|BE-11-07|`test_fr22_pay_after_deadline_expires_booking`|超過付款期限才付款，訂單轉為逾時，不扣款|FR-22|通過|
|BE-11-08|`test_pay_already_confirmed_with_new_key_is_invalid_state`|已確認的訂單以新冪等鍵再付款，回 INVALID_STATE|—|通過|
|BE-11-09|`test_br05_frozen_user_cannot_pay_but_can_cancel`|凍結的會員不能付款，但仍可取消既有訂單|BR-05|通過|
|BE-11-10|`test_br18_disabled_space_blocks_payment_and_lists_affected`|空間停用後，待付款訂單也不能付款，且被列為受影響訂單|BR-18|通過|
|BE-11-11|`test_wrong_owner_gets_not_found`|非訂單擁有者操作，回 NOT_FOUND|—|通過|
|BE-11-12|`test_br11_access_code_visible_only_while_valid`|房間密碼只在開始前 10 分鐘至結束時有效，其餘時間不顯示（邊界值）|BR-11|通過|
|BE-11-13|`test_br11_cancel_revokes_access_code_immediately`|取消訂單後房間密碼立即失效|BR-11|通過|
|BE-11-14|`test_fr52_purge_removes_codes_expired_over_seven_days`|排程清除過期超過 7 天的房間密碼|FR-52|通過|
|BE-11-15|`test_br12_member_refund_ratio`<br>`[47-600]`|會員取消退款比例：≥24 小時 100%、3–24 小時 50%、不足 3 小時 0%（邊界值）|BR-12|通過|
|BE-11-16|`test_br12_member_refund_ratio`<br>`[24-600]`|會員取消退款比例：≥24 小時 100%、3–24 小時 50%、不足 3 小時 0%（邊界值）|BR-12|通過|
|BE-11-17|`test_br12_member_refund_ratio`<br>`[23-300]`|會員取消退款比例：≥24 小時 100%、3–24 小時 50%、不足 3 小時 0%（邊界值）|BR-12|通過|
|BE-11-18|`test_br12_member_refund_ratio`<br>`[3-300]`|會員取消退款比例：≥24 小時 100%、3–24 小時 50%、不足 3 小時 0%（邊界值）|BR-12|通過|
|BE-11-19|`test_br12_member_refund_ratio`<br>`[2-0]`|會員取消退款比例：≥24 小時 100%、3–24 小時 50%、不足 3 小時 0%（邊界值）|BR-12|通過|
|BE-11-20|`test_br12_cancel_pending_has_no_refund`|取消待付款訂單，不退款（尚未付款）|BR-12|通過|
|BE-11-21|`test_fr32_cancel_twice_refunds_once`|重複取消同一訂單，只退款一次|FR-32|通過|
|BE-11-22|`test_cancel_completed_or_ended_booking_is_invalid_state`|取消已完成或已結束的訂單，回 INVALID_STATE|—|通過|
|BE-11-23|`test_br13_admin_cancel_refunds_in_full_and_requires_reason`|管理員取消一律全額退款，且必須填原因|BR-13|通過|
|BE-11-24|`test_admin_methods_reject_non_admin`|管理員專用方法拒絕非管理員呼叫|—|通過|
|BE-11-25|`test_br25_every_change_is_logged`|取消、付款等每次訂單變動都寫入狀態紀錄（時間、操作者、原因）|BR-25|通過|
|BE-11-26|`test_br17_partial_refund_within_paid_amount`|管理員部分退款在實收金額內成功|BR-17|通過|
|BE-11-27|`test_br17_refund_cannot_exceed_net_paid`|退款總額超過實收金額被拒絕（邊界值）|BR-17|通過|
|BE-11-28|`test_br17_cancel_after_partial_refund_uses_net_paid`|部分退款後再取消，退款金額以扣除已退款後的實收金額計算|BR-17|通過|
|BE-11-29|`test_fr50_expire_overdue_is_idempotent`|逾時排程重複執行，結果相同（冪等）|FR-50|通過|
|BE-11-30|`test_br15_fr51_complete_finished`|結束時間到達後，已確認訂單轉為已完成；未到時間與重複執行不受影響|BR-15、FR-51|通過|
|BE-11-31|`test_br26_mail_failure_is_logged_and_retried`|寄信失敗記錄於通知紀錄，可重試並成功|BR-26|通過|
|BE-11-32|`test_br26_retry_stops_after_three_attempts`|重試最多 3 次，之後不再重試|BR-26|通過|
|BE-11-33|`test_br26_cancel_sends_notification_with_refund`|取消訂單寄出通知，內容含退款金額|BR-26|通過|
|BE-11-34|`test_br12_cancel_uses_injected_member_refund_policy`|取消流程只依賴注入的退款策略，換策略不需改流程（Strategy）|BR-12|通過|

### （十二）tests/unit/test_booking_reschedule_review.py

測試類別／技術：灰箱（決策表）；共 19 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-12-01|`test_br14_longer_slot_charges_difference_and_syncs_access_code`|改成較長時段：補收價差，房間密碼有效期同步更新|BR-14|通過|
|BE-12-02|`test_br14_shorter_slot_refunds_difference`|改成較短時段：退還價差|BR-14|通過|
|BE-12-03|`test_br14_same_hours_needs_no_payment`|改期時數相同：不需付款或退款|BR-14|通過|
|BE-12-04|`test_br14_uses_original_price_snapshot`|價差以原訂單的金額快照計算，不受調價影響|BR-14|通過|
|BE-12-05|`test_br14_declined_card_keeps_original_booking`|補差額的卡片被拒，原訂單不變|BR-14|通過|
|BE-12-06|`test_br14_missing_payment_method_for_upcharge`|需補差額但沒有付款方式，被拒絕|BR-14|通過|
|BE-12-07|`test_br14_slot_taken_rolls_back`|新時段已被預約，改期整筆回滾，原訂單不變|BR-14|通過|
|BE-12-08|`test_br14_overlapping_own_old_slot_is_allowed`|新時段與自己原時段重疊是允許的|BR-14|通過|
|BE-12-09|`test_br14_within_24_hours_of_original_start_is_rejected`|原訂單開始前不足 24 小時不能改期（邊界值）|BR-14|通過|
|BE-12-10|`test_br14_only_once`|每筆訂單最多改期 1 次|BR-14|通過|
|BE-12-11|`test_br14_resending_same_request_is_idempotent`|重送相同的改期請求不會重複處理（冪等）|BR-14|通過|
|BE-12-12|`test_br14_only_confirmed_bookings_and_new_slot_rules`|只有已確認訂單可改期，且新時段須符合營業時間與範圍規則|BR-14|通過|
|BE-12-13|`test_br19_admin_reschedule_same_hours_only_without_count`|管理員代為改期：只能同時數，須填原因，且不計入會員改期次數|BR-19|通過|
|BE-12-14|`test_br19_admin_cannot_use_member_method`|管理員不能使用會員的改期方法|BR-19|通過|
|BE-12-15|`test_br16_review_after_completion`|訂單完成後可發表評論，評分與內容儲存正確|BR-16|通過|
|BE-12-16|`test_br16_rejections`|評論被拒絕的情況：訂單未完成（REVIEW_NOT_ALLOWED）、非本人（NOT_FOUND）、已評論過（REVIEW_NOT_ALLOWED）|BR-16|通過|
|BE-12-17|`test_br16_thirty_day_window`|評論限訂單結束後 30 天內，第 30 天可評、第 31 天不可（邊界值）|BR-16|通過|
|BE-12-18|`test_fr47_hidden_review_is_not_public_and_not_counted`|管理員隱藏的評論不公開顯示，也不計入平均評分|FR-47|通過|
|BE-12-19|`test_status_log_count_matches_actions`|訂單狀態紀錄的筆數與實際操作次數相符|—|通過|

### （十三）tests/unit/test_accounts.py

測試類別／技術：灰箱（等價分割、邊界值）；共 27 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-13-01|`test_fr01_register_creates_unverified_user_and_sends_mail`|註冊建立未驗證帳號並寄出驗證信|FR-01|通過|
|BE-13-02|`test_fr01_duplicate_email_is_case_insensitive_and_silent`|Email 大小寫視為相同；重複註冊不報錯也不洩漏|FR-01|通過|
|BE-13-03|`test_fr01_google_only_account_gets_set_password_mail`|只有 Google 登入的帳號以該 Email 註冊時，寄出設定密碼信|FR-01|通過|
|BE-13-04|`test_br22_weak_password_rejected`|密碼不符規則（少於 8 碼、缺英文或數字）被拒絕|BR-22|通過|
|BE-13-05|`test_br23_verification_token_is_single_use`|驗證連結只能使用一次|BR-23|通過|
|BE-13-06|`test_br23_verification_token_expires_after_24_hours`|驗證連結超過 24 小時失效（邊界值）|BR-23|通過|
|BE-13-07|`test_fr02_resend_verification_replaces_old_token`|重寄驗證信後舊連結失效|FR-02|通過|
|BE-13-08|`test_fr03_login_updates_last_login_and_unknown_email_looks_same`|登入成功更新最後登入時間；不存在的 Email 與密碼錯誤的回應相同|FR-03|通過|
|BE-13-09|`test_fr03_frozen_and_blacklisted_can_still_login`|凍結與黑名單帳號仍可登入（但不能預約、付款）|FR-03|通過|
|BE-13-10|`test_br22_five_failures_lock_for_fifteen_minutes`|連續登入失敗 5 次鎖定 15 分鐘，時間到後可再登入（邊界值）|BR-22|通過|
|BE-13-11|`test_br22_success_resets_failure_count`|登入成功後失敗次數歸零|BR-22|通過|
|BE-13-12|`test_fr08_change_password_requires_old_password`|變更密碼須輸入正確的舊密碼|FR-08|通過|
|BE-13-13|`test_fr05_reset_password_flow_unlocks_and_invalidates_token`|忘記密碼流程：重設成功後解除鎖定，連結不能再用|FR-05|通過|
|BE-13-14|`test_fr05_reset_for_unknown_email_is_silent`|以不存在的 Email 申請重設密碼，回應與存在時相同|FR-05|通過|
|BE-13-15|`test_br23_reset_token_expires_after_30_minutes`|重設密碼連結 30 分鐘後失效（邊界值）|BR-23|通過|
|BE-13-16|`test_fr06_google_only_user_sets_password_and_can_login`|Google 專屬帳號設定密碼後可用密碼登入|FR-06|通過|
|BE-13-17|`test_br23_wrong_purpose_token_is_rejected`|用途不符的權杖（例如拿驗證信權杖重設密碼）被拒絕|BR-23|通過|
|BE-13-18|`test_fr53_purge_tokens_removes_old_ones_only`|排程清除過期權杖，只刪除過期者|FR-53|通過|
|BE-13-19|`test_fr07_update_profile_cannot_change_email`|修改個人資料不能更改 Email|FR-07|通過|
|BE-13-20|`test_fr04_case1_bound_google_logs_in`|Google 登入情況一：已綁定的 Google 帳號直接登入|FR-04|通過|
|BE-13-21|`test_fr04_case2_new_email_creates_verified_account`|Google 登入情況二：新 Email 建立已驗證的帳號|FR-04|通過|
|BE-13-22|`test_br24_fr04_case3_existing_email_requires_password_to_link`|Google 登入情況三：Email 已存在時須輸入密碼才能綁定，不自動合併|BR-24、FR-04|通過|
|BE-13-23|`test_fr04_case3_account_already_linked_to_other_google`|該帳號已綁定其他 Google 身分時，拒絕再綁定|FR-04|通過|
|BE-13-24|`test_fr04_link_password_failures_count_toward_lock`|綁定時輸入錯誤密碼計入登入失敗次數，達 5 次鎖定|FR-04|通過|
|BE-13-25|`test_br20_restricting_requires_reason_and_unrestricting_clears_it`|凍結或黑名單須填原因；解除時清除原因|BR-20|通過|
|BE-13-26|`test_br20_non_admin_and_admin_targets_are_rejected`|不是管理員不能操作，且不能對管理員帳號變更狀態|BR-20|通過|
|BE-13-27|`test_br21_freeze_inactive_users_after_180_days`|180 天未登入自動凍結（含從未登入者；管理員不受影響；重複執行結果相同）|BR-21|通過|

### （十四）tests/unit/test_catalog_admin.py

測試類別／技術：灰箱（等價分割、使用案例）；共 12 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-14-01|`test_fr10_filters_people_price_type_and_hide_unavailable`|搜尋依人數、價格、類型篩選，並隱藏不可預約的空間|FR-10|通過|
|BE-14-02|`test_fr10_equipment_must_have_all`|設備篩選須同時具備所有勾選設備|FR-10|通過|
|BE-14-03|`test_fr10_date_time_filter_excludes_booked_spaces`|依日期時間篩選時，排除該時段已被預約的空間|FR-10|通過|
|BE-14-04|`test_fr11_nearby_sorted_by_distance_within_5km`|附近搜尋：5 公里內依距離由近到遠排序（邊界值）|FR-11|通過|
|BE-14-05|`test_fr12_sorting_and_pagination`|搜尋結果的排序與分頁|FR-12|通過|
|BE-14-06|`test_fr13_space_detail_has_cancel_policy_and_maps_link`|空間詳細頁含取消政策說明與地圖連結|FR-13|通過|
|BE-14-07|`test_fr15_favorites_idempotent_and_list_shows_disabled`|重複收藏結果相同；收藏列表仍顯示已停用的空間|FR-15|通過|
|BE-14-08|`test_fr40_branch_crud_and_disable_lists_affected_bookings`|場館新增、修改、停用；停用時列出受影響訂單|FR-40|通過|
|BE-14-09|`test_fr41_space_save_validates_and_price_change_keeps_snapshot`|空間儲存時驗證欄位；調價不影響既有訂單金額|FR-41|通過|
|BE-14-10|`test_fr42_photo_upload_validation_order_and_delete`|照片上傳驗證格式與大小、排序與刪除|FR-42|通過|
|BE-14-11|`test_fr43_equipment_management`|設備的新增與管理|FR-43|通過|
|BE-14-12|`test_fr44_admin_booking_search_and_detail`|管理員依條件搜尋訂單並查看詳細|FR-44|通過|

### （十五）tests/api/test_api.py

測試類別／技術：黑箱（使用案例、錯誤格式、權限）；共 24 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-15-01|`test_unauthenticated_requests_get_401_with_unified_error_format`|未登入呼叫需登入的 API，回 401 與統一錯誤格式 {error:{code,message,details}}|—|通過|
|BE-15-02|`test_non_admin_gets_403_on_admin_routes`|一般會員呼叫後台 API，回 403|—|通過|
|BE-15-03|`test_other_users_booking_is_404_not_403`|查看他人的訂單回 404（不洩漏資源是否存在），不是 403|—|通過|
|BE-15-04|`test_validation_errors_list_fields`|請求內容驗證失敗時，錯誤 details 列出有問題的欄位|—|通過|
|BE-15-05|`test_csrf_token_required_when_enabled`|啟用 CSRF 時，寫入請求沒帶 token 被拒絕，帶正確 token 成功|—|通過|
|BE-15-06|`test_nfr02_login_is_rate_limited`|同一 IP 登入次數超過限制後回 429（NFR-02 登入限流）|NFR-02|通過|
|BE-15-07|`test_register_verify_login_flow`|註冊 → 收驗證信 → 驗證 → 登入的完整流程|—|通過|
|BE-15-08|`test_register_existing_email_looks_identical`|以已註冊的 Email 再註冊，回應與新註冊相同（不洩漏帳號是否存在）|—|通過|
|BE-15-09|`test_login_wrong_password_and_logout`|密碼錯誤登入失敗；登入成功後可登出，登出後不能再存取|—|通過|
|BE-15-10|`test_fr04_google_mock_three_cases`|Google 登入的三種情況（已綁定、新 Email、既有 Email 須密碼綁定），使用 mock 供應者|FR-04|通過|
|BE-15-11|`test_fr04_google_link_without_pending_identity_fails`|沒有待綁定的 Google 身分就要求綁定，失敗|FR-04|通過|
|BE-15-12|`test_fr07_08_profile_and_password`|查看與修改個人資料、變更密碼（須舊密碼）|FR-07|通過|
|BE-15-13|`test_public_catalog_endpoints`|公開目錄 API（搜尋、詳細、時段）不需登入即可呼叫並回傳資料|—|通過|
|BE-15-14|`test_full_booking_flow_via_api`|預約完整流程：試算 → 建立 → 付款 → 列表分頁籤 → 詳細（含房間密碼）→ 取消|—|通過|
|BE-15-15|`test_fr22_declined_card_is_200_failed_and_missing_key_is_400`|拒付卡回 200 且付款結果為失敗；缺少冪等鍵回 400|FR-22|通過|
|BE-15-16|`test_fr21_slot_taken_is_409_and_limit_is_409`|時段已被預約回 409；待付款超過 3 筆回 409|FR-21|通過|
|BE-15-17|`test_fr33_reschedule_and_review_via_api`|透過 API 改期，以及訂單完成後發表評論|FR-33|通過|
|BE-15-18|`test_fr15_favorites_api`|收藏、取消收藏與收藏列表 API|FR-15|通過|
|BE-15-19|`test_admin_booking_handling_via_api`|管理員取消（全額退款）、代為改期、部分退款與會員狀態變更 API|—|通過|
|BE-15-20|`test_admin_space_status_returns_affected_and_photo_upload`|管理員停用空間時回傳受影響訂單；上傳空間照片|—|通過|
|BE-15-21|`test_admin_notifications_list_and_retry`|通知紀錄依狀態查詢，失敗的通知可重試|—|通過|
|BE-15-22|`test_nfr02_rate_limit_is_per_client_ip_behind_proxy`|經反向代理時依真實來源 IP 限流：同一 IP 第 11 次登入回 429，其他 IP 不受影響，偽造前段位址不能繞過|NFR-02|通過|
|BE-15-23|`test_nfr02_rate_limit_is_shared_between_workers`|兩個應用實例（相當於兩個 worker）經 Redis 共用限流計數，合計第 11 次登入回 429|NFR-02|通過|
|BE-15-24|`test_br07_client_supplied_amount_is_never_used`|前端自行傳入金額欄位時，訂單金額仍由後端計算（NT$ 600）|BR-07|通過|

### （十六）tests/concurrency/test_concurrency.py

測試類別／技術：灰箱（併發與鎖定，實際 PostgreSQL）；共 12 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-16-01|`test_nfr03_twenty_concurrent_bookings_for_same_slot_only_one_succeeds`|20 個請求同時搶同一時段，只有 1 筆成功，其餘 409|NFR-03|通過|
|BE-16-02|`test_overlapping_but_different_slots_still_allow_only_non_overlapping`|多個互相重疊但不完全相同的時段同時搶，成功的訂單彼此不重疊|—|通過|
|BE-16-03|`test_br06_same_user_concurrent_requests_cannot_exceed_pending_limit`|同一會員同時送出多筆預約，待付款訂單不會超過 3 筆|BR-06|通過|
|BE-16-04|`test_br09_concurrent_payments_with_same_key_charge_once`|同一冪等鍵同時多次付款，只扣款一次|BR-09|通過|
|BE-16-05|`test_br09_concurrent_payments_with_different_keys_confirm_once`|不同冪等鍵同時付款同一訂單，只確認一次、只有一筆成功付款|BR-09|通過|
|BE-16-06|`test_pay_racing_with_expiry_job_leaves_a_single_consistent_outcome`|付款與逾時排程同時處理同一訂單，最終只有單一一致的結果（已確認或已逾時）|—|通過|
|BE-16-07|`test_concurrent_cancel_refunds_once`|同時取消同一訂單，只退款一次|—|通過|
|BE-16-08|`test_nfr03_member_cancel_and_rebook_same_slot_do_not_deadlock`|回歸測試：同一會員同時取消與重新預約同一時段，不再發生死結|NFR-03|通過|
|BE-16-09|`test_nfr03_repeated_same_slot_races_never_raise_unhandled_deadlock`|冒煙檢查：多輪搶同一時段，不出現未處理的死結（無法穩定重現原缺陷）|NFR-03|通過|
|BE-16-10|`test_nfr03_hot_slot_bookings_do_not_deadlock`|12 人連續 40 輪同時搶同一時段：每輪只有 1 筆成功、其餘 409，且資料庫不回報任何死結|NFR-03|通過|
|BE-16-11|`test_br14_concurrent_reschedules_into_same_slot_do_not_deadlock`|8 位會員同時改期到同一時段：只有 1 人成功、其餘 409，且無死結|BR-14|通過|
|BE-16-12|`test_user_row_lock_does_not_block_foreign_key_checks`|鎖住會員列後，其他交易仍可取得外鍵檢查所需的鎖（KEY SHARE），避免與管理員寫入通知互等|—|通過|

### （十七）tests/unit/test_rule_gaps.py

測試類別／技術：灰箱（決策表、邊界值、失敗情境；BR 失敗情境與 FR 驗收條件補強）；共 15 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-17-01|`test_br05_restricted_or_unverified_cannot_pay_or_reschedule` / [changes0-ACCOUNT_RESTRICTED]|帳號被凍結（FROZEN）時，付款、改期試算與改期皆被拒（ACCOUNT_RESTRICTED），原訂單時段不變|BR-05|通過|
|BE-17-02|`test_br05_restricted_or_unverified_cannot_pay_or_reschedule` / [changes1-ACCOUNT_RESTRICTED]|帳號在黑名單（BLACKLISTED）時，付款、改期試算與改期皆被拒（ACCOUNT_RESTRICTED）|BR-05|通過|
|BE-17-03|`test_br05_restricted_or_unverified_cannot_pay_or_reschedule` / [changes2-EMAIL_NOT_VERIFIED]|email 未驗證時，付款、改期試算與改期皆被拒（EMAIL_NOT_VERIFIED）|BR-05|通過|
|BE-17-04|`test_br14_refund_difference_above_net_paid_is_rejected`|改期應退差額（NT$ 300）超過剩餘實收（NT$ 100）時拒絕（REFUND_EXCEEDS_PAID），訂單與實收金額不變|BR-14|通過|
|BE-17-05|`test_br17_non_positive_refund_is_rejected` / [0]|部分退款金額為 0 被拒（VALIDATION_ERROR），實收金額不變|BR-17|通過|
|BE-17-06|`test_br17_non_positive_refund_is_rejected` / [-1]|部分退款金額為負數被拒（VALIDATION_ERROR），實收金額不變|BR-17|通過|
|BE-17-07|`test_br18_disabled_branch_or_maintenance_space_blocks_payment` / [branch]|場館停用後，待付款訂單不能付款（SPACE_UNAVAILABLE）|BR-18|通過|
|BE-17-08|`test_br18_disabled_branch_or_maintenance_space_blocks_payment` / [maintenance]|空間改為維修中後，待付款訂單不能付款（SPACE_UNAVAILABLE）|BR-18|通過|
|BE-17-09|`test_br19_admin_cannot_reschedule_while_space_unavailable`|空間維修中時，管理員代為改期被拒（SPACE_UNAVAILABLE），訂單時段不變|BR-19|通過|
|BE-17-10|`test_fr05_reset_success_invalidates_all_reset_tokens`|連續申請兩次重設密碼後舊連結失效；重設成功後新連結也失效（TOKEN_INVALID）|FR-05|通過|
|BE-17-11|`test_fr10_city_district_filter_and_twelve_per_page`|依縣市與行政區篩選，每頁 12 筆（13 筆時第二頁剩 1 筆）；其他縣市或行政區無結果|FR-10|通過|
|BE-17-12|`test_fr11_fr12_distance_order_within_five_km`|附近搜尋只列出 5 公里內的空間，並依距離由近到遠排序|FR-11、FR-12|通過|
|BE-17-13|`test_fr15_favorites_are_listed_newest_first`|收藏列表依加入時間由新到舊|FR-15|通過|
|BE-17-14|`test_fr46_search_members_by_name_and_status`|管理員依姓名與狀態查詢會員；查無資料時回傳空清單|FR-46|通過|
|BE-17-15|`test_br11_is_valid_follows_state`|房間密碼的有效性隨時間即時判斷：開始前 10 分鐘前無效、開始前 10 分鐘起有效、結束後無效|BR-11|通過|

### （十八）tests/unit/test_jobs_and_mail.py

測試類別／技術：灰箱（排程設定、工作執行與寄信；覆蓋 jobs/ 與 mail/sender.py）；共 5 個案例。

|編號|測試案例|測試內容與預期結果|對應需求|結果|
|---|---|---|---|---|
|BE-18-01|`test_fr50_to_fr55_schedule_matches_prd`|六個排程工作的執行時間與 PRD 一致，時區為 Asia/Taipei|FR-50～FR-55|通過|
|BE-18-02|`test_fr50_to_fr55_every_job_runs_and_logs`|逾時、完成、清除密碼與權杖、凍結閒置帳號、重試寄信等工作都能執行並寫入執行紀錄；逾時訂單轉 EXPIRED、完成訂單轉 COMPLETED 且清除房間密碼|FR-50～FR-55|通過|
|BE-18-03|`test_fr50_failing_job_is_logged_and_does_not_raise`|排程工作發生例外時記錄錯誤，不讓排程器中斷|FR-50|通過|
|BE-18-04|`test_fr23_smtp_mailer_builds_message_and_authenticates` / [-calls0]|SMTP 寄信（不需登入）：組出收件者、主旨與內容並送出|FR-23|通過|
|BE-18-05|`test_fr23_smtp_mailer_builds_message_and_authenticates` / [smtp-user-calls1]|SMTP 寄信（需登入）：先啟用 TLS 並登入，再送出|FR-23|通過|

## 六、重要整合與併發案例說明

本節挑選 21 個最能代表「整合」與「併發」的測試案例（IC-01～IC-21），逐一說明目的、前置條件、步驟、預期與實際結果，並附上該案例單獨執行的終端輸出。輸出是 2026-12-02 在 Docker 容器內以 `docker compose exec api pytest <測試> -v` 實際執行的結果；21 個案例全數通過。

### （IC-01）20 人同時搶同一時段

**IC-01 20 人同時搶同一時段**

|項目|內容|
|---|---|
|案例編號|IC-01|
|測試函式|`test_nfr03_twenty_concurrent_bookings_for_same_slot_only_one_succeeds`（tests/concurrency/test_concurrency.py）|
|對應需求|NFR-03、BR-03|
|測試類別／技術|灰箱（併發）|
|測試目的|驗證資料庫排除約束 ex_bookings_no_overlap 在高併發下仍保證同一時段只有一筆有效訂單，而不是「先查再新增」的競態。|
|前置條件|實際 PostgreSQL；建立 20 位已驗證會員與 1 個可預約空間。|
|測試步驟|1. 20 個執行緒各用自己的資料庫連線，在柵欄（Barrier）前等待<br>2. 同時呼叫 create() 預約同一空間同一天 10:00–12:00|
|預期結果|恰好 1 個成功、19 個以 SLOT_TAKEN 失敗；資料庫中 Booking 只有 1 筆。|
|實際結果|與預期一致：1 passed in 3.31s|
|測試結果|成功|
|執行輸出|![IC-01](test-evidence/figs/ic_IC-01.png)|

### （IC-02）重疊但不相同的時段同時搶

**IC-02 重疊但不相同的時段同時搶**

|項目|內容|
|---|---|
|案例編號|IC-02|
|測試函式|`test_overlapping_but_different_slots_still_allow_only_non_overlapping`（tests/concurrency/test_concurrency.py）|
|對應需求|NFR-03、BR-03|
|測試類別／技術|灰箱（併發）|
|測試目的|驗證排除約束處理的是「時間區間重疊」，而不只是「完全相同的時段」。|
|前置條件|實際 PostgreSQL；6 位會員；時段為 10–12、11–13、12–14、13–15、14–16、10–11（互相部分重疊）。|
|測試步驟|6 個執行緒同時各預約其中一個時段|
|預期結果|依開始時間排序後，資料庫中任兩筆相鄰訂單都不重疊（前一筆結束時間 ≤ 後一筆開始時間）。|
|實際結果|與預期一致：1 passed in 1.42s|
|測試結果|成功|
|執行輸出|![IC-02](test-evidence/figs/ic_IC-02.png)|

### （IC-03）同一會員同時送出多筆預約

**IC-03 同一會員同時送出多筆預約**

|項目|內容|
|---|---|
|案例編號|IC-03|
|測試函式|`test_br06_same_user_concurrent_requests_cannot_exceed_pending_limit`（tests/concurrency/test_concurrency.py）|
|對應需求|BR-06|
|測試類別／技術|灰箱（併發）|
|測試目的|驗證「每人最多 3 筆待付款」在同一會員同時請求時不會被繞過（建立訂單時先鎖會員列再計數）。|
|前置條件|實際 PostgreSQL；1 位會員；6 個不重疊的 1 小時時段。|
|測試步驟|6 個執行緒同時為同一會員預約不同時段|
|預期結果|3 筆成功、3 筆以 PENDING_LIMIT 失敗。|
|實際結果|與預期一致：1 passed in 0.96s|
|測試結果|成功|
|執行輸出|![IC-03](test-evidence/figs/ic_IC-03.png)|

### （IC-04）同一冪等鍵同時付款

**IC-04 同一冪等鍵同時付款**

|項目|內容|
|---|---|
|案例編號|IC-04|
|測試函式|`test_br09_concurrent_payments_with_same_key_charge_once`（tests/concurrency/test_concurrency.py）|
|對應需求|BR-09、FR-22|
|測試類別／技術|灰箱（併發、冪等）|
|測試目的|驗證重複送出同一付款請求（例如使用者連點）只會扣款一次、只寄一封確認信。|
|前置條件|實際 PostgreSQL；已建立待付款訂單。|
|測試步驟|8 個執行緒同時以相同的冪等鍵 same-key 付款|
|預期結果|8 個請求都回傳 SUCCESS；payments 只有 1 筆；確認信只寄出 1 封。|
|實際結果|與預期一致：1 passed in 0.92s|
|測試結果|成功|
|執行輸出|![IC-04](test-evidence/figs/ic_IC-04.png)|

### （IC-05）不同冪等鍵同時付款

**IC-05 不同冪等鍵同時付款**

|項目|內容|
|---|---|
|案例編號|IC-05|
|測試函式|`test_br09_concurrent_payments_with_different_keys_confirm_once`（tests/concurrency/test_concurrency.py）|
|對應需求|BR-09、BR-10|
|測試類別／技術|灰箱（併發）|
|測試目的|驗證不同請求（不同冪等鍵）同時付款同一訂單時，只有一筆生效，不會重複扣款。|
|前置條件|實際 PostgreSQL；已建立待付款訂單。|
|測試步驟|6 個執行緒同時以 key-0～key-5 付款|
|預期結果|1 個成功；其餘 5 個以 INVALID_STATE 失敗；payments 只有 1 筆。|
|實際結果|與預期一致：1 passed in 0.78s|
|測試結果|成功|
|執行輸出|![IC-05](test-evidence/figs/ic_IC-05.png)|

### （IC-06）付款與逾時排程同時處理

**IC-06 付款與逾時排程同時處理**

|項目|內容|
|---|---|
|案例編號|IC-06|
|測試函式|`test_pay_racing_with_expiry_job_leaves_a_single_consistent_outcome`（tests/concurrency/test_concurrency.py）|
|對應需求|BR-08、FR-22、FR-50|
|測試類別／技術|灰箱（併發）|
|測試目的|驗證排程把逾時訂單轉 EXPIRED 與使用者付款同時發生時，不會出現「已付款卻被標成逾時」。|
|前置條件|實際 PostgreSQL；訂單已超過 15 分鐘付款期限（以固定 Clock 設為建立後 16 分鐘）。|
|測試步驟|2 個執行緒同時：(a) 會員付款；(b) 執行 expire_overdue()|
|預期結果|訂單最終為 EXPIRED；沒有任何付款紀錄；狀態紀錄中 EXPIRE 恰好 1 筆。|
|實際結果|與預期一致：1 passed in 0.98s|
|測試結果|成功|
|執行輸出|![IC-06](test-evidence/figs/ic_IC-06.png)|

### （IC-07）同時取消同一訂單

**IC-07 同時取消同一訂單**

|項目|內容|
|---|---|
|案例編號|IC-07|
|測試函式|`test_concurrent_cancel_refunds_once`（tests/concurrency/test_concurrency.py）|
|對應需求|BR-12、FR-32|
|測試類別／技術|灰箱（併發、冪等）|
|測試目的|驗證重複取消同一已付款訂單只會退款一次。|
|前置條件|實際 PostgreSQL；已付款（已確認）訂單。|
|測試步驟|6 個執行緒同時呼叫 cancel_by_member()|
|預期結果|6 個請求都回傳成功；類型為 REFUND 的付款紀錄只有 1 筆。|
|實際結果|與預期一致：1 passed in 0.91s|
|測試結果|成功|
|執行輸出|![IC-07](test-evidence/figs/ic_IC-07.png)|

### （IC-08）取消與重新預約同一時段（死結回歸）

**IC-08 取消與重新預約同一時段（死結回歸）**

|項目|內容|
|---|---|
|案例編號|IC-08|
|測試函式|`test_nfr03_member_cancel_and_rebook_same_slot_do_not_deadlock`（tests/concurrency/test_concurrency.py）|
|對應需求|NFR-03|
|測試類別／技術|白箱（併發、回歸）|
|測試目的|回歸測試：壓力測試發現同一會員同時取消與重新預約同一時段會死結（取消回 500）。修正為會員操作一律先鎖會員列再鎖訂單。|
|前置條件|實際 PostgreSQL；1 位會員；已有一筆待付款訂單。重複 15 輪。|
|測試步驟|每輪 2 個執行緒同時：(a) 取消原訂單；(b) 重新預約同一時段|
|預期結果|取消一定成功；重新預約成功或得到 SLOT_TAKEN，不可出現未處理的資料庫例外。修正前此測試失敗（DeadlockDetected），修正後通過。|
|實際結果|與預期一致：1 passed in 1.42s|
|測試結果|成功|
|執行輸出|![IC-08](test-evidence/figs/ic_IC-08.png)|

### （IC-09）多輪搶同一時段（死結冒煙檢查）

**IC-09 多輪搶同一時段（死結冒煙檢查）**

|項目|內容|
|---|---|
|案例編號|IC-09|
|測試函式|`test_nfr03_repeated_same_slot_races_never_raise_unhandled_deadlock`（tests/concurrency/test_concurrency.py）|
|對應需求|NFR-03|
|測試類別／技術|白箱（併發、冒煙）|
|測試目的|檢查多人重複搶同一時段時不出現未處理的死結。注意：此測試無法穩定重現原缺陷（拿掉修正連跑 10 次仍通過），真正重現原缺陷的是 IC-10 與壓力測試的失敗紀錄。|
|前置條件|實際 PostgreSQL；24 位會員；連續 10 輪（不同日期）。|
|測試步驟|每輪 24 個執行緒同時預約同一時段，之後取消贏家的訂單|
|預期結果|每輪恰好 1 個成功、23 個以 SLOT_TAKEN 失敗。|
|實際結果|與預期一致：1 passed in 5.80s|
|測試結果|成功|
|執行輸出|![IC-09](test-evidence/figs/ic_IC-09.png)|

### （IC-10）排除約束檢查時的死結視為時段被搶走

**IC-10 排除約束檢查時的死結視為時段被搶走**

|項目|內容|
|---|---|
|案例編號|IC-10|
|測試函式|`test_br03_deadlock_at_exclusion_check_is_slot_taken`（tests/unit/test_booking_create.py）|
|對應需求|BR-03、NFR-03|
|測試類別／技術|白箱（錯誤處理、確定性）|
|測試目的|確定性地驗證 create() 把 PostgreSQL 死結（40P01）轉為 SLOT_TAKEN；其他 SQLSTATE 的資料庫錯誤（以 23P01 為對照）則不被吞掉，原樣拋出。|
|前置條件|實際 PostgreSQL；以 monkeypatch 讓新增訂單的 flush 拋出指定 SQLSTATE 的錯誤（參數化 2 組：40P01、23P01）。|
|測試步驟|1. 40P01：呼叫 create()<br>2. 對照組 23P01：呼叫 create()|
|預期結果|40P01 → 回 SLOT_TAKEN（409）；對照組 → 原樣拋出 OperationalError。無修正時第一組失敗，修正後 2 組通過。|
|實際結果|與預期一致：2 passed in 0.97s|
|測試結果|成功|
|執行輸出|![IC-10](test-evidence/figs/ic_IC-10.png)|

### （IC-11）API：預約完整流程

**IC-11 API：預約完整流程**

|項目|內容|
|---|---|
|案例編號|IC-11|
|測試函式|`test_full_booking_flow_via_api`（tests/api/test_api.py）|
|對應需求|FR-20、FR-21、FR-22、FR-30、FR-31、FR-32|
|測試類別／技術|黑箱（使用案例，HTTP 介面）|
|測試目的|從 HTTP 介面驗證 Blueprint → Service → 資料庫的完整路徑。|
|前置條件|1 位已驗證會員並登入；空間時租 NT$300。|
|測試步驟|1. 試算 10:00–13:00<br>2. 建立並付款<br>3. 查詢詳細與房間密碼狀態<br>4. 查詢各分頁籤（含無效分頁籤）<br>5. 取消試算<br>6. 取消訂單|
|預期結果|試算 3 小時、NT$900、付款期限 15 分鐘；詳細為 CONFIRMED 且房間密碼 NOT_YET_VALID（尚未顯示密碼），時間含 +08:00；寄出 1 封確認信；各分頁籤筆數為 pending 0／upcoming 1／completed 0／closed 0；無效分頁籤回 400；取消試算全額退款 NT$900；取消後狀態 CANCELLED，實收 0。|
|實際結果|與預期一致：1 passed in 0.92s|
|測試結果|成功|
|執行輸出|![IC-11](test-evidence/figs/ic_IC-11.png)|

### （IC-12）API：付款被拒、缺冪等鍵、無效付款方式

**IC-12 API：付款被拒、缺冪等鍵、無效付款方式**

|項目|內容|
|---|---|
|案例編號|IC-12|
|測試函式|`test_fr22_declined_card_is_200_failed_and_missing_key_is_400`（tests/api/test_api.py）|
|對應需求|FR-22、BR-09|
|測試類別／技術|黑箱（等價分割、失敗情境）|
|測試目的|驗證付款的錯誤處理與回應格式。|
|前置條件|1 位已登入會員；已建立待付款訂單。|
|測試步驟|1. 不帶 Idempotency-Key 付款<br>2. 帶 key 並使用拒付測試卡<br>3. 使用不存在的付款方式 CASH|
|預期結果|1 → HTTP 400；2 → HTTP 200，狀態 FAILED、原因 CARD_DECLINED，訂單維持 PENDING_PAYMENT；3 → HTTP 400。|
|實際結果|與預期一致：1 passed in 0.86s|
|測試結果|成功|
|執行輸出|![IC-12](test-evidence/figs/ic_IC-12.png)|

### （IC-13）API：時段被預約、超過容量、缺少時區

**IC-13 API：時段被預約、超過容量、缺少時區**

|項目|內容|
|---|---|
|案例編號|IC-13|
|測試函式|`test_fr21_slot_taken_is_409_and_limit_is_409`（tests/api/test_api.py）|
|對應需求|FR-21、BR-03、BR-04|
|測試類別／技術|黑箱（等價分割、失敗情境）|
|測試目的|驗證建立訂單的錯誤碼與 HTTP 狀態碼對應。|
|前置條件|2 位會員 a、b；同一空間。|
|測試步驟|1. a 預約某時段<br>2. b 預約同一時段<br>3. b 以超過容量的人數預約另一時段<br>4. b 送出缺少時區的開始時間|
|預期結果|1 → 201；2 → 409 SLOT_TAKEN；3 → 422 OVER_CAPACITY；4 → 400。|
|實際結果|與預期一致：1 passed in 1.11s|
|測試結果|成功|
|執行輸出|![IC-13](test-evidence/figs/ic_IC-13.png)|

### （IC-14）API：他人的訂單回 404

**IC-14 API：他人的訂單回 404**

|項目|內容|
|---|---|
|案例編號|IC-14|
|測試函式|`test_other_users_booking_is_404_not_403`（tests/api/test_api.py）|
|對應需求|規則 4（資料所有權）|
|測試類別／技術|黑箱（權限）|
|測試目的|驗證資料所有權在後端檢查，且不洩漏資源是否存在（回 404 而不是 403）。|
|前置條件|會員 owner 已有已付款訂單；另一會員 other 登入。|
|測試步驟|other 對 owner 的訂單呼叫：查詢詳細、取消試算、取消、評論|
|預期結果|4 個請求都回 404，錯誤碼 NOT_FOUND。|
|實際結果|與預期一致：1 passed in 1.24s|
|測試結果|成功|
|執行輸出|![IC-14](test-evidence/figs/ic_IC-14.png)|

### （IC-15）API：CSRF 保護

**IC-15 API：CSRF 保護**

|項目|內容|
|---|---|
|案例編號|IC-15|
|測試函式|`test_csrf_token_required_when_enabled`（tests/api/test_api.py）|
|對應需求|NFR-02（安全）|
|測試類別／技術|黑箱（安全、失敗情境）|
|測試目的|驗證啟用 CSRF 時，沒有 token 的寫入請求被拒絕。|
|前置條件|啟用 WTF_CSRF_ENABLED；1 位會員。|
|測試步驟|1. 不帶 token 登入<br>2. 先取得 /auth/csrf 的 token，再以 X-CSRFToken 標頭登入|
|預期結果|1 → 403 FORBIDDEN；2 → 200。|
|實際結果|與預期一致：1 passed in 0.81s|
|測試結果|成功|
|執行輸出|![IC-15](test-evidence/figs/ic_IC-15.png)|

### （IC-16）API：登入限流

**IC-16 API：登入限流**

|項目|內容|
|---|---|
|案例編號|IC-16|
|測試函式|`test_nfr02_login_is_rate_limited`（tests/api/test_api.py）|
|對應需求|NFR-02|
|測試類別／技術|黑箱（邊界值）|
|測試目的|驗證每個 IP 每分鐘登入 10 次的限制。測試環境預設關閉限流，因此另建一個啟用限流的應用程式實例。|
|前置條件|啟用限流（記憶體儲存）；使用不同 Email 避免觸發帳號鎖定（BR-22）。|
|測試步驟|連續送出 11 次登入（皆為錯誤密碼）|
|預期結果|前 10 次回 401，第 11 次回 429，錯誤碼 RATE_LIMITED。|
|實際結果|與預期一致：1 passed in 1.76s|
|測試結果|成功|
|執行輸出|![IC-16](test-evidence/figs/ic_IC-16.png)|

### （IC-17）API：管理員訂單處理與部分退款

**IC-17 API：管理員訂單處理與部分退款**

|項目|內容|
|---|---|
|案例編號|IC-17|
|測試函式|`test_admin_booking_handling_via_api`（tests/api/test_api.py）|
|對應需求|FR-44、FR-45、BR-13、BR-17|
|測試類別／技術|黑箱（使用案例、冪等、失敗情境）|
|測試目的|驗證管理員後台對訂單的查詢、紀錄與部分退款（含冪等與上限）。|
|前置條件|會員已有已付款訂單（10:00–12:00）；以管理員登入。|
|測試步驟|1. 依 Email 與狀態搜尋<br>2. 查詳細與狀態紀錄<br>3. 不帶冪等鍵退款 NT$100<br>4. 帶鍵 r1 退款兩次<br>5. 退款 NT$9999|
|預期結果|搜尋 1 筆；紀錄依序為 CREATE、PAY；3 → 400；4 → 兩次皆 201 且回傳同一筆付款編號（冪等）；5 → 422 REFUND_EXCEEDS_PAID。|
|實際結果|與預期一致：1 passed in 1.34s|
|測試結果|成功|
|執行輸出|![IC-17](test-evidence/figs/ic_IC-17.png)|

### （IC-18）改期遇到時段被佔用整筆回滾

**IC-18 改期遇到時段被佔用整筆回滾**

|項目|內容|
|---|---|
|案例編號|IC-18|
|測試函式|`test_br14_slot_taken_rolls_back`（tests/unit/test_booking_reschedule_review.py）|
|對應需求|BR-14、BR-03|
|測試類別／技術|灰箱（失敗情境、交易）|
|測試目的|驗證改期是單一交易：新時段已被預約時，原訂單完全不變。|
|前置條件|會員 a 有 2 號 10–12 的訂單；會員 b 已預約 3 號 10–12。|
|測試步驟|a 把訂單改期到 3 號 11–13（與 b 的訂單重疊）|
|預期結果|回 SLOT_TAKEN；a 的訂單開始時間仍為 2 號 10:00，改期次數仍為 0。|
|實際結果|與預期一致：1 passed in 0.92s|
|測試結果|成功|
|執行輸出|![IC-18](test-evidence/figs/ic_IC-18.png)|

### （IC-19）重送相同冪等鍵只扣款一次

**IC-19 重送相同冪等鍵只扣款一次**

|項目|內容|
|---|---|
|案例編號|IC-19|
|測試函式|`test_br09_same_idempotency_key_charges_once`（tests/unit/test_booking_pay_cancel.py）|
|對應需求|BR-09|
|測試類別／技術|灰箱（冪等）|
|測試目的|驗證付款的冪等設計（非併發的重送情境，與 IC-04 的併發情境互補）。|
|前置條件|已建立待付款訂單。|
|測試步驟|依序以相同冪等鍵 same 付款兩次|
|預期結果|兩次都回 SUCCESS；付款紀錄只有 1 筆；確認信只寄 1 封。|
|實際結果|與預期一致：1 passed in 0.75s|
|測試結果|成功|
|執行輸出|![IC-19](test-evidence/figs/ic_IC-19.png)|

### （IC-20）熱門時段連續搶訂不產生死結

|項目|內容|
|---|---|
|案例編號|IC-20|
|測試函式|test_nfr03_hot_slot_bookings_do_not_deadlock（tests/concurrency/test_concurrency.py）|
|對應需求|NFR-03|
|測試類別／技術|灰箱（併發與鎖定）|
|測試目的|驗證同一空間的時段寫入依序進行；多人反覆搶同一時段時，排除約束檢查不會讓交易互相等待而死結（缺陷 #5）。|
|前置條件|12 位會員、1 個空間，實際 PostgreSQL；以 SQLAlchemy 事件記錄資料庫回報的死結（SQLSTATE 40P01）。|
|測試步驟|重複 40 輪：12 位會員同時建立同一空間同一時段的訂單，每輪取消成功的訂單。|
|預期結果|每輪只有 1 筆成功、其餘 11 筆回 SLOT_TAKEN；整個過程資料庫回報的死結為 0。|
|實際結果|與預期一致。修正前同一測試出現 57 次死結而失敗；修正後通過。|
|測試結果|成功|
|執行輸出|與 IC-21 一起執行：3 passed in 11.22s（docker compose exec api pytest <測試> -v，2026-12-06）|

### （IC-21）登入限流依來源 IP 計數並跨 worker 共用

|項目|內容|
|---|---|
|案例編號|IC-21|
|測試函式|test_nfr02_rate_limit_is_per_client_ip_behind_proxy、test_nfr02_rate_limit_is_shared_between_workers（tests/api/test_api.py）|
|對應需求|NFR-02|
|測試類別／技術|黑箱（HTTP 介面、使用案例）|
|測試目的|驗證經 nginx 反向代理後，限流依真實來源 IP 計算，且多個 worker 共用同一份計數（缺陷 #6）。|
|前置條件|啟用限流的應用實例（每 IP 每分鐘 10 次）；後者使用 Redis 儲存並建立兩個應用實例。|
|測試步驟|以 X-Forwarded-For 指定來源 IP 連續送出錯誤密碼登入；改用另一個 IP；偽造前段位址；後者在兩個實例間交替送出。|
|預期結果|同一 IP 前 10 次回 401、第 11 次回 429；另一個 IP 不受影響；偽造前段位址無法繞過；兩個實例合計第 11 次回 429。|
|實際結果|與預期一致。|
|測試結果|成功|
|執行輸出|3 passed in 11.22s（與 IC-20 一起執行，2026-12-06）|

# 肆、系統測試（端對端）

| 編號 | 情境 | 涵蓋需求 | 桌面 | 手機 |
|---|---|---|---|---|
| E2E-01 | 會員登入 → 搜尋 → 選空間與時段 → 建立預約 → 付款被拒（測試卡號）→ 重付成功 → 取得房間密碼 → 取消並顯示退款資訊 | FR-03、10、13、14、20、21、22、32；BR-09、10、12 | 通過 | 通過 |
| E2E-02 | 管理員查詢會員 → 凍結（未填原因不可送出）→ 解除 | FR-44、46；BR-20 | 通過 | 通過 |
| E2E-03 | 一般會員直接進入 `/admin/users` 被導離 | 規則 4（權限） | 通過 | 通過 |
| E2E-04 | 未登入者可瀏覽空間詳細頁但沒有收藏按鈕 | FR-13、15 | 通過 | 通過 |
| E2E-05 | 依縣市篩選，結果皆屬該縣市 | FR-10 | 通過 | 通過 |
| E2E-06 | 會員收藏與取消收藏 | FR-15 | 通過 | 通過 |
| E2E-07 | 新的 Google 身分直接建立帳號並登入，個人資料顯示設定密碼 | FR-04；BR-24 | 通過 | 通過 |
| E2E-08 | email 已存在時不自動合併，密碼錯誤不能綁定 | FR-04；BR-24 | 通過 | 通過 |
| E2E-09 | 後台建立場館與空間，上傳照片並設定設備 | FR-40～43 | 通過 | 通過 |
| E2E-10 | 新會員註冊、點驗證信、預約並付款 | FR-01、02、20～23 | 通過 | 通過 |
| E2E-11 | 改期到另一天 | FR-33；BR-14 | 通過 | 通過 |
| E2E-12 | 訂單完成後撰寫評論並顯示在空間頁 | FR-34；BR-16 | 通過 | 通過 |
| E2E-13 | 空間改為維修中：列出受影響訂單，管理員取消並全額退款 | FR-41、45；BR-13、18 | 通過 | 通過 |

檔案：`e2e/tests/booking-flow.spec.ts`、`admin-flow.spec.ts`、`member-flow.spec.ts`、`lifecycle-flow.spec.ts`、`google-flow.spec.ts`（共用工具 `helpers.ts`）。

![Playwright 執行結果（26 項通過）](test-evidence/figs-2026-12-06/playwright.png)

# 伍、壓力測試

## 一、測試方法

- 使用者模型：Searcher（搜尋、詳細頁、可預約時段，權重 5）、Booker（建立訂單 → 付款 → 取消，權重 3）與 SlotRacer（所有人搶同一空間同一時段後取消，權重 2）；每位虛擬使用者使用自己的測試帳號（1,500 個，由 tests/load/prepare.py 建立）。
- 階梯加壓：50、100、200、300、500、800、1000 人，生成速率 25 人／秒，每階段 90 秒，每級重複 3 次（共 21 輪）。
- 瞬間尖峰：200 與 800 人在同一時間全部啟動，各執行 60 秒、重複 3 次；之後降為 50 人觀察 60 秒（恢復）。耐久：100 人持續 30 分鐘。
- 監測：每 20 秒記錄重疊的有效訂單數、資料庫連線數與容器記憶體；結束時再檢查一次重疊訂單，並保存 API log 與資料庫 log。
- 環境：單機，api 為 gunicorn 3 個 sync worker，PostgreSQL 16 同機，使用獨立資料庫 judian_load；Locust 與被測系統同機（互相搶資源，數字僅供相對比較）。
- 登入限流：每 IP 每分鐘 10 次（NFR-02）。所有虛擬使用者來自同一 IP，因此壓測專用入口（tests/load/wsgi_load.py，8001 埠）關閉限流；限流本身由 IC-16、IC-21 驗證。
- 失敗判定：建立訂單只有 201 與「時段已被預約」（409 SLOT_TAKEN）算正確；付款須成功、取消須回 200；其餘狀態碼皆為失敗。執行方式：python backend/tests/load/run_load.py <輸出資料夾>（約 75 分鐘）。

## 二、各階段結果（階梯為每級 3 次合計，P95、P99 取平均）

| 人數 | 總請求 | 失敗 | 失敗率 | RPS | 平均 (ms) | P95 (ms) | P99 (ms) | 最大 (ms) |
|---|---|---|---|---|---|---|---|---|
| 50 | 14,985 | 0 | 0.00% | 55.8 | 51 | 102 | 713 | 1543 |
| 100 | 26,617 | 0 | 0.00% | 99.1 | 126 | 343 | 1133 | 1549 |
| 200 | 29,305 | 0 | 0.00% | 108.9 | 835 | 1333 | 2600 | 3546 |
| 300 | 29,719 | 0 | 0.00% | 110.5 | 1607 | 2867 | 4200 | 5104 |
| 500 | 28,773 | 0 | 0.00% | 106.9 | 3223 | 5900 | 7200 | 8056 |
| 800 | 27,245 | 0 | 0.00% | 101.1 | 5513 | 9800 | 10919 | 11364 |
| 1000 | 25,966 | 0 | 0.00% | 96.4 | 6983 | 12000 | 13000 | 13795 |
| 尖峰 200 | 20,075 | 0 | 0.00% | 112.2 | 853 | 1700 | 6200 | 8181 |
| 尖峰 800 | 15,999 | 0 | 0.00% | 89.2 | 7980 | 21000 | 27000 | 28058 |
| 恢復 50 | 3,231 | 0 | 0.00% | 54.2 | 53 | 180 | 800 | 1201 |
| 耐久 100 | 178,577 | 0 | 0.00% | 99.2 | 72 | 160 | 280 | 1665 |

以下為各負載的吞吐量與 P95 回應時間，以及耐久測試期間的容器記憶體。

![各負載的吞吐量（長條）與 P95 回應時間（折線）](test-evidence/figs-2026-12-06/load_chart.png)

![耐久測試（100 人、30 分鐘）的容器記憶體](test-evidence/figs-2026-12-06/soak_chart.png)

## 三、各端點（500 人階段，3 次合計）

| 端點 | 請求 | 失敗 | 平均 | P95 | 最大 |
|---|---|---|---|---|---|
| /api/v1/auth/csrf | 1,500 | 0 | 3098 | 6600 | 7742 |
| /api/v1/auth/login | 750 | 0 | 3567 | 7167 | 8056 |
| /api/v1/bookings (flow) | 2,795 | 0 | 3204 | 5367 | 7997 |
| /api/v1/bookings (race) | 3,935 | 0 | 3254 | 5600 | 7993 |
| /api/v1/bookings/:id/cancel | 2,497 | 0 | 3197 | 4633 | 7882 |
| /api/v1/bookings/:id/pay | 2,533 | 0 | 3143 | 4467 | 8012 |
| /api/v1/spaces | 8,794 | 0 | 3218 | 6067 | 7943 |
| /api/v1/spaces/:id | 3,041 | 0 | 3292 | 6100 | 7899 |
| /api/v1/spaces/:id/availability | 2,928 | 0 | 3204 | 5400 | 7981 |
| Aggregated | 28,773 | 0 | 3223 | 5900 | 8056 |

## 四、結果解讀

- 吞吐量：單機、3 個 sync worker，吞吐量在 200～300 人達到高峰（約 109～111 RPS），1000 人時約 96 RPS；延遲隨人數增加（搜尋 P95 由 100 人的 373 ms 增至 1000 人的 12 秒），主因是 3 個 sync worker 的處理量上限（請求排隊等 worker），不是整機 CPU 飽和：3 個 worker 時整機 CPU 約 44%、資料庫 CPU 約 57%（2026-12-16 瓶頸實驗，見本章第五節）。
- 失敗與一致性：階梯、尖峰、恢復與耐久共 400,492 個請求，0 失敗；190 次抽查與結束時都沒有重疊的有效訂單；資料庫 log 沒有死結，API log 沒有錯誤。到 1000 人失敗率仍為 0%，瓶頸是回應時間而不是錯誤。
- NFR-04（搜尋 P95 < 500 ms）：50 人（105 ms）與 100 人（373 ms；3 次分別為 300、500、320 ms）達成，200 人起不達標（200 人 1.5 秒）；可預約時段 P95 在 50 人為 52 ms、100 人為 250 ms。
- 尖峰與恢復：200 人同時啟動搜尋 P95 約 1.4 秒、800 人約 19.7 秒，皆 0 失敗；尖峰後降回 50 人，整體 P95 為 180 ms，系統自行恢復。
- 耐久（100 人、30 分鐘）：178,577 個請求、0 失敗，搜尋 P95 150 ms；API 容器記憶體 591 → 593 MiB、資料庫容器 249 → 263 MiB，資料庫連線數最多 5，沒有明顯洩漏。
- 修正前後：缺陷 #5 修正前的完整壓測（test-evidence/load-2026-12-05-run3/）資料庫回報 409 次死結、2 個請求回 500，100 人階段吞吐量減半；修正後（test-evidence/load-2026-12-06/）死結與 500 皆為 0。

## 五、瓶頸定位（2026-12-16）

目的：確認高人數下延遲上升的原因是 worker 數量、資料庫，還是整機 CPU。方法：同一份腳本與資料，分別以 3 個與 6 個 sync worker 加壓，並每 6～7 秒記錄整機 CPU、gunicorn 與 Locust 的 CPU 核心數、資料庫容器 CPU 與 pg_stat_activity 狀態（腳本 `backend/tests/load/run_bottleneck.py`，原始資料 `docs/test-evidence/bottleneck-2026-12-16/`、`bottleneck-w6-2026-12-16/`）。每個設定各跑一次、每階段 90 秒。

| 人數 | 設定 | RPS | P95 (ms) | 失敗 | 整機 CPU（平均） | 資料庫 CPU（平均／尖峰） |
|---|---|---|---|---|---|---|
| 50 | 3 worker | 56.0 | 120 | 0 | 20% | 27% ／ 44% |
| 200 | 3 worker | 108.7 | 1600 | 0 | 44% | 57% ／ 70% |
| 200 | 6 worker | 158.9 | 660 | 0 | 70% | 86% ／ 103% |
| 500 | 3 worker | 111.8 | 5600 | 0 | 44% | 47% ／ 73% |
| 1000 | 3 worker | 96.4 | 13000 | 0 | 42% | 34% ／ 62% |
| 1000 | 6 worker | 139.7 | 7300 | 0 | 75% | 82% ／ 131% |

結論：

- 3 個 worker 時整機 CPU 只有約 44%，但吞吐量在 200 人起就停在約 110 RPS 不再上升，延遲隨人數增加：請求在排隊等 worker，與「整機 CPU 飽和」的初步推論不符。
- 加到 6 個 worker，吞吐量增加約 46%（200 人 109→159 RPS、1000 人 96→140 RPS），P95 降低 44～59%（200 人 1.6 秒→0.66 秒；1000 人 13 秒→7.3 秒），仍 0 失敗、0 筆重疊訂單。
- 代價：資料庫 CPU 升至 82～86%（尖峰 103～131%），資料庫成為下一個瓶頸。
- NFR-04（搜尋 P95 < 500 ms）仍只有在 100 人以下達成；200 人 6 個 worker 的整體 P95 為 660 ms。

限制：每個設定只跑一次 90 秒；Locust 與系統同機；未測試 6 個以上的 worker；未做逐 API 分析，也未量化 I/O 阻塞的比例。正式部署的 worker 數（Dockerfile 與 ARCHITECTURE.md 為 3）尚未更改，6 個 worker 只在壓測中驗證。

# 陸、缺陷與改善

## 一、測試發現的缺陷

| # | 發現方式 | 現象 | 根本原因 | 修正 | 回歸測試 |
|---|---|---|---|---|---|
| 1 | 壓力測試（50 人）API log | 同一會員同時取消與重新預約同一時段，取消回 500（DeadlockDetected） | 建立訂單加鎖順序為「會員列 → 訂單」；取消為「訂單 → 會員列（cancelled_by 外鍵的 KEY SHARE）」，順序相反 | BookingService._lock：會員操作一律先鎖會員列再鎖訂單 | test_nfr03_member_cancel_and_rebook_same_slot_do_not_deadlock（修正前失敗、修正後通過） |
| 2 | 壓力測試（300 人以上）API log | 多人同時搶同一時段，少數請求回 500（DeadlockDetected，發生在排除約束檢查） | 兩個交易各自插入重疊的訂單列，排除約束檢查時互等，PostgreSQL 擇一終止；原程式只處理 23P01，未處理 40P01 | BookingService.create：flush 時的 40P01 轉為 SLOT_TAKEN（409），語意等同「時段被搶走」（2026-12-05 起再加空間鎖，見 #5） | test_br03_deadlock_at_exclusion_check_is_slot_taken（確定性：模擬資料庫回報 40P01，無修正時失敗、有修正時通過）；另有壓力式 test_nfr03_repeated_same_slot_races_never_raise_unhandled_deadlock，但無法穩定重現（拿掉修正連跑 10 次皆通過），只作冒煙檢查。壓測原始資料：修正前 300、500、800 人共 30 筆 500 錯誤，修正後重跑 0 筆（API log 未保存） |
| 3 | 全套測試重跑（偶發失敗） | test_fr42_photo_upload_validation_order_and_delete 約每 16 次失敗 1 次（即 ai-usage-log 11/05 記載「照片上傳偶發失敗」） | 測試缺陷：系統以隨機 uuid 十六進位當檔名，結尾為 a 時含有字串 a.png，使「不沿用原檔名」的斷言誤判；系統行為正確 | 原檔名改為不易巧合的 orig-name-xyz.png | 修改後全套通過 |
| 3b | e2e 第一次執行 | booking-flow.spec.ts 失敗 | 測試腳本問題（寫死空間名稱、兩專案並行共用帳號與時段、選擇器命中多個元素、退款文字假設錯誤），非系統缺陷 | 修正腳本 | 修正後 6 項通過 |
| 4 | 第一輪壓力測試 | 登入 429、搶訂 401，整輪失敗率約 25%（500 人級約 31%） | 所有虛擬使用者同一 IP，被登入限流（NFR-02）擋下；測試設計問題，非系統缺陷 | 以關閉限流的壓測專用入口重跑 | — |
| 5 | 壓力測試（2026-12-05）資料庫 log 與 API log | 70 分鐘內資料庫回報 409 次死結（集中為 27 波，最長約 30 秒）；其中 2 個請求超過 Gunicorn 30 秒逾時而回 500，100 人階段吞吐量減半 | 多人同時寫入同一空間的重疊時段時，排除約束檢查讓交易互相等待；新請求不斷進來，部分交易久等不到。#2 只把死結轉成 409，沒有消除死結 | 建立訂單與改期先取得該空間的交易鎖（BookingRepository.lock_space_schedule，pg_advisory_xact_lock）；會員列鎖改為 FOR NO KEY UPDATE，避免與外鍵檢查互等；排除約束不變 | test_nfr03_hot_slot_bookings_do_not_deadlock（修正前 40 輪出現 57 次死結而失敗，修正後 0 次）、test_user_row_lock_does_not_block_foreign_key_checks（修正前失敗）；修正後完整壓測 0 死結、0 個 500 |
| 6 | 人工審查與實測（2026-12-05） | 登入限流全站共用：45 個獨立訪客登入，全站只放行 30 次，其餘回 429 | 未設定 ProxyFix，經 nginx 後所有使用者視為同一 IP；計數存在各 worker 記憶體 | 加入 ProxyFix（只信任最後一層代理），限流計數改存 Redis | test_nfr02_rate_limit_is_per_client_ip_behind_proxy、test_nfr02_rate_limit_is_shared_between_workers；實測同一 IP 第 11 次回 429，其他 IP 不受影響 |
| 7 | FR 驗收條件對照（2026-12-05） | 帳號鎖定後畫面沒有顯示剩餘鎖定時間，與 FR-03 驗收條件不符 | 前端錯誤提示只顯示訊息，沒有使用後端回傳的 locked_until | ErrorAlert 顯示倒數「剩餘 X 分 YY 秒」，時間到顯示可重新登入 | pages.test.tsx「登入：帳號鎖定時顯示錯誤與剩餘時間（FR-03）」 |
| 8 | 前端頁面測試（2026-12-05） | 付款頁出現 React DOM 巢狀警告（div 在 p 內） | StatusBadge 渲染為 div，卻被包在文字（p）元素內 | 外層改為 div | 修正後前端測試輸出沒有此警告 |
| 9 | 第二次完整壓測（2026-12-05） | 300 人以上出現大量 409 PENDING_LIMIT 失敗（耐久測試 2,449 筆） | 壓測腳本問題：每輪結束時被中斷的流程留下待付款訂單，下一輪重用同一帳號而超過 BR-06 上限；系統行為正確 | run_load.py 每輪開始前清除待付款訂單 | 修正後完整壓測 0 筆 |
| 10 | e2e 重跑（2026-12-05 晚上） | booking-flow 在晚上執行失敗，找不到可預約時段 | 測試腳本問題：預設選「今天」，晚上時段已全部過去 | 改選 5 天後的日期 | 重跑 26 項通過 |
| 11 | 靜態檢查（2026-12-05） | ruff check 在 seed.py 有 2 個錯誤；ruff format 檢查 seed.py 與 availability.py 格式不符 | 程式風格未依規範整理 | 修正並格式化 | ruff check／format 全數通過（101 個檔案） |

缺陷 #2 的修正含一項判斷：把死結視為 SLOT_TAKEN，是因為死結發生在排除約束檢查，代表另一筆同時段訂單同時存在。若日後在同一處出現其他原因的死結，會被誤報為時段被搶走，審查者請確認此取捨。缺陷 #5 的空間鎖加入後，建立訂單之間不再互等，此對應保留作為防護。

# 柒、附錄：證據檔案

| 證據 | 位置 |
|---|---|
| pytest 逐項輸出與覆蓋率 | docs/test-evidence/final-2026-12-05/backend-pytest.txt（2026-12-02 舊版：pytest-verbose-2026-12-02.txt、pytest-cov-2026-12-02.txt） |
| 併發測試連續執行 10 次 | docs/test-evidence/final-2026-12-05/concurrency-x10.txt |
| Vitest／Playwright／ruff 輸出 | docs/test-evidence/final-2026-12-05/frontend-vitest.txt、e2e.txt、ruff.txt |
| UI 測試個案截圖 | docs/test-evidence/screens/ |
| 壓力測試原始資料（修正後） | docs/test-evidence/load-2026-12-06/（各輪統計 CSV、summary.txt、monitor.csv、api.log、db.log） |
| 壓力測試（缺陷 #5 修正前） | docs/test-evidence/load-2026-12-05-run3/；2026-12-02 的單次壓測：load/、load-before-fix/、load-run1-ratelimited/ |
| 結果圖表 | docs/test-evidence/figs-2026-12-06/ |
