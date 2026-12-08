# Nguồn dữ liệu dinh dưỡng chính thức để David duyệt món học viên thêm

Ngày tra cứu: 04/12/2026. File này chỉ để David đọc, chưa commit, chưa sửa code.

## 1. Tóm tắt

1. **Nguồn tốt nhất cho món Việt là Viện Dinh dưỡng Quốc gia (viendinhduong.vn).** Có 2 công cụ tra cứu miễn phí: 853 thực phẩm (tính trên 100 g) và 1.092 món ăn (tính trên **1 suất/1 bát**).
2. **Số liệu món ăn của Viện không ghi khối lượng suất**, nên không đổi ra 100 g được. David dùng nó để so "1 suất học viên khai" với "1 suất Viện đo".
3. **USDA FNDDS (Mỹ)** là nguồn chính thức duy nhất kiểm được có món Việt tính trên 100 g, nhưng chỉ có vài món (phở, gỏi cuốn, bánh tráng, bún). Không có cơm tấm, bánh mì, bún bò Huế, bánh cuốn.
4. **Nguồn khu vực** (Thái, ASEAN, Singapore, Malaysia, Nhật, Hàn) có nhiều món nấu sẵn, nhưng mạng của phiên làm việc này chặn các trang đó. Thông tin về chúng mới lấy từ kết quả tìm kiếm, ghi **"chưa xác minh"**.
5. **Đề xuất:** David tra theo thứ tự Viện Dinh dưỡng → FNDDS → nhãn sản phẩm. Cách gắn vào app nằm ở mục 5. Cần xin phép Viện trước khi chép dữ liệu vào app.

## 2. Bảng nguồn

Ghi chú cột "Kiểm": **Đã kiểm** = đã mở trang hoặc tải dữ liệu thật trong phiên này. **Chưa xác minh** = trang bị chặn, thông tin lấy từ kết quả tìm kiếm.

