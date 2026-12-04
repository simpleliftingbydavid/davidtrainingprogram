# Quyền thêm món theo từng học viên

David chọn cho mỗi học viên một trong 3 mức thêm món, kèm số lần chụp nhãn mỗi ngày.

| Mức | Học viên được làm gì |
|---|---|
| **Cơ bản** | Chỉ chọn món có sẵn và **Báo David thêm** món còn thiếu. Không lưu "Món của tôi" mới, không thêm sản phẩm, không chụp nhãn. Món đã lưu trước đó vẫn tìm và ghi được, xoá được. |
| **Tiêu chuẩn** (mặc định) | Như trước đây: lưu "Món của tôi", thêm sản phẩm đóng gói theo nhãn, chụp nhãn. |
| **Mở rộng** | Như Tiêu chuẩn, thêm **Món tự ước tính**: học viên tự nhập calo, đạm, carb, béo cho 1 khẩu phần. Món dùng được ngay, có dấu "Tự ước tính". |

**Chụp nhãn mỗi ngày:** Tắt, 10 lần hoặc 20 lần. Mặc định là 10 lần. Mức Cơ bản luôn tắt chụp nhãn.

Học viên David chưa chỉnh gì thì ở mức Tiêu chuẩn với 10 lần chụp, giống hệt trước đây.

## Việc David cần làm (một lần)

Code web đã lên Vercel. Còn 2 phần chạy trên Firebase, David deploy từ máy mình bằng PowerShell:

```powershell
cd $HOME\davidtrainingprogram
git pull
firebase deploy --only firestore:rules --project david-training-program
$env:FUNCTIONS_DISCOVERY_TIMEOUT=120
firebase deploy --only functions:readFoodLabel --project david-training-program
```

Mỗi lệnh deploy báo `Deploy complete!` là xong.

1. **Luật dữ liệu (firestore.rules)** chặn thật theo mức quyền. Học viên không tự nâng quyền được, kể cả khi sửa app.
   Chưa deploy phần này thì David bấm **Lưu quyền thêm món** sẽ thấy "Chưa lưu được". Học viên vẫn dùng app như cũ.
2. **Hàm đọc nhãn (readFoodLabel)** đọc số lần chụp của từng học viên ngay trên máy chủ.
   Chưa deploy phần này thì mọi người vẫn bị giới hạn ở 10 lần/ngày như cũ.

## Cách đặt mức quyền cho một học viên

1. Trang **Học viên** → **Tổng quan học viên** → bấm vào tên học viên.
2. Mở thẻ **Cài đặt dinh dưỡng** → kéo xuống mục **Quyền thêm món**.
3. Chọn mức và số lần chụp nhãn → bấm **Lưu quyền thêm món**.
4. Học viên thấy thay đổi khi mở lại trang Dinh dưỡng.

Khi mức khác mặc định, dòng tóm tắt của thẻ ghi thêm, ví dụ "Thêm món: Mở rộng".

## Học viên ở mức Mở rộng thấy gì

- Tìm một món không có → có thêm nút **Tự ước tính “tên món”**, cạnh nút **Báo David thêm**.
  Bấm vào thì form mở sẵn, đã điền tên món.
- Hoặc bấm **+ Thêm món** → **+ Sản phẩm / món tự ước tính** → chọn **Món tự ước tính**.
- Nhập tên món, lượng 1 khẩu phần (g hoặc ml) và 4 số cho khẩu phần đó.
  App quy số về 100 g/ml để lưu. Học viên ghi món theo đúng lượng mình ăn.
- App chặn số vô lý: calo quá thấp hoặc quá cao so với đạm, carb, béo (4/4/9 kcal mỗi gram).
  Giới hạn được nới rộng để đồ có cồn như bia vẫn nhập được.

## David thấy món tự ước tính ở đâu

- **Báo cáo dinh dưỡng của học viên:**
  - món ghi theo dạng "400 g · tự ước tính";
  - calo trong ngày có dấu "≈", như khi có món ăn ngoài.
- **Trang Món theo nhãn, mục "Học viên đã thêm":** món có nhãn "Tự ước tính".

## Đưa món vào kho chung

Trên trang **Món theo nhãn**, mục **Học viên đã thêm**, bấm **Chia sẻ cho mọi học viên**:

- Món được chép vào danh sách chung. Mọi học viên của David đều tìm thấy.
- Bản của học viên giữ nguyên.
- Món đã có trong danh sách chung (cùng tên, hãng, đơn vị) thì không hiện nút nữa, nên không tạo trùng.
- App ghi lại món chung được chép từ học viên nào, món nào.
- Món tự ước tính vẫn giữ dấu "Tự ước tính" sau khi chép.
  David bấm **Sửa** và **Lưu** món đó (sau khi đã kiểm số) thì dấu này mất.

## Lỗi hay gặp

| Thấy gì | Nguyên nhân | Cách xử lý |
|---|---|---|
| David lưu quyền thì báo "Chưa lưu được…" | Chưa deploy firestore.rules | Chạy lệnh deploy rules ở trên |
| Học viên vẫn thấy nút cũ sau khi David đổi mức | Trang của học viên chưa tải lại | Học viên đóng hẳn app hoặc tải lại trang Dinh dưỡng |
| Học viên báo "Chức năng chụp nhãn đang tắt…" | David đặt chụp nhãn **Tắt**, hoặc mức **Cơ bản** | Đổi lại nếu muốn; học viên vẫn nhập tay được |
| Đặt 20 lần mà học viên vẫn bị chặn ở 10 lần | Chưa deploy hàm readFoodLabel | Chạy 2 dòng deploy hàm ở trên |
| Học viên báo "Calo thấp/cao hơn nhiều so với đạm, carb, béo" | Gõ nhầm số (thiếu/thừa số 0) | Kiểm tra lại 4 số trên 1 khẩu phần |
| Học viên ở mức Cơ bản không sửa được sản phẩm cũ | Đúng thiết kế: Cơ bản không thêm, không sửa | Vẫn xoá được; muốn sửa thì đổi lên Tiêu chuẩn |

## Giới hạn

- Thay đổi mức quyền không báo đẩy cho học viên; học viên thấy khi mở lại trang Dinh dưỡng.
- Hạ mức không xoá món cũ của học viên. Món cũ vẫn tìm và ghi được, chỉ không thêm hay sửa được nữa.
- Kiểm tra calo theo đạm, carb, béo chỉ áp dụng cho món tự ước tính. Sản phẩm theo nhãn vẫn theo số in trên nhãn.
