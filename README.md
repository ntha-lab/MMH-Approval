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
- So với các khoản cùng nhóm (KOL/báo cáo viên, khách sạn, sự kiện, vé máy bay…) đã duyệt 13 tháng qua; nếu cao nhất và vượt trung vị >30%
  thì báo ⚠ và hiện 3 khoản tương tự gần nhất để tham khảo.

## Số trên biểu tượng app & thông báo
- Số đề xuất chờ duyệt hiện trên tiêu đề tab và trên biểu tượng app đã cài/ghim (máy tính Chrome/Edge; iPhone cần bật 🔔).
- App tự kiểm tra lại mỗi 5 phút khi đang mở; có đề xuất mới thì hiện thông báo (bấm 🔔 để cho phép).

## Mã nguồn
```
app/index.html          giao diện
app/data.js             backend dùng, cột, trạng thái, logic đọc/duyệt/gửi mail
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
