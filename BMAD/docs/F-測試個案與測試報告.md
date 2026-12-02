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