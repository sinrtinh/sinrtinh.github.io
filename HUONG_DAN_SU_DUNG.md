# Hướng dẫn quản lý & đưa website SINX.PHOTO lên mạng

Website đã được tách gọn gàng, mọi thông tin nội dung nằm tập trung ở 1 file duy nhất: `js/config.js`.

## 1. Cấu trúc thư mục
- `index.html` — Trang chủ & khung giao diện
- `js/config.js` — **File bạn cần sửa** (email, giá, ảnh, album khách hàng, đánh giá)
- `js/app.js` — Xử lý giao diện, tìm kiếm, bộ lọc, chọn ảnh
- `css/style.css` — Giao diện & responsive PC / Mobile
- `assets/photos/` — Ảnh tự host dạng WebP & JPG nhiều kích thước (tải cực nhanh)
- `clients/`, `international/`, `services/`, `portfolio/`, ... — Các trang đã dựng sẵn HTML để Google index tốt

## 2. Cách nhận email khi khách điền Form liên hệ
1. Vào https://web3forms.com → nhập email của bạn để nhận miễn phí 1 **Access Key** (không cần thẻ tín dụng).
2. Mở `js/config.js`, tìm dòng `web3formsKey: ""` và dán key vào.
3. Điền thêm `email`, `whatsapp` (VD: `"84901234567"`), `zalo` trong mục `contact`.

## 3. Cách tạo Album riêng cho khách hàng mới
1. Mở `js/config.js`, tìm mục `clientGalleries`.
2. Copy một block `{ code: "...", couple: "...", ... }` rồi sửa:
   - `code`: Mã riêng cho khách (VD: `"LANMINH12"`)
   - `downloadAllUrl`: Link thư mục Google Drive gốc để khách tải trọn bộ
   - `photos`: Danh sách các ảnh của khách

## 4. Cách đưa website lên mạng miễn phí (On Air)
- **Cách nhanh nhất (không cần code)**: vào https://app.netlify.com/drop hoặc Cloudflare Pages, kéo thả cả thư mục `sinx-photo` lên là có link ngay sau 30 giây.
- **Gắn tên miền riêng** (ví dụ `sinx.photo`): trỏ DNS theo hướng dẫn trên Cloudflare Pages / Netlify (tự động cấp SSL `https://` miễn phí).
- **Khai báo Google**: vào Google Search Console, gửi file `https://tenmiencuaban.com/sitemap.xml` để Google index cả bản tiếng Anh và tiếng Việt.
