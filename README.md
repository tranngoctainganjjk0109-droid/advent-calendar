# Tết Quest — Advent Calendar 2027

Lịch quà 50 ngày, từ 17/12/2026 đến 04/02/2027, đếm ngược tới 28 Tết (04/02/2027), tính theo giờ Việt Nam UTC+7. Mùng 1 Tết Đinh Mùi là 06/02/2027.

## Chạy local

Cần Node.js LTS (khuyến nghị Node 20+). Trong Terminal của VS Code tại thư mục project:

```bash
npm install
npm run dev
```

Mở URL local Vite in ra (thường là `http://localhost:5173`). Build/preview production bằng `npm run build` rồi `npm run preview`.

## Cập nhật CSV và media

Chỉ sửa `public/content.csv`. App tải `/content.csv` khi tải trang. Vite sao chép file này vào `dist/` khi build. Các cột được hỗ trợ: `day,date,title,message,image,puzzle_question,puzzle_answer`. Ngày dùng `YYYY-MM-DD`; nhiều đáp án chấp nhận được phân tách bằng dấu `|`. Đáp án giữ nguyên dấu tiếng Việt; so sánh không phân biệt hoa/thường, bỏ dấu câu và chuẩn hóa khoảng trắng.

Đặt media gốc trong `images/` (khuyến nghị) hoặc `media/`; cũng có thể đặt trực tiếp trong `public/`, `public/images/` hay `public/media/`. Ngày 3 tham chiếu `03.jpeg`; hãy đặt đúng tên/đuôi file trong thư mục tương ứng.

Đặt ảnh hoặc video trong `images/`; cột `image` chứa tên file (ví dụ `03.jpg`, `01.jpeg`, `clip.mp4`, `clip.webm`). Ứng dụng lần lượt dò `/images/`, đường dẫn gốc và `/media/` cho filename, đồng thời hỗ trợ giá trị có tiền tố `public/`. Nếu không tìm thấy hoặc tải lỗi, modal hiện các URL đã thử. Script `scripts/sync-content.mjs` đồng bộ (không xóa asset public đã có) thư mục `images/` và `media/` vào `public/` trước dev/build, để tài nguyên hoạt động local lẫn trên Vercel.

Ngày chỉ mở khi ngày Việt Nam đã đến và dòng CSV có câu đố, tiêu đề hoặc lời nhắn. Puzzle có nút bỏ qua; hoàn thành hoặc bỏ qua đều mở món quà. Huy hiệu, ngày có mở quà, và tùy chọn âm thanh lưu trong `localStorage` của thiết bị đó.

## GitHub và Vercel

Tạo repository GitHub trống, sau đó chạy tại thư mục project (đổi URL theo repository của bạn):

```bash
git init
git add .
git commit -m "Build Tet Advent Calendar"
git branch -M main
git remote add origin https://github.com/<tai-khoan>/<ten-repository>.git
git push -u origin main
```

Trên Vercel chọn **Add New → Project**, import repository. Chọn Vite hoặc để tự nhận diện; cấu hình mặc định tương ứng là Build Command `npm run build`, Output Directory `dist`, Install Command `npm install`. Chọn **Deploy**. Các lần push tiếp theo sẽ tự deploy lại và cung cấp URL `.vercel.app`.

## Mốc lịch

50 ô được tạo từ 17/12/2026 đến 04/02/2027. Countdown đích là 2027-02-04 00:00:00 UTC+7. Các dòng CSV ngoài khoảng ngày này bị bỏ qua khi nạp vào lịch. Mỗi ô đã mở được tính một lần, kể cả khi mở bù. Huy hiệu 25/12 và 01/01 yêu cầu mở đúng ô tương ứng. Các mốc còn lại dựa trên tổng số ô đã mở.