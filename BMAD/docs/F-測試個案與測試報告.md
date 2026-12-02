> 課程文件 (f) 專案測試報告。章節結構與 `docs/course/F-測試個案與測試報告.docx` 相同；只記錄實際執行過的結果，原始輸出存於 `docs/test-evidence/`。

# 壹、測試概述

## 一、文件目的

本文件為聚點空間租借系統的專案測試報告（課程文件 f）：列出測試個案、實際執行結果、發現的缺陷與其修正，以及已知限制。測試依文件 (e) 的計畫執行，執行日期 2026-12-02；本文件只記錄實際執行過的結果，未執行者標示「未執行」。

## 二、測試環境

| 項目 | 內容 |
|---|---|
| 執行方式 | Docker Compose：web（nginx）、api（Flask + Gunicorn）、scheduler、db（PostgreSQL 16）、mailpit |
| 後端測試 | Python 3.12、pytest、pytest-cov（`--cov-branch`），實際 PostgreSQL |
| 前端測試 | Vitest、Testing Library |
| 端對端 | Playwright（桌面 1280×800、手機 360×740） |
| 壓力測試 | Locust；單機 Intel i5-1135G7（4 核 8 緒）、16 GB、Windows 11，Gunicorn 3 個 sync worker，Locust 與系統同機 |

## 三、結果總覽

**測試結果總覽**
| 階段 | 類別 | 數量 | 結果 | 證據 |
|---|---|---|---|---|
| 後端單元＋API＋併發 | 白箱＋黑箱 | 243 | 243 通過、0 失敗 | `test-evidence/pytest-verbose-2026-12-02.txt` |
| 後端覆蓋率 | 白箱 | 語句＋分支 92%（3009 語句、452 分支） | 達標（≥85%） | `test-evidence/pytest-cov-2026-12-02.txt` |
| 前端單元（Vitest） | 白箱 | 28（4 個檔案：SlotGrid、format、api client、共用元件） | 28 通過；tsc、ESLint 無錯誤 | 執行輸出 |
| 端對端（Playwright，桌面＋手機） | 黑箱 | 6 個情境 × 2 視窗 = 12 | 12 通過 | 執行輸出 |
| 壓力（Locust） | 黑箱 | 見第 6 節 | 見第 6 節 | `test-evidence/load/` |

> 後端測試數 243：2026-12-02 新增 4 個死結相關案例與 2 個 FR-23 確認信測試；新增前為 237。

## 四、測試方法分類

測試分為黑箱（只依 PRD 輸入輸出設計）與白箱（依程式結構設計、追求覆蓋）。下圖說明各階段的數量與範圍關係，分類細節見第參章。

![測試金字塔](test-evidence/figs/pyramid.png)

# 貳、單元測試個案（使用者介面操作）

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
|對應需求|FR-08|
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
|測試類別／技術|黑箱（邊界值：退款比例）|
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
|對應需求|FR-43|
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
|對應需求|規則 4、NFR-02|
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

## 一、黑箱與白箱分類

