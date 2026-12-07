# MMH Approval

App phê duyệt của MMH, chạy trên GitHub Pages và cài được lên điện thoại như một app (PWA).
Link: https://ntha-lab.github.io/MMH-Approval/

Gom các luồng duyệt vào một chỗ:

| Luồng | File Google Sheet | Hiện trong "Chờ tôi duyệt" khi |
|---|---|---|
| Công tác | Vietnam - Business trip Approval and Report | cột S (Approval Status) còn trống, chuyến trong 90 ngày gần đây |
| Hàng mẫu | Vietnam MKT,BACK - Approval sample request | cột AB = `Approved by HOD & waiting for Director approval` |

## Cách hoạt động

```
Điện thoại / máy tính            GitHub Pages               Google (Apps Script)
┌──────────────────┐  mở app  ┌───────────────┐  JSON   ┌────────────────────────┐   ┌──────────────┐
│ App MMH Approval │ ───────▶ │ app/index.html│ ──────▶ │ Cổng chung MMH Gateway  │ ─▶│ Google Sheet │
└──────────────────┘          └───────────────┘ + mã    │ (repo MMH-BACK-END)     │   │ + gửi email  │
                                                truy cập └────────────────────────┘   └──────────────┘
```

Google Cloud của công ty đang tắt, nên app đi qua **cổng chung MMH Gateway** — một Apps Script dùng chung cho
mọi app (code ở repo **MMH-BACK-END**, thư mục `gateway/`). Cổng biết mọi backend trong `projects.json`, chạy bằng
tài khoản Director, và chỉ trả lời khi app gửi đúng **mã truy cập** (`APP_KEY`).
Logic duyệt nằm ở `app/data.js`; cổng chỉ cung cấp thao tác chung (đọc/ghi ô, gửi mail, tạo thư mục).

Khi bấm **Duyệt / Từ chối**, app làm giống các script gốc: đọc lại trạng thái, ghi Sheet trước, rồi gửi email.
- Công tác: ghi S (`Approved`/`Rejected`) + T (ghi chú); khi duyệt tạo thư mục báo cáo trong Drive và gắn link vào Q;
  email cho PIC, CC các email ở cột Z/AA/AB.
- Hàng mẫu: ghi AB (`Approved by Director`/`Rejected by Director`) cho mọi dòng cùng No; từ chối ghi lý do vào AD;
  email To PIC + HOD, CC kho.

## Định mức chi phí (nút 📏 Định mức)
App so từng dòng chi phí chờ duyệt với **Quy định phí công tác MMH-002** (sửa đổi 01/11/2024) và **cảnh báo** khi vượt
(nhãn ⚠ trên dòng, khung vàng khi mở chi tiết, nút lọc "⚠ Vượt định mức", hỏi lại trước khi duyệt). App không tự từ chối.

- Bảng định mức nằm trong Sheet **MMH Approval Rules - Định mức chi phí** (backend `approval-rules` trong MMH-BACK-END):
  tab `Dinh muc` (mỗi dòng 1 định mức) và tab `Chuc danh` (PIC → Giám đốc / Trưởng phòng / Nhân viên; chưa có tên = Nhân viên).
- Sửa ngay trong app (📏 Định mức → sửa → **Lưu**) hoặc sửa thẳng trên Sheet.
- Chỉ so **đơn giá** khi dòng ghi theo ngày/đêm (vd `4 day × 500.000`); dòng ghi "1 lần" cho cả chuyến không bị so.
- Công tác nước ngoài so theo USD (cột quy đổi USD – AP của file chi phí), chừa 2% chênh lệch tỷ giá.

## Rà soát trước khi duyệt (chi phí)
App tự đối chiếu ngầm và **chỉ đưa ra điểm bất thường**: ⛔ Rủi ro cao · ⚠ Cần xem · ✓ Rủi ro thấp (bấm vào dòng để xem).
- Định mức MMH-002 (tab `Dinh muc`, `Chuc danh` của Sheet định mức).
- **Chi phí công tác bắt buộc có chuyến công tác ĐÃ DUYỆT** trên file Business trip (cùng người hoặc đi cùng; khớp theo ngày ghi trong
  nội dung, nếu không có ngày thì theo nơi đến ±60 ngày). Chuyến chưa duyệt / bị từ chối / không có → ⛔.
