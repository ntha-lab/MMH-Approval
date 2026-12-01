// ============================================================
// MMH APPROVAL API — cấu hình
// Gom các luồng phê duyệt (Công tác, Hàng mẫu) vào 1 web app.
// Thêm luồng mới: khai báo 1 mục trong SOURCES + viết hàm đọc/duyệt trong Sources.js.
// ============================================================

/** Người phê duyệt (Director) — app thao tác thay mặt người này; email gửi từ tài khoản deploy API. */
const APPROVERS = ['nt.ha@manimedicalhanoi.com'];

const PRIMARY_DOMAIN = 'manimedicalhanoi.com';
const ALT_DOMAIN = 'mani.inc';
const SENDER_NAME = 'MMH Approval';

const SOURCES = {
  trip: {
    label: 'Công tác',
    spreadsheetId: '15dAQYOG1aJRX-jByVmRFeSFOIPRtdVW7wDvwC_nxJUA',
    sheetName: 'MMH Travel report',
    firstDataRow: 5,            // dòng 3 = tiêu đề, dòng 4 = gợi ý "Auto/Choose"
    parentFolderId: '1HMrQ4xZWSEUIvD7varHG-m4s4nOKpX1o', // giống CONFIG.PARENT_FOLDER_ID của script Công tác
    // số cột (A=1)
    col: {
      NO: 2, MONTH: 3, PIC: 4, START: 5, FINISH: 6, DAYS: 7, DEST: 8, CO: 9, PURPOSE: 10,
      EXPECTED: 11, COST: 12, TOTAL_COST: 13, SCHEDULE: 14, EQUIPMENT: 15, FOLDER_NAME: 16,
      FOLDER_LINK: 17, RESULT: 18, STATUS: 19, COMMENT: 20,
      EMAIL_PIC: 25, EMAIL_2: 26, EMAIL_3: 27, EMAIL_CC: 28
    },
    status: { APPROVED: 'Approved', REJECTED: 'Rejected' }
  },
  sample: {
    label: 'Hàng mẫu',
    spreadsheetId: '1qoMcP-xdiaRzMvwCw4WSZmaWyDTgKnsq2QPNe4X5AzU',
    sheetGid: 1348114428,       // tab "SAMPLE FY66 - MKT"
    firstDataRow: 2,
    col: {
      NO: 2, TYPE: 3, MATERIAL: 4, DESC: 5, UNIT: 6, QTY: 8, MONTH: 9, PURPOSE: 10,
      PURPOSE_TYPE: 11, CUSTOMER: 12, ADDRESS: 14, PIC: 15, PARTNER: 18, STATUS: 28,
      MGR_COMMENT: 29, DIR_COMMENT: 30, PRICE: 32, TOTAL: 33, LAST: 34
    },
    status: {
      SENT: 'Already sent proposal email',
      HOD_APPROVED: 'Approved by HOD & waiting for Director approval',
      HOD_REJECTED: 'Rejected by HOD',
      DIR_APPROVED: 'Approved by Director',
      DIR_REJECTED: 'Rejected by Director'
    },
    // giống script Hàng mẫu v5.6
    hodEmails: ['tt.tuyen@manimedicalhanoi.com', 'vtt.hoa@manimedicalhanoi.com'],
    stockEmails: ['mmh.backoffice1@manimedicalhanoi.com'],
    emailMap: {
      'nt.ha@manimedicalhanoi.com': 'Nguyen Ha',
      'tt.tuyen@manimedicalhanoi.com': 'Tuyen',
      'vtt.hoa@manimedicalhanoi.com': 'Hoa',
      'mmh.backoffice1@manimedicalhanoi.com': 'Hau',
      'mmh.backoffice@manimedicalhanoi.com': 'Dam Ha',
      'mmh.order@manimedicalhanoi.com': 'Dam Viet',
      'mmh.hanoi1@manimedicalhanoi.com': 'Ngoc',
      'marketing.mmh@manimedicalhanoi.com': 'Thuong',
      'marketing.mmh2@manimedicalhanoi.com': 'Trang',
      'marketing.mmh1@manimedicalhanoi.com': 'Duc Anh',
      'mmh.product@manimedicalhanoi.com': 'Giang',
      'mmh.admin@manimedicalhanoi.com': 'Quynh Anh',
      'mmh.danang@manimedicalhanoi.com': 'Vinh',
      'mmh.hanoi@manimedicalhanoi.com': 'Minh Viet',
      'mmh.saigon@manimedicalhanoi.com': 'Phuong',
      'mmh.hanoi2@manimedicalhanoi.com': 'Viet Ha',
      'mmh.saigon2@manimedicalhanoi.com': 'Khang',
      'ntt.hang@manimedicalhanoi.com': 'Hang',
      'manithailand@manimedicalhanoi.com': 'Dao',
      'manithailand2@manimedicalhanoi.com': 'Somchai',
      'manithailand1@manimedicalhanoi.com': 'Sui'
    }
  }
};