| Nguồn | Đơn vị phát hành | Link | Năm / cập nhật | Số mục | Món nấu sẵn | Dạng dữ liệu | Giấy phép | Kiểm | Mạnh / yếu với món Việt |
|---|---|---|---|---|---|---|---|---|---|
| **Tra cứu giá trị dinh dưỡng của món ăn** | Viện Dinh dưỡng Quốc gia (Bộ Y tế) | viendinhduong.vn/vi/cong-cu-va-tien-ich/gia-tri-dinh-duong-mon-an | Dữ liệu cập nhật 2025–12/2026 | 1.092 món (500 toàn quốc, 226 miền Bắc, 193 Hà Nội, 173 Hải Phòng) | Có, toàn bộ là món | Trang web; phía sau là API JSON công khai (không cần khoá) | Trang ghi "Bản quyền thuộc Viện Dinh Dưỡng Quốc Gia". Không thấy giấy phép mở → **phải xin phép** nếu chép vào app | Đã kiểm | **Mạnh:** món Việt thật, có tên quán/vùng, có natri, xơ. **Yếu:** số tính cho cả suất, không ghi gam; thiên về miền Bắc; không thấy món miền Nam như cơm tấm; có lỗi nhập liệu (xem dưới) |
| **Tra cứu giá trị dinh dưỡng thực phẩm** | Viện Dinh dưỡng Quốc gia | viendinhduong.vn/vi/cong-cu-va-tien-ich/gia-tri-dinh-duong-thuc-pham | Mã số khớp Bảng thành phần thực phẩm VN | 853 thực phẩm | Ít (chủ yếu thực phẩm sống, đồ hộp) | Trang web + API JSON | Như trên | Đã kiểm | **Mạnh:** tính trên 100 g phần ăn được, nhiều vi chất. **Yếu:** phải tự cộng nguyên liệu nếu muốn tính món |
| Bảng thành phần thực phẩm Việt Nam 2007 (sách) | Viện Dinh dưỡng, NXB Y học | Bản PDF đặt ở FAO: fao.org/.../VTN_FCT_2007.pdf | 2007 | Bản 2000 có 501 mục; bản 2007 **chưa xác minh** | Ít | PDF | Sách có bản quyền | Chưa xác minh (FAO bị chặn) | Nền của công cụ 853 thực phẩm ở trên. Có tin về bản 2016/2017, **chưa xác minh** |
| **USDA FNDDS 2021–2023** | Bộ Nông nghiệp Mỹ (USDA ARS) | fdc.nal.usda.gov (bản tải về 31/10/2024) | 2024 | 5.432 món | Có (món Mỹ là chính) | JSON/CSV tải về, API | **CC0 / phạm vi công cộng**, dùng tự do | Đã kiểm | **Mạnh:** tính trên 100 g, có công thức nguyên liệu, giấy phép thoáng nhất. **Yếu:** rất ít món Việt, công thức kiểu Mỹ |
| Thai Food Composition Database (Thai FCD) | INMU, Đại học Mahidol | inmu.mahidol.ac.th | Bản online v3, 8/2025 (theo kết quả tìm kiếm) | Khoảng 1.700 (bản 2015) | Có | Web | Muốn dùng lại phải gửi email xin INMU | Chưa xác minh (bị chặn) | Gần ẩm thực Việt (bún, cơm, món nước). Chưa xem được dữ liệu |
| ASEAN Food Composition Tables | ASEANFOODS / FAO INFOODS, trung tâm vùng là INMU | fao.org/infoods | Bảng 2000; bản điện tử 2/2014 | Khoảng 1.740 | Một phần | PDF/Excel | Chưa rõ | Chưa xác minh | Có dữ liệu VN gộp chung, nhưng cũ |
| SG FoodID (thay FOCOS) | Health Promotion Board, Singapore | hpb.gov.sg | FOCOS ngừng từ 17/11/2025 | Chưa xác minh | Có nhiều món châu Á | Web | Dữ liệu là tài sản của HPB, dùng lại phải ghi nguồn | Chưa xác minh | Có món kiểu hawker (cơm, mì). Chưa xem được |
| MyFCD | Viện Nghiên cứu Y khoa, Bộ Y tế Malaysia | myfcd.moh.gov.my | Chưa xác minh | Có thêm 668 món nấu sẵn | Có | Web | Chưa rõ | Chưa xác minh (bị chặn) | Món Mã Lai, ít món Việt |
| Bảng thành phần thực phẩm Nhật (八訂 増補2023) | Bộ Giáo dục MEXT | mext.go.jp | 2023 | Khoảng 2.500 (**chưa xác minh**) | Ít | Excel | Dùng tự do nếu ghi nguồn | Chưa xác minh (bị chặn) | Tốt cho nguyên liệu, ít món Việt |
| CSDL dinh dưỡng thực phẩm Hàn Quốc | MFDS, trên data.go.kr (mã 15100070) | data.go.kr | Chưa xác minh | Có bộ món ăn | Có | Open API | Ghi "không hạn chế" | Chưa xác minh (bị chặn) | Món Hàn, ít giá trị cho món Việt |
| PhilFCT | FNRI, Philippines | fnri.dost.gov.ph | Chưa xác minh | Khoảng 1.500–1.600 | Một phần | Web | Chưa rõ | Chưa xác minh | Ít giá trị cho món Việt |
| Cục An toàn thực phẩm VN | Bộ Y tế | — | — | — | — | — | — | Đã tìm | Không thấy CSDL nhãn dinh dưỡng công khai, chỉ tra số tự công bố sản phẩm |

**Loại bỏ (không dùng làm nguồn kiểm):** MyFitnessPal, FatSecret, Cronometer phần do người dùng nhập, các web/app "calo món Việt" tự tổng hợp. Lý do: do người dùng tự nhập, không ghi phương pháp, cùng một món có nhiều số khác nhau.

### Lỗi dữ liệu thấy trong CSDL món ăn của Viện

Kiểm 1.092 món bằng cách lấy đạm×4 + bột đường×4 + béo×9 so với calo ghi sẵn:

- 97 món thiếu ít nhất một trong 4 số.
- 19 món lệch hơn 20%.
- Lỗi rõ ràng, ví dụ: "Cháo sườn" HAP-211084 ghi **255 g béo**; "Canh bí đao nấu sườn lợn" VPF-000019 ghi **168 g đạm** và không có calo.