- Số ngày/đêm khai so với ngày ghi trong nội dung; SL × đơn giá = thành tiền; loại chi phí (cột O) khớp nội dung (tab `Phan loai`);
  ngày cần / tháng ghi nhận bất thường; tạm ứng (nhắc quyết toán).
- Trùng lặp với khoản đã duyệt / đang chờ ở **mọi file chi phí** — chỉ khi cùng số tiền và cùng người / nội dung gần như y hệt / số lẻ hiếm,
  không khác nơi đến, ngày đi, "tháng N" (công tác phí theo mức chuẩn trùng nhau là bình thường).
- **Đối tác hợp tác** (file "202603 KOL - PARTNER COOPERATION EXPENSE", tab CHI PHÍ HỢP TÁC — đọc trực tiếp, cập nhật là app dùng ngay;
  từ khoá nhận diện & mức tối đa ở tab `Doi tac` của Sheet định mức): khoản chi nhắc tên đối tác → hiện quy định đã thoả thuận,
  ⚠ vượt mức tối đa / sự kiện, ⚠ đối tác không xuất hoá đơn; phí KOL / sự kiện nhắc tên bác sĩ có trong bảng → nhắc đối tác hợp tác tương ứng.
- So với các khoản cùng nhóm (KOL/báo cáo viên, khách sạn, sự kiện, vé máy bay…) đã duyệt 13 tháng qua; nếu cao nhất và vượt trung vị >30%
  thì báo ⚠ và hiện 3 khoản tương tự gần nhất để tham khảo.

## 🧾 Thực tế vs duyệt · 📊 Tổng quan (Director: tất cả · HOD: nhóm mình)
- **Thực tế**: chứng từ Director đã duyệt (13 tháng) — so Amount Approval (AJ) với Actual Amount (V):
  ⛔ thực tế **vượt** duyệt · 🔽 tiêu **ít hơn** (cũng cần review) · ⏰ **quá ngày cần** (N) mà chưa nhập thực tế; kèm tình trạng
  thanh toán (Z), chứng từ gốc (AA), kế toán (AB). Bấm vào dòng để xem từng dòng chi phí.
- **Tổng quan**: theo nhóm HOD → thành viên: đã duyệt, thực tế, chênh lệch, đang chờ duyệt, quá hạn, loại chi phí nhiều nhất;
  chọn tháng này / tháng trước / quý / năm tài chính / 13 tháng (theo tháng ghi nhận AM).

## 💰 Ngân sách · 📈 P&L (MMH Budget FY68)
Theo MMH-SOP-012. Thiết kế đầy đủ ở repo **MMH-BUDGET** (private). App chỉ gọi cổng chung theo backend key, không chứa ID file.
- **Quyền** (tab `Quyen ngan sach` của Sheet định mức — cổng chung tự lọc): Budget Owner chỉ thấy **file mình**;
  chỉ General Director và Back Office Manager thấy **MMH BUDGET (tổng)** và **P&L**. Không có dòng trong tab = không thấy menu Ngân sách.
- **Báo cáo Budget vs F/A** (tab `Report`): theo tháng · quý · nửa năm · cả kỳ · lũy kế; Management type → Expense type → từng tháng;
  F/A = Actual tháng đã qua, = Forecast tháng này & tới; Gap = F/A − Budget. Dòng **gap > 10% và > 500 USD** chưa giải thích → ⚠;
  Owner **ghi giải thích** ngay trên app (cột N tab Report của file phòng ban). "Chi tiết" = Budget / Forecast / Actual (Bravo) / Approval (PO) Detail.
- **Nhập Forecast** (tab `Forecast`, tháng hiện tại & các tháng tới): sửa số tiền nội tệ, tỷ giá, nội dung → **Lưu Forecast** ghi thẳng vào Sheet;
  tháng đã qua và ô công thức không sửa được. File tổng chỉ để xem.
- Nhắc kỳ: **ngày 7** giải trình Actual tháng trước + Forecast tháng này · **ngày 25** review lại Forecast tháng này.
- **P&L** (tab `MMH P&L Detail`, K USD): 9 chỉ tiêu, Budget / F/A / Gap / % DS / **FY67 cùng kỳ** / YoY; xem theo chỉ tiêu hoặc theo tháng;
  bấm SG&A → sang Ngân sách (file tổng).

