# VINH E-Commerce — Báo cáo cập nhật mã nguồn ngày 22/12/2026

## 1. Tóm tắt điều hành

Bản kiểm toán 21/12/2026 và HEAD hiện tại của nhánh `main` cùng ở commit `6434e93bc6ca08b26b2e74184abb075ce5fa9c83`. Trước khi sửa chỉ có `VINH_ECOMMERCE_CODEBASE_AUDIT.md` chưa được Git theo dõi. Sau khi sửa có 58 tệp tracked thay đổi, gồm cả JS và source map trong backend/dist vốn đã được theo dõi. Các tệp mới gồm hai .env.example, backend/smoke.mjs, frontend/vercel.json và báo cáo này. Chưa commit, chưa triển khai. Giữ nguyên bản kiểm toán và luận văn.

Đã giới hạn dữ liệu trả về, thống nhất xử lý đơn và thu tiền, thêm đối soát, kiểm tra giá và kho, xây dashboard, cải thiện giao diện và chuẩn bị cấu hình triển khai. Kiểm thử trên PostgreSQL riêng và Chrome cục bộ đạt các mục ghi tại §9. Chưa đủ bằng chứng nghiệm thu dịch vụ thật. Không tự hoàn tiền, không tự hết hạn đơn bỏ dở.

## 2. Ma trận xử lý phát hiện

Đối chiếu §14.2 của bản kiểm toán. Đường dẫn B và F lần lượt tính từ backend/src và frontend/src. Bằng chứng API đến từ backend/smoke.mjs trừ khi ghi rõ khác.

|Phát hiện và hành vi cũ|Hành vi hiện tại và vị trí|Trạng thái|Bằng chứng|
|---|---|---|---|
|FR30 cập nhật trả cả passwordHash|B/services/user.service.ts, updateUser dùng userPublicSelect. Đăng ký, đăng nhập và hồ sơ đã có DTO riêng. GET và DELETE đã dùng select.|RESOLVED|PUT, /me, đăng ký, đăng nhập không có trường hash. GET chưa đăng nhập 401, khách 403. DELETE kiểm tra mã.|
|FR39/41/43 hủy khi đã trả tiền, sửa tiền tùy ý, chuyển bước sai|B/services/order.service.ts, cancelOrderById, updateOrderStatus, processPayOSWebhook và F/features/orders/status-rules.ts áp dụng §3.|RESOLVED|Thử hủy, hoàn tiền, callback muộn và trùng, tranh chấp với admin.|
|FR16/17 giá lẻ và làm tròn lệch|B/schemas/product-variant.schema.ts, createOrder, ProductVariantForm và Editor chỉ nhận giá nguyên dương khi ghi. Dùng Decimal khi tính và so sánh.|RESOLVED|PUT giá 12,5 trả 400. Đơn 12.000 cộng phí ra 13.000. Chưa kiểm kê Neon.|
|FR36/41 kiểm số dòng và cập nhật theo id|createOrder so bản giỏ nếu có, kiểm giá lúc trừ kho và xóa đúng dòng. Admin cập nhật có điều kiện.|RESOLVED|Giá cũ 409, hai submit chỉ một 201, chạy đua hủy và xử lý.|
|SKU ẩn đọc công khai|B/services/product-variant.service.ts, getVariantById và getVariantBySku lọc hai cấp. API admin riêng hỗ trợ khôi phục sau lỗi tạo.|RESOLVED|Hai đường công khai trả 404 khi tắt SKU, admin vẫn đọc được.|
|JWT giữ quyền lúc ký, mật khẩu yếu, log lỗi thô, Swagger công khai và CSRF|B/server.ts kiểm Origin, tắt docs production. B/middlewares/error.middleware.ts chỉ log loại lỗi và phương thức. Quyền JWT, mật khẩu và giới hạn tần suất chưa thay đổi.|PARTIALLY RESOLVED|Origin lạ trả 403. Chưa thử proxy thật hay thu hồi phiên.|
|FR04–06,25–27,30–31 chu trình, mặc định địa chỉ, lỗi FK|category.service.ts, user.service.ts vẫn thiếu chặn chu trình dài và ràng buộc mặc định duy nhất. Lỗi FK có thể trả 500.|NOT RESOLVED|Đối chiếu mã, chưa thử xóa có tham chiếu.|
|Không xóa được size/color|ProductVariantEditor gửi null, schema và updateVariant chấp nhận. Gửi expectedStock khi sửa tồn.|RESOLVED|PUT size null đọc lại đúng, tồn cũ 409.|
|Truy vấn bộ lọc, offset và danh sách lớn|dashboard tổng hợp tại DB. getActiveProducts, getUsers, getOrders chưa tối ưu thêm.|NOT VERIFIED|Chưa EXPLAIN hoặc đo tải.|
|Phí và enum lặp, phục hồi callback, Swagger|B/services/order.service.ts, F/features/orders, backend/swagger-output.json. Có kiểm thử xuyên API, còn khai báo riêng ở hai phía, không có tác vụ quét callback thiếu.|PARTIALLY RESOLVED|Build và chạy API. Chưa kiểm đủ nội dung Swagger tự sinh.|
|Home bỏ qua lỗi, AuthContext và tiếp cận|HomePage có báo lỗi, index.css cải thiện focus, ProductImageGallery tăng vùng chạm. AuthContext vẫn coi lỗi tải hồ sơ như mất phiên.|PARTIALLY RESOLVED|Chrome 375 px. Chưa thử trình đọc màn hình.|
|Dashboard chỉ có tiêu đề, chưa có cấu hình Vercel|DashboardPage và endpoint §6 hoạt động cục bộ. Có rewrite §8.|PARTIALLY RESOLVED|API và Chrome đạt, chưa xác minh hạ tầng.|

