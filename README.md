# MMH Approval

App phê duyệt của MMH, chạy trên GitHub Pages và cài được lên điện thoại như một app (PWA).
Link: https://ntha-lab.github.io/MMH-Approval/

Gom các luồng duyệt vào một chỗ:

| Luồng | File Google Sheet | Hiện trong "Chờ tôi duyệt" khi |
|---|---|---|
| Công tác | Vietnam - Business trip Approval and Report | cột S (Approval Status) còn trống, chuyến trong 90 ngày gần đây |
| Hàng mẫu | Vietnam MKT,BACK - Approval sample request | cột AB = `Approved by HOD & waiting for Director approval` |

## Cách hoạt động

Không có server. Người dùng bấm **Đăng nhập bằng Google** (email công ty); app dùng chính quyền của tài khoản đó
để đọc/ghi Google Sheet (Sheets API), tạo thư mục (Drive API) và gửi email (Gmail API) — giống như tự mở file Sheet.

Khi bấm **Duyệt / Từ chối**, app làm giống các script gốc: đọc lại trạng thái, ghi Sheet trước, rồi gửi email.
- Công tác: ghi S (`Approved`/`Rejected`) + T (ghi chú); khi duyệt tạo thư mục báo cáo trong Drive và gắn link vào Q;
  email cho PIC, CC các email ở cột Z/AA/AB.
- Hàng mẫu: ghi AB (`Approved by Director`/`Rejected by Director`) cho mọi dòng cùng No; từ chối ghi lý do vào AD;
  email To PIC + HOD, CC kho.

Chỉ email trong `CFG.approvers` (app/data.js) thấy nút Duyệt; người khác đăng nhập chỉ xem được (nếu có quyền xem file).

## Mã nguồn
```
app/index.html          giao diện
app/data.js             ID các Sheet, cột, trạng thái, logic đọc/duyệt/gửi mail
app/config.js           MMH_GOOGLE_CLIENT_ID (mã ứng dụng Google)
app/manifest.webmanifest, sw.js, icon-*.png   để cài lên điện thoại
.github/workflows/pages.yml   tự đưa app/ lên GitHub Pages khi main thay đổi
```

## Cài đặt một lần: mã ứng dụng Google (OAuth Client ID)
1. https://console.cloud.google.com → tạo project `MMH Approval` (bằng tài khoản công ty).
2. **APIs & Services → Library**: bật **Google Sheets API**, **Google Drive API**, **Gmail API**.
3. **OAuth consent screen**: User type **Internal**, tên app `MMH Approval`, email hỗ trợ của bạn → Save.
4. **Credentials → Create credentials → OAuth client ID** → loại **Web application**;
   *Authorized JavaScript origins*: `https://ntha-lab.github.io` → Create → copy **Client ID**.
5. Dán Client ID vào `app/config.js` (Claude làm được nếu bạn gửi Client ID — đây không phải mật khẩu).

## Cài lên điện thoại
- iPhone (Safari): mở link → Chia sẻ → **Thêm vào MH chính**.
- Android (Chrome): mở link → ⋮ → **Cài đặt ứng dụng**.

## Thêm luồng duyệt mới
Thêm cấu hình vào `CFG`, viết `<key>Read` / `<key>Decide` trong `app/data.js`, khai báo trong `READERS` / `DECIDERS`.