## Số trên biểu tượng app & thông báo
- Số đề xuất chờ duyệt hiện trên tiêu đề tab và trên biểu tượng app đã cài/ghim (máy tính Chrome/Edge; iPhone cần bật 🔔).
- App tự kiểm tra lại mỗi 5 phút khi đang mở; có đề xuất mới thì hiện thông báo (bấm 🔔 để cho phép).

## Người dùng & phân quyền
| Ai | Mã | Thấy / làm được |
|---|---|---|
| Director (nt.ha) | mã chung `APP_KEY` (hoặc mã cá nhân) | mọi thứ: Director duyệt, HOD duyệt (xem mọi chứng từ đang chờ HOD), đề xuất PO, định mức, 👥 người dùng |
| HOD (tt.tuyen, vtt.hoa) | mã cá nhân | chỉ chi phí **nhóm mình** đang chờ HOD (theo PIC_MAPPING của file chi phí), PO của chính mình, đề xuất PO |

- Danh sách người dùng: tab `Nguoi dung` của Sheet định mức (Email · Tên PIC · Vai trò · File chi phí · Mã băm · Ngày cấp).
- Director cấp / thu hồi mã trong app (👥 Người dùng). Mã chỉ hiện một lần; Sheet chỉ lưu SHA-256.
- Cổng chung tự kiểm quyền: mã HOD chỉ gọi được `me`, `xInbox`, `xHodDecide`, `xPoInfo`, `xPoAdd` — không đọc/ghi Sheet tuỳ ý.

## HOD duyệt & đề xuất PO (chi phí)
Làm **đúng như script gốc** của file "FY67 Expenses Approval" (logic bản v7, file Giang), chỉ đưa lên app:
- **HOD duyệt**: AH = Approved, AI = ghi chú, AJ = số tiền duyệt (mặc định = dự kiến) → email "[HOD Approved]" cho Director, CC PIC + HOD.
- **HOD từ chối** (bắt buộc lý do): AH = Rejected, AI = lý do, xoá "Proposed" (AD), bỏ khoá (AL) → email "[HOD Rejected]" cho PIC, CC HOD.
- **Đề xuất PO**: ghi dòng mới vào tab Expense Approval của file người đề xuất (chỉ cột nhập tay; công thức giữ nguyên), rồi "Confirm Proposal":
  PIC kiêm HOD → tự duyệt cấp HOD, email Director · Director → tự duyệt cả 2 cấp, tạo thư mục chứng từ, email "[Director Expense Plan]" cho kế toán.
- Email gửi từ tài khoản chạy cổng chung (Director), tên người gửi "MMH Expense Approval".

## Mã nguồn
```
app/index.html          giao diện
app/data.js             backend dùng, cột, trạng thái, logic đọc/duyệt/gửi mail
app/team.js             HOD duyệt · PO của tôi · Đề xuất PO · Người dùng
app/budget.js           💰 Ngân sách (Báo cáo Budget vs F/A, Nhập Forecast, giải thích) · 📈 P&L
app/charts.js           Biểu đồ HTML/CSS theo MMH Brand (cột, thanh ngang, gap hai phía, thẻ Kỳ/Luỹ kế, outlook, cầu nối)
app/pl.js               Màn P&L FY68: chọn kỳ bằng chip (gộp quý/tháng), Kỳ chọn | Lũy kế, cầu nối lợi nhuận, CSV
app/logo.png            Logo MANI (navbar + footer)
app/config.js           MMH_API_URL — link /exec của cổng chung
app/manifest.webmanifest, sw.js, icon-*.png   để cài lên điện thoại
.github/workflows/pages.yml   tự đưa app/ lên GitHub Pages khi main thay đổi
```

## Đổi mã truy cập (khi nghi bị lộ)
Apps Script → ⚙️ Cài đặt dự án → Thuộc tính tập lệnh → sửa `APP_KEY` → Lưu. Mọi máy dùng mã cũ bị chặn ngay;
mở app, bấm ⚙ và nhập mã mới.

## Cài lên điện thoại
- iPhone (Safari): mở link → Chia sẻ → **Thêm vào MH chính**.
- Android (Chrome): mở link → ⋮ → **Cài đặt ứng dụng**.

## Thêm luồng duyệt mới
Đăng ký backend (Sheet + Apps Script) vào MMH-BACK-END như thường lệ — cổng tự biết. Rồi thêm cấu hình vào `CFG`
và hàm `<key>Read` / `<key>Decide` trong `app/data.js`, khai báo trong `READERS` / `DECIDERS`.