## 3. Luật nghiệp vụ

### Trạng thái đơn

|Từ|Đến|Điều kiện|
|---|---|---|
|PENDING|PROCESSING|ADMIN và đủ điều kiện giao|
|PROCESSING|SHIPPED|ADMIN và đủ điều kiện giao|
|SHIPPED|DELIVERED|ADMIN và đủ điều kiện giao|
|PENDING|CANCELLED|Chủ đơn qua API hủy hoặc ADMIN qua PATCH, chưa thu tiền|
|DELIVERED, CANCELLED|Không chuyển|Chỉ cập nhật thanh toán hợp lệ|

Trước đây UI cho nhảy bước, lùi bước và backend không giới hạn tương ứng. Nay mỗi PATCH đổi đúng một loại trạng thái. Cần Payment tồn tại và status khớp Order.paymentStatus. Được giao khi đã COMPLETED hoặc COD còn PENDING. Với COD FAILED cũ phải xác nhận đã thu trước khi tiếp tục. Chuyển trùng hoặc sai bị từ chối. Các giá trị lịch sử vẫn đọc được.

### Trạng thái thanh toán

|Từ|Đến|Nguồn xác nhận|
|---|---|---|
|PENDING hoặc FAILED|COMPLETED|COD do ADMIN xác nhận đã thu, trừ đơn hủy. BANK_TRANSFER chỉ qua webhook hợp lệ, kể cả đơn hủy.|
|COMPLETED|REFUNDED|ADMIN xác nhận đã hoàn thực tế cho đơn DELIVERED hoặc CANCELLED.|
|REFUNDED|Không chuyển|Webhook lặp không ghi đè.|

FAILED được giữ để đọc dữ liệu cũ. Không có thao tác mới gán FAILED. Thoát cửa sổ, lỗi mạng hay hết thời gian chờ không chứng minh giao dịch thất bại. Không có bước đặt lại PENDING. Hai trường tiền cùng thay đổi trong transaction. Xác nhận hoàn là lời xác nhận của quản trị viên, không kiểm tra lệnh ngân hàng.

