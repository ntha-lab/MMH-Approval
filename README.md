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
│ App MMH Approval │ ───────▶ │ app/index.html│ ──────▶ │ Cổng API "approval-api" │ ─▶│ Google Sheet │
└──────────────────┘          └───────────────┘ + mã    │ (repo MMH-BACK-END)     │   │ + gửi email  │
                                                truy cập └────────────────────────┘   └──────────────┘
```

Google Cloud của công ty đang tắt, nên app không đăng nhập Google trực tiếp mà đi qua một cổng API nhỏ chạy
trong Apps Script (code ở repo **MMH-BACK-END**, thư mục `approval-api/`). Cổng chạy bằng tài khoản Director,
và chỉ trả lời khi app gửi đúng **mã truy cập** (`APP_KEY`, lưu trong Thuộc tính tập lệnh của project Apps Script).

Khi bấm **Duyệt / Từ chối**, cổng API làm giống các script gốc: đọc lại trạng thái, ghi Sheet trước, rồi gửi email.
- Công tác: ghi S (`Approved`/`Rejected`) + T (ghi chú); khi duyệt tạo thư mục báo cáo trong Drive và gắn link vào Q;
  email cho PIC, CC các email ở cột Z/AA/AB.
- Hàng mẫu: ghi AB (`Approved by Director`/`Rejected by Director`) cho mọi dòng cùng No; từ chối ghi lý do vào AD;
  email To PIC + HOD, CC kho.

## Mã nguồn
```
app/index.html          giao diện (gọi cổng API)
app/config.js           MMH_API_URL — link /exec của cổng API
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
Sửa cổng API ở MMH-BACK-END/approval-api: thêm cấu hình vào `SOURCES` (Config.js), viết `<key>Read_` / `<key>Decide_`
trong Sources.js, khai báo trong `getInbox` / `decide` (Code.js). App tự hiện tab mới.
