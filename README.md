# Wireless Mic

PWA biến điện thoại thành micro không dây bằng WebRTC.

## Chạy thử trên máy tính

Yêu cầu Node.js 18+.

```bash
npm install
npm start
```

Mở `http://localhost:3000` trên máy tính để kiểm tra giao diện.

## Đưa lên mạng để cài trên Android/iPhone

Ứng dụng cần được lưu trữ trên một máy chủ có HTTPS (WebRTC và quyền micro trên điện thoại yêu cầu secure context). Có thể triển khai thư mục này lên dịch vụ Node.js hỗ trợ WebSocket.

- Build command: `npm install`
- Start command: `npm start`
- Port: dùng biến môi trường `PORT` do nền tảng cung cấp.

Sau khi có URL HTTPS:
1. Mở URL trên thiết bị phát, chọn “Điện thoại làm micro”, nhập mã phòng, nhấn Kết nối.
2. Trên thiết bị nhận, mở cùng URL, chọn “Thiết bị nhận âm thanh”, nhập đúng mã phòng và nhấn Kết nối.
3. Trên thiết bị phát, cấp quyền micro và nhấn nút micro.
4. Trên thiết bị nhận, nếu được hỏi, nhấn “Bật âm thanh”.
5. Để nghe qua loa Bluetooth, ghép đôi loa với thiết bị nhận trong phần cài đặt Bluetooth của hệ điều hành.

## Lưu ý kỹ thuật

- Bản mẫu dùng máy chủ WebSocket để trao đổi thông tin ghép nối và máy chủ STUN công cộng để thiết lập WebRTC.
- Mạng di động, Wi-Fi có NAT nghiêm ngặt hoặc tường lửa có thể cần máy chủ TURN để kết nối ổn định hơn.
- Bản hiện tại hỗ trợ một thiết bị phát và nhiều thiết bị nhận; mỗi người nhận có một luồng WebRTC riêng.
- Âm thanh không được lưu trên máy chủ. Tuy nhiên, mã phòng không phải cơ chế bảo mật mạnh; không dùng mã dễ đoán cho nội dung riêng tư.
- iOS có thể yêu cầu thao tác chạm để bắt đầu phát âm thanh. Chất lượng và độ trễ phụ thuộc thiết bị, mạng và trình duyệt.
- Bluetooth được dùng ở phía thiết bị nhận để phát ra loa đã ghép đôi; ứng dụng không biến điện thoại thành một micro Bluetooth chuẩn cho mọi loa.
- Bản mẫu chưa phải ứng dụng native trong App Store/Google Play.


## Triển khai nhanh trên Render

Repo đã kèm `render.yaml` để cấu hình dịch vụ.
1. Đưa toàn bộ nội dung thư mục này lên một GitHub repository.
2. Đăng nhập Render, chọn **New > Blueprint** và kết nối repository đó.
3. Render đọc `render.yaml`; kiểm tra tên dịch vụ và chọn tạo dịch vụ.
4. Sau khi deploy thành công, mở URL `https://<tên-dịch-vụ>.onrender.com`.

Gói Free phù hợp thử nghiệm, nhưng dịch vụ có thể tự ngủ sau 15 phút không có lưu lượng; lần mở lại có thể mất khoảng một phút. Không nên dùng Free cho buổi phát trực tiếp cần hoạt động liên tục. Xem giới hạn tại https://render.com/docs/free.