| 測試檔 | 類別 | 主要技術 | 測試函式數 |
|---|---|---|---|
| `tests/unit/test_policies.py` | 白箱＋黑箱 | 語句／分支覆蓋、邊界值 | 8 |
| `tests/unit/test_booking_rules.py` | 白箱＋黑箱 | 分支覆蓋、邊界值 | 5 |
| `tests/unit/test_slot_validation.py` | 黑箱 | 邊界值分析 | 5 |
| `tests/unit/test_booking_model.py` | 白箱 | 狀態轉換全覆蓋 | 5 |
| `tests/unit/test_passwords.py` | 白箱 | 語句覆蓋 | 3 |
| `tests/unit/test_payment_gateway.py` | 白箱 | 分支覆蓋（Adapter／Factory） | 8 |
| `tests/unit/test_identity_provider.py` | 白箱 | 分支覆蓋（Adapter／Factory） | 9 |
| `tests/unit/test_architecture.py` | 白箱 | 靜態依賴規則檢查 | 4 |
| `tests/unit/test_booking_repository.py` | 白箱 | 查詢與鎖定行為（實際 PostgreSQL） | 9 |
| `tests/unit/test_booking_create.py` | 黑箱＋白箱 | 等價分割、邊界值、決策表（BR-01～06） | 14 |
| `tests/unit/test_booking_pay_cancel.py` | 黑箱＋白箱 | 邊界值（BR-12）、冪等、狀態轉換 | 28 |
| `tests/unit/test_booking_reschedule_review.py` | 黑箱＋白箱 | 決策表（BR-14、16、19） | 19 |
| `tests/unit/test_accounts.py` | 黑箱＋白箱 | 等價分割（BR-20～24）、鎖定時間邊界 | 27 |
| `tests/unit/test_catalog_admin.py` | 黑箱＋白箱 | 等價分割、使用案例 | 12 |
| `tests/api/test_api.py` | 黑箱 | 使用案例、錯誤格式、CSRF、權限（HTTP 介面） | 21 |
| `tests/concurrency/test_concurrency.py` | 白箱＋黑箱 | 併發與鎖定（實際 PostgreSQL） | 9 |

表中「測試函式數」為函式個數；含 `parametrize` 展開後 pytest 實際執行 243 個案例。

## 二、業務規則（BR）與功能需求（FR）對照

規則：每條 BR 至少一個成功與一個失敗測試（CLAUDE.md）。「測試名稱標註」由測試函式名稱、docstring 或其上方註解的 BR 編號自動擷取。

