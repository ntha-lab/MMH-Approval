# MMH Approval Hub

Web app (Google Apps Script) gom các luồng phê duyệt của MMH vào một trang:

| Luồng | File Google Sheet | Director duyệt khi |
|---|---|---|
| Công tác | Vietnam - Business trip Approval and Report | cột S (Approval Status) còn trống |
| Hàng mẫu | Vietnam MKT,BACK - Approval sample request | cột AB = `Approved by HOD & waiting for Director approval` |

Khi bấm **Duyệt / Từ chối**, web app làm giống các script gốc: ghi trạng thái vào Sheet trước, rồi gửi email.
- Công tác: ghi S (`Approved`/`Rejected`) + T (ghi chú); khi duyệt tạo thư mục báo cáo trong Drive và gắn link vào cột Q; email cho PIC, CC Director/HOD/CC.
- Hàng mẫu: ghi AB (`Approved by Director`/`Rejected by Director`) cho mọi dòng cùng No; từ chối ghi lý do vào AD; email To PIC + HOD, CC kho.

Chỉ email trong `APPROVERS` (src/Config.js) mới mở và duyệt được.

## Mã nguồn
```
src/appsscript.json  # web app: chạy bằng quyền người deploy, mở cho tên miền công ty
src/Config.js        # ID các Sheet, cột, trạng thái, người duyệt
src/Code.js          # doGet, getInbox(), decide()
src/Sources.js       # đọc/ghi từng luồng (trip, sample)
src/Index.html       # giao diện
```
Thêm luồng mới: thêm 1 mục trong `SOURCES` (Config.js) và 2 hàm `<key>Read_` / `<key>Decide_` trong Sources.js, đăng ký trong `getInbox`/`decide`.
