// Từ điển tiếng Việt. Mỗi key có một câu ở i18n-en.js (test i18n kiểm tra hai file cùng bộ key).
// Chữ ở đây phải trùng đúng chữ đang viết sẵn trong HTML, để trang tiếng Việt không đổi.
import home from './i18n-vi-home.js';
import workout from './i18n-vi-workout.js';
import program from './i18n-vi-program.js';
import history from './i18n-vi-history.js';
import progress from './i18n-vi-progress.js';
import habits from './i18n-vi-habits.js';
import nutrition from './i18n-vi-nutrition.js';
import foods from './i18n-vi-foods.js';

import coach from './i18n-vi-coach.js';
const BASE = {
  // Chung
  'lang.label': 'Ngôn ngữ',
  'lang.laterNote': 'Đã đổi ngôn ngữ. Phần bạn đang nhập được giữ nguyên; cả trang sẽ đổi khi bạn mở lại trang.',
  'err.permission': 'Tài khoản chưa được phép làm việc này. Đăng nhập lại rồi thử lại; nếu vẫn lỗi, báo David.',
  'err.offline': 'Mạng đang chập chờn. Kiểm tra kết nối rồi thử lại.',
  'err.notFound': 'Không còn thấy dữ liệu này, có thể đã bị xoá. Tải lại trang rồi thử lại.',
  'err.generic': 'Có lỗi chưa rõ. Thử lại; nếu vẫn lỗi, chụp màn hình gửi David.',
  'date.weekday.0': 'Chủ nhật',
  'date.weekday.1': 'Thứ Hai',
  'date.weekday.2': 'Thứ Ba',
  'date.weekday.3': 'Thứ Tư',
  'date.weekday.4': 'Thứ Năm',
  'date.weekday.5': 'Thứ Sáu',
  'date.weekday.6': 'Thứ Bảy',
  'date.short.0': 'CN',
  'date.short.1': 'T2',
  'date.short.2': 'T3',
  'date.short.3': 'T4',
  'date.short.4': 'T5',
  'date.short.5': 'T6',
  'date.short.6': 'T7',

  // Nhóm cơ (muscle-labels.js)
  'muscle.chest': 'Ngực',
  'muscle.back': 'Lưng',
  'muscle.shoulders': 'Vai',
  'muscle.biceps': 'Tay trước',
  'muscle.triceps': 'Tay sau',
  'muscle.quads': 'Đùi trước',
  'muscle.hamsGlutes': 'Đùi sau & Mông',
  'muscle.calves': 'Bắp chân',
  'muscle.abs': 'Bụng',

  // Khung app: điều hướng, menu tài khoản
  'shell.nav.label': 'Điều hướng chính',
  'shell.nav.home': 'Trang chủ',
  'shell.nav.training': 'Tập luyện',
  'shell.nav.nutrition': 'Dinh dưỡng',
  'shell.nav.habits': 'Thói quen',
  'shell.nav.progress': 'Tiến trình',
  'shell.nav.review': 'Cần xem lại',
  'shell.nav.programs': 'Giáo án',
  'shell.nav.students': 'Học viên',
  'shell.tool.exerciseReview': 'Duyệt bài tập mới',
  'shell.tool.dosePlanner': 'Bộ dựng giáo án',
  'shell.tool.programLibrary': 'Thư viện giáo án',
  'shell.tool.templates': 'Mẫu giáo án',
  'shell.tool.coachDishes': 'Món gợi ý',
  'shell.tool.labelFoods': 'Món theo nhãn',
  'shell.tool.mealPlanIntake': 'Câu hỏi Meal Plan',
  'shell.tool.nutritionReview': 'Duyệt dữ liệu dinh dưỡng',
  'shell.paused.title': 'Tính năng dinh dưỡng đang tạm ngưng.',
  'shell.paused.copy': 'Dữ liệu cũ vẫn được giữ.',
  'shell.paused.backHome': 'Về Trang chủ',
  'shell.paused.backCoach': 'Về danh sách học viên',
  'shell.tool.overview': 'Tổng quan học viên',
  'shell.tools.label': 'Công cụ',
  'shell.collapse': 'Thu gọn',
  'shell.collapse.aria': 'Thu gọn thanh công cụ',
  'shell.account.open': 'Mở menu tài khoản',
  'shell.account.title': 'Tài khoản',
  'shell.account.version': 'Phiên bản',
  'shell.account.logout': 'Đăng xuất',

  // Hộp thoại dùng chung
  'dialog.ok': 'Đồng ý',
  'dialog.cancel': 'Huỷ',
  'dialog.gotIt': 'Đã hiểu',

  // Đăng nhập
  'login.pageTitle': 'Đăng nhập — David Coaching',
  'login.title': 'Quay lại tập tiếp.',
  'login.lede': 'Theo dõi buổi tập, cân nặng và những điều chỉnh David dành riêng cho bạn.',
  'login.email': 'Email',
  'login.password': 'Mật khẩu',
  'login.submit': 'Đăng nhập',
  'login.submitting': 'Đang đăng nhập…',
  'login.checking': 'Đang kiểm tra tài khoản…',
  'login.noAccount': 'Tài khoản chưa được thiết lập trong hệ thống. Liên hệ David để được thêm vào.',
  'login.checkFailed': 'Chưa thể kiểm tra tài khoản lúc này. Hãy kiểm tra mạng rồi thử lại.',
  'login.failed': 'Đăng nhập thất bại — kiểm tra lại email/mật khẩu.',
  'login.foot': 'Mỗi kế hoạch đều được David xem lại trước khi gửi.',
};

// Từng khu nằm ở file riêng (i18n-vi-<khu>.js) cho dễ sửa; trang nào cũng nạp đủ.
export default { ...BASE, ...home, ...workout, ...program, ...history, ...progress, ...habits, ...nutrition, ...foods, ...coach };