→ David vẫn nên nhìn lại 4 số trước khi dùng, không chép mù.

## 3. So sánh 5 món mẫu

**Lưu ý quan trọng:** Viện Dinh dưỡng ghi số cho **cả suất/bát**, không ghi gam. FNDDS ghi **trên 100 g**. Hai cột không so thẳng được với nhau. Không có nguồn nào cho khối lượng suất của Viện, nên không quy ra 100 g.

| Món | Viện Dinh dưỡng (1 suất): kcal / đạm / bột đường / béo | FNDDS (100 g): kcal / đạm / carb / béo | Nhận xét |
|---|---|---|---|
| **Cơm tấm sườn** | Không có món tên "cơm tấm". Gần nhất: **Cơm sườn** VPF-000013: 616 / 24,5 / 93 / 16,2 | Không có nguồn chính thức | Thiếu món miền Nam. Cơm tấm có bì, chả, trứng, mỡ hành sẽ cao hơn "cơm sườn". |
| **Phở bò** | Phở bò tái bình dân VPF-000273: 276 / 13,4 / 45,3 / 4,6<br>Phở bò chín bình dân VPF-000270: 291 / 16,1 / 45,3 / 5,1<br>Phở bò tái (Hà Nội) HAN-113047: 441,7 / 22,6 / 72,1 / 7<br>Phở bò chín (Hà Nội) HAN-113045: 474,9 / 22,4 / 69,8 / 11,8 | "Soup, pho, with meat" (fdcId 2707124): **77 / 5,8 / 5,6 / 3,3**. Tính theo công thức: 50% nước, 20% bò, 20% bánh phở, 10% rau và gia vị; 1 bát ≈ 245 g | Cùng là phở bò mà suất dao động 276–475 kcal tuỳ quán. FNDDS ít bánh phở hơn phở VN nhiều (carb 5,6 g/100 g). |
| **Bún bò Huế** | Bún bò giò heo (Huế) VPF-000219: **524 / 28,3 / 65,1 / 16,7** (natri 687 mg) | Không có nguồn chính thức | Chỉ có 1 bản ghi. |
| **Bánh mì thịt** | Không có "bánh mì thịt". Gần nhất: Bánh mỳ thập cẩm HAN-122007: 541,4 / 22,8 / 44,5 / 30,3<br>Bánh mì thập cẩm HAN-112048: 678,8 / 30,6 / 48,1 / 40,5<br>Bánh mỳ pate thập cẩm SFF-113027: 662,1 / 26,2 / 43,6 / 42,5 | Không có nguồn chính thức | Béo cao (30–42 g/ổ) vì pate, bơ, chả. |
| **Bánh cuốn** | Bánh cuốn thịt VPF-000293: 440 / 16,7 / 51,5 / 18,5<br>Bánh cuốn chả VPF-000292: 353 / 10,1 / 34,3 / 19,4<br>Bánh cuốn (Hà Nội) HAN-113053: 444,8 / 13,8 / 50,1 / 21 | Không có. Gần nhất: "Roll with meat/shrimp, rice paper, not fried" (2708704): 112 / 5,65 / 17,2 / 2,65 — đây là gỏi cuốn, **không phải** bánh cuốn | Có 16 bản ghi bánh cuốn, chênh nhau 353–763 kcal tuỳ quán và số chả. |

**Kết luận:** với món Việt, Viện Dinh dưỡng có số thật nhưng tính cho cả suất. Cùng một món, suất ở các quán chênh nhau tới khoảng 1,7 lần. Muốn đổi ra 100 g phải tự cân hoặc ước khối lượng suất.

## 4. Cách David tra một món học viên gửi

1. **Mở món trong mục "Học viên đã thêm"**, xem học viên ghi: tên món, khẩu phần (g), 4 số.
2. **Tra Viện Dinh dưỡng – món ăn** (viendinhduong.vn → Công cụ và tiện ích → Tra cứu giá trị dinh dưỡng của món ăn):
   - gõ tên không dấu cũng được;
   - nếu có nhiều bản ghi thì ưu tiên "Chung toàn quốc (VPF)", sau đó chọn quán/vùng giống món học viên ăn nhất.
