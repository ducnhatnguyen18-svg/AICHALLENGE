# MathHelp — Toán 3D

**MathHelp — Toán 3D** là nền tảng học tập tương tác trực quan giúp sinh viên năm nhất đại học nắm vững **Đại số tuyến tính**, **Giải tích 1** và **Giải tích 2** thông qua các mô phỏng không gian 3D thời gian thực. Ứng dụng kết hợp công thức số hóa KaTeX sắc nét, gia sư AI theo phương pháp gợi mở Socratic, công cụ biến ảnh chụp/đề bài bất kỳ thành phòng Lab 3D tức thì (**Omnibox `Ctrl+K`**), và chế độ lớp học trực tiếp bằng mã QR (**Live Poll**).

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Motion
- **Đồ họa 3D & Toán học:** Three.js (`OrbitControls`, `RoomEnvironment`), KaTeX, QRCode
- **Backend & AI:** Express (`server.ts`), Gemini API (`@google/genai` — gọi phía server, không lộ API key ra client)
- **Tài khoản & Đồng bộ đám mây:** Firebase Authentication & Cloud Firestore

## Tính năng nổi bật

- **16+ mô phỏng 3D tương tác** bám sát chương trình Đại số tuyến tính, Giải tích 1 và Giải tích 2, kèm nhập công thức tùy chỉnh và đối chiếu trực quan **Bóng Ma (Misconception Ghost Overlay)**.
- **AI Tutor (chế độ Socratic)**: Trợ lý toán học có khả năng điều khiển trực tiếp tham số/góc nhìn 3D, đính kèm ảnh đề bài và gợi mở từng bước thay vì đưa thẳng đáp án.
- **Tạo Lab 3D từ đề bài / ảnh chụp (Omnibox — `Ctrl+K`)**: Dán đề thi, gõ bài toán hoặc tải/dán ảnh tờ đề giấy để AI dựng phòng Lab 3D tương tác mới kèm thanh trượt tham số, lời giải KaTeX từng bước, bài tập tương tự và link/QR chia sẻ.
- **Lớp học trực tiếp qua mã QR (Live Poll & Presenter Mode)**: Giảng viên chiếu câu hỏi, sinh viên quét QR trả lời trên điện thoại, AI tự chẩn đoán lỗi sai phổ biến và áp ngay phản ví dụ lên mô hình 3D; hỗ trợ trình chiếu kèm bút chú thích.
- **Theo dõi tiến độ & module yếu**: Ghi nhớ bài học đã hoàn thành, lịch sử câu sai và thử thách 3D chưa đạt để gợi ý chuyên đề cần ôn lại.
- **Tài khoản & Cài đặt cá nhân**: Đăng nhập/đăng ký (Google & Email/Mật khẩu), đồng bộ cài đặt qua Firestore, chế độ hiển thị **Sáng / Tối / Tự động theo giờ thiết bị**, cỡ chữ KaTeX, lưới tọa độ và tốc độ hoạt ảnh 3D.

## Hướng dẫn cài đặt

1. **Cài đặt dependencies:**
   ```bash
   npm install
   ```

2. **Cấu hình biến môi trường:**
   Tạo file `.env` ở thư mục gốc dự án dựa trên `.env.example`:
   ```env
   # Bắt buộc cho các tính năng AI (chat Socratic, Omnibox tạo Lab 3D, Soạn bài & chẩn đoán Live Poll)
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"

   # URL nơi ứng dụng đang chạy (tùy chọn khi chạy local, tự động gán trên Cloud Run/AI Studio)
   APP_URL="http://localhost:3000"
   ```

3. **Cấu hình Firebase:**
   Cấu hình kết nối Firebase (Client SDK trong `src/lib/firebase.ts`) được nạp trực tiếp từ file `firebase-applet-config.json` ở thư mục gốc với các trường:
   - `projectId`
   - `appId`
   - `apiKey`
   - `authDomain`
   - `firestoreDatabaseId` (bắt buộc truyền tường minh vào `getFirestore(app, firestoreDatabaseId)`)
   - `storageBucket`
   - `messagingSenderId`
   - `oAuthClientId`

   > Lưu ý: Để người dùng có thể đăng ký/đăng nhập bằng **Email / Mật khẩu** bên cạnh Google Sign-in, hãy bật provider **Email/Password** trong Firebase Console (`Authentication → Sign-in method`).

## Lệnh chạy dự án

- **Chạy môi trường phát triển (Express + Vite middleware trên cổng 3000):**
  ```bash
  npm run dev
  ```
- **Kiểm tra kiểu TypeScript:**
  ```bash
  npm run lint
  ```
- **Build production:**
  ```bash
  npm run build
  ```
- **Chạy bản production (Express server):**
  ```bash
  npm run start
  ```

## Bảo mật

- **Bảo vệ API Key:** `GEMINI_API_KEY` chỉ được sử dụng phía server trong `server.ts` thông qua các route `/api/*`, không bao giờ đóng gói hay gửi xuống trình duyệt.
- **Firestore Security Rules (`firestore.rules`):** Áp dụng cơ chế **default-deny toàn cục** (`allow read, write: if false`), cách ly dữ liệu cá nhân theo chủ sở hữu (`/users/{userId}` chỉ đọc/ghi bởi chính `request.auth.uid`, chặn `allow list`), xác thực nghiêm ngặt kiểu dữ liệu, giới hạn kích thước, trường bất biến (`uid`, `createdAt`) và dấu thời gian server (`request.time`).
- **Kiểm thử kịch bản tấn công:** Các bất biến bảo mật, danh sách payload tấn công mẫu (*Dirty Dozen*) và báo cáo Red Team Audit được ghi lại đầy đủ trong `security_spec.md`.
