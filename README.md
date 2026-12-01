# MMH Approval

App phê duyệt của MMH, cài được lên điện thoại như một app bình thường (PWA).
Gom các luồng duyệt vào một chỗ:

| Luồng | File Google Sheet | Hiện trong "Chờ tôi duyệt" khi |
|---|---|---|
| Công tác | Vietnam - Business trip Approval and Report | cột S (Approval Status) còn trống, chuyến trong 90 ngày gần đây |
| Hàng mẫu | Vietnam MKT,BACK - Approval sample request | cột AB = `Approved by HOD & waiting for Director approval` |

## Cách hoạt động

```
Điện thoại / máy tính                GitHub Pages                 Google
┌──────────────────┐   mở app   ┌──────────────────┐  JSON  ┌──────────────────────┐   ┌─────────────┐
│ App MMH Approval │ ─────────▶ │ app/index.html   │ ─────▶ │ Cổng API (Apps Script)│ ─▶│ Google Sheet │
└──────────────────┘            └──────────────────┘        │ apps-script-api/      │   │ + gửi email  │
                                                            └──────────────────────┘   └─────────────┘
```

- `app/` — giao diện (HTML), chạy trên GitHub Pages, cài được lên màn hình chính.
- `apps-script-api/` — cổng API nhỏ chạy trong Google Apps Script. Trang web trên GitHub không tự mở được
  Google Sheet hay gửi email, nên phải đi qua cổng này. Cổng có **mã truy cập** (APP_KEY) để người lạ không gọi được.

Khi bấm **Duyệt / Từ chối**, cổng API làm giống các script gốc: ghi trạng thái vào Sheet trước, rồi gửi email.
- Công tác: ghi S (`Approved`/`Rejected`) + T (ghi chú); khi duyệt tạo thư mục báo cáo trong Drive, gắn link vào Q;
  email cho PIC, CC các email ở cột Z/AA/AB.
- Hàng mẫu: ghi AB (`Approved by Director`/`Rejected by Director`) cho mọi dòng cùng No; từ chối ghi lý do vào AD;
  email To PIC + HOD, CC kho.

## Cài đặt (một lần)

### A. Cổng API trên Google
1. https://script.google.com → **Dự án mới**, đặt tên `MMH Approval API`.
2. Đưa 4 file trong `apps-script-api/` vào project (hoặc gửi Script ID cho Claude để đẩy tự động qua MMH-BACK-END).
3. ⚙️ **Cài đặt dự án → Thuộc tính tập lệnh → Thêm**: tên `APP_KEY`, giá trị là một mật khẩu dài tự đặt.
4. **Triển khai → Triển khai mới → Ứng dụng web**: *Thực thi với tư cách*: **Tôi**; *Ai có quyền truy cập*: **Bất kỳ ai**
   (an toàn vì mọi yêu cầu phải có APP_KEY). Bấm **Triển khai**, cho phép quyền, copy **URL ứng dụng web** (đuôi `/exec`).

### B. App trên GitHub Pages
1. Repo này → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. **Actions → Deploy app to GitHub Pages → Run workflow** (hoặc tự chạy khi `app/` thay đổi trên `main`).
3. Link app: `https://ntha-lab.github.io/MMH-Approval/`.

> GitHub Pages cho repo **private** cần gói GitHub trả phí (Team/Enterprise). Nếu tổ chức dùng gói Free,
> phải để repo public — code không chứa mật khẩu (APP_KEY chỉ nằm trong Google), nhưng có ID file Sheet và email nội bộ.

### C. Cài lên điện thoại
- **iPhone (Safari)**: mở link app → nút Chia sẻ → **Thêm vào MH chính**.
- **Android (Chrome)**: mở link app → menu ⋮ → **Cài đặt ứng dụng** / **Thêm vào màn hình chính**.
- Lần đầu mở: dán **Địa chỉ API** (bước A.4) và **Mã truy cập** (APP_KEY). App nhớ trên máy đó.

## Thêm luồng duyệt mới
Thêm 1 mục trong `SOURCES` (`apps-script-api/Config.js`), viết `<key>Read_` / `<key>Decide_` trong `Sources.js`,
khai báo trong `getInbox` / `decide` (`Code.js`). App tự hiện tab mới.