| BR | 規則摘要 | 標註測試數 | 代表測試 |
|---|---|---|---|
| BR-01 | 租借以 1 小時為單位，整點開始，連續時段；不跨日，須在場館當日營業時間內 | 4 | `test_br01_outside_hours_and_br02_range_via_create`<br>`test_br01_closing_hour_boundary_is_allowed` |
| BR-02 | 可預約範圍：從下一個整點起，到 60 天內 | 3 | `test_br01_outside_hours_and_br02_range_via_create`<br>`test_br02_next_full_hour_boundary` |
| BR-03 | 同一空間的待付款與已確認訂單時段不可重疊；相鄰時段（例如 10–12 與 12–13 | 3 | `test_br03_cancelled_booking_releases_slot`<br>`test_br03_overlap_rejected_but_adjacent_allowed` |
| BR-04 | 使用人數不可超過空間容量；空間須為 AVAILABLE、場館須為 OPEN | 2 | `test_br04_capacity_and_unavailable_space`<br>`test_br04_disabled_branch_is_unavailable` |
| BR-05 | 新預約、付款、改期須：帳號 ACTIVE 且 email 已驗證 | 2 | `test_br05_unverified_and_restricted_users_cannot_book`<br>`test_br05_frozen_user_cannot_pay_but_can_cancel` |
| BR-06 | 每人同時最多 3 筆待付款訂單 | 4 | `test_br06_same_user_concurrent_requests_cannot_exceed_pending_limit`<br>`test_br06_at_most_three_pending_bookings` |
| BR-07 | 金額由後端計算：時租 × 時數，下訂時快照；之後調價不影響既有訂單 | 3 | `test_br07_price_change_does_not_affect_existing_booking`<br>`test_br07_quote_matches_create` |
| BR-08 | 付款期限為建立後 15 分鐘。逾時轉為 EXPIRED 並釋出時段；建立新訂單時會先 | 4 | `test_br08_overdue_pending_does_not_count_toward_limit`<br>`test_br08_overdue_pending_is_expired_and_slot_released` |
| BR-09 | 付款以冪等鍵防重複；重送同一請求回傳原結果，不會重複扣款。模擬卡號 `4000 00 | 7 | `test_br09_concurrent_payments_with_different_keys_confirm_once`<br>`test_br09_concurrent_payments_with_same_key_charge_once` |
| BR-10 | 付款成功：訂單轉 CONFIRMED，產生 6 位數房間密碼，寄送確認信 | 3 | `test_br10_pay_success_confirms_issues_code_and_sends_mail`<br>`test_br10_booking_pay_goes_through_the_registered_gateway` |
| BR-11 | 房間密碼在開始前 10 分鐘至結束時有效；取消時立即撤銷；有效性於查詢時即時判斷 | 2 | `test_br11_access_code_visible_only_while_valid`<br>`test_br11_cancel_revokes_access_code_immediately` |
| BR-12 | 會員取消已確認訂單的退款比例：開始前 ≥24 小時 100%；3–24 小時 50% | 6 | `test_br12_cancel_pending_has_no_refund`<br>`test_br12_cancel_uses_injected_member_refund_policy` |
| BR-13 | 管理員因場地因素取消訂單一律全額退款，須填寫原因 | 2 | `test_br13_admin_cancel_refunds_in_full_and_requires_reason`<br>`test_br13_admin_policy_is_full_refund_at_any_time` |
| BR-14 | 會員改期：已確認訂單、**原訂單**開始時間距今 24 小時以上、同一空間、最多 1 | 15 | `test_br14_declined_card_keeps_original_booking`<br>`test_br14_longer_slot_charges_difference_and_syncs_access_code` |
| BR-15 | 結束時間到達後，已確認訂單自動轉 COMPLETED | 1 | `test_br15_fr51_complete_finished` |
| BR-16 | 評論限本人、已完成的訂單，自訂單 end_at 起 30 天內，每單一則，評分 1– | 6 | `test_br16_rejections`<br>`test_br16_review_after_completion` |
| BR-17 | 管理員可對成功付款申請全額或部分退款，退款總額不得超過實收金額 | 3 | `test_br17_cancel_after_partial_refund_uses_net_paid`<br>`test_br17_partial_refund_within_paid_amount` |
| BR-18 | 場館停用，或空間改為維修中、停用後：不再出現在搜尋、不能新預約，**待付款訂單也不能 | 1 | `test_br18_disabled_space_blocks_payment_and_lists_affected` |
| BR-19 | 管理員對訂單只能取消或代為改期，不能直接修改金額或狀態。管理員代為改期：須填原因、* | 2 | `test_br19_admin_cannot_use_member_method`<br>`test_br19_admin_reschedule_same_hours_only_without_count` |
| BR-20 | 帳號凍結或列入黑名單須填寫原因；管理員可解除，解除時清除原因（不另外記錄） | 3 | `test_br20_non_admin_and_admin_targets_are_rejected`<br>`test_br20_restricting_requires_reason_and_unrestricting_clears_it` |
| BR-21 | 角色為 USER 且狀態 ACTIVE、`COALESCE(last_login_a | 1 | `test_br21_freeze_inactive_users_after_180_days` |
| BR-22 | 密碼至少 8 碼且含英文與數字；連續登入失敗 5 次鎖定 15 分鐘 | 5 | `test_nfr02_login_is_rate_limited`<br>`test_br22_five_failures_lock_for_fifteen_minutes` |
| BR-23 | email 驗證信 24 小時有效；重設密碼、設定密碼連結 30 分鐘有效；皆為單次 | 4 | `test_br23_reset_token_expires_after_30_minutes`<br>`test_br23_verification_token_expires_after_24_hours` |
| BR-24 | Google 登入不以相同 email 自動合併帳號（見 FR-04） | 3 | `test_br24_fr04_case3_existing_email_requires_password_to_link`<br>`test_fr04_case1_bound_google_logs_in` |
| BR-25 | 每次訂單狀態變動（含改期、退款）都記錄時間、操作者與原因 | 3 | `test_fr21_create_success_snapshots_price_and_deadline`<br>`test_br25_legal_transitions_write_log` |
| BR-26 | 確認、取消、改期都寄送通知；寄送結果記錄於通知紀錄，失敗可由管理員重試 | 3 | `test_br26_cancel_sends_notification_with_refund`<br>`test_br26_mail_failure_is_logged_and_retried` |

- 26 條 BR 皆有標註測試；成功與失敗兩面是否都在其中，以人工逐條審查（見第陸章「已知限制」）。

- BR-15、BR-18、BR-21 各只有 1 個測試函式，但函式內同時包含成功與失敗（邊界／冪等）斷言。

測試名稱或 docstring 已標註的 FR：FR-01、FR-02、FR-03、FR-04、FR-05、FR-06、FR-07、FR-08、FR-10、FR-11、FR-12、FR-13、FR-14、FR-15、FR-20、FR-21、FR-22、FR-23、FR-30、FR-31、FR-32、FR-33、FR-34、FR-40、FR-41、FR-42、FR-43、FR-44、FR-45、FR-46、FR-47、FR-48、FR-50、FR-51、FR-52、FR-53、FR-54、FR-55。

名稱未標註 FR 編號的需求：無（這些需求可能由 BR 標註的測試或 e2e 涵蓋，或無獨立自動化測試，見第 8 節）。

## 三、白箱：覆蓋率

後端以 `pytest --cov=app --cov-branch` 量測，語句加分支覆蓋率 **92%**（3009 語句、452 分支），高於目標 85%；`policies/`、`repositories/` 皆為 100%。覆蓋率低於 100% 的檔案如下圖，其中排程（`jobs/`）與寄信（`mail/sender.py`）因需要真實排程與 SMTP，沒有自動化測試。

![覆蓋率報告（僅列未達 100% 的檔案與總計）](test-evidence/figs/cov.png)

## 四、執行結果

![後端 pytest 執行結果（243 通過）](test-evidence/figs/pytest.png)

![前端 Vitest 執行結果（28 通過）](test-evidence/figs/vitest.png)

## 五、後端自動化測試個案明細

本節列出後端 pytest 實際執行的全部 243 個測試案例（參數化案例各算一個）。「測試內容」為依測試程式整理的說明；結果欄取自 2026-12-02 的 pytest 逐項輸出（`docs/test-evidence/pytest-verbose-2026-12-02.txt`），243 個皆為通過。

> 編號規則：BE-檔案序號-流水號。對應需求由測試函式名稱中的 BR／FR／NFR 編號擷取，名稱沒有標註者以「—」表示。

### （一）tests/unit/test_policies.py

測試類別／技術：白箱＋黑箱（語句／分支覆蓋、邊界值）；共 21 個案例。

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

測試類別／技術：白箱＋黑箱（分支覆蓋、邊界值）；共 11 個案例。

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

測試類別／技術：黑箱＋白箱（等價分割、邊界值、決策表）；共 16 個案例。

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

測試類別／技術：黑箱＋白箱（邊界值、冪等、狀態轉換）；共 34 個案例。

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

測試類別／技術：黑箱＋白箱（決策表）；共 19 個案例。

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

測試類別／技術：黑箱＋白箱（等價分割、邊界值）；共 27 個案例。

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

測試類別／技術：黑箱＋白箱（等價分割、使用案例）；共 12 個案例。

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

測試類別／技術：黑箱（使用案例、錯誤格式、權限）；共 21 個案例。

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

### （十六）tests/concurrency/test_concurrency.py

測試類別／技術：白箱＋黑箱（併發與鎖定，實際 PostgreSQL）；共 9 個案例。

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

## 六、重要整合與併發案例說明

本節挑選 19 個最能代表「整合」與「併發」的測試案例（IC-01～IC-19），逐一說明目的、前置條件、步驟、預期與實際結果，並附上該案例單獨執行的終端輸出。輸出是 2026-12-02 在 Docker 容器內以 `docker compose exec api pytest <測試> -v` 實際執行的結果；19 個案例全數通過。

### （IC-01）20 人同時搶同一時段

**IC-01 20 人同時搶同一時段**

|項目|內容|
|---|---|
|案例編號|IC-01|
|測試函式|`test_nfr03_twenty_concurrent_bookings_for_same_slot_only_one_succeeds`（tests/concurrency/test_concurrency.py）|
|對應需求|NFR-03、BR-03|
|測試類別／技術|白箱＋黑箱（併發）|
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
|測試類別／技術|白箱＋黑箱（併發）|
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
|測試類別／技術|白箱＋黑箱（併發）|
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
|測試類別／技術|白箱＋黑箱（併發、冪等）|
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
|測試類別／技術|白箱＋黑箱（併發）|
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
|測試類別／技術|白箱＋黑箱（併發）|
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
|測試類別／技術|白箱＋黑箱（併發、冪等）|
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
|測試目的|檢查多人重複搶同一時段時不出現未處理的死結。注意：此測試無法穩定重現原缺陷（拿掉修正連跑 10 次仍通過），真正重現原缺陷的是 IC-10 與壓力測試的 API log。|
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
|測試類別／技術|黑箱＋白箱（失敗情境、交易）|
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
|測試類別／技術|黑箱＋白箱（冪等）|
|測試目的|驗證付款的冪等設計（非併發的重送情境，與 IC-04 的併發情境互補）。|
|前置條件|已建立待付款訂單。|
|測試步驟|依序以相同冪等鍵 same 付款兩次|
|預期結果|兩次都回 SUCCESS；付款紀錄只有 1 筆；確認信只寄 1 封。|
|實際結果|與預期一致：1 passed in 0.75s|
|測試結果|成功|
|執行輸出|![IC-19](test-evidence/figs/ic_IC-19.png)|

# 肆、系統測試（端對端）

| 編號 | 情境 | 涵蓋需求 | 桌面 | 手機 |
|---|---|---|---|---|
| E2E-01 | 會員登入 → 搜尋 → 選空間與時段 → 建立預約 → 付款被拒（測試卡號）→ 重付成功 → 取得房間密碼 → 取消並顯示退款資訊 | FR-03、10、13、14、20、21、22、32；BR-09、10、12 | 通過 | 通過 |
| E2E-02 | 管理員查詢會員 → 凍結（未填原因不可送出）→ 解除 | FR-44、46；BR-20 | 通過 | 通過 |
| E2E-03 | 一般會員直接進入 `/admin/users` 被導離 | 規則 4（權限） | 通過 | 通過 |
| E2E-04 | 未登入者可瀏覽空間詳細頁但沒有收藏按鈕 | FR-13、15 | 通過 | 通過 |
| E2E-05 | 依縣市篩選，結果皆屬該縣市 | FR-10 | 通過 | 通過 |
| E2E-06 | 會員收藏與取消收藏 | FR-15 | 通過 | 通過 |

檔案：`e2e/tests/booking-flow.spec.ts`、`admin-flow.spec.ts`、`member-flow.spec.ts`。

![Playwright 執行結果（12 項通過）](test-evidence/figs/playwright.png)

# 伍、壓力測試

## 一、測試方法

- 使用者模型：`Searcher`（搜尋、詳細頁、時段，權重 1×）與 `SlotRacer`（登入後所有人搶同一個時段，預期 1 筆 201、其餘 409，之後取消），兩類人數 1:1。
- 階梯加壓：50、100、200、300、500、800 人，生成速率 25 人／秒，每階段 90 秒（單次，未重複 3 次，時間有限，註記為限制）。
- 環境：單機，api 為 gunicorn 3 個 sync worker，PostgreSQL 16 同機；Locust 與被測系統同機（互相搶資源，數字僅供相對比較）。
- 登入限流：每 IP 每分鐘 10 次（NFR-02）。所有虛擬使用者同一 IP，第一次測試（`test-evidence/load-run1-ratelimited/`）因此大量登入 429、後續請求 401，失真。第二次改用 `tests/load/wsgi_load.py` 在 8001 埠啟動關閉限流的同一應用（限流本身由 `test_nfr02` 驗證）。
- 失敗判定：搶訂時 201 與 409 皆視為正確；其他狀態碼為失敗。

## 二、各人數階段結果

| 人數 | 總請求 | 失敗 | 失敗率 | RPS | 平均 (ms) | P95 (ms) | P99 (ms) | 最大 (ms) |
|---|---|---|---|---|---|---|---|---|
| 50 | 3353 | 0 | 0.00% | 37.6 | 37 | 68 | 800 | 1487 |
| 100 | 7538 | 0 | 0.00% | 84.5 | 65 | 240 | 1000 | 1634 |
| 200 | 12611 | 0 | 0.00% | 141.3 | 184 | 850 | 2800 | 4009 |
| 300 | 14019 | 0 | 0.00% | 157.2 | 513 | 2100 | 5300 | 6096 |
| 500 | 9609 | 0 | 0.00% | 107.7 | 2848 | 6300 | 8000 | 8963 |
| 800 | 9538 | 0 | 0.00% | 107.0 | 4929 | 11000 | 12000 | 13220 |

以下為各階段 Locust 圖表（RPS 與失敗數、回應時間、使用者數）。

![50 位使用者階段](test-evidence/figs/load_50.png)

![100 位使用者階段](test-evidence/figs/load_100.png)

![200 位使用者階段](test-evidence/figs/load_200.png)

![300 位使用者階段](test-evidence/figs/load_300.png)

![500 位使用者階段](test-evidence/figs/load_500.png)

![800 位使用者階段](test-evidence/figs/load_800.png)

## 三、各端點（500 人階段）

| 端點 | 請求 | 失敗 | 平均 | P95 | 最大 |
|---|---|---|---|---|---|
| /api/v1/auth/csrf | 500 | 0 | 3550 | 7000 | 8644 |
| /api/v1/auth/login | 250 | 0 | 3993 | 7800 | 8963 |
| /bookings (race) | 3596 | 0 | 2764 | 5800 | 8826 |
| /spaces | 2986 | 0 | 2827 | 6400 | 8809 |
| /spaces/:id | 1155 | 0 | 2788 | 6100 | 8812 |
| /spaces/:id/availability | 1122 | 0 | 2665 | 5300 | 8813 |
| Aggregated | 9609 | 0 | 2848 | 6300 | 8963 |

## 四、結果解讀

- 本機單機、3 個 sync worker：吞吐量在 200～300 人達到高峰（約 140～160 RPS），超過後 RPS 下降（500 人約 108）、延遲快速增加（P95 由 850 ms 增至數秒），符合「worker 與資料庫共用同一台機器的 CPU」的飽和特徵。NFR-04（搜尋 P95 < 500 ms）在 100 人（P95 約 240 ms）以內達成，200 人以上不達標。
- **此為單機測試**，Locust 與被測系統同機互搶資源，數字只適合比較各階段的相對變化，不可當成正式環境的承載量。
- 每階段只執行 1 次、每次 90 秒（原規劃 3 次 × 5 分鐘），為時間限制。
- 修正前（`test-evidence/load-before-fix/`）300、500、800 人階段各有 8、18、4 筆 500 錯誤，根因見第 7 節缺陷 #2；修正後 300、500、800 人重跑（上表）皆 0 失敗，API log 無死結。50、100、200 人階段未重跑（修正前即 0 失敗）。

# 陸、缺陷、改善與已知限制

## 一、測試發現的缺陷

| # | 發現方式 | 現象 | 根本原因 | 修正 | 回歸測試 |
|---|---|---|---|---|---|
| 1 | 壓力測試（50 人）API log | 同一會員同時取消與重新預約同一時段，取消回 500（`DeadlockDetected`） | 建立訂單加鎖順序為「會員列 → 訂單」；取消為「訂單 → 會員列（`cancelled_by` 外鍵的 KEY SHARE）」，順序相反 | `BookingService._lock`：會員操作一律先鎖會員列再鎖訂單 | `test_nfr03_member_cancel_and_rebook_same_slot_do_not_deadlock`（修正前失敗、修正後通過） |
| 2 | 壓力測試（300 人以上）API log | 多人同時搶同一時段，少數請求回 500（`DeadlockDetected`，發生在排除約束檢查） | 兩個交易各自插入重疊的訂單列，排除約束檢查時互等，PostgreSQL 擇一終止；原程式只處理 `23P01`，未處理 `40P01` | `BookingService.create`：flush 時的 `40P01` 轉為 `SLOT_TAKEN`（409），語意等同「時段被搶走」 | `test_br03_deadlock_at_exclusion_check_is_slot_taken`（確定性：模擬資料庫回報 40P01，無修正時失敗、有修正時通過）；另有壓力式 `test_nfr03_repeated_same_slot_races_never_raise_unhandled_deadlock`，但**無法穩定重現**（拿掉修正連跑 10 次皆通過），只作冒煙檢查。真實證據為壓測 log：修正前 33 筆 `DeadlockDetected`，修正後 0 筆 |
| 3 | 全套測試重跑（偶發失敗） | `test_fr42_photo_upload_validation_order_and_delete` 約每 16 次失敗 1 次（即 ai-usage-log 11/05 記載「照片上傳偶發失敗」） | 測試缺陷：系統以隨機 uuid 十六進位當檔名，結尾為 `a` 時含有字串 `a.png`，使「不沿用原檔名」的斷言誤判；系統行為正確 | 原檔名改為不易巧合的 `orig-name-xyz.png` | 修改後全套通過 |
| 3b | e2e 第一次執行 | `booking-flow.spec.ts` 失敗 | 測試腳本問題（寫死空間名稱、兩專案並行共用帳號與時段、選擇器命中多個元素、退款文字假設錯誤），非系統缺陷 | 修正腳本 | 修正後 6 項通過 |
| 4 | 第一輪壓力測試 | 登入 429、搶訂 401，失敗率約 31% | 所有虛擬使用者同一 IP，被登入限流（NFR-02）擋下；測試設計問題，非系統缺陷 | 以關閉限流的壓測專用入口重跑 | — |

> 缺陷 #2 的修正含一項判斷：把死結視為 `SLOT_TAKEN`，是因為死結發生在排除約束檢查，代表另一筆同時段訂單同時存在。若日後在同一處出現其他原因的死結，會被誤報為時段被搶走，審查者請確認此取捨。

## 二、已知限制與尚未完成

1. **FR 覆蓋**：已為實際涵蓋的測試補上 FR 標註，並新增 FR-23 確認信內容測試；第 4 節仍列出的 FR 需人工確認是否另有測試。
2. **BR 成功／失敗配對**：第 3 節為自動擷取的對照，每條 BR 的成功與失敗是否都有，尚需人工逐條審查。
3. **前端單元測試**28 個，僅涵蓋工具函式、API 用戶端、共用元件與時段選擇；各頁面（Page）元件沒有單元測試，由 e2e 間接涵蓋。
4. **e2e** 涵蓋 6 個情境；改期、評論、Google 登入、場館與空間管理、照片上傳尚無 e2e。
5. **壓力測試**限制見 6.4；關閉登入限流是為了量測應用本身。
6. **偶發失敗**：照片上傳的偶發失敗已查出根因並修正（缺陷 #3）；11/05 提到的併發偶發失敗，推測即為死結（缺陷 #1、#2），但當時沒有保留錯誤訊息，無法確認。
7. 11/05 紀錄的既有失敗 `test_nfr02` 本次已通過，何時、為何修好未追查。

# 柒、附錄：證據檔案

| 證據 | 位置 |
|---|---|
| pytest 逐項輸出 | `docs/test-evidence/pytest-verbose-2026-12-02.txt` |
| 覆蓋率完整報告 | `docs/test-evidence/pytest-cov-2026-12-02.txt` |
| Vitest／Playwright 輸出 | `docs/test-evidence/vitest-2026-12-02.txt`、`playwright-2026-12-02.txt` |
| UI 測試個案截圖 | `docs/test-evidence/screens/` |
| 壓力測試原始資料 | `docs/test-evidence/load/`（修正前：`load-before-fix/`；被限流干擾的第一輪：`load-run1-ratelimited/`） |