# AI 使用紀錄

> 課程文件 (g) 的原始紀錄。每次重要的 AI 協助都記一筆，重點是「AI 產出 → 人工審查 → 發現問題 → 修正 → 驗證」。
> 只記錄實際發生的事件；日期不確定時寫明。

## 記錄格式

| 日期 | 軟工活動 | 工具與 agent | 做了什麼 | AI 的錯誤或不足 | 人工如何發現與修正 | 驗證方式 | 相關檔案 | 記錄者 |
|---|---|---|---|---|---|---|---|---|

## 紀錄

| 日期 | 軟工活動 | 工具與 agent | 做了什麼 | AI 的錯誤或不足 | 人工如何發現與修正 | 驗證方式 | 相關檔案 | 記錄者 |
|---|---|---|---|---|---|---|---|---|
| 2026-10 上旬 | 需求：主題發想與資料表 | Claude（對話） | 產生 4 個專案主題與各 6 張資料表 | 教室借用版本中，借用設備明細的 quantity 欄位多餘；「未到」違規類型系統無法偵測 | 組員提問後由 AI 重新檢查並修正，組內決定改為報到機制 | 人工逐表審查 | — | 【待填】 |
| 2026-10 上旬 | 需求：業務規則 | Claude（對話） | 產生會議室租借的 8 條商業規則 | 規則逐條看合理，但「可刷卡時段」與「逾時判定未到」互相矛盾；衝突檢查漏了待審核狀態；狀態欄位與停權期限重複 | 組員追問「你確定嗎」，要求 AI 交叉檢查後修正為 10 條 | 人工交叉比對每條規則 | — | 【待填】 |
| 2026-10-11 | 需求與設計：User Story、資料庫 | Claude（Docs） | 參考小樹屋產出 20 則 User Story 與 7 張表 | 優惠券可被同一人無限次使用；ER 圖的 1:N 未標方向 | 組員提問後新增每人使用上限；ER 圖改用 Chen 表示法 | 人工審查 | — | 【待填】 |
| 2026-10-17 | 設計：資料庫 | Claude（對話） | 依組內功能清單產出 11 張表；依老師要求將登入密碼獨立成表 | — （非 AI 錯誤：「哪些密碼要獨立成表」的需求在組內前後改了三次，AI 依每次指示修改，房間密碼表因此被移除又加回） | 最後定案：登入密碼與房間密碼都獨立成表，房間密碼 X 天清除。教訓：需求決定要先寫進共用文件再請 AI 修改 | 組內確認 | 專案討論內容.md | 【待填】 |
| 2026-10-18 | 設計：資料庫安全 | Claude（對話） | 在 UserPassword 加入 hash 與 salt | AI 第一版以單次 SHA-256 雜湊，速度過快、易被暴力破解 | AI 在同一次回覆中改為 PBKDF2-SHA256；組內接受 | 人工審查 | 專案討論內容.md | 【待填】 |
| 2026-10-18 | 設計：文件一致性 | Claude（WebFetch 讀取 HackMD） | 依 HackMD 內容重畫 ER 圖 | — （AI 找出文件問題：表數 11 與 14 不一致、SpacePhoto 重複的 branch_id、設備欄位重複） | 列入實作前釐清事項，於確認稿中修正 | 人工比對 | SCHEMA.md | 【待填】 |
| 2026-10-26 | 需求：實作前釐清 | Claude（對話） | 依專案啟動 prompt，整理需求摘要、待釐清問題與設計建議 | — （AI 找出 User Story 超出資料表範圍的 12 項，例如維修封鎖、通知紀錄） | 組內決定 A1，其餘採用建議 | 組內會議 | 實作前需求釐清_第一輪_已決議.md | 【待填】 |
| 2026-10-28 | 專案管理：時程 | Claude（對話） | 依 11/18 繳交項目排時程 | AI 只依「11/18 交文件」安排，把核心功能排到 11/18 之後，忽略老師要求「11/18 須有可運作的整個專案」 | 組員貼上老師的原始要求，AI 重排為 11/14 前完成所有 P0 功能 | 人工比對課程要求 | 實作前需求釐清_第一輪_已決議.md | 【待填】 |
| 2026-10-28 | 設計：資料庫驗證 | Claude（對話＋實際 PostgreSQL 16） | 撰寫 SCHEMA.md 與參考 DDL，並實際執行約束與併發測試 | 文件中的欄位數（134）與實際資料庫（136）不符：booking_status_logs、payments 各少算 1 欄 | 以資料庫實際查詢欄位數更正文件 | 實跑 DDL；重疊、相鄰、逾時釋出等 12 項約束測試；20 筆併發預約只成立 1 筆 | SCHEMA.md、sql/schema.sql | 【待填】 |
| 2026-10-28 | 設計：邏輯設計與細部設計圖 | Claude（對話＋Mermaid 實際渲染） | 依規格產出 L1～L5、D1～D13 共 21 張圖 | 初版多張圖排版不可讀（L3 子圖使箭頭指向群組、D2 過大、D3 Blueprint 關係線交錯）；D1 多畫了 Review、例外類別名稱與文件不一致（PermissionError） | 逐張渲染檢查後重畫，改用顏色分層、拆圖、改用表格呈現 Blueprint 相依；名稱統一為 ForbiddenError | 每張圖重新渲染並人工檢視 | 設計圖_邏輯設計與細部設計.md | 【待填】 |
| 2026-10-28 | 設計：耦合與內聚審查 | Claude（對話） | 依耦合與內聚等級審查 Service 設計，並把修正套用到全部規格與設計圖 | 先前由 AI 產出的 D3、D6 有 13 個問題，例如付款模組直接修改訂單狀態（內容耦合）、`by_admin` 旗標（控制耦合）、狀態轉換分散 5 處（低內聚）、管理員部分退款繞過訂單模組（共用耦合） | 組長要求以耦合與內聚重新審查；組內決定 C1～C13 全部在寫程式前套用：BookingService 成為訂單唯一入口、新增 Booking.transition()、PricingPolicy／RefundPolicy、拆分帳號 Service、DTO、Clock；同步更新 ARCHITECTURE、CLAUDE.md、SCHEMA、PRD 與 14 張圖 | 比對修正前後相依圖與指標（PaymentService 相依 2 → 0、改狀態位置 5 → 1）；文件交叉檢查腳本；重新渲染所有受影響的圖 | 設計審查_耦合與內聚.md、ARCHITECTURE.md、CLAUDE.md、設計圖 | 【待填】 |
| 2026-10-28 | 設計：規格審查 | Claude（主對話撰寫）＋獨立 Claude agent（審查） | 由另一個未參與撰寫的 agent 交叉審查 PRD、SCHEMA、ARCHITECTURE、BMAD 指南 | 撰寫者自己檢查時未發現的 16 個問題，例如：付款冪等鍵在加鎖前查詢會有併發漏洞、改期重送會被次數限制擋下、管理員改期的價差由誰支付未定義、錯誤碼清單不完整、E5 漏列對 E2、E4 的相依 | 逐項修正文件並補上新規則（BR-18、19、20、21 等），新決定列入確認稿請全組確認 | 修正後重新執行文件交叉檢查腳本（FR／BR 編號、資料表欄位名稱）與 Mermaid 渲染 | PRD.md、SCHEMA.md、ARCHITECTURE.md | 【待填】 |
| 2026-10-28 | 實作：初版後端、前端與測試 | Claude Code（Sonnet 5.5） | 依實作前確認稿與 D3 類別圖實作 Flask 後端（16 個 Model、15 個 Service、6 個 Blueprint、排程、種子資料）、React 前端（消費者端與後台）、pytest／Vitest 測試、Docker Compose；補上 Use Case 圖與需求追溯表 | 實作過程自行修正：欄位名稱 `date` 與型別 `date` 同名使 Pydantic 無法解析型別；`Mapped[int]` 使主鍵變成 INT 而非規格的 BIGINT；模型檔名 `types.py` 遮蔽標準函式庫。**待人工審查**：所有需資料庫的測試（Service、API、併發）在撰寫當下尚未對實際 PostgreSQL 執行；`docs/用例圖與程式追溯.md` 第 4、5 節列出與設計圖不同及自行判斷之處 | 以 `ruff`、`tsc --strict`、ESLint、`vite build` 與不需資料庫的 61 個後端單元測試、6 個前端測試驗證；建立資料表的 DDL 與 `docs/sql/schema.sql` 比對一致 | 純函式與模型測試已通過；資料庫測試須於有 PostgreSQL 16 的環境執行 `pytest` 後補記結果 | backend/、frontend/、docs/用例圖與程式追溯.md | 【待填】 |
| 2026-11-05 | 設計：第四層重構（Strategy＋Factory＋Adapter） | Claude Code（Sonnet 5.5） | 依老師要求與講義，先做架構診斷（只讀不改），再重構：金流 Adapter＋註冊表 Factory、退款 RefundPolicy Strategy、Google IdentityProvider Adapter、訂單規則集中（booking_rules）、窄版 BookingRepository；補架構測試與文件、圖 | 診斷報告初版的錯誤：（1）講義 PDF 文字擷取失敗時，自行推測 C1～C5 的定義，與講義實際不同；（2）建議新增 ports/ 與 Protocol，那是講義第 5 層的做法；（3）重構後文件稱「新增付款方式只需新增 Adapter 與一行 register」，實際資料庫 payments.method 有 CHECK 約束（ck_payments_method），還需 migration 與 SCHEMA.md 更新；（4）程式註解把待付款上限寫成 BR-03（實際為 BR-06）。真實 Google OAuth 路徑無法自動測試 | 組員貼上可讀的講義全文後重新對照並修正診斷與計畫；執行測試時發現資料庫約束；對照 PRD 修正 BR 編號 | 重構前後各跑 pytest（基準 191 通過、1 個既有失敗 test_nfr02；重構後 unit＋api＋concurrency 皆通過，仍只有該 1 個既有失敗）；新增架構測試檢查依賴規則；Mermaid 重新渲染 D3、D6、D7、D9、D12、L2、L3。前端與 e2e 未執行；偶發失敗（併發、照片上傳各出現過一次）未查出原因 | backend/app/adapters/、repositories/、policies/、services/、docs/ARCHITECTURE.md、設計圖 | 【待填】 |
| 2026-11-08 | 實作：空間詳情頁改版與種子資料擴充 | Claude Code（Sonnet 5.5） | 詳情頁改為照片 16:9 置頂、日期與時段面板固定右下角並可收合；首頁精選空間由 6 個改為 12 個；種子資料擴充至 50 筆空間，並加入 Pexels 實景照片（依類型輪替、同類型封面不重複），seed 可重跑補足資料；事後同步 ARCHITECTURE、PRD、README | 【待組員補填】 | 【待組員補填】 | 前端 tsc／ESLint／Vitest、後端 pytest、e2e 均未執行（本紀錄撰寫時未驗證）；僅對照 commit f8fcf06 與文件 | frontend/src/pages/SpaceDetailPage.tsx、HomePage.tsx、backend/seed.py、backend/seed_photos/、docs/ARCHITECTURE.md、docs/PRD.md、README.md | 【待填】 |
| 2026-11-18 | 設計：D7 循序圖同步 | Claude Code（Sonnet 5.5） | 組員指出 D7（取消並退款）循序圖未隨 BookingRepository 更新；在 BookingService 與 RefundPolicy 之間加入 BookingRepository，訂單的讀取、鎖定（get、get_locked）、flush、commit 改經它轉給 PostgreSQL，並以 Mermaid 重新渲染為 PNG；D3 的 BookingRepository 補列 flush、commit、rollback | 第一次只改了 Mermaid 原始碼，沒有產出圖檔，組員回報「還是錯的」；方法名稱 get、get_locked、flush、commit 是參考 D5 推定，非實際程式碼核對 | 組員看圖後指出；改用本機 Chrome 渲染並輸出 PNG | 以渲染後的圖人工檢視；程式碼與測試未執行 | docs/設計圖_邏輯設計與細部設計.md、docs/圖檔/D7_循序圖_取消並退款_更新版.png | 【待填】 |