3. **So theo suất:** lấy calo 1 suất học viên khai, so với khoảng của Viện.
   - Nằm trong khoảng hoặc lệch dưới 20% → chấp nhận.
   - Lệch nhiều → hỏi học viên suất to hay nhỏ, có thêm gì (trứng, chả, bì, mỡ).
4. **Không có món** → tra Viện Dinh dưỡng – thực phẩm (số trên 100 g) cho từng nguyên liệu chính rồi cộng lại; hoặc tra FNDDS cho món có ở Mỹ (phở, gỏi cuốn, bún).
5. **Đồ đóng gói** → dùng số trên nhãn; tra thêm web chính hãng (ví dụ Vinamilk, TH true MILK) nếu học viên chụp mờ.
6. **Kiểm nhanh 4 số:** đạm×4 + carb×4 + béo×9 phải gần với calo. App đã tự chặn số lệch quá xa với món tự ước tính.
7. **Bấm Sửa → Lưu** món sau khi kiểm (dấu "Tự ước tính" sẽ mất), rồi **Chia sẻ cho mọi học viên** nếu món phổ biến.
8. *(Gợi ý)* Ghi mã nguồn vào tên hoặc ghi chú, ví dụ "theo Viện DD VPF-000219", để sau này biết số lấy từ đâu.

## 5. Đề xuất gắn vào app (giai đoạn 2 — chỉ đề xuất, chưa làm)

| Phương án | Làm gì | Giấy phép | Dung lượng | Công sức (ước) | Rủi ro |
|---|---|---|---|---|---|
| **A. Nút "Tra Viện Dinh dưỡng"** trên trang Món theo nhãn | Bên cạnh món học viên gửi, có link mở sẵn trang tra cứu của Viện | Không chép dữ liệu → không vướng | 0 | Nhỏ, khoảng 0,5 ngày | Thấp. Link đổi thì phải sửa |
| **B. Gợi ý số tham khảo ngay trong app** | Khi David mở món học viên gửi, app tìm món cùng tên trong 1.092 món của Viện và hiện "Viện DD: 1 suất ≈ 524 kcal" | **Cần Viện cho phép** chép dữ liệu (văn bản/email) | Khoảng 0,5–1 MB file tĩnh (ước, chưa đo sau khi rút gọn) | Vừa, khoảng 2–3 ngày, cả test | Dữ liệu có lỗi (mục 2); số theo suất, không ra 100 g |
| **C. Gọi thẳng API của Viện từ app** | App hỏi API mỗi lần tra | API không công bố chính thức, không có điều khoản | 0 | Vừa | **Không nên:** API có thể đổi hoặc chặn bất cứ lúc nào; trình duyệt có thể bị chặn CORS (chưa kiểm) |
| **D. Nhập FNDDS** (món + nguyên liệu, 100 g) | File tĩnh các món/nguyên liệu hay dùng, lọc tay vài trăm mục | CC0, dùng tự do | Lọc còn vài trăm mục: dưới 200 KB (ước) | Vừa, khoảng 2 ngày | Ít món Việt; tên tiếng Anh phải dịch |

**Khuyến nghị:** làm **A** trước (nhanh, không vướng bản quyền). Song song, David gửi email cho Viện (ninvietnam@viendinhduong.vn) xin phép dùng dữ liệu món ăn có ghi nguồn. Nếu được đồng ý thì làm **B**. **D** chỉ làm nếu cần thêm nguyên liệu tính theo 100 g.

## Phụ lục: giới hạn của lần tra này

- Phiên làm việc này chạy trên môi trường mạng hạn chế. Các trang FAO, INMU (Thái), MEXT (Nhật), HPB (Singapore), MyFCD (Malaysia), data.go.kr và MFDS (Hàn) bị chặn, nên các dòng đó ghi "chưa xác minh".
- Muốn kiểm hết, mở một phiên mới trên môi trường "davidtrainingprogram" (mạng không giới hạn).
- Không gọi API trả phí, không dùng khoá API nào. Dữ liệu Viện lấy từ trang công khai, chỉ để đọc, không lưu vào repo.