### Giỏ, tồn và tích hợp

1. Giá do máy chủ lấy. Đối chiếu id dòng, số lượng và giá đã hiển thị nếu client gửi expectedItems. Kiểm SKU bật, sản phẩm ACTIVE, giá nguyên không âm và tổng an toàn. Giá ghi mới phải lớn hơn 0. Tổng Decimal bằng tổng dòng cộng 1.000 VND. Tạo đơn, dòng, Payment, địa chỉ nếu chọn, trừ kho có điều kiện và xóa dòng giỏ cùng transaction. Sai số dòng thì rollback. Dòng mới thêm riêng được giữ. Gửi lại sau khi đã mua gặp giỏ trống hoặc xung đột. Không có khóa chống lặp xuyên các giỏ mới.
2. Hủy chỉ khi còn PENDING, hai trạng thái tiền khớp và là PENDING hoặc FAILED. Kiểm chủ đơn ở API khách. UPDATE so lại trạng thái và thanh toán. Chỉ khi đổi được đúng một đơn mới cộng tồn từng dòng trong cùng transaction. Hủy không phục hồi giỏ. Admin dùng cùng hàm. Hủy link thực hiện sau commit, lỗi chỉ cảnh báo.
3. COD tạo đơn chờ thu. BANK_TRANSFER ghi payosOrderCode duy nhất trước khi gọi SDK tạo link. Nếu tạo link lỗi, thử hủy theo luật trên, hoàn tồn nếu còn đủ điều kiện và báo 502 khi bù thành công. Nếu đã thu, không ép hủy. Đơn bỏ dở tiếp tục giữ tồn đến khi xử lý thủ công.
4. Theo [luồng checkout payOS](https://payos.vn/docs/checkout/how-checkout-works/), trang kết quả truy vấn API. Redirect và sự kiện iframe chỉ điều hướng. SDK webhooks.verify xác minh dữ liệu. Chỉ xét mã 00, mã đơn hợp lệ, reference không rỗng, VND, đúng phương thức và đúng tổng. Mã lạ được ghi cảnh báo chung và ACK, không ghi DB. Mã không thành công được ACK. Callback lặp đã COMPLETED hoặc REFUNDED không thay đổi gì.
5. Webhook ghi transactionId và hai trạng thái tiền, không đổi trạng thái đơn hay tồn. Nếu hủy thắng trước, đơn CANCELLED + COMPLETED hiện trên dashboard. Admin mở đơn, đối chiếu mã đơn và khoản thu với PayOS, hoàn tiền ngoài hệ thống nếu phù hợp rồi xác nhận REFUNDED. Cảnh báo biến mất khi tải lại. Nếu thu thắng trước, điều kiện hủy không còn đúng. Không tự giao lại.

## 4. Thay đổi API

Tiền tố `/api/v1`. Thành công trả `{ success: true, data }` trừ webhook. Lỗi ứng dụng có success false và message, có thể thêm errors. Cookie thiếu hoặc sai trả 401, sai vai trò 403. Ngoại trừ webhook, mọi phương thức ghi ở production cần Origin trong danh sách cho phép, kể cả đăng nhập và đăng xuất. Origin thiếu hoặc lạ trả 403. Dữ liệu bất hợp lệ thường trả 400, bản ghi không còn khớp P2025 trả 409.

|Phương thức và đường dẫn|Quyền và đầu vào|Đầu ra, kiểm tra và lỗi|
|---|---|---|
|PUT /users/:id|ADMIN, name và email tùy chọn, chuỗi không rỗng. role không được ghi.|200 id, name, email, role, createdAt, updatedAt. 404 thiếu, 409 email trùng.|
|GET /product-variants/:id và GET /product-variants/sku/:sku|Công khai, tham số đường dẫn|200 variant, 404 thiếu hoặc ẩn ở một trong hai cấp.|
|GET /product-variants/admin/sku/:sku|ADMIN, SKU|200 variant kể cả ẩn, 404 thiếu.|
|POST /product-variants|ADMIN, productId, sku, price nguyên dương, stock nguyên không âm, tùy chọn size, color, images URL[]|201 variant. 400 sai dữ liệu, 404 thiếu sản phẩm, 409 trùng SKU.|
|PUT /product-variants/:id|ADMIN, từng trường SKU như trên trừ productId, thêm isActive, size/color nhận null, expectedStock tùy chọn|200 variant, 400 sai kiểu, 404 thiếu, 409 trùng SKU hoặc tồn thay đổi khi có expectedStock.|
|POST /orders/checkout|Đăng nhập, paymentMethod, addressId thuộc người gọi hoặc address gồm recipient, phone, address, city, district, ward tùy chọn và cờ saveAddress. expectedItems tùy chọn là mảng id, quantity, price.|201 Order kèm items, payment và paymentCheckoutUrl cho chuyển khoản. 400 giỏ trống, địa chỉ hoặc hàng sai. 409 giỏ, giá, kho xung đột. 502 lỗi link sau bù.|
|POST /orders/:orderId/cancel|Chủ đơn, không cần body|200 Order đầy đủ, 404 sai chủ hoặc thiếu, 400 sai bước, 409 tiền không hợp lệ hoặc tranh chấp.|
|PATCH /orders/admin/:orderId/status|ADMIN, orderStatus hoặc paymentStatus theo §3, hoàn tiền cần refundConfirmed=true|200 Order kèm items và payment. 400 gửi cả hai hoặc sai enum, 404 thiếu, 409 vi phạm luật hoặc dữ liệu thay đổi.|
|POST /payments/payos/webhook|Không dùng JWT, payload SDK có data và signature|200 {success:true} theo §3, 400 chữ ký hoặc số tiền sai, 409 trạng thái lệch.|
|GET /orders/admin/dashboard|ADMIN, range=7, 30 mặc định hoặc all|200 Summary §6, 400 range khác.|

Các GET đơn hiện có giữ nguyên cấu trúc, payment có thể có transactionId khi PayOS xác nhận. Không đưa mã giao dịch thật vào ảnh luận văn.

## 5. Cơ sở dữ liệu

Không sửa model, trường, enum, khóa, quan hệ hay tạo migration mới. Payment liên kết 1–1 theo orderId unique, dùng lại payosOrderCode Int unique và transactionId. Không có Payment.amount hay paidAt. Tổng gốc là Order.totalAmount, còn OrderItem.price là giá chụp lúc đặt. Sáu migration từ init tới 20261220120000_add_payos_order_code đã chạy trên DB tạm. Trước phát hành cần kiểm tra giá lẻ, giá âm, tổng vượt số nguyên an toàn, đơn thiếu Payment hoặc lệch trạng thái và mã PayOS lịch sử. Không tự sửa dữ liệu. Giá lẻ có thể bị chặn khi checkout hoặc không khớp callback cũ.

## 6. Admin Dashboard

F/pages/admin/DashboardPage.tsx gọi apiRequest → B/routes/order.route.ts → authenticate → requireRole ADMIN → handleDashboard → dashboard trong order.service.ts. Đổi bộ lọc hủy request cũ. Dùng transaction RepeatableRead, Prisma groupBy/count/findMany và SQL tham số hóa.

- Kỳ 7 hoặc 30 ngày gồm hôm nay theo UTC+7. all gộp tháng. Dùng ngày tạo đơn vì không có ngày hoàn tất thu tiền. Biểu đồ thanh chỉ hiện kỳ có khoản thu, không nội suy ngày trống.
- orders là tổng theo statuses gồm cả hủy, recent lấy 6 đơn mới nhất trong kỳ. sales cộng cả phí giao hàng khi cả hai trạng thái tiền là COMPLETED và đơn không hủy. trend trả period và sales. Đây là doanh số đã thu, không phải lợi nhuận. Hoàn tiền thay đổi số liệu của kỳ tạo đơn.
- best lấy 6 sản phẩm theo tổng OrderItem.quantity của cùng tập đơn đã thu, kể cả chưa giao, gom theo product.id qua SKU. Dùng tên sản phẩm hiện tại.
- customers đếm CUSTOMER, products đếm ACTIVE tại thời điểm xem. lowStock lấy tối đa 8 SKU bật của sản phẩm ACTIVE còn ≤5, ít nhất trước. alertCount đếm mọi đơn hủy đã thu, alerts lấy tối đa 8 đơn cập nhật gần đây. Cảnh báo không giới hạn theo kỳ. Nhấn để tìm đơn hoặc mở sản phẩm.
- Không có dữ liệu trả số 0 và mảng rỗng. UI có trạng thái tải, lỗi, thử lại, nhãn Việt/Anh, thẻ chỉ số, thanh phân bố và bảng đơn.

## 7. Giao diện

StoreLayout cho nhóm tài khoản xuống dòng và chuyển menu ngang sang màn hình lớn. HomePage điều chỉnh chiều cao ảnh chính và báo lỗi tải. ProductCard dùng ảnh 4:5. ProductsListingPage giữ tìm kiếm, sắp xếp và bộ lọc, cải thiện cuộn trên di động. ProductImageGallery đã có snap và lightbox, nay tăng vùng chạm và dùng aria-pressed. Giữ lựa chọn kích thước, màu và SKU hiện có. LoginForm và RegisterForm thêm autocomplete. CartPage và CheckoutPage giảm khoảng cách trên điện thoại.

OrdersPage chỉ cho hủy đơn hợp lệ. OrderSuccessPage tách thông báo tạo đơn và thu tiền, có trạng thái gián đoạn, chờ, thất bại, hoàn, không tải được và nút kiểm tra lại. AdminLayout và index.css thống nhất bảng, focus, trạng thái vô hiệu hóa và hộp thoại. Giữ sidebar, trang danh mục, quy trình tạo sản phẩm nhiều bước. ImageUploader bổ sung nhãn và thông báo lỗi. OrderDetailModal giới hạn hành động và yêu cầu xác nhận khi hủy, thu hoặc hoàn tiền.

## 8. Triển khai

Theo chủ dự án, backend đang ở Render và DB trên Neon. Chưa xác minh phiên bản chạy. Vercel mới có cấu hình trong repo. Chưa thay đổi dashboard dịch vụ, DNS, DB thật hay phát hành.

1. Dùng Node 22 tương thích bản thử 22.20.0. Render đặt thư mục backend. Khai báo NODE_ENV, PORT do nền tảng cấp, DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, FRONTEND_URL, CORS_ORIGINS, PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY, IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT. Dùng kết nối Neon có TLS, giữ bí mật ở máy chủ. Đặt chế độ production. FRONTEND_URL phải là origin HTTPS chính xác, không có dấu gạch cuối và nằm trong CORS_ORIGINS phân cách bằng dấu phẩy.
2. Build backend bằng `npm ci --include=dev && npx prisma generate --config prisma7.config.ts && npm run build`, chạy `npm start`. Kiểm tra migration status trên môi trường được phép. Nếu thiếu migration, cần chủ dự án duyệt và có bản sao lưu trước khi triển khai. Không dùng reset hoặc seed trên production. Swagger /api-docs chỉ bật ngoài production. File JSON đã bổ sung route, cần kiểm tra lại nếu sinh tự động.
3. Vercel đặt thư mục frontend, npm ci, npm run build, output dist. Đặt VITE_API_BASE_URL là đường dẫn tương đối theo frontend/.env.example. Xác nhận đích Render trong frontend/vercel.json lấy từ vite.config.ts. [Vercel rewrites](https://vercel.com/docs/rewrites) chuyển /api trước fallback BrowserRouter. Proxy dev hiện trỏ Render, khi thử cục bộ cần thay bằng máy chủ thử hoặc dùng proxy cô lập như §9.
4. Giữ cookie HttpOnly, Secure khi production, SameSite=Lax và thời hạn 15 phút. Dùng proxy cùng origin để tránh phụ thuộc cookie bên thứ ba. Client gửi credentials include. Theo [hướng dẫn CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS), cấu hình origin cụ thể. Server kiểm riêng Origin cho ghi, tắt cache dữ liệu riêng. Kiểm tra proxy chuyển Origin, Set-Cookie và Cookie qua HTTPS. Nếu bị 403, kiểm tra origin và proxy trước khi sửa chính sách.
5. Đăng ký webhook HTTPS trực tiếp tới Render theo §4. Kiểm tra ImageKit bằng ảnh thử, thử PayOS trong môi trường được duyệt, tải lại đường dẫn sâu, đăng nhập, /users/me, đăng xuất, kiểm tra vai trò và phiên hết hạn trên trình duyệt thật. Các bước này còn chờ chủ dự án.

## 9. Kết quả kiểm chứng

|Lệnh hoặc kịch bản|Kết quả|Quan sát|
|---|---|---|
|backend tsc --noEmit, npm run build|PASS|tsc hoàn tất, chạy JS đã biên dịch.|
|frontend tsc -b, npm run lint, npm run build|PASS|ESLint không báo lỗi. Vite 8.3.4 chuyển 82 module, JS 437,03 kB trước gzip.|
|prisma validate --config prisma7.config.ts|PASS|Schema hợp lệ.|
|prisma migrate deploy --config prisma7.config.ts|PASS|Chỉ PostgreSQL tạm ở loopback, đủ 6 migration.|
|backend node smoke.mjs, ca 1–5, 7–8|PASS|Đăng ký và login khách, admin, sai quyền 401/403, PUT không lộ hash, khách khác đọc và hủy 404, tìm theo tên và size, thêm/sửa/xóa giỏ, COD.|
|Ca 6 và 21, Chrome headless 375 × 812|PASS|Chọn M, điều hướng gallery, thêm giỏ 201, kiểm tra chiều rộng trang chủ, danh sách, chi tiết, giỏ, checkout, đơn và dashboard. Đổi khoảng 7 ngày.|
|Ca 9–10, mô phỏng cục bộ|PASS|Mock tạo/hủy link. SDK ký và xác minh với khóa giả. Chrome mở trực tiếp redirect PAID vẫn pending, gián đoạn hiển thị đúng, refresh sau khi thay dữ liệu thử hiện completed và ẩn hủy.|
|Ca 11–17, API|PASS|Chữ ký sai và lệch tiền 400, mã lạ ACK, callback đồng thời, hủy lặp, từ chối đã thu hoặc dữ liệu lệch, thu muộn không mở lại, hoàn có xác nhận, lặp không đảo hoàn, kiểm tra tồn.|
|Ca 18–19, API|PASS|Chặn nhảy bước, chặn giao chuyển khoản chưa thu, COD đi đủ bước. Admin hủy không thể mở lại. Hai checkout một 201. Kiểm tra trạng thái và kho sau tranh chấp hủy với admin và webhook.|
|Ca 20, API|PASS|Cả ba kỳ tăng đúng 4 đơn và 26.000 VND trên bộ thử, cảnh báo tăng rồi giảm sau hoàn. Chưa đối chiếu độc lập từng hạng bán chạy.|
|Ca 9–10 qua ngân hàng thật, ca 22, dịch vụ ngoài|PENDING / NOT EXECUTED|Không thử PayOS thật, Neon, ImageKit, Vercel, Render, thiết bị vật lý hay cookie qua proxy thật.|

Dùng DB riêng, tài khoản giả, HTTP API thật trên máy và Chrome với proxy loopback, chặn tài nguyên ngoài. DB tạm đã dừng. Để chạy lại smoke.mjs cần PostgreSQL tạm đã migrate, cổng 55492, user demo, database postgres, đường dẫn dữ liệu kết thúc bằng vinh-db-test/data, build backend trước. Script thêm fixture riêng mỗi lần. Không trỏ vào dữ liệu thật. Khởi chạy tsx trong sandbox ban đầu FAIL do uv_os_get_passwd, thay bằng chạy bản build. pg_ctl bị Windows chặn trong sandbox, sau khi cấp quyền đã chạy và dừng được. Không có lỗi kiểm thử ứng dụng còn mở trong các ca đã chạy. Giới hạn còn lại ở §2 và §8.

## 10. Ảnh hưởng đến khóa luận

|Phần|Chỉ cập nhật nội dung chịu tác động|
|---|---|
|Chương 1, yêu cầu chức năng|Bổ sung FR dashboard, quy tắc hủy và đối soát. Làm rõ doanh số đã thu, đơn vị VND và vai trò ADMIN.|
|Chương 2, use case và activity|Sửa tiền điều kiện hủy, chọn SKU và giá thay đổi. Thêm nhánh link lỗi, khách thoát, thu muộn, xác nhận hoàn và xem thống kê.|
|Chương 2, sơ đồ trạng thái|Vẽ riêng Order và Payment theo hai bảng §3, bỏ cạnh nhảy và lùi, giữ tổ hợp CANCELLED + COMPLETED.|
|Chương 2–3, sequence|Cập nhật D07 nếu mô tả DTO, checkout với expectedItems, transaction trừ/hoàn kho, webhook D13, admin PATCH, truy vấn dashboard và refresh.|
|Chương 2–3, component, ERD và bảng|Bổ sung dashboard vào React và Express hiện có. Giữ ERD và bảng. Giải thích payosOrderCode, transactionId, Decimal, không có paidAt hay Payment.amount.|
|Chương 3, triển khai giao diện và tích hợp|Thay ảnh trang kết quả, SKU, dashboard, modal đơn. Mô tả SDK, proxy, Origin, cookie và D20 Vercel → Render → Neon. Phân biệt cấu hình dự kiến với hạ tầng đã xác minh.|
|Chương 4, bảng kiểm thử|Cập nhật kết quả mong đợi và thực tế theo §9. Ghi rõ môi trường giả, mô phỏng, ca tranh chấp, thử lại và các ca chờ.|
|Chương 5, đánh giá|Nêu giới hạn đối soát thủ công, đơn bỏ dở giữ tồn, ngày thống kê, dữ liệu lịch sử, hiệu năng và tích hợp thật chưa nghiệm thu.|

## 11. Danh sách ảnh cần chụp

Dùng dữ liệu giả. Che tên thật, email, địa chỉ, điện thoại, mã tài khoản, QR, thông tin giao dịch, khóa, URL kết nối, cookie, token và log nhạy cảm. Đây là danh sách cần chụp, không phải bằng chứng đã triển khai.

- [ ] Trang chủ, tìm kiếm, lọc, sắp xếp và danh sách trên desktop và điện thoại.
- [ ] Trang chi tiết, vuốt ảnh, chọn màu và size, giỏ và checkout COD.
- [ ] Đăng ký, đăng nhập, lịch sử, hủy hợp lệ và đơn đã thu không hiện nút hủy.
- [ ] PayOS chờ, gián đoạn, xác nhận thành công từ backend và lỗi tải kết quả.
- [ ] Dashboard với bộ lọc, doanh số, phân bố, bán chạy, tồn thấp và cảnh báo.
- [ ] Admin danh mục, sản phẩm, tạo nhiều bước, sửa SKU và tải ảnh.
- [ ] Danh sách và chi tiết đơn, chuyển bước, thu COD, đơn hủy đã thu và xác nhận hoàn.
- [ ] Render build và dịch vụ, Vercel deployment và tải lại đường dẫn sâu.
- [ ] Neon schema và migration, ImageKit media, PayOS webhook và giao dịch thử đã che dữ liệu.
