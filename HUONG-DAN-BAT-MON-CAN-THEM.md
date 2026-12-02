# Bật "Món học viên cần thêm"

Tính năng: học viên tìm món ở trang Dinh dưỡng mà app không có thì bấm **Báo David thêm "…"**
(kèm ghi chú ngắn nếu muốn). David thấy yêu cầu ở trang **Món theo nhãn** (mục "Món học viên cần thêm")
và số món đang chờ trên chuông 🔔 ở trang coach.

Code web đã lên Vercel. Phần còn thiếu là **luật dữ liệu (firestore.rules)**: chưa deploy thì học viên
bấm gửi sẽ thấy "Chưa gửi được", và David không đọc được yêu cầu.

## Việc David cần làm (một lần)

Trên máy của David, trong thư mục dự án (đã `firebase login`):

```bash
git pull
firebase deploy --only firestore:rules --project david-training-program
```

Thấy `Deploy complete!` là xong. Không cần deploy Cloud Functions cho tính năng này.

## Kiểm tra nhanh

1. Đăng nhập tài khoản học viên thử → Dinh dưỡng → Thêm món → gõ một món chắc chắn không có
   (VD: "bánh ít lá gai") → bấm **Báo David thêm “…”** → **Gửi David**. Thấy "Đã gửi David…".
2. Đăng nhập tài khoản David → chuông 🔔 hiện "Món học viên cần thêm (1)" → bấm vào → trang Món theo nhãn.
3. Bấm **Đã thêm** (hoặc **Bỏ qua**), có thể gõ lời nhắn. Học viên mở lại trang Dinh dưỡng sẽ thấy dòng báo.

## Giới hạn

- Mỗi học viên: tối đa 10 yêu cầu/ngày; cùng một món không gửi lại khi còn chờ hoặc trong 7 ngày.
- Không có thông báo đẩy (push); David xem qua chuông và trang Món theo nhãn.
- Học viên không sửa/xoá được yêu cầu đã gửi; David chỉ đổi được trạng thái và lời nhắn.
