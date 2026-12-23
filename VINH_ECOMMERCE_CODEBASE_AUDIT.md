# VINH E-Commerce — Kiểm toán mã nguồn phục vụ khóa luận

**Mốc khảo sát 21/12/2026 · B2C thời trang · Nhánh main · `6434e93bc6ca08b26b2e74184abb075ce5fa9c83`**

## 1. Tóm tắt điều hành

Mã nguồn thể hiện chuỗi mua hàng từ danh mục và lựa chọn SKU đến đặt đơn, trừ tồn, thanh toán COD hoặc PayOS, tra cứu và hủy. Quản trị viên có màn hình danh mục, sản phẩm, biến thể và đơn. Có thể dùng chuỗi này làm trục trình bày khóa luận. Chưa có căn cứ xác nhận vận hành production, giao tiền thật, chất lượng chịu tải hay tỷ lệ ca nghiệp vụ đạt.

Ba kết luận quan trọng cho thiết kế và bảo vệ khóa luận:

1. Đơn, dòng hàng, thanh toán, trừ tồn và xóa dòng giỏ nằm trong một giao dịch PostgreSQL. Đọc giá và giỏ xảy ra trước giao dịch. Tạo liên kết PayOS diễn ra sau commit. Hãy vẽ rõ ba đoạn này.
2. Đơn và thanh toán độc lập. Khách vẫn có thể hủy đơn PENDING đã trả tiền. Webhook đến muộn có thể ghi COMPLETED cho đơn CANCELLED. Trang success cũng được mở khi thoát thanh toán.
3. API quản trị rộng hơn màn hình. PUT tài khoản có thể trả cả passwordHash. Dashboard chỉ có tiêu đề. Chưa thấy bộ kiểm thử nghiệp vụ tự động. Ưu tiên bảo vệ dữ liệu và đối soát trước khi dùng dữ liệu thật.

**Cách đọc.** FR là mã truy vết do báo cáo đặt theo hành vi hiện hữu, chưa phải yêu cầu được chủ dự án nghiệm thu. I = đã có luồng trong mã, P = một phần hoặc chỉ có API, N = chưa thấy triển khai, V = cần kiểm chứng khi chạy dù đã có mã kết nối. Mọi kết luận I đều ở mức tĩnh. G = công khai, U = có phiên kể cả ADMIN, A = ADMIN, W = PayOS. B/ viết tắt backend/src/, F/ viết tắt frontend/src/. Số sau tên file hoặc hàm là dòng bắt đầu hoặc dòng liên quan ở commit trên. Đọc §4 cùng §8 qua mã FR, §10 bổ sung nhánh lỗi và §14 cung cấp ca thử.

## 2. Phạm vi và ảnh chụp kho mã

Git báo `main...origin/main`, không có thay đổi trước khi lập báo cáo. Không fetch nên chưa biết trạng thái máy chủ Git hiện thời. Đã dùng tùy chọn safe.directory giới hạn trong từng lệnh đọc vì tài khoản sandbox khác chủ thư mục. Không đổi Git config. Phạm vi gồm hai cây mã, manifest, lock, cấu hình, SQL, đối chiếu danh sách paths Swagger và tài liệu. Loại node_modules, dist, Prisma client sinh, nội dung bí mật .env và tài liệu công cụ .agents khỏi phân tích nghiệp vụ.

```text
./  .gitignore, AGENTS.md (hướng dẫn làm việc)
├── frontend/  package.json, package-lock.json, index.html, README.md
│   ├── vite.config.ts, eslint.config.js, tsconfig{,.app,.node}.json
│   └── src/  main.tsx, App.tsx, index.css, App.css
│       ├── layouts/, components/, context/, i18n/, lib/
│       ├── pages/ và pages/admin/
│       └── features/{admin,auth,carts,categories,orders,products,uploads,users}
└── backend/  package.json, package-lock.json, tsconfig.json
    ├── swagger.ts, swagger-output.json, prisma7.config.ts, skills-lock.json
    ├── prisma/  schema.prisma, seed.ts, migrations/ (6 thư mục SQL và migration_lock.toml)
    └── src/  server.ts
        ├── routes/, controllers/, schemas/, services/
        └── middlewares/, errors/, config/, utils/, types/
```

Hai ứng dụng npm độc lập, không thấy workspace package chia sẻ, Dockerfile, pipeline CI, manifest hạ tầng hay mẫu .env trong phạm vi khảo sát. Mỗi ứng dụng có .env cục bộ, không suy ra biến nào đã được cấp. README frontend là mẫu React + TypeScript + Vite. Không có tài liệu nghiệp vụ tương đương trong backend. Cấu trúc thư mục và khai báo gói không đủ chứng minh chức năng. Bằng chứng chính là route gắn thật, nơi gọi từ UI, controller, service và ràng buộc SQL.

## 3. Công nghệ và phụ thuộc

Phiên bản trái là yêu cầu package.json, phải là bản giải quyết trong package-lock.json cùng thư mục. dep/dev là nhóm khai báo. Bảng ghi rõ tác dụng trực tiếp, gián tiếp hoặc chỉ khai báo. Node.js của máy khảo sát là v22.20.0. Phiên bản Node triển khai và PostgreSQL chưa biết.

| Ứng dụng | Gói | Khai báo | Lock | Nhóm | Vai trò và bằng chứng |
|---|---|---|---|---|---|
| F | @payos/payos-checkout | ^1.0.9 | 1.0.9 | dep | Nhúng cửa sổ trả tiền · PayOSCheckout:2 |
| F | @tailwindcss/vite | ^4.3.3 | 4.3.3 | dep | Biên dịch utility CSS · vite.config.ts:1 |
| F | react | ^19.2.8 | 19.3.0 | dep | State, effect, context · AuthContext:2 |
| F | react-dom | ^19.2.8 | 19.3.0 | dep | Gắn DOM · main.tsx:2 |
| F | react-router | ^7.18.4 | 7.18.4 | dep | Điều hướng SPA · App.tsx:2 |
| F | tailwindcss | ^4.3.3 | 4.3.3 | dep | Kiểu responsive · index.css |
| F | @eslint/js | ^10.0.1 | 10.0.1 | dev | Lint @eslint/js · eslint.config.js:1–20 |
| F | @types/node | ^24.13.3 | 24.19.2 | dev | Khai báo kiểu cho node, không phải import runtime |
| F | @types/react | ^19.2.18 | 19.3.0 | dev | Khai báo kiểu cho react, không phải import runtime |
| F | @types/react-dom | ^19.2.7 | 19.3.0 | dev | Khai báo kiểu cho react-dom, không phải import runtime |
| F | @vitejs/plugin-react | ^6.1.1 | 6.1.2 | dev | JSX và dev · vite.config.ts:2 |
| F | eslint | ^10.10.0 | 10.12.0 | dev | Lint eslint · eslint.config.js:1–20 |
| F | eslint-plugin-react-hooks | ^7.1.1 | 7.1.1 | dev | Lint eslint-plugin-react-hooks · eslint.config.js:1–20 |
| F | eslint-plugin-react-refresh | ^0.5.6 | 0.5.7 | dev | Lint eslint-plugin-react-refresh · eslint.config.js:1–20 |
| F | globals | ^17.12.0 | 17.13.0 | dev | Lint globals · eslint.config.js:1–20 |
| F | typescript | ~6.0.2 | 6.0.3 | dev | Kiểm tra kiểu · tsconfig.app.json |
| F | typescript-eslint | ^8.69.0 | 8.71.2 | dev | Lint typescript-eslint · eslint.config.js:1–20 |
| F | vite | ^8.3.0 | 8.3.4 | dev | Dev, build và proxy · vite.config.ts |
| B | @payos/node | ^2.0.6 | 2.0.6 | dep | Tạo link và xác minh · order.service:10–16,215 |
| B | @prisma/adapter-pg | ^7.10.0 | 7.10.0 | dep | Kết nối PostgreSQL · config/prisma:3 |
| B | @prisma/client | ^7.10.0 | 7.10.0 | dep | Runtime cho client sinh, mã ứng dụng nhập từ generated/prisma · config/prisma:4 |
| B | bcrypt | ^6.0.0 | 6.0.0 | dep | Băm và so khớp · utils/auth:1 |
| B | cookie-parser | ^1.4.7 | 1.4.7 | dep | Đọc cookie · server:24 |
| B | cors | ^2.8.6 | 2.8.6 | dep | Chính sách origin · server:13–22 |
| B | dotenv | ^17.4.2 | 17.4.2 | dep | Nạp môi trường · config/prisma:1 |
| B | express | ^5.2.1 | 5.2.1 | dep | HTTP và Router · server:1 |
| B | imagekit | ^6.0.0 | 6.0.0 | dep | Ký upload · imagekit.service:1 |
| B | jsonwebtoken | ^9.0.3 | 9.0.3 | dep | Ký và kiểm JWT · utils/jwt:1 |
| B | pg | ^8.23.0 | 8.23.0 | dep | Driver qua adapter, không thấy import trực tiếp trong src |
| B | swagger-autogen | ^2.23.7 | 2.23.7 | dep | Sinh tài liệu thủ công · swagger.ts:1 |
| B | swagger-ui-express | ^5.0.1 | 5.0.1 | dep | Phục vụ tài liệu · server:29 |
| B | zod | ^4.6.5 | 4.6.5 | dep | Phân tích request · schemas/*.ts |
| B | @types/bcrypt | ^6.0.0 | 6.0.0 | dev | Khai báo kiểu cho bcrypt, không phải import runtime |
| B | @types/cookie-parser | ^1.4.10 | 1.4.10 | dev | Khai báo kiểu cho cookie-parser, không phải import runtime |
| B | @types/cors | ^2.8.19 | 2.8.19 | dev | Khai báo kiểu cho cors, không phải import runtime |
| B | @types/express | ^5.0.6 | 5.0.6 | dev | Khai báo kiểu cho express, không phải import runtime |
| B | @types/jsonwebtoken | ^9.0.10 | 9.0.10 | dev | Khai báo kiểu cho jsonwebtoken, không phải import runtime |
| B | @types/node | ^22.20.3 | 22.20.3 | dev | Khai báo kiểu cho node, không phải import runtime |
| B | @types/pg | ^8.23.1 | 8.23.1 | dev | Khai báo kiểu cho pg, không phải import runtime |
| B | @types/swagger-ui-express | ^4.1.8 | 4.1.8 | dev | Khai báo kiểu cho swagger-ui-express, không phải import runtime |
| B | prisma | ^7.10.0 | 7.10.0 | dev | CLI và cấu hình · prisma7.config.ts:4 |
| B | ts-node | ^10.9.2 | 10.9.2 | dev | Chỉ khai báo, không thấy script dùng |
| B | tsx | ^4.23.13 | 4.23.13 | dev | Chạy TypeScript dev, seed, swagger · package.json |


Ngoài gói npm, trình duyệt cung cấp fetch, FormData, URLSearchParams, localStorage và Intl.NumberFormat. React Context quản lý phiên và ngôn ngữ, không thấy kho Redux. Backend dùng ESM NodeNext, strict, ES2022. Script tsc của backend dựa trên compiler sẵn có nhưng package.json backend không khai báo trực tiếp typescript. Khả năng tái tạo trên máy sạch cần xác nhận.

## 4. Ma trận yêu cầu chức năng

Cột Route dùng tên mô-đun và dòng trong B/routes/{mô-đun}.route.ts. Order* gồm Order, OrderItem và Payment. “API” chỉ thao tác chưa thấy UI gọi trực tiếp. Các tiền điều kiện nêu trường hợp thành công. Quyền bắt buộc ở cột Vai.

| Mã | Chức năng và hành vi | Vai | Điều kiện luồng chính | UI hoặc đầu mối | API dưới /api/v1 | Miền dữ liệu | Mức | Route |
|---|---|---|---|---|---|---|---|---|
| FR01 | Danh mục theo tên | G | Có dữ liệu bất kỳ, kể cả rỗng | Listing, Categories, Products | GET /categories | Category | I | category:15 |
| FR02 | Cây gốc và con trực tiếp | G | Cây ba cấp | API | GET /categories/tree | Category | P | category:16 |
| FR03 | Chi tiết danh mục | G | Có ID | API | GET /categories/:id | Category | P | category:17 |
| FR04 | Tạo danh mục | A | Slug mới | CategoryForm | POST /categories | Category | I | category:22 |
| FR05 | Sửa danh mục | A | Có ID | CategoryForm | PUT /categories/:id | Category | I | category:23 |
| FR06 | Xóa danh mục | A | Không có sản phẩm | Categories | DELETE /categories/:id | Category | I | category:24 |
| FR07 | Tìm, lọc, sắp và phân trang | G | Có SKU bán được | Home, Listing, RelatedProducts | GET /products | Product, Category, ProductVariant | I | product:17 |
| FR08 | Liệt kê biến thể đang bật | G | Product ACTIVE | API | GET /products/:id/variants | Product, Category, ProductVariant | P | product:18 |
| FR09 | Chi tiết hàng đang bán | G | Product ACTIVE | ProductDetail | GET /products/:id | Product, Category, ProductVariant | I | product:19 |
| FR10 | Tra cứu nội bộ | A | Có hàng ẩn | Products | GET /products/admin/all | Product, Category, ProductVariant | I | product:24 |
| FR11 | Mở bản sửa cả SKU tắt | A | Có ID | ProductEdit | GET /products/admin/:id | Product, Category, ProductVariant | I | product:25 |
| FR12 | Tạo sản phẩm | A | Danh mục có thật | ProductCreationModal | POST /products | Product, Category, ProductVariant | I | product:26 |
| FR13 | Sửa hoặc lưu trữ | A | Có ID | ProductEdit | PUT /products/:id | Product, Category, ProductVariant | I | product:27 |
| FR14 | Tra SKU để đối chiếu | G | Có SKU | ProductCreationModal | GET /product-variants/sku/:sku | ProductVariant, Product | I | product-variant:13 |
| FR15 | Tra biến thể theo ID | G | Có ID | API | GET /product-variants/:id | ProductVariant, Product | P | product-variant:14 |
| FR16 | Tạo SKU | A | Product tồn tại | ProductVariantForm | POST /product-variants | ProductVariant, Product | I | product-variant:19 |
| FR17 | Sửa giá, tồn, bật/tắt | A | Có ID | ProductVariantEditor | PUT /product-variants/:id | ProductVariant, Product | I | product-variant:20 |
| FR18 | Xem giỏ cá nhân | U | Có Cart | Cart, Checkout | GET /carts | Cart, CartItem, ProductVariant, Product | I | cart:13 |
| FR19 | Thêm hoặc cộng dồn | U | Cart và SKU bán được | PdpDescription | POST /carts/items | Cart, CartItem, ProductVariant, Product | I | cart:15 |
| FR20 | Đặt lại số lượng | U | Có dòng trong giỏ | CartItemCard | PUT /carts/items/:variantId | Cart, CartItem, ProductVariant, Product | I | cart:17 |
| FR21 | Bỏ một dòng | U | Có dòng riêng | CartItemCard | DELETE /carts/items/:variantId | Cart, CartItem, ProductVariant, Product | I | cart:19 |
| FR22 | Dọn giỏ | U | Cart có 2 dòng | API | DELETE /carts/items | Cart, CartItem, ProductVariant, Product | P | cart:21 |
| FR23 | Đọc phiên và vai trò | U | User còn tồn tại | AuthContext | GET /users/me | User | I | user:21 |
| FR24 | Chọn địa chỉ mặc định | U | Có tài khoản | CheckoutForm | GET /users/me/addresses | User, Address | I | user:24 |
| FR25 | Thêm địa chỉ riêng | U | Có tài khoản | API | POST /users/me/addresses | User, Address | P | user:25 |
| FR26 | Sửa địa chỉ riêng | U | Đúng chủ | API | PUT /users/me/addresses/:addressId | User, Address | P | user:26 |
| FR27 | Xóa địa chỉ riêng | U | Đúng chủ | API | DELETE /users/me/addresses/:addressId | User, Address | P | user:27 |
| FR28 | Danh sách người dùng | A | Có phiên admin | API | GET /users | User | P | user:34 |
| FR29 | Tra tài khoản | A | Có ID | API | GET /users/:id | User | P | user:35 |
| FR30 | Cập nhật tài khoản | A | Có ID | API | PUT /users/:id | User | P | user:36 |
| FR31 | Xóa tài khoản | A | Tài khoản giả chưa có đơn | API | DELETE /users/:id | User | P | user:37 |
| FR32 | Đăng ký và tạo giỏ | G | Email chưa dùng | RegisterForm | POST /auth/register | User, Cart | I | auth:12 |
| FR33 | Đăng nhập | G | Có User | LoginForm | POST /auth/login | User (phiên) | I | auth:13 |
| FR34 | Đăng xuất | U | Cookie hợp lệ | StoreLayout, AuthContext | POST /auth/logout | User (phiên) | I | auth:14 |
| FR35 | Kiểm tra payload phiên | U | Cookie hợp lệ | API | GET /auth/test | User (phiên) | P | auth:15 |
| FR36 | Đặt hàng từ toàn bộ giỏ | U | Đủ tồn, địa chỉ hợp lệ | CheckoutForm, PayOSCheckout | POST /orders/checkout | CartItem, ProductVariant, Product, Address, Order*, Cart | I | order:18 |
| FR37 | Lịch sử cá nhân | U | Có phiên | Orders | GET /orders | Order* | I | order:19 |
| FR38 | Xem kết quả đặt hàng | U | Đúng chủ | OrderSuccess | GET /orders/:orderId | Order* | I | order:20 |
| FR39 | Hủy và hoàn tồn | U | Đúng chủ, PENDING | Orders | POST /orders/:orderId/cancel | Order*, ProductVariant | I | order:21 |
| FR40 | Tra cứu mọi đơn | A | Có phiên admin | AdminOrders | GET /orders/admin/all | Order* | I | order:26 |
| FR41 | Đổi trạng thái | A | Đơn chưa hủy | OrderDetailModal | PATCH /orders/admin/:orderId/status | Order* | P | order:27 |
| FR42 | Ký yêu cầu tải ảnh | A | Cấu hình ImageKit | ImageUploader | GET /uploads/imagekit-auth | — | V | upload:11 |
| FR43 | Nhận thông báo PayOS | W | SDK xác minh được | Máy chủ PayOS | POST /payments/payos/webhook | Payment, Order | V | server.ts:28 |


## 5. Tác nhân và quyền

|Tác nhân|Phạm vi|Giới hạn thực tế|
|---|---|---|
|Khách chưa đăng nhập G|FR01–03,07–09,14–15,32–33, trang chủ, đổi ngôn ngữ|Không có giỏ ẩn danh. Đọc biến thể trực tiếp không lọc trạng thái.|
|CUSTOMER U|Các thao tác công khai và FR18–27,34–39|ID tài khoản từ JWT. Giỏ, địa chỉ và đơn ràng buộc theo chủ. Không có PUT /users/me riêng.|
|ADMIN A|Mọi quyền U và FR04–06,10–13,16–17,28–31,40–42|Quyền U vẫn theo chủ. Không có endpoint admin hủy tùy ý.|
|PayOS W|Nhận yêu cầu tạo link, gửi FR43|Không cần cookie, xác minh qua SDK.|
|ImageKit|Cấp dịch vụ lưu và phân phối ảnh|Trình duyệt nhận thông số ký từ FR42 rồi tự tải ảnh lên.|
|PostgreSQL|Lưu trạng thái qua PrismaPg|Hạ tầng nội bộ trong mô hình logic. Không cần vẽ như người dùng nghiệp vụ.|

N: chưa thấy tự sửa hồ sơ, đổi/quên mật khẩu, trang quản lý khách hàng, thống kê doanh thu, hoàn tiền qua API nhà cung cấp, vận đơn tự động hoặc xóa cứng sản phẩm/SKU. Không coi đây là tiêu chí bắt buộc nếu chưa được xác nhận. P: UI địa chỉ chọn và lưu qua checkout, không thấy giao diện CRUD riêng. Vai ADMIN không được cấp qua đăng ký.

## 6. Kiến trúc và vòng đời yêu cầu

SPA React gọi một ứng dụng Express tổ chức theo lớp. Tám router cùng tiến trình, chung PrismaClient. Chưa có bằng chứng tách microservice. FE phân theo feature và page, BE phân theo trách nhiệm kỹ thuật. Kiểu dữ liệu nằm ở hai phía, không có bước đồng bộ tự động được chứng minh.

1. F/main.tsx:9–19 gắn StrictMode → BrowserRouter → LanguageProvider → AuthProvider → App. Guard chờ tải, giữ vị trí khi về login, đưa người thiếu ADMIN về / (F/components/ProtectedRoute.tsx:6–46). F/context/AuthContext.tsx:22–69 đọc lại /users/me, coi lỗi như mất phiên và xóa state kể cả logout thất bại. Cookie có thể còn nếu request thất bại.
2. F/lib/api-client.ts:1–42 ghép URL, gửi credentials include, JSON khi có body. Lỗi HTTP chuyển thành Error(message), không bảo toàn đầy đủ mã và fieldErrors. JSON không đọc được thành null. Kiểu generic không kiểm dữ liệu runtime.
3. B/server.ts:12–34 chạy cors → express.json → cookieParser → /api/v1 (B/routes/index.ts:14–21) → webhook riêng → Swagger → errorMiddleware. Đường dẫn tài nguyên dùng GET/POST/PUT/DELETE, PATCH cho trạng thái, POST cho hành động hủy và checkout. PUT ở nhiều nơi cho phép cập nhật từng phần.
4. B/middlewares/auth.middleware.ts:5–32 lấy token, verify và gắn req.user từ sub,role. role.middleware.ts:5–22 kiểm danh sách role. B/types/express.d.ts hỗ trợ kiểu. B/utils/auth.ts:3–12 dùng bcrypt cost 10. B/utils/jwt.ts:4–24 cần JWT_SECRET, thời hạn mặc định 15m. Không thấy truy vấn lại role trong middleware, danh sách thu hồi hoặc refresh token.
5. Controller kiểm Zod ở request có schema, chuyển dữ liệu đã parse cho service. Service áp dụng luật và gọi B/config/prisma.ts:1–17. AppError mang mã và thông báo. B/middlewares/error.middleware.ts:4–24 log lỗi, trả lỗi khác dạng 500 chung. JSON hỏng từ parser cũng có thể vào nhánh này. Không thấy middleware 404 JSON chung.

**Truy vết mẫu FR19.** F/features/products/components/PdpDescription.tsx:160–194 điều hướng khách về login hoặc gửi variantId,quantity. F/features/carts/api.ts:18–29 gọi apiRequest → POST /api/v1/carts/items → authenticate → handleCreateCartItem → createCartItemSchema → B/services/cart.service.ts:27–72. Service tìm Cart theo userId, ProductVariant kèm Product, tìm dòng cũ, kiểm tổng với tồn rồi update hoặc create. Kết quả 201 kể cả cộng dồn. UI nhận data hoặc hiển thị lỗi. Khi mở giỏ, F/pages/CartPage.tsx:85 gọi FR18 lấy lại quan hệ sản phẩm. Không có giữ hàng ở bước thêm.

## 7. Dữ liệu và thiết kế ERD

### 7.1. Thực thể và từ điển

Dòng thuộc backend/prisma/schema.prisma. Không có dấu ? là bắt buộc ở kiểu Prisma, [] là danh sách. Dấu — nghĩa là không khai báo thêm trên trường, các FK và unique ghép nằm ở §7.2. @id là PK, @unique là duy nhất, @default là giá trị khởi tạo. cuid() do Prisma cấp. Decimal trong migration là DECIMAL(65,30). Các thuộc tính quan hệ ảo không tạo thêm cột.

| Model | Chức năng | Dòng |
|---|---|---|
| User | Tài khoản và vai trò | 10 |
| Address | Địa chỉ giao lưu lại | 25 |
| Category | Phân cấp hàng | 42 |
| Product | Thông tin chung | 59 |
| ProductVariant | SKU, giá và tồn | 75 |
| Cart | Giỏ theo tài khoản | 95 |
| CartItem | Số lượng từng SKU | 106 |
| Order | Đơn và địa chỉ chụp lúc mua | 121 |
| OrderItem | Dòng lịch sử | 145 |
| Payment | Phương thức và đối soát | 163 |


| Cột | Kiểu | Thuộc tính | Ý nghĩa |
|---|---|---|---|
| User.id | String | @id @default(cuid()) | Định danh |
| User.name | String | — | Tên |
| User.email | String | @unique | Email đăng nhập |
| User.passwordHash | String | — | Mật khẩu đã băm |
| User.role | UserRole | @default(CUSTOMER) | Quyền |
| User.createdAt | DateTime | @default(now()) | Thời điểm tạo |
| User.updatedAt | DateTime | @updatedAt | Thời điểm sửa do Prisma quản lý |
| Address.id | String | @id @default(cuid()) | Định danh |
| Address.userId | String | — | FK → User |
| Address.recipient | String | — | Người nhận |
| Address.phone | String | — | Điện thoại |
| Address.address | String | — | Địa chỉ chi tiết |
| Address.city | String | — | Tỉnh/thành |
| Address.district | String | — | Quận/huyện |
| Address.ward | String | — | Phường/xã |
| Address.isDefault | Boolean | @default(false) | Ưu tiên khi chọn |
| Address.createdAt | DateTime | @default(now()) | Thời điểm tạo |
| Address.updatedAt | DateTime | @updatedAt | Thời điểm sửa do Prisma quản lý |
| Category.id | String | @id @default(cuid()) | Định danh |
| Category.parentId | String? | — | Danh mục cha |
| Category.name | String | — | Tên |
| Category.slug | String | @unique | Chuỗi định danh duy nhất |
| Category.description | String? | — | Mô tả |
| Category.coverImage | String? | — | Đường dẫn ảnh bìa |
| Category.createdAt | DateTime | @default(now()) | Thời điểm tạo |
| Category.updatedAt | DateTime | @updatedAt | Thời điểm sửa do Prisma quản lý |
| Product.id | String | @id @default(cuid()) | Định danh |
| Product.categoryId | String | — | FK → Category |
| Product.name | String | — | Tên |
| Product.slug | String | @unique | Chuỗi định danh duy nhất |
| Product.description | String? | — | Mô tả |
| Product.status | ProductStatus | @default(ACTIVE) | Trạng thái của bản ghi |
| Product.createdAt | DateTime | @default(now()) | Thời điểm tạo |
| Product.updatedAt | DateTime | @updatedAt | Thời điểm sửa do Prisma quản lý |
| ProductVariant.id | String | @id @default(cuid()) | Định danh |
| ProductVariant.productId | String | — | FK → Product |
| ProductVariant.isActive | Boolean | @default(true) | Cho phép bán |
| ProductVariant.size | String? | — | Kích cỡ |
| ProductVariant.color | String? | — | Màu |
| ProductVariant.price | Decimal | — | Đơn giá |
| ProductVariant.sku | String | @unique | Mã biến thể |
| ProductVariant.stockQuantity | Int | @default(0) | Tồn khả dụng |
| ProductVariant.images | String[] | — | Danh sách URL |
| ProductVariant.createdAt | DateTime | @default(now()) | Thời điểm tạo |
| ProductVariant.updatedAt | DateTime | @updatedAt | Thời điểm sửa do Prisma quản lý |
| Cart.id | String | @id @default(cuid()) | Định danh |
| Cart.userId | String | @unique | FK → User |
| Cart.createdAt | DateTime | @default(now()) | Thời điểm tạo |
| Cart.updatedAt | DateTime | @updatedAt | Thời điểm sửa do Prisma quản lý |
| CartItem.id | String | @id @default(cuid()) | Định danh |
| CartItem.cartId | String | — | FK → Cart |
| CartItem.variantId | String | — | FK → ProductVariant |
| CartItem.quantity | Int | @default(1) | Số lượng |
| CartItem.createdAt | DateTime | @default(now()) | Thời điểm tạo |
| CartItem.updatedAt | DateTime | @updatedAt | Thời điểm sửa do Prisma quản lý |
| Order.id | String | @id @default(cuid()) | Định danh |
| Order.userId | String | — | FK → User |
| Order.status | OrderStatus | @default(PENDING) | Trạng thái của bản ghi |
| Order.paymentStatus | PaymentStatus | @default(PENDING) | Bản sao trạng thái thu tiền |
| Order.recipient | String | — | Người nhận |
| Order.phone | String | — | Điện thoại |
| Order.address | String | — | Địa chỉ chi tiết |
| Order.city | String | — | Tỉnh/thành |
| Order.district | String | — | Quận/huyện |
| Order.ward | String? | — | Phường/xã |
| Order.totalAmount | Decimal | — | Tổng gồm phí |
| Order.createdAt | DateTime | @default(now()) | Thời điểm tạo |
| Order.updatedAt | DateTime | @updatedAt | Thời điểm sửa do Prisma quản lý |
| OrderItem.id | String | @id @default(cuid()) | Định danh |
| OrderItem.orderId | String | — | FK → Order |
| OrderItem.variantId | String | — | FK → ProductVariant |
| OrderItem.productName | String | — | Tên lúc mua |
| OrderItem.size | String | — | Kích cỡ |
| OrderItem.color | String | — | Màu |
| OrderItem.sku | String | — | Mã biến thể |
| OrderItem.price | Decimal | — | Đơn giá |
| OrderItem.quantity | Int | — | Số lượng |
| OrderItem.createdAt | DateTime | @default(now()) | Thời điểm tạo |
| Payment.id | String | @id @default(cuid()) | Định danh |
| Payment.orderId | String | @unique | FK → Order |
| Payment.method | PaymentMethod | — | Cách thu tiền |
| Payment.status | PaymentStatus | @default(PENDING) | Trạng thái của bản ghi |
| Payment.transactionId | String? | — | Mã giao dịch, chưa thấy ghi |
| Payment.payosOrderCode | Int? | @unique | Mã liên kết webhook |
| Payment.createdAt | DateTime | @default(now()) | Thời điểm tạo |
| Payment.updatedAt | DateTime | @updatedAt | Thời điểm sửa do Prisma quản lý |

### 7.2. Ma trận quan hệ

Mỗi FK trỏ đến id, ON UPDATE CASCADE cho cả 11 quan hệ theo SQL. Bội số đọc từ một bản ghi bên trái đến số bản ghi con bên phải. Chiều ngược lại bắt buộc một cha trừ parentId.

| Cha | FK con | Bội số | ON DELETE |
|---|---|---|---|
| Category | Category.parentId | 0..n | SET NULL |
| Category | Product.categoryId | 0..n | RESTRICT |
| Product | ProductVariant.productId | 0..n | RESTRICT |
| User | Address.userId | 0..n | CASCADE |
| User | Cart.userId | 0..1 | CASCADE |
| Cart | CartItem.cartId | 0..n | CASCADE |
| ProductVariant | CartItem.variantId | 0..n | RESTRICT |
| User | Order.userId | 0..n | RESTRICT |
| Order | OrderItem.orderId | 0..n | CASCADE |
| ProductVariant | OrderItem.variantId | 0..n | RESTRICT |
| Order | Payment.orderId | 0..1 | CASCADE |

CartItem unique(cartId,variantId) ngăn hai dòng cùng SKU trong giỏ. Không có unique tương ứng trên OrderItem. Các unique đơn cột xem từ điển. Không thấy @@index bổ sung hay CHECK dương cho giá, tồn, số lượng. Không có ràng buộc duy nhất cho địa chỉ mặc định hoặc tổ hợp kích cỡ/màu trong sản phẩm. ERD nên chia ba cụm tài khoản, hàng hóa, giao dịch. Đặt ProductVariant giữa hai bảng dòng. Địa chỉ của Order là bản sao, không nối FK Address. Order.payment tùy chọn dù checkout luôn tạo Payment.

### 7.3. Miền giá trị và lịch sử


| Enum | Giá trị chính xác |
|---|---|
| UserRole | CUSTOMER, ADMIN |
| ProductStatus | ACTIVE, INACTIVE, ARCHIVED |
| OrderStatus | PENDING, PROCESSING, SHIPPED, DELIVERED, CANCELLED |
| PaymentStatus | PENDING, COMPLETED, FAILED, REFUNDED |
| PaymentMethod | BANK_TRANSFER, COD |


Các mốc dưới backend/prisma/migrations/, mỗi thư mục có migration.sql:

- 20260917163617_init tạo Category, Product, ProductVariant và ProductStatus, chỉ mục và FK dòng 47–62.
- 20260917164353_add_ecommerce_models thêm bảy bảng, bốn enum, coverImage và images (1–17), unique và FK (120–153). SQL cho phép images TEXT[] NULL, Prisma khai báo String[] và UI dùng như mảng. Cần kiểm dữ liệu cũ.
- 20260920170003_make_variant_options_optional:2–3 bỏ NOT NULL của size và color trên SKU. OrderItem giữ kiểu bắt buộc.
- 20261108095750_update_ward_required:8 bắt buộc Address.ward, có cảnh báo nếu tồn tại NULL. Order.ward vẫn nullable.
- 20261124120000_add_variant_active_flag thêm isActive mặc định true. 20261220120000_add_payos_order_code:1–2 thêm INTEGER nullable, unique trên Payment.

Không thấy thiếu model hay enum cuối chuỗi khi đọc SQL. Chưa đối chiếu catalog DB sống, lịch sử áp dụng hay drift. Không suy ra DB đã qua đủ sáu mốc.


## 8. Mô-đun backend và danh mục API

Bảng sau nối trực tiếp với tên, mục đích, điều kiện và trạng thái ở §4. R = mô-đun:dòng route. Với m là mô-đun, lần lượt mở B/routes/m.route.ts, B/controllers/m.controller.ts, B/services/m.service.ts và B/schemas/m.schema.ts theo số dòng. Ngoại lệ auth.service..ts có hai dấu chấm, upload gọi imagekit.service.ts, webhook dùng controller và service order. FR35 xử lý inline. GET /api-docs và tài nguyên Swagger công khai là giao diện tài liệu ngoài 43 thao tác nghiệp vụ/kỹ thuật.

**Quy ước.** :id, :variantId, :addressId, :orderId, :sku là chuỗi path lấy từ req.params, không thấy schema path riêng. Q = query, B = JSON body, — = không yêu cầu thêm. Mặc định trả {success:true,data}, trừ FR34,35,43. User công khai gồm id,name,email,role,createdAt,updatedAt. Page(T) gồm items T[],page,pageSize,totalItems,totalPages. Order* đính kèm items và payment. Mọi route U/A thêm 401, A thêm 403. Mọi route có thể trả 500 khi lỗi ngoài AppError. Cột lỗi riêng liệt kê nhánh chính theo controller/service. 400 parse thường kèm errors theo trường, 404 thiếu tài nguyên hoặc sai chủ, 409 xung đột. Lỗi FK hay unique khi ghi đồng thời chưa có ánh xạ riêng.

| Mã | Vai | HTTP | Đầu vào và dòng Zod | Thành công | Lỗi riêng | R | Controller → service |
|---|---|---|---|---|---|---|---|
| FR01 | G | `GET /api/v1/categories` | — | 200 Category[] | — | category:15 | handleGetCategories:15 → getCategories:6 |
| FR02 | G | `GET /api/v1/categories/tree` | — | 200 Category[] + children | — | category:16 | handleGetCategoryTree:47 → getCategoryTree:14 |
| FR03 | G | `GET /api/v1/categories/:id` | — | 200 Category |  404 | category:17 | handleGetCategoryById:30 → getCategoryById:21 |
| FR04 | A | `POST /api/v1/categories` | B createCategorySchema:3 | 201 Category |  409 400 | category:22 | handleCreateCategory:63 → createCategory:31 |
| FR05 | A | `PUT /api/v1/categories/:id` | B updateCategorySchema:11 | 200 Category |  404 409 400 | category:23 | handleUpdateCategory:90 → updateCategory:44 |
| FR06 | A | `DELETE /api/v1/categories/:id` | — | 200 Category |  404 | category:24 | handleDeleteCategory:118 → deleteCategory:71 |
| FR07 | G | `GET /api/v1/products` | Q storeProductsQuerySchema:29 | 200 Page(Product + variants) + availableFilters |  400 | product:17 | handleGetActiveProducts:19 → getActiveProducts:101 |
| FR08 | G | `GET /api/v1/products/:id/variants` | — | 200 ProductVariant[] |  404 | product:18 | handleGetVariantsByProductId:97 → getVariantsByProductId:341 |
| FR09 | G | `GET /api/v1/products/:id` | — | 200 Product + variants |  404 | product:19 | handleGetProductById:68 → getActiveProductById:330 |
| FR10 | A | `GET /api/v1/products/admin/all` | Q adminProductsQuerySchema:41 | 200 Page(Product + variants) |  400 | product:24 | handleGetProductsAdmin:45 → getProducts:287 |
| FR11 | A | `GET /api/v1/products/admin/:id` | — | 200 Product + variants |  404 | product:25 | handleGetProductByIdAdmin:85 → getProductById:319 |
| FR12 | A | `POST /api/v1/products` | B createProductSchema:49 | 201 Product |  404 409 400 | product:26 | handleCreateProduct:113 → createProduct:354 |
| FR13 | A | `PUT /api/v1/products/:id` | B updateProductSchema:57 | 200 Product |  404 409 400 | product:27 | handleUpdateProduct:139 → updateProduct:387 |
| FR14 | G | `GET /api/v1/product-variants/sku/:sku` | — | 200 ProductVariant |  404 | product-variant:13 | handleGetVariantsBySku:28 → getVariantBySku:35 |
| FR15 | G | `GET /api/v1/product-variants/:id` | — | 200 ProductVariant |  404 | product-variant:14 | handleGetVariantById:13 → getVariantById:27 |
| FR16 | A | `POST /api/v1/product-variants` | B createProductVariantSchema:3 | 201 ProductVariant |  404 409 400 | product-variant:19 | handleCreateVariant:44 → createVariant:46 |
| FR17 | A | `PUT /api/v1/product-variants/:id` | B updateProductVariantSchema:13 | 200 ProductVariant |  404 409 400 | product-variant:20 | handleUpdateVariant:71 → updateVariant:79 |
| FR18 | U | `GET /api/v1/carts` | — | 200 CartItem[] + variant.product(name,status) |  404 | cart:13 | handleGetCart:14 → getCart:4 |
| FR19 | U | `POST /api/v1/carts/items` | B createCartItemSchema:3 | 201 CartItem |  404 400 | cart:15 | handleCreateCartItem:32 → createCartItem:27 |
| FR20 | U | `PUT /api/v1/carts/items/:variantId` | B updateCartItemSchema:7 | 200 CartItem |  404 400 | cart:17 | handleUpdateCartItem:60 → updateCartItemQuantity:74 |
| FR21 | U | `DELETE /api/v1/carts/items/:variantId` | — | 200 CartItem |  404 | cart:19 | handleDeleteCartItem:92 → deleteCartItem:120 |
| FR22 | U | `DELETE /api/v1/carts/items` | — | 200 {count} |  404 | cart:21 | handleClearCart:111 → clearCart:153 |
| FR23 | U | `GET /api/v1/users/me` | — | 200 User(id,name,email,role) |  404 | user:21 | handleGetUserProfile:51 → getUserProfile:34 |
| FR24 | U | `GET /api/v1/users/me/addresses` | — | 200 Address[] |  404 | user:24 | handleGetUserAddresses:114 → getUserAddresses:101 |
| FR25 | U | `POST /api/v1/users/me/addresses` | B createUserAddressSchema:20 | 201 Address |  404 400 | user:25 | handleCreateUserAddress:131 → createUserAddress:125 |
| FR26 | U | `PUT /api/v1/users/me/addresses/:addressId` | B updateUserAddressSchema:30 | 200 Address |  404 400 | user:26 | handleUpdateUserAddress:158 → updateUserAddress:149 |
| FR27 | U | `DELETE /api/v1/users/me/addresses/:addressId` | — | 200 Address |  404 | user:27 | handleDeleteUserAddress:190 → deleteUserAddress:184 |
| FR28 | A | `GET /api/v1/users` | — | 200 User công khai[] | — | user:34 | handleGetUsers:19 → getUsers:14 |
| FR29 | A | `GET /api/v1/users/:id` | — | 200 User công khai |  404 | user:35 | handleGetUserById:34 → getUserById:23 |
| FR30 | A | `PUT /api/v1/users/:id` | B updateUserSchema:9 | 200 User đầy đủ |  404 409 400 | user:36 | handleUpdateUser:68 → updateUser:57 |
| FR31 | A | `DELETE /api/v1/users/:id` | — | 200 User công khai |  404 | user:37 | handleDeleteUser:96 → deleteUser:85 |
| FR32 | G | `POST /api/v1/auth/register` | B registerUserSchema:3 | 201 User(id,name,email) |  409 400 | auth:12 | handleRegister:5 → registerUser:11 |
| FR33 | G | `POST /api/v1/auth/login` | B loginUserSchema:9 | 200 User(id,name,email) |  400 401 | auth:13 | handleLogin:39 → loginUser:52 |
| FR34 | U | `POST /api/v1/auth/logout` | — | 200 message thay data | — | auth:14 | handleLogout:73 |
| FR35 | U | `GET /api/v1/auth/test` | — | 200 user(id,role) thay data | — | auth:15 | inline |
| FR36 | U | `POST /api/v1/orders/checkout` | B checkoutSchema:14 | 201 Order* + paymentCheckoutUrl nếu chuyển khoản |  409 400 | order:18 | handleCreateOrder:25 → createOrder:22 |
| FR37 | U | `GET /api/v1/orders` | — | 200 Order*[] | — | order:19 | handleGetOrders:52 → getOrders:241 |
| FR38 | U | `GET /api/v1/orders/:orderId` | — | 200 Order* |  404 | order:20 | handleGetOrderById:68 → getOrderById:324 |
| FR39 | U | `POST /api/v1/orders/:orderId/cancel` | — | 200 Order* |  404 409 400 | order:21 | handleCancelOrder:86 → cancelOrderById:255 |
| FR40 | A | `GET /api/v1/orders/admin/all` | Q adminOrdersQuerySchema:41 | 200 Page(Order*) |  400 | order:26 | handleGetAllOrdersAdmin:104 → getAllOrdersAdmin:335 |
| FR41 | A | `PATCH /api/v1/orders/admin/:orderId/status` | B updateOrderStatusSchema:49 | 200 Order* |  404 409 400 | order:27 | handleUpdateOrderStatusAdmin:130 → updateOrderStatus:371 |
| FR42 | A | `GET /api/v1/uploads/imagekit-auth` | — | 200 token,expire,signature,publicKey | — | upload:11 | handleGetImageKitAuth:4 → generateImageKitAuth:20 |
| FR43 | W | `POST /api/v1/payments/payos/webhook` | B webhook SDK | 200 Chỉ success |  400 | server.ts:28 | handlePayOSWebhook:17 → processPayOSWebhook:215 |

### Hợp đồng và thao tác theo mô-đun

Các chuỗi bắt buộc dưới đây thường được trim và kiểm tra không rỗng. Dấu ? chỉ trường tùy chọn. Phụ lục B giữ nguyên bộ quy tắc để phân biệt chính xác transform, nullable và optional. Chỉ các schema xuất hiện trong bảng mới được xác nhận dùng ở các endpoint tương ứng.

|Mô-đun|Đầu vào và xử lý|
|---|---|
|auth|register name,email,password. Login email,password. Kiểm email, password chỉ cần một ký tự sau trim. Không nhận quyền tự chọn. Logout clearCookie.|
|user|Sửa name?,email?,role? dạng chuỗi, email chỉ min(1), service bỏ qua role. Địa chỉ recipient,phone,address,ward,district,city,isDefault? boolean. PUT địa chỉ từng phần. Các schema tạo user và login trong user.schema.ts không thay auth.schema.ts.|
|category|name,slug,description?,parentId? nullable,coverImage? chuỗi. PUT tất cả tùy chọn. Phần ghi chuyển data cho Prisma. Không có kiểm cây hợp lệ ở service.|
|product|categoryId,name,slug,description?,status? ProductStatus. PUT từng phần. Kiểm trùng slug và sự tồn tại Category. GET công khai dùng ACTIVE, GET quản trị xem mọi trạng thái.|
|product-variant|productId,sku,price > 0,stock nguyên ≥ 0,size?,color?,images? mảng URL. PUT bỏ productId, thêm isActive? và các trường còn lại tùy chọn. Nhánh đổi productId trong service không có trường tương ứng qua Zod.|
|cart|POST variantId,quantity nguyên dương. PUT chỉ quantity, khóa biến thể từ path. DELETE trả dòng đã xóa hoặc số lượng qua deleteMany.|
|order|paymentMethod bắt buộc cùng addressId hoặc address {recipient,phone,address,city,district,ward?} và saveAddress? boolean. Nhánh addressId xét trước. PATCH cần ít nhất orderStatus hoặc paymentStatus đúng enum. Webhook chuyển req.body cho SDK.|
|upload|Không nhận file trong Express. Middleware ADMIN trước khi cấp thông số ký. Thiếu cấu hình → AppError 500.|

**Query danh sách.** FR07/10/40 ép page nguyên ≥1 mặc định 1, pageSize 1–100 mặc định 12/10/10, search trim tối đa 200 mặc định rỗng. FR07 nhận categoryId, sizes và colors dạng CSV hoặc mảng (tách, trim, bỏ rỗng/trùng), minPrice/maxPrice không âm, chuỗi rỗng bỏ qua, không thấy buộc min ≤ max. sort mặc định newest, còn price_asc, price_desc, name, name_desc. FR10 thêm categoryId khớp chính xác và status, tìm name/slug. FR40 thêm status, paymentStatus, tìm id/recipient/phone. FR37 không phân trang.

**Độ tin cậy tài liệu.** backend/swagger.ts:3–12 vẫn ghi tiêu đề mẫu và host local. Danh sách paths của swagger-output.json thiếu /products/admin/all, /products/admin/{id}, /uploads/imagekit-auth và /payments/payos/webhook dưới /api/v1. Chỉ dùng Swagger làm tài liệu phụ.

## 9. Sitemap và giao diện

Dòng trong F/App.tsx. Tên trang là file dưới F/pages/ hoặc F/pages/admin/, đuôi .tsx. Mã số chỉ FR, do đó tra được cả phương thức lẫn URL ở §8. Mọi nhánh kế thừa AuthProvider FR23. Đăng xuất FR34 từ layout. Trang không tìm thấy nằm ngoài hai layout.

### 9.1. Cửa hàng

|URL|Trang, dòng|Quyền|Thành phần, nghiệp vụ và API|Mức|
|---|---|---|---|---|
|/|HomePage 31|G|Ảnh hero, ProductCard, FR07 newest trang 1 lấy 4. Lỗi tải hàng mới bị bỏ qua (HomePage:20–31).|I|
|/login|LoginPage 32|G|LoginForm FR33,23, quay lại pathname hợp lệ hoặc theo quyền.|I|
|/register|RegisterPage 33|G|RegisterForm FR32,23, về trang chủ.|I|
|/products|ProductsListingPage 34|G|ProductFilterSidebar, ProductCard, StorePagination, FR01,07. Đồng bộ URL, lọc và đổi trang.|I|
|/products/:productId|ProductDetailPage 35|G|ProductImageGallery, PdpDetail trong PdpDescription, RelatedProducts. FR09,07 và FR19 cần U.|I|
|/cart|CartPage 38|U|CartItemCard FR18,20,21. Tính tổng, khóa checkout khi giỏ rỗng hoặc hàng không hợp lệ.|I|
|/checkout|CheckoutPage 39|U|CheckoutForm, OrderSummary, PayOSCheckout. FR18,24,36. COD mặc định.|I, PayOS V|
|/orders|OrdersPage 40|U|Danh sách, dòng hàng, xác nhận hủy FR37,39.|I|
|/orders/:orderId/success|OrderSuccessPage 42–43|U|FR38 đọc một đơn, địa chỉ, phí suy ra từ tổng trừ tiền hàng, trạng thái tại lúc đọc.|I|
|*|NotFoundPage 59|G|Fallback phía client, không có API riêng.|I|

### 9.2. Quản trị

|URL|Trang, dòng|Quyền|Thành phần, nghiệp vụ và API|Mức|
|---|---|---|---|---|
|/admin|DashboardPage 51|A|Tiêu đề dịch, không truy vấn số liệu (DashboardPage:3–10).|P|
|/admin/categories|CategoriesPage 52|A|CategoryForm và CategoryTable, lọc trên client, xác nhận xóa FR01,04–06.|I|
|/admin/products|ProductsPage 53|A|ProductTable, Pagination, ProductCreationModal → ProductInformationForm, ProductVariantsStep, ProductVariantForm. FR01,10,12–14,16,42.|I, ảnh V|
|/admin/products/:productId|ProductEditPage 54|A|ProductInformationForm, ProductVariantEditor và form thêm SKU, ImageUploader. FR01,11,13,16,17,42.|I, ảnh V|
|/admin/orders|OrdersPage (AdminOrdersPage) 55|A|OrderTable, OrderDetailModal, Pagination, FR40–41. Lọc hai trạng thái, sửa trong modal.|P về đồng nhất luật|

### 9.3. Trạng thái và trải nghiệm

- F/layouts/StoreLayout.tsx:20–105 có điều hướng desktop/mobile, cart và LanguageSwitcher. AdminLayout.tsx:10–16,60–120 có menu di động, link về cửa hàng. LanguageContext.tsx:31–47 lưu lựa chọn qua localStorage, từ điển F/i18n/{vi,en}.ts. F/lib/format-price.ts:1–7 luôn dùng vi-VN, VND, 0 chữ số lẻ.
- LoginForm:23–53 và RegisterForm:25–47 kiểm trống, giữ trạng thái đang gửi và lỗi. Login kiểm refreshUser thành công, register vẫn điều hướng nếu refresh trả null. Không thấy cơ chế đồng bộ hết hạn trên mọi request.
- F/pages/ProductDetailPage.tsx:22–111 dùng cờ isActive khi tải, skeleton, lỗi và thử lại, nhánh thiếu dữ liệu. CheckoutPage:14–43,59–115 tải song song giỏ và địa chỉ, khóa gửi khi đang xử lý hoặc hàng không hợp lệ. CartPage:68–75,196–198 và OrdersPage có trạng thái giỏ/danh sách rỗng. Trang admin sản phẩm và đơn dùng timer và cleanup (ProductsPage:58–92, OrdersPage:59–97).
- Có nhãn aria cho breadcrumb, vùng PayOS, nhãn bộ lọc và lưới responsive md/lg. Chưa đo tương phản, thứ tự focus, sử dụng chỉ bàn phím, trình đọc màn hình hoặc chiều rộng thật. Không kết luận đạt WCAG.
- F/features/*/api.ts tập trung request theo miền, types.ts mô tả dữ liệu, còn xử lý bất đồng bộ chủ yếu ở page/component. F/features/users/api.ts có đủ hàm CRUD nhưng CheckoutPage:65–68 chỉ gọi đọc địa chỉ. Không thấy nút gọi clearCart hay trang hồ sơ riêng.


## 10. Quy trình và luật nghiệp vụ

Đọc từng dòng cùng FR tương ứng để lấy tác nhân, tiền điều kiện, giao diện, HTTP, controller, service, bảng và mức xác minh. Trình tự dưới đây mô tả từ khi kích hoạt tới hậu điều kiện. Chỉ các dòng ghi rõ dịch vụ ngoài mới cần tích hợp ngoài PostgreSQL cho thao tác dữ liệu.

|Quy trình và FR|Luồng chính và kết quả|Thay thế, ngoại lệ và giới hạn|
|---|---|---|
|P01 đăng ký 32,23|G gửi form → kiểm email → bcrypt → nested create User CUSTOMER và Cart → ký JWT → cookie → đọc hồ sơ.|Trùng trả 409, sai cấu trúc 400. Ký token sau tạo user, lỗi muộn có thể để lại tài khoản.|
|P02 đăng nhập, thoát 33–35,23|G gửi thông tin → tìm email → compare → cookie → đọc role từ DB. U thoát xóa cookie và state.|Sai email hoặc mật khẩu cùng 401. Token đã cấp không bị thu hồi phía server khi thoát.|
|P03 tài khoản 23,28–31|U đọc hồ sơ. A đọc danh sách theo tên, xem, sửa name/email hoặc xóa qua API.|Trùng email 409. role parse nhưng không ghi. Có đơn thì FK RESTRICT có thể thành 500. Không có trang quản trị khách hàng.|
|P04 địa chỉ 24–27,36|Chọn mặc định trước, tiếp đến bản ghi đầu hoặc nhập mới. API thêm/sửa mặc định bỏ cờ các bản ghi cũ trước khi ghi.|Kiểm userId khi sửa/xóa. Hai lần ghi mặc định không chung transaction. Xóa không chọn lại mặc định. Checkout lưu địa chỉ mới với isDefault=false và ward thiếu thành chuỗi rỗng, API địa chỉ yêu cầu ward khác rỗng.|
|P05 duyệt 01–03,07|Chọn danh mục → lấy các hậu duệ bằng Map và visited → tìm tên/mô tả/slug không phân biệt hoa thường → phân trang.|Tree chỉ gốc và con trực tiếp. Lọc size/màu/giá cần cùng một SKU bật còn tồn. Không có lọc SKU thì ACTIVE hết hàng vẫn có thể xuất hiện.|
|P06 xem và chọn 08–09,14–15,19|Tải biến thể bật, gộp URL ảnh không trùng, ưu tiên SKU còn hàng đầu tiên. Chọn màu và size hợp lệ → tìm SKU còn hàng → chọn số lượng.|Thiếu chiều màu/size thì bỏ so chiều đó. Nếu trùng tổ hợp, find chọn bản ghi phù hợp đầu tiên. Không thấy bảo đảm thứ tự. Khách được đưa tới login.|
|P07 giỏ 18–22|Thêm cộng dồn, PUT thay số lượng, xóa theo variantId trong giỏ hoặc xóa mọi dòng qua API. Đọc lại giá hiện tại từ biến thể.|Không trừ tồn khi thêm. Dòng cũ không còn bán vẫn xóa được nếu SKU tồn tại. Hai lần cộng đồng thời có thể ghi đè do đọc rồi ghi.|
|P08 đặt hàng 18,24,36|CheckoutPage tải giỏ và địa chỉ → khách chọn COD hoặc BANK_TRANSFER → máy chủ tạo đơn và trừ tồn như §10.1.|Giỏ rỗng, địa chỉ sai chủ, SKU tắt, sản phẩm không ACTIVE hoặc thiếu tồn ban đầu trả 400. Xung đột lúc ghi trả 409.|
|P09 thu tiền 36,38,41,43|COD chờ admin đánh dấu. BANK_TRANSFER tạo link PayOS, mở embedded, webhook cập nhật hai trường thanh toán.|Thoát frame chỉ điều hướng. Không có polling thấy ở OrderSuccessPage:26. Lỗi tạo link xử lý bù ở §11.|
|P10 theo dõi và hủy 37–39|Lịch sử mới trước. Chủ xác nhận hủy → đọc đơn và items → đổi có điều kiện → tăng lại từng SKU → đọc lại đơn.|Sai chủ 404, không PENDING 400, tranh chấp 409. Không phục hồi giỏ, không tự hoàn tiền.|
|P11 xử lý đơn 40–41|A tìm kiếm → mở modal → chọn một hoặc hai trạng thái → PATCH → transaction cập nhật Order và Payment nếu yêu cầu → đọc lại.|Không Payment mà sửa thanh toán trả 409. Đơn hủy không sửa. UI hạn chế hơn server, xem §11.|
|P12 danh mục 01,04–06|A nhập form, trim, parent trống thành null → tạo/sửa, xác nhận trước xóa.|Slug trùng 409. CategoryForm:55 loại chính nó khỏi danh sách cha nhưng không loại mọi hậu duệ. Có thể tạo chu trình. Xóa danh mục còn sản phẩm gặp FK, con trực tiếp của danh mục xóa được trở thành gốc.|
|P13 sản phẩm 10–13|A tạo thông tin chung rồi chuyển bước SKU. Sửa kiểm Category và slug. Đổi INACTIVE hoặc ARCHIVED để ẩn.|Sản phẩm có thể tồn tại trước SKU. Lưu các bước không nguyên tử. Không thấy xóa cứng.|
|P14 SKU và kho 14,16–17|A nhập SKU duy nhất, giá, stock, ảnh → connect Product, đổi stock thành stockQuantity. Editor có thể bật/tắt hoặc ghi tồn tuyệt đối.|ProductCreationModal:90–143 tạo tuần tự, bỏ clientId đã lưu, nếu lỗi đọc SKU và đối chiếu bản nháp trước khi coi thành công. Có thể lưu một phần. Sửa tồn dựa trên bản cũ có thể ghi đè bán hàng.|
|P15 ảnh 42,16–17|Chọn file → xin chữ ký cho từng file → POST ImageKit → nhận URL → cập nhật mảng trong form → lưu SKU.|ImageUploader:18–46 giữ URL thành công trước lỗi. Bỏ form sau tải có thể để ảnh không tham chiếu. coverImage danh mục nhận chuỗi riêng.|
|P16 ngôn ngữ, UI nội bộ|LanguageSwitcher đổi Context → tra vi/en → ghi localStorage → các component đọc lại.|Không có API hay cột ngôn ngữ. Không suy ra mọi thông báo backend đã dịch.|

**Giá niêm yết và thứ tự.** B/services/product.service.ts:30–99,101–286 tính availableFilters trên toàn tập SKU bật, còn tồn, sản phẩm ACTIVE. Nhánh giá dùng Prisma.sql và $queryRaw với LEFT JOIN LATERAL lấy MIN giá SKU bật còn tồn của sản phẩm, NULLS LAST, rồi truy vấn lại theo ID và sắp lại. SKU quyết định giá nhỏ nhất có thể khác SKU thỏa bộ lọc. Nhánh tên và mới nhất dùng findMany, count. F/features/products/utils.ts:15–21 cũng lấy giá nhỏ nhất còn tồn. PDP dùng SKU được chọn (PdpDescription:71–126). Không suy ra giá hiển thị đã được khóa.

### 10.1. Phạm vi giao dịch checkout

B/services/order.service.ts là nguồn cho các số dòng sau.

1. **22–90, ngoài giao dịch.** Đọc mọi CartItem theo cart.userId kèm variant.product. Kiểm hàng và địa chỉ. subtotal = Σ(variant.price × quantity) bằng Prisma.Decimal. totalAmount = subtotal + 1.000 VND. Không lấy tổng từ client. CartPage:74 và OrderSummary:9 lặp phí cố định. Không có cột phí riêng, mã giảm giá hay tính thuế riêng trong công thức.
2. **91–114.** Sao chép người nhận, điện thoại và địa chỉ vào Order. Mỗi OrderItem giữ variantId, productName, sku, size, color, price, quantity. size/color null chuyển thành chuỗi rỗng. Không chụp ảnh sản phẩm. Đổi giá hay tên sau này không đổi bản ghi lịch sử.
3. **115–185, trong $transaction.** Tạo Order với items và Payment, tùy chọn lưu Address. Mỗi updateMany yêu cầu đúng ID, isActive và stockQuantity ≥ quantity rồi decrement. Nếu count khác 1, ném 409. Sau Promise.all xóa dòng theo chủ và so số dòng xóa với số đã đọc. Ném lỗi sẽ rollback các ghi trong transaction. Cart vẫn tồn tại.
4. **186–213, sau commit.** COD trả đơn. Chuyển khoản tạo link ngoài DB. Khi lưu mã thành công, response ghép URL vào đối tượng đơn đã tạo trước đó, vì vậy payment lồng trong response ban đầu có thể chưa phản ánh mã vừa ghi.

**Trùng đơn và tranh chấp.** Hai checkout đọc cùng giỏ thường bị chặn ở tồn hoặc số dòng xóa sau khi yêu cầu trước commit. Không thấy khóa idempotency hay phiên bản giỏ. Thay số lượng, giá, trạng thái Product hoặc thay SKU nhưng giữ nguyên số dòng có thể lọt kiểm tra. Gửi lại sau khi giỏ được nạp lại có thể tạo đơn khác. Không thể cam kết xử lý đúng một lần. Cần kiểm thử xen kẽ có kiểm soát trên DB thử.

## 11. Vòng đời đơn và thanh toán

Nguồn đối chiếu F/features/orders/status-rules.ts:3–19, components/OrderDetailModal.tsx:42–43,114–123 trong cùng feature, F/pages/OrdersPage.tsx:211 và B/services/order.service.ts:215–239,255–322,371 đến cuối. Bảng mô tả khi không có ghi đồng thời. Ký hiệu S = PENDING, PROCESSING, SHIPPED, DELIVERED. T = PENDING, COMPLETED, FAILED, REFUNDED.

### 11.1. Order.status

|Từ|Đích UI quản trị|Đích API và tác nhân|Điều kiện, tác dụng|
|---|---|---|---|
|Chưa có|—|PENDING, U checkout|Cả hai trường thanh toán PENDING, trừ tồn|
|PENDING|PROCESSING, SHIPPED, DELIVERED|S qua A, CANCELLED qua FR39|Chủ hoặc xử lý bù hủy, hoàn tồn|
|PROCESSING|PENDING, SHIPPED|S qua A|Không tự đổi thanh toán|
|SHIPPED|DELIVERED|S qua A|Không tích hợp vận chuyển|
|DELIVERED|Không có|S qua A|Có thể lùi trạng thái qua API|
|CANCELLED|Không có|Không có qua FR41|FR39 lặp bị từ chối|

PATCH quản trị cấm đích CANCELLED, không áp đồ thị từng bước, cho phép cả ghi lại cùng trạng thái. Hủy dùng updateMany theo id,userId,status=PENDING và hoàn tồn trong transaction. Admin đọc trước rồi update theo id, không có điều kiện trạng thái cũ ở lần ghi. Khi chạy song song với hủy cần kiểm nguy cơ ghi lại trạng thái sau khi đã hoàn tồn. Hai transaction hủy và cập nhật admin đặt maxWait 10 giây và timeout 20 giây.

### 11.2. Payment.status và Order.paymentStatus

|Từ|UI admin|API admin FR41|Webhook FR43|
|---|---|---|---|
|Khởi tạo|—|FR36 tạo PENDING|—|
|PENDING|COMPLETED, FAILED|T|COMPLETED nếu hợp lệ|
|COMPLETED|REFUNDED|T|Không ghi lại nếu Payment đã COMPLETED|
|FAILED|PENDING, COMPLETED|T|Có thể COMPLETED|
|REFUNDED|PENDING, COMPLETED, FAILED|T|Có thể COMPLETED|

- FR41 yêu cầu Order chưa hủy và có Payment nếu sửa tiền, ghi cả hai trong transaction. Không phân biệt COD và BANK_TRANSFER. REFUNDED ở đây là nhãn dữ liệu. Chưa thấy lệnh chuyển tiền hoàn, xác nhận COD từ đơn vị vận chuyển hoặc tự đổi tiền khi giao xong.
- FR43 xác minh SDK, tra payosOrderCode. Không tìm thấy vẫn trả 200. Sai amount trả 400. Với đúng tiền, data.code khác "00" không ghi FAILED. Mã "00" và Payment chưa COMPLETED thì cập nhật cả hai bằng transaction. Không kiểm Order.status, không chuyển đơn sang PROCESSING. Callback lặp không tự sửa bản sao lệch nếu Payment đã COMPLETED.
- FR39 không kiểm trạng thái thanh toán, không hủy link PayOS thông thường. Khách có thể hủy đơn đã trả khi Order còn PENDING. Hủy không đổi hai trường thanh toán. Cần quy trình đối soát nếu tiền đến sau khi hoàn tồn.
- Khi thiết lập BANK_TRANSFER lỗi, nếu đã nhận link thì thử cancel link và bỏ qua lỗi hủy link, sau đó gọi cancelOrderById và ném lỗi. Đây là giao dịch bù có thể thất bại. Không khôi phục giỏ hay xóa địa chỉ vừa lưu. Nếu người mua đơn thuần thoát, không thấy tác vụ hết hạn tự hoàn tồn.


## 12. Dịch vụ bên ngoài

|Thành phần|Giao tiếp và dữ liệu|Cấu hình, lỗi và mức kiểm chứng|
|---|---|---|
|PostgreSQL|B/config/prisma.ts:1–17 dùng PrismaPg và PrismaClient, giữ 10 bảng §7. Trình duyệt không nhận thông tin kết nối.|DATABASE_URL cần lúc nạp module. Thiếu biến ném lỗi. Lỗi DB chưa xử lý thành 500. Cơ chế TLS, nhà cung cấp, phiên bản, quyền DB chưa rõ.|
|PayOS|B/services/order.service.ts:13–17,186–239 gọi SDK tạo yêu cầu với mã ngẫu nhiên 9 chữ số, số tiền nguyên, mô tả cắt 25 ký tự và cùng đường dẫn success cho return/cancel. Payment lưu payosOrderCode unique. Không thấy lưu checkoutUrl hoặc gán transactionId. F/features/orders/components/PayOSCheckout.tsx:11–27 mở usePayOS embedded. Webhook gọi SDK verify.|PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY, FRONTEND_URL. Khởi tạo client khi import. Lỗi SDK chưa được đổi thành AppError thường vào 500. Mã trùng không thấy retry. Có tích hợp cổng thực trong mã, chưa biết môi trường, webhook đã đăng ký hay giao dịch đã thành công.|
|ImageKit|B/services/imagekit.service.ts:4–26 cấp token, expire, signature và publicKey. F/features/uploads/api.ts:8–42 gửi multipart trực tiếp tới upload.imagekit.io. Lưu URL ở ProductVariant.images. ProductImageGallery:172 thêm tham số biến đổi. HomePage:8 dùng ảnh tĩnh từ CDN.|IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT. Private key chỉ phục vụ ký ở BE. FE đọc lỗi HTTP và giữ ảnh thành công. Chưa xác nhận chính sách giới hạn file, dọn ảnh, CDN hay quota.|
|Google Fonts|F/index.css:1 tải stylesheet bên ngoài từ trình duyệt. Không có ghi DB hay xác thực trong ứng dụng.|Cần mạng, không thấy xử lý lỗi riêng. Cần kiểm font dự phòng và chính sách tải tài nguyên ngoài.|
|Render|frontend/vite.config.ts:8–12 có đích proxy HTTPS thuộc onrender.com.|Chỉ là dấu hiệu cấu hình dev. Chưa xác minh máy chủ, chủ sở hữu hay bản đang chạy.|

## 13. Môi trường và triển khai

|Lớp|Phát triển cục bộ|Build và vận hành dự kiến|
|---|---|---|
|FE|Trong frontend, npm run dev chạy Vite. /api mặc định chuyển tới host Render trong vite.config.ts, địa chỉ backend local bị comment.|npm run build chạy tsc -b rồi vite build. npm run preview để xem thử. Chưa có lệnh phục vụ production chuyên biệt. Cần host static hỗ trợ fallback index.html cho BrowserRouter và cấu hình API phù hợp.|
|BE|Trong backend, npm run dev chạy tsx watch src/server.ts. PORT mặc định 5000.|npm run build chạy tsc từ src đến dist. npm start chạy node dist/server.js. Đảm bảo môi trường hỗ trợ ESM và JSON import, mang theo swagger-output.json ở cấp trên dist (server.ts:10). main trong manifest ghi index.js nhưng script start dùng dist/server.js.|
|DB|backend/prisma7.config.ts:4–14 chỉ schema, migrations và DATABASE_URL. Generator ghi src/generated/prisma.|Cần PostgreSQL đúng cấu trúc, kiểm lịch sử migration, dữ liệu ward, sao lưu và quyền trước khi áp dụng trong quy trình riêng. Xác nhận CLI dùng đúng file tên prisma7.config.ts, sinh client phù hợp trước biên dịch. Không thấy bước generate/migrate trong script build. seed.ts:22 tạo danh mục, không xác nhận có admin.|

**Biến bổ sung cho §12.** F/lib/api-client.ts:1–3 dùng VITE_API_BASE_URL tại build hoặc /api/v1 và loại dấu / cuối. Nếu dùng đường dẫn tương đối khi production, cần chuyển tiếp /api tới BE. Proxy Vite dev không chứng minh có reverse proxy production. B/server.ts:12–22 dùng PORT, CORS_ORIGINS tách dấu phẩy, trim, bỏ rỗng, mặc định http://localhost:5173 và credentials=true. FRONTEND_URL cũng mặc định origin local này khi tạo link. JWT_SECRET bắt buộc, JWT_EXPIRES_IN mặc định 15m. NODE_ENV=production bật secure. Cookie token luôn httpOnly, sameSite=lax và maxAge 15 phút cố định (B/controllers/auth.controller.ts:24–29,57–62,79–84). Nếu đổi TTL JWT, hạn cookie có thể lệch. Cần kiểm tra cookie khi FE và BE khác site, kể cả khi CORS cho phép credentials.

**Sơ đồ triển khai có thể khẳng định ở mức logic.** Trình duyệt tải SPA, gửi HTTP(S) đến API, API dùng kết nối PostgreSQL và SDK PayOS, PayOS gọi webhook về API. Trình duyệt trực tiếp dùng ImageKit và giao diện PayOS. Vị trí TLS, DNS, proxy, host FE, số tiến trình, DB managed, vùng địa lý, logging và backup đều chưa biết. Không dùng dev mặc định thử ghi dữ liệu khi chưa xác định host đích.

## 14. Kiểm thử và đánh giá

### 14.1. Kết quả thực hiện

Chạy từ thư mục gốc bằng công cụ đã có trên máy, không cài thêm. Các lệnh kiểm chất lượng dưới đây đều hoàn tất với exit code 0.

|Lệnh chính xác|Kết quả quan sát|
|---|---|
| `node -v` |v22.20.0|
| `backend\node_modules\.bin\tsc.cmd -p backend --noEmit` |Không báo lỗi TypeScript trong phạm vi tsconfig backend|
| `frontend\node_modules\.bin\tsc.cmd -p frontend/tsconfig.app.json --noEmit` |Không báo lỗi kiểu ứng dụng|
| `frontend\node_modules\.bin\tsc.cmd -p frontend/tsconfig.node.json --noEmit` |Không báo lỗi kiểu cấu hình Node|
| `npm.cmd --prefix frontend run lint` |eslint . kết thúc, không in cảnh báo hay lỗi|

Không tìm thấy tệp test/spec ứng dụng hay framework kiểm thử trực tiếp trong manifest. backend/package.json có script test chỉ in thông báo rồi exit 1. Frontend có lint, không có script test. GET /auth/test đọc phiên, không phải bộ kiểm thử. Không chạy script giả, build phát sinh dist, server, migration, seed, trình duyệt hoặc kiểm thử trên môi trường thật. Không có số liệu độ phủ, thời gian đáp ứng hay tỉ lệ đạt nghiệp vụ.

### 14.2. Thuộc tính chất lượng, rủi ro và ưu tiên đề xuất

|Mức|Phát hiện và bằng chứng|Ý nghĩa và kiểm chứng cần thiết|
|---|---|---|
|Cao|FR30 B/services/user.service.ts:57–83 trả prisma.user.update không select, B/controllers/user.controller.ts:86–90 chuyển thẳng kết quả.|Có thể gửi passwordHash đến admin, khác GET và DELETE dùng userPublicSelect. Nên giới hạn trường, kiểm hợp đồng bằng tài khoản giả. Không ghi giá trị vào biên bản.|
|Cao|FR39,41,43 và §11 không đồng bộ luật hủy với thu tiền.|Đối soát đơn đã hủy, webhook muộn, quyền sửa tay, hoàn tiền. Xác nhận chính sách trước khi chọn đồ thị mục tiêu.|
|Cao|FR16,17 cho giá thập phân, ProductVariantForm:115–122 cho step any. order.service:193 làm tròn toFixed(0), dòng 224 so với Number(totalAmount) chưa làm tròn.|Có khả năng nhận tiền nhưng callback bị từ chối. Cần thống nhất đơn vị VND và giới hạn số, thử tổng lẻ.|
|Cao|FR36 kiểm đếm dòng, không đối chiếu nội dung và giá lúc ghi. FR41 đọc rồi ghi theo id.|Thử đồng thời, cân nhắc khóa phiên bản và idempotency. Không khẳng định đã xảy ra mất dữ liệu.|
|Vừa|B/services/product-variant.service.ts:27–43 đọc SKU hoặc ID công khai không lọc isActive hay Product.status.|Có thể trả giá, tồn và URL của hàng đã ẩn. Xác nhận chính sách hiển thị.|
|Vừa|JWT dùng quyền tại lúc ký, auth.schema.ts:3–12 chỉ kiểm độ dài tối thiểu 1. server.ts:22–32 không thấy giới hạn tần suất, token chống CSRF riêng hoặc guard Swagger.|Đánh giá vòng đời phiên, cookie, giới hạn đăng nhập và proxy ngoài ứng dụng. Không kết luận cấu hình hạ tầng từ mã. error.middleware log nguyên lỗi, cần che dữ liệu trong log.|
|Vừa|FR04–06,25–27,30–31, §7.2. Không thấy bảo vệ chu trình, mặc định duy nhất hay ánh xạ lỗi FK.|Kiểm thử dữ liệu nhiều cấp, sửa đồng thời, xóa đối tượng có tham chiếu. Việc xóa User không có đơn kéo theo giỏ và địa chỉ.|
|Vừa|ProductVariantEditor:33–37 biến size/color trống thành undefined. Zod update không nhận null.|Khả năng không xóa được giá trị cũ qua form. Thử lưu và tải lại.|
|Hiệu năng và mở rộng|FR07 quét tập biến thể cho bộ lọc, đọc cây khi lọc, phân trang offset và có nhánh SQL riêng. FR28,37 không phân trang, FR40 include cả dòng đơn.|Cần đo kế hoạch truy vấn, số dòng, kích thước response, độ trễ phân vị và tải đồng thời trên dữ liệu giả. Không có bằng chứng SLA hay khả năng mở rộng ngang.|
|Dễ bảo trì và tin cậy|Lớp code tách biệt, Zod, Prisma và rollback hỗ trợ kiểm soát lỗi. Phí, enum và quy tắc trạng thái lặp giữa hai ứng dụng.|Kiểm thử hợp đồng, cơ chế phục hồi callback, thống nhất quy tắc, cập nhật Swagger.|
|Khả dụng và tiếp cận|§9.3 cho thấy phản hồi lỗi, responsive, i18n và nhãn. Home bỏ qua lỗi, AuthContext không phân biệt lỗi mạng với phiên hết hạn.|Thử offline, đổi ngôn ngữ, mobile, bàn phím, focus modal và thông báo lỗi bằng trình đọc màn hình.|

### 14.3. Danh mục ca đề xuất

Tất cả ca dưới đây **chưa chạy**. Chuẩn bị DB thử cô lập, hai CUSTOMER, một ADMIN giả, danh mục phân cấp, SKU bật/tắt và đơn mẫu. Dùng môi trường thử hoặc mô phỏng được phê duyệt cho tích hợp. Mỗi ca dùng endpoint §8 và quyền §5, đặt lại fixture độc lập. Ca phủ định cố ý thay một điều kiện hợp lệ. HTTP là request/response đã loại bí mật, DB là đối chiếu trạng thái trên dữ liệu giả. Kỳ vọng mô tả mã hiện tại, kể cả hành vi cần sửa. Khi nghiệm thu nên ghi riêng tiêu chí mong muốn đã được duyệt.

| Ca | Yêu cầu | Điều kiện | Dữ liệu và thao tác | Kỳ vọng theo mã | Thực tế / trạng thái | Chứng cứ |
|---|---|---|---|---|---|---|
| TC01 | FR01 Danh mục theo tên | G · Có dữ liệu bất kỳ, kể cả rỗng | Tạo bộ B,A → đọc | A trước B | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC02 | FR02 Cây gốc và con trực tiếp | G · Cây ba cấp | Đọc cây | Không lồng cháu | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC03 | FR03 Chi tiết danh mục | G · Có ID | Đọc ID lạ | 404 | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC04 | FR04 Tạo danh mục | A · Slug mới | Gửi hai lần cùng slug | 201 rồi 409 | — / Chưa chạy | HTTP, DB trước/sau |
| TC05 | FR05 Sửa danh mục | A · Có ID | Đổi parentId thành null | Thành gốc | — / Chưa chạy | HTTP, DB trước/sau |
| TC06 | FR06 Xóa danh mục | A · Không có sản phẩm | Xóa cha có con | Con còn, parentId null | — / Chưa chạy | HTTP, DB trước/sau |
| TC07 | FR07 Tìm, lọc, sắp và phân trang | G · Có SKU bán được | Lọc size M và màu đỏ nằm trên hai SKU khác nhau | Không khớp nếu thiếu SKU đồng thời thỏa | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC08 | FR08 Liệt kê biến thể đang bật | G · Product ACTIVE | Đọc khi có SKU tắt | Loại SKU tắt | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC09 | FR09 Chi tiết hàng đang bán | G · Product ACTIVE | Đọc hàng ARCHIVED | 404 | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC10 | FR10 Tra cứu nội bộ | A · Có hàng ẩn | Lọc INACTIVE | Chỉ trả đúng trạng thái | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC11 | FR11 Mở bản sửa cả SKU tắt | A · Có ID | Đọc hàng ẩn | Có cả SKU tắt | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC12 | FR12 Tạo sản phẩm | A · Danh mục có thật | Gửi categoryId lạ, slug mới | 404 | — / Chưa chạy | HTTP, DB trước/sau |
| TC13 | FR13 Sửa hoặc lưu trữ | A · Có ID | Đặt ARCHIVED rồi đọc qua FR09 | 200 rồi 404 | — / Chưa chạy | HTTP, DB trước/sau |
| TC14 | FR14 Tra SKU để đối chiếu | G · Có SKU | Tra SKU tắt | 200, đánh giá lại quyền công khai | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC15 | FR15 Tra biến thể theo ID | G · Có ID | Đọc ID lạ | 404 | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC16 | FR16 Tạo SKU | A · Product tồn tại | stock 0 rồi lặp SKU | 201 rồi 409 | — / Chưa chạy | HTTP, DB trước/sau |
| TC17 | FR17 Sửa giá, tồn, bật/tắt | A · Có ID | stock âm rồi 0 | 400 rồi cập nhật về 0 | — / Chưa chạy | HTTP, DB trước/sau |
| TC18 | FR18 Xem giỏ cá nhân | U · Có Cart | Đọc giỏ mới | Mảng rỗng | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC19 | FR19 Thêm hoặc cộng dồn | U · Cart và SKU bán được | Tồn 2, thêm 1 rồi 2 | 201 rồi 400, giữ 1 | — / Chưa chạy | HTTP, DB trước/sau |
| TC20 | FR20 Đặt lại số lượng | U · Có dòng trong giỏ | Gửi 0 rồi 1 khi đủ tồn | 400 rồi 200 | — / Chưa chạy | HTTP, DB trước/sau |
| TC21 | FR21 Bỏ một dòng | U · Có dòng riêng | Xóa hai lần | 200 rồi 404 | — / Chưa chạy | HTTP, DB trước/sau |
| TC22 | FR22 Dọn giỏ | U · Cart có 2 dòng | Xóa hết | count 2, giữ Cart | — / Chưa chạy | HTTP, DB trước/sau |
| TC23 | FR23 Đọc phiên và vai trò | U · User còn tồn tại | Đọc khi cookie hết hạn | 401 | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC24 | FR24 Chọn địa chỉ mặc định | U · Có tài khoản | Đọc hai địa chỉ, một mặc định | Mặc định đứng trước | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC25 | FR25 Thêm địa chỉ riêng | U · Có tài khoản | Thiếu ward | 400 | — / Chưa chạy | HTTP, DB trước/sau |
| TC26 | FR26 Sửa địa chỉ riêng | U · Đúng chủ | Dùng ID của tài khoản thử khác | 404 | — / Chưa chạy | HTTP, DB trước/sau |
| TC27 | FR27 Xóa địa chỉ riêng | U · Đúng chủ | Xóa rồi tải lại | Mất địa chỉ, đơn cũ giữ nguyên | — / Chưa chạy | HTTP, DB trước/sau |
| TC28 | FR28 Danh sách người dùng | A · Có phiên admin | Đọc bằng CUSTOMER | 403 | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC29 | FR29 Tra tài khoản | A · Có ID | Đọc ID hợp lệ | Không có passwordHash | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC30 | FR30 Cập nhật tài khoản | A · Có ID | Gửi riêng role khác | Quyền giữ nguyên, kiểm tra sự hiện diện trường nhạy cảm | — / Chưa chạy | HTTP, DB trước/sau |
| TC31 | FR31 Xóa tài khoản | A · Tài khoản giả chưa có đơn | Xóa rồi kiểm tra Cart | Cart và địa chỉ bị xóa theo | — / Chưa chạy | HTTP, DB trước/sau |
| TC32 | FR32 Đăng ký và tạo giỏ | G · Email chưa dùng | Đăng ký rồi gọi FR23,18 | 201, CUSTOMER và giỏ rỗng | — / Chưa chạy | HTTP, ảnh UI đã che |
| TC33 | FR33 Đăng nhập | G · Có User | Sai mật khẩu rồi đúng | 401 rồi 200 kèm cookie | — / Chưa chạy | HTTP, ảnh UI đã che |
| TC34 | FR34 Đăng xuất | U · Cookie hợp lệ | Thoát rồi đọc FR23 | 200 rồi 401 | — / Chưa chạy | HTTP, ảnh UI đã che |
| TC35 | FR35 Kiểm tra payload phiên | U · Cookie hợp lệ | Đọc phiên thử | Khớp claims | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC36 | FR36 Đặt hàng từ toàn bộ giỏ | U · Đủ tồn, địa chỉ hợp lệ | COD, 2 × 50000, tồn 3 | 201, tổng 101000, tồn 1, giỏ trống | — / Chưa chạy | HTTP, DB trước/sau |
| TC37 | FR37 Lịch sử cá nhân | U · Có phiên | Tạo hai đơn khác thời điểm rồi đọc | Mới trước, chỉ của mình | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC38 | FR38 Xem kết quả đặt hàng | U · Đúng chủ | Đọc đơn tài khoản khác | 404 | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC39 | FR39 Hủy và hoàn tồn | U · Đúng chủ, PENDING | Hủy hai lần tuần tự | 200 rồi 400, hoàn đúng một lần | — / Chưa chạy | HTTP, DB trước/sau |
| TC40 | FR40 Tra cứu mọi đơn | A · Có phiên admin | Lọc status và paymentStatus | Khớp cả hai, tổng theo bộ lọc | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC41 | FR41 Đổi trạng thái | A · Đơn chưa hủy | Gửi orderStatus=CANCELLED rồi paymentStatus=COMPLETED trên đơn có Payment | 400 rồi cập nhật cả hai trường thanh toán | — / Chưa chạy | HTTP, DB trước/sau |
| TC42 | FR42 Ký yêu cầu tải ảnh | A · Cấu hình ImageKit | Chọn hai ảnh hợp lệ và lưu SKU | Có hai URL sau khi tải lại | — / Chưa chạy | HTTP, ảnh nếu có UI |
| TC43 | FR43 Nhận thông báo PayOS | W · SDK xác minh được | Gửi sự kiện 00 đúng tiền hai lần | 200 cả hai, COMPLETED, giữ trạng thái đơn | — / Chưa chạy | HTTP, DB trước/sau |


| Ca | FR | Thiết lập và bước thử | Kỳ vọng hoặc tiêu chí cần xác minh | Thực tế / trạng thái | Bằng chứng |
|---|---|---|---|---|---|
| TC44 | FR36 | Hai giỏ cùng mua SKU tồn 1, gửi đồng thời | Tối đa một đơn commit, tồn không âm, bên còn lại 400 hoặc 409 | — / Chưa chạy | DB, thời điểm HTTP |
| TC45 | FR36 | Một giỏ gửi hai yêu cầu giống nhau khi dư tồn, không nạp lại | Kiểm chỉ một đơn commit, lần sau giỏ rỗng hoặc xung đột | — / Chưa chạy | DB, HTTP |
| TC46 | FR36 | Đổi số lượng sau lúc đọc giỏ và trước deleteMany | Kiểm khả năng đơn giữ lượng cũ mà giỏ bị dọn | — / Chưa chạy | Log giao dịch, DB |
| TC47 | FR36, FR43 | BANK_TRANSFER tổng lẻ, callback bằng số đã làm tròn | Có thể 400, tiền vẫn PENDING trong DB | — / Chưa chạy | Mã phản hồi SDK, DB |
| TC48 | FR36 | Giả lập lỗi tạo link sau commit | Nếu bù thành công đơn CANCELLED, hoàn tồn, giỏ vẫn trống | — / Chưa chạy | Log đã che, DB |
| TC49 | FR39, FR43 | Hủy đơn PENDING, sau đó nhận webhook đúng | Đơn CANCELLED, tiền COMPLETED, cần đối soát | — / Chưa chạy | DB, thứ tự sự kiện |
| TC50 | FR41 | Đơn DELIVERED, thử lùi PROCESSING qua API admin | UI không đề xuất, API có thể trả 200 | — / Chưa chạy | Ảnh modal, HTTP |
| TC51 | FR36, FR38 | Thoát PayOS trước thanh toán | Đi đến success, không tự chuyển COMPLETED | — / Chưa chạy | Ảnh, DB |
| TC52 | FR43 | Thông báo đã xác minh nhưng mã không tồn tại | 200, DB không đổi | — / Chưa chạy | HTTP, DB |
| TC53 | FR23, FR33 | Tải lại trang có guard khi hết hạn, sau đó đăng nhập | Về login rồi quay lại pathname nếu có quyền | — / Chưa chạy | Ảnh điều hướng |
| TC54 | FR07, FR19,36 | Màn hình hẹp, thao tác bàn phím, đổi vi/en và reload | Tiêu chí đề xuất: truy cập được thao tác chính, giữ ngôn ngữ | — / Chưa chạy | Video, kích thước |
| TC55 | FR42 | Ảnh thứ hai lỗi sau ảnh đầu thành công | Form giữ URL đầu và báo lỗi | — / Chưa chạy | Ảnh và log đã che |
| TC56 | FR36 | SKU thứ hai không đủ khi updateMany sau khi đã ghi SKU đầu | 409, rollback đơn, tồn, địa chỉ mới và xóa giỏ | — / Chưa chạy | DB trước/sau |
| TC57 | FR39, FR41 | Gửi hủy và chuyển PROCESSING đồng thời | Kiểm tra bất biến mong muốn: không có đơn đang xử lý đã hoàn tồn | — / Chưa chạy | DB, thứ tự commit |
| TC58 | FR43 | SDK từ chối xác minh trong mô phỏng | Không ghi DB, lỗi SDK thường thành 500 | — / Chưa chạy | HTTP và DB |


## 15. Danh mục sơ đồ đề xuất

Đây là đặc tả để vẽ sau. E = Essential, R = Recommended, O = Optional. Mỗi tên mô tả mục tiêu. Phạm vi giới hạn ở các thành phần và cạnh cùng dòng. Với sequence, dùng đúng controller/service ở §8 theo FR, thông báo phản hồi theo cột thành công/lỗi. Không đưa tính năng N vào luồng đã triển khai. Nét đứt cho hạ tầng dự kiến, thêm chú giải khi quy tắc UI khác API.

| ID | Tên và mục tiêu | Loại | Mục khóa luận | Đối tượng, cạnh và giới hạn | Căn cứ | Ưu tiên |
|---|---|---|---|---|---|---|
| D01 | Tác nhân và ranh giới cửa hàng | Use case | 2.1 | G duyệt và đăng ký, U mua hàng, A quản lý, PayOS xác nhận, ImageKit nhận ảnh. A thừa hưởng quyền U. Đặt hệ thống ngoài biên. | §4–5 | E |
| D02 | Mua hàng của khách | Use case chi tiết | 2.1 | U chọn SKU, thêm, sửa, xóa, checkout, xem, hủy có điều kiện. Tách nhập mới và chọn địa chỉ, lưu tùy chọn. Đánh dấu FR22 và CRUD địa chỉ chỉ API. | FR18–27,36–39 | E |
| D03 | Quản trị bán hàng | Use case chi tiết | 2.1 | A quản lý danh mục, thông tin, biến thể, ảnh, đơn và tiền. Tách nhóm tài khoản API, bỏ chức năng doanh thu. | FR04–06,10–17,28–31,40–42 | E |
| D04 | Phân lớp hệ thống | Kiến trúc | 2.2 | Trình duyệt SPA → Express REST → PrismaPg → PostgreSQL. Thêm nhánh trình duyệt → ImageKit và PayOS, PayOS → webhook, API → PayOS. | §6,12 | E |
| D05 | Phụ thuộc mô-đun | Component | 2.2 | App → layout, guard, page → feature API → api-client. Router → middleware → controller → schema và service → prisma. Lỗi về errorMiddleware. Không tách service thành host. | §6,8,18 | R |
| D06 | Lược đồ bán hàng | ERD crow’s foot | 2.3 | Dùng đúng 10 bảng, 11 FK và optionality §7.2. Ghi PK, UQ ghép, ON DELETE. Phân biệt snapshot và FK, chỉ ra Category tự tham chiếu. | §7, PL A | E |
| D07 | Đăng ký và tạo giỏ | Sequence | 2.4 | G → RegisterForm → auth controller → Zod → registerUser → User + Cart → JWT → cookie → AuthProvider /me. alt 400 và 409. | FR32,23, P01 | R |
| D08 | Đăng nhập và kiểm quyền | Sequence | 2.4 | LoginForm → login → bcrypt → cookie → /me → guard. Request admin kiểm JWT rồi role. alt 401,403, logout clearCookie. | FR23,33–35, §6 | E |
| D09 | Lọc và chọn SKU | Activity | 2.4 | G/U chọn category, duyệt hậu duệ, tìm và lọc cùng SKU, nhánh giá hoặc tên/mới, phân trang, chọn màu và size còn tồn. Nhánh hết hàng hoặc cần login. | P05–06, FR07,09 | R |
| D10 | Cộng và sửa giỏ | Sequence | 2.4 | U → PdpDetail hoặc CartItemCard → cart controller → Cart, ProductVariant, CartItem. alt cộng hoặc tạo, thay lượng, vượt tồn. Kết thúc không trừ kho. | P07, FR18–21 | R |
| D11 | Đặt hàng và rẽ nhánh thanh toán | Activity có làn | 2.4 | U, UI, API, DB, PayOS. Giỏ và địa chỉ song song, kiểm hàng, chọn địa chỉ, lưu tùy chọn, tạo đơn, COD hoặc tạo link, lỗi bù và trang kết quả. | P08–09, §10.1 | E |
| D12 | Giao dịch tạo đơn | Sequence | 2.4 | CheckoutForm → orders/api → handleCreateOrder → createOrder → Prisma. Đọc ngoài khối transaction. Trong khối tạo lồng, opt Address, loop decrement có điều kiện, deleteMany, alt rollback 409. Sau commit mới gọi cổng. | FR36, §10.1 | E |
| D13 | Xác nhận chuyển khoản | Sequence bất đồng bộ | 2.4 | API → PayOS create → Payment lưu mã → UI embedded. Tách nhánh return/exit → GET đơn khỏi webhook → verify → tìm mã → so tiền → transaction. alt mã lạ, sai tiền, lặp và đến muộn. | FR36,38,43, §11 | E |
| D14 | Hủy và hoàn kho | Sequence | 2.4 | U → OrdersPage → FR39 → transaction tìm đơn đúng chủ → kiểm PENDING → updateMany → loop tăng tồn → đọc lại. alt 404/400/409. Không có lệnh hoàn tiền. | P10, §11.1 | E |
| D15 | Vòng đời đơn | State machine | 2.4 | Năm trạng thái, khởi đầu PENDING. Một lớp cạnh UI, một ghi chú quyền S qua PATCH, cạnh riêng PENDING → CANCELLED với guard chủ đơn và hoàn tồn. | §11.1 | E |
| D16 | Vòng đời thu tiền | State machine | 2.4 | Bốn trạng thái, khởi đầu PENDING. Tách cạnh UI, API T theo điều kiện và webhook code 00. Ghi chú đơn hủy vẫn nhận callback. | §11.2 | E |
| D17 | Tạo hàng nhiều SKU | Activity | 2.4 | A nhập Product → lưu → lặp draft → bỏ ID đã lưu → tạo SKU → lỗi thì tra SKU và so bản nháp → tiếp tục hoặc báo lưu một phần. | FR12–16, P13–14 | R |
| D18 | Đường đi của ảnh | Sequence | 3.3 | A → ImageUploader → API ký → trình duyệt gửi multipart ImageKit → URL → lưu mảng SKU. alt lỗi giữa danh sách. Không truyền private key ra FE. | FR42, P15 | R |
| D19 | Điều hướng cửa hàng | Sitemap | 2.5 | StoreLayout với 5 trang công khai và 4 trang qua guard U theo §9.1. Đặt fallback riêng. Vẽ nhánh về login và đường success động. | F/App.tsx:30–46,59 | E |
| D20 | Điều hướng quản trị | Sitemap | 2.5 | AdminProtectedRoute → AdminLayout → index, categories, products, products/:productId, orders. Modal là thành phần con. Không thêm users. | F/App.tsx:49–56 | E |
| D21 | Môi trường chạy | Deployment | 3.4 | Tách dev Vite proxy và topology dự kiến §13. Browser, static host, API Node, PostgreSQL, ImageKit, PayOS. Chỉ ghi hostname, TLS và vùng khi đã xác nhận. | §12–13 | E |
| D22 | Dữ liệu nhạy cảm | DFD | 2.2 | Biên browser, API, kho User/Order/Payment, dịch vụ ngoài. Luồng cookie, địa chỉ, mã và số tiền, chữ ký ảnh. Không ghi giá trị thật. | FR23,30,36,42–43 | O |
| D23 | Cập nhật trạng thái thủ công | Sequence | 2.4 | A → OrderDetailModal → FR41 → kiểm enum, đơn hủy, Payment → transaction cập nhật trường có mặt → đọc lại. Phân biệt nhãn REFUNDED với hoàn tiền thực. | P11, §11 | R |

## 16. Đề cương khóa luận đề xuất

|Chương|Mục nên viết|Dữ liệu sử dụng và giới hạn|
|---|---|---|
|1. Tổng quan và cơ sở lý thuyết|1.1 Bài toán bán lẻ thời trang B2C. 1.2 Mục tiêu, đối tượng, phạm vi. 1.3 SPA, REST, xác thực JWT qua cookie, CSDL quan hệ, giao dịch và webhook.|§1–3,5. Dùng SKU màu/cỡ và nhất quán tồn làm ví dụ. Cần tài liệu học thuật độc lập cho định nghĩa B2C, lý thuyết và bối cảnh thị trường.|
|2. Phân tích và thiết kế|2.1 Tác nhân, FR và thuộc tính chất lượng. 2.2 Kiến trúc và phụ thuộc. 2.3 ERD, ràng buộc, bản sao dữ liệu. 2.4 Quy trình và trạng thái. 2.5 Thiết kế UX và sitemap.|§4–11,14.2,15. Phân biệt yêu cầu suy từ mã với yêu cầu đã duyệt. Gắn mã FR, P và D vào từng đặc tả.|
|3. Hiện thực và triển khai|3.1 Môi trường và phiên bản. 3.2 API, middleware và giao dịch. 3.3 React, PayOS, ImageKit. 3.4 Cấu hình và minh chứng triển khai.|§3,6,8–13. Chọn FR19,36,43 làm lát cắt mã. Ghi riêng phần kết quả production khi có chứng cứ.|
|4. Kiểm thử và đánh giá|4.1 Phương pháp, dữ liệu, môi trường. 4.2 Ma trận FR–TC. 4.3 Kết quả đã chạy. 4.4 Rủi ro và đối chiếu mục tiêu.|§14. Đưa kiểm tra tĩnh vào bảng riêng. Chỉ tính tỷ lệ đạt sau khi có biên bản. So sánh trước và sau với đơn, giỏ, thanh toán, tồn.|
|5. Kết luận và phát triển|5.1 Chuỗi mua hàng và quản trị đã hiện thực. 5.2 Hạn chế và phạm vi xác minh. 5.3 Đề xuất ưu tiên.|Khép kín §1,11,14.2. Ưu tiên giới hạn dữ liệu phản hồi, đối soát, chống xử lý trùng và kiểm thử. Sau đó cân nhắc UI tài khoản, báo cáo và tối ưu theo đo đạc.|

Giữ năm chương. Gộp mô tả stack trùng nhau vào 1.3, để phiên bản cụ thể ở 3.1. Đổi “kết quả triển khai” thành “cấu hình và phạm vi đã xác minh” nếu chưa có log. Tách thanh toán khỏi trạng thái giao vận. Không dành mục kết quả cho dashboard phân tích, hoàn tiền tự động, hệ thống vận chuyển hay benchmark nếu chưa có thực chứng. Đưa danh sách API, từ điển trường và biên bản chi tiết vào phụ lục để phần chính tập trung vào quyết định thiết kế.

## 17. Khoảng trống và câu hỏi cho chủ dự án

|Ưu tiên|Câu hỏi và tài liệu cần bổ sung|Lý do và mục phụ thuộc|
|---|---|---|
|1|Bản đang trình diễn có đúng commit này không? Xin URL FE, API công khai đã duyệt, tên nhà cung cấp FE/BE/DB, phiên bản runtime, sơ đồ proxy, TLS và log build đã che dữ liệu.|Xác nhận topology D20 và kết quả 3.1,3.4.|
|1|PayOS dùng môi trường nào, webhook đã đăng ký và đối soát ra sao? Xin mã ca thử nội bộ, ảnh giao diện và log đã ẩn định danh cho thành công, thoát và callback muộn.|Xác nhận FR36,43 và D13, mục 3.3,4.3.|
|1|Có được hủy khi đã thu tiền, cho phép lùi trạng thái, sửa tiền thủ công, hoàn tiền hoặc hết hạn giữ tồn không? Ai chịu trách nhiệm xử lý ngoại lệ?|Chọn quy tắc mong muốn ở 2.4, tiêu chí đạt ở 4.2 và giới hạn 5.2.|
|1|Phí 1.000 VND là giá thử hay chính sách bán hàng? Có cho giá lẻ, SKU cùng màu/cỡ, công khai tồn hàng ẩn và địa chỉ thiếu phường không?|Xác lập quy tắc ở 1.2,2.1,2.3 và biên thử 4.2.|
|1|Có DB thử tách biệt, tài khoản giả theo vai, trạng thái migration và kết quả TC có ngày, trình duyệt, thiết bị, commit, ảnh hoặc log không?|Lập bộ dữ liệu lặp lại được và biên bản chương 4. Không gửi mật khẩu, cookie, khóa hoặc chuỗi kết nối.|
|2|Xin ảnh cửa hàng desktop/mobile từ tìm kiếm, chọn SKU, giỏ lỗi đến COD, PayOS, lịch sử và hủy. Xin ảnh admin danh mục, tạo/sửa SKU, tải ảnh, xử lý đơn.|Minh họa 2.5,3.3 và đối chiếu 4.3. Dùng dữ liệu giả, che thông tin cá nhân.|
|2|ImageKit giới hạn file, dọn ảnh và phân quyền ra sao? Admin được cấp bằng quy trình nào? Có chính sách log, backup, phục hồi và giám sát không?|Xác minh bảo mật và độ tin cậy 3.3–3.4,4.4.|
|2|Quy trình bán hàng gốc, mục tiêu định lượng, tiêu chí nghiệm thu, quy mô dữ liệu và phạm vi bắt buộc do ai phê duyệt?|Phân biệt hiện trạng và yêu cầu ở 1.1–1.2,2.1,4.4.|
|3|Trường yêu cầu mẫu trình bày, chuẩn trích dẫn, quy ước UML/ERD, giới hạn trang và hồ sơ kiểm thử nào?|Hoàn thiện đề cương, phụ lục và thứ tự hình toàn khóa luận.|

## 18. Chỉ mục bằng chứng mã nguồn

Đường dẫn từ gốc theo quy ước B/ và F/ ở §1. Dòng đếm theo tệp văn bản kể cả dòng trống cuối nếu có. Danh sách ký hiệu công khai chọn các khai báo hàm, lớp và hằng để tra nhanh, không bao gồm mọi kiểu. Tệp trợ giúp hoặc tệp trống không tự chứng minh có luồng đang dùng. Manifest và cấu hình nằm ở §2–3, SQL và enum ở §7, đường dẫn API và số dòng liên kết ở §8, trang ở §9.

| Tệp | Ký hiệu và dòng | Số dòng |
|---|---|---|
| `F/App.css` | Xem toàn tệp | 185 |
| `F/App.tsx` | App:26 | 63 |
| `F/index.css` | Xem toàn tệp | 55 |
| `F/main.tsx` | Xem toàn tệp | 20 |
| `F/components/LanguageSwitcher.tsx` | LanguageSwitcher:7 | 45 |
| `F/components/Pagination.tsx` | Pagination:13 | 70 |
| `F/components/ProtectedRoute.tsx` | ProtectedRoute:6, AdminProtectedRoute:27 | 49 |
| `F/context/AuthContext.tsx` | AuthProvider:18, useAuth:85 | 92 |
| `F/context/LanguageContext.tsx` | LanguageProvider:41, useLanguage:77 | 84 |
| `F/i18n/en.ts` | en:3 | 473 |
| `F/i18n/index.ts` | translations:6, DATE_LOCALE:11 | 17 |
| `F/i18n/vi.ts` | vi:1 | 479 |
| `F/layouts/AdminLayout.tsx` | AdminLayout:7 | 142 |
| `F/layouts/StoreLayout.tsx` | StoreLayout:7 | 138 |
| `F/lib/api-client.ts` | apiRequest:9 | 44 |
| `F/lib/format-price.ts` | formatPrice:1 | 8 |
| `F/pages/CartPage.tsx` | CartPage:35 | 215 |
| `F/pages/CheckoutPage.tsx` | CheckoutPage:44 | 204 |
| `F/pages/HomePage.tsx` | HomePage:10 | 118 |
| `F/pages/LoginPage.tsx` | LoginPage:7 | 30 |
| `F/pages/NotFoundPage.tsx` | NotFoundPage:4 | 30 |
| `F/pages/OrdersPage.tsx` | OrdersPage:16 | 240 |
| `F/pages/OrderSuccessPage.tsx` | OrderSuccessPage:8 | 236 |
| `F/pages/ProductDetailPage.tsx` | ProductDetailPage:10 | 172 |
| `F/pages/ProductsListingPage.tsx` | ProductsListingPage:81 | 612 |
| `F/pages/RegisterPage.tsx` | RegisterPage:7 | 30 |
| `F/features/admin/api.ts` | Xem toàn tệp | 1 |
| `F/features/admin/types.ts` | Xem toàn tệp | 1 |
| `F/features/auth/api.ts` | registerUser:11, loginUser:22, getCurrentUser:33, logOutUser:41 | 50 |
| `F/features/auth/types.ts` | Xem toàn tệp | 32 |
| `F/features/carts/api.ts` | getCurrentCart:10, createCartItem:18, updateCartItem:29, deleteCartItem:43, clearCart:56 | 64 |
| `F/features/carts/types.ts` | Xem toàn tệp | 36 |
| `F/features/carts/utils.ts` | Xem toàn tệp | 1 |
| `F/features/categories/api.ts` | getCategoryTree:9, getCategories:16, getCategoryById:21, createCategory:26, updateCategory:34, deleteCategory:48 | 57 |
| `F/features/categories/types.ts` | Xem toàn tệp | 29 |
| `F/features/orders/api.ts` | checkout:11, getOrderById:24, getOrders:34, cancelOrder:40, getAllOrdersAdmin:50, updateOrderStatusAdmin:68 | 79 |
| `F/features/orders/status-rules.ts` | nextOrderStatuses:3, nextPaymentStatuses:14 | 20 |
| `F/features/orders/types.ts` | Xem toàn tệp | 98 |
| `F/features/products/api.ts` | getActiveProducts:15, getAllProductsAdmin:47, getProductByIdAdmin:65, getProductById:73, getProductVariants:81, createProduct:91, updateProduct:102, getProductVariantById:114, getProductVariantBySku:124, createProductVariant:134, updateProductVariant:145 | 156 |
| `F/features/products/types.ts` | Xem toàn tệp | 102 |
| `F/features/products/utils.ts` | getProductThumbnail:3, getProductImages:11, getProductPrice:15, formatPrice:24 | 31 |
| `F/features/uploads/api.ts` | getImageKitAuth:8, uploadImage:16 | 45 |
| `F/features/uploads/types.ts` | Xem toàn tệp | 20 |
| `F/features/users/api.ts` | getUserAddresses:11, createUserAddress:23, updateUserAddress:34, deleteUserAddress:46, getUsers:55, getUserById:61, updateUser:69, deleteUser:81 | 89 |
| `F/features/users/types.ts` | Xem toàn tệp | 43 |
| `F/pages/admin/CategoriesPage.tsx` | CategoriesPage:16 | 239 |
| `F/pages/admin/DashboardPage.tsx` | DashboardPage:3 | 12 |
| `F/pages/admin/OrdersPage.tsx` | OrdersPage:32 | 229 |
| `F/pages/admin/ProductEditPage.tsx` | ProductEditPage:23 | 291 |
| `F/pages/admin/ProductsPage.tsx` | ProductsPage:14 | 263 |
| `F/features/auth/components/LoginForm.tsx` | LoginForm:8 | 105 |
| `F/features/auth/components/RegisterForm.tsx` | RegisterForm:8 | 114 |
| `F/features/carts/components/CartItemCard.tsx` | CartItemCard:14 | 178 |
| `F/features/categories/components/CategoryForm.tsx` | CategoryForm:15 | 181 |
| `F/features/categories/components/CategoryTable.tsx` | CategoryTable:11 | 94 |
| `F/features/orders/components/CheckoutForm.tsx` | CheckoutForm:26 | 264 |
| `F/features/orders/components/OrderDetailModal.tsx` | OrderDetailModal:13 | 296 |
| `F/features/orders/components/OrderSummary.tsx` | OrderSummary:11 | 75 |
| `F/features/orders/components/OrderTable.tsx` | OrderTable:27 | 142 |
| `F/features/orders/components/PayOSCheckout.tsx` | PayOSCheckout:11 | 29 |
| `F/features/products/components/PdpDescription.tsx` | PdpDetail:351 | 381 |
| `F/features/products/components/ProductCard.tsx` | ProductCard:11 | 62 |
| `F/features/products/components/ProductCreationModal.tsx` | ProductCreationModal:38 | 239 |
| `F/features/products/components/ProductFilterSidebar.tsx` | ProductFilterSidebar:58 | 280 |
| `F/features/products/components/ProductImageGallery.tsx` | ProductImageGallery:9 | 250 |
| `F/features/products/components/ProductInformationForm.tsx` | ProductInformationForm:15 | 159 |
| `F/features/products/components/ProductTable.tsx` | ProductTable:12 | 113 |
| `F/features/products/components/ProductVariantEditor.tsx` | ProductVariantEditor:12 | 213 |
| `F/features/products/components/ProductVariantForm.tsx` | ProductVariantForm:19 | 158 |
| `F/features/products/components/ProductVariantsStep.tsx` | ProductVariantsStep:20 | 146 |
| `F/features/products/components/RelatedProducts.tsx` | RelatedProducts:15 | 125 |
| `F/features/products/components/StorePagination.tsx` | StorePagination:41 | 115 |
| `F/features/uploads/components/ImageUploader.tsx` | ImageUploader:10 | 105 |
| `B/server.ts` | Xem toàn tệp | 37 |
| `B/config/prisma.ts` | prisma:16 | 19 |
| `B/controllers/auth.controller.ts` | handleRegister:5, handleLogin:39, handleLogout:73 | 92 |
| `B/controllers/cart.controller.ts` | handleGetCart:14, handleCreateCartItem:32, handleUpdateCartItem:60, handleDeleteCartItem:92, handleClearCart:111 | 127 |
| `B/controllers/category.controller.ts` | handleGetCategories:15, handleGetCategoryById:30, handleGetCategoryTree:47, handleCreateCategory:63, handleUpdateCategory:90, handleDeleteCategory:118 | 134 |
| `B/controllers/order.controller.ts` | handlePayOSWebhook:17, handleCreateOrder:25, handleGetOrders:52, handleGetOrderById:68, handleCancelOrder:86, handleGetAllOrdersAdmin:104, handleUpdateOrderStatusAdmin:130 | 156 |
| `B/controllers/product-variant.controller.ts` | handleGetVariantById:13, handleGetVariantsBySku:28, handleCreateVariant:44, handleUpdateVariant:71 | 96 |
| `B/controllers/product.controller.ts` | handleGetActiveProducts:19, handleGetProductsAdmin:45, handleGetProductById:68, handleGetProductByIdAdmin:85, handleGetVariantsByProductId:97, handleCreateProduct:113, handleUpdateProduct:139 | 164 |
| `B/controllers/upload.controller.ts` | handleGetImageKitAuth:4 | 20 |
| `B/controllers/user.controller.ts` | handleGetUsers:19, handleGetUserById:34, handleGetUserProfile:51, handleUpdateUser:68, handleDeleteUser:96, handleGetUserAddresses:114, handleCreateUserAddress:131, handleUpdateUserAddress:158, handleDeleteUserAddress:190 | 207 |
| `B/errors/app-error.ts` | AppError:1 | 10 |
| `B/middlewares/auth.middleware.ts` | authenticate:5 | 33 |
| `B/middlewares/error.middleware.ts` | errorMiddleware:4 | 25 |
| `B/middlewares/role.middleware.ts` | requireRole:5 | 21 |
| `B/routes/auth.route.ts` | Xem toàn tệp | 23 |
| `B/routes/cart.route.ts` | Xem toàn tệp | 24 |
| `B/routes/category.route.ts` | Xem toàn tệp | 27 |
| `B/routes/index.ts` | Xem toàn tệp | 24 |
| `B/routes/order.route.ts` | Xem toàn tệp | 29 |
| `B/routes/product-variant.route.ts` | Xem toàn tệp | 22 |
| `B/routes/product.route.ts` | Xem toàn tệp | 30 |
| `B/routes/upload.route.ts` | Xem toàn tệp | 14 |
| `B/routes/user.route.ts` | Xem toàn tệp | 40 |
| `B/schemas/auth.schema.ts` | registerUserSchema:3, loginUserSchema:9 | 13 |
| `B/schemas/cart.schema.ts` | createCartItemSchema:3, updateCartItemSchema:7 | 10 |
| `B/schemas/category.schema.ts` | createCategorySchema:3, updateCategorySchema:11 | 18 |
| `B/schemas/order.schema.ts` | checkoutSchema:14, adminOrdersQuerySchema:41, updateOrderStatusSchema:49 | 59 |
| `B/schemas/product-variant.schema.ts` | createProductVariantSchema:3, updateProductVariantSchema:13 | 22 |
| `B/schemas/product.schema.ts` | productSortValues:3, storeProductsQuerySchema:29, adminProductsQuerySchema:41, createProductSchema:49, updateProductSchema:57 | 64 |
| `B/schemas/user.schema.ts` | createUserSchema:3, updateUserSchema:9, loginUserSchema:15, createUserAddressSchema:20, updateUserAddressSchema:30 | 39 |
| `B/services/auth.service..ts` | registerUser:11, loginUser:52 | 79 |
| `B/services/cart.service.ts` | getCart:4, createCartItem:27, updateCartItemQuantity:74, deleteCartItem:120, clearCart:153 | 169 |
| `B/services/category.service.ts` | getCategories:6, getCategoryTree:14, getCategoryById:21, createCategory:31, updateCategory:44, deleteCategory:71 | 83 |
| `B/services/imagekit.service.ts` | generateImageKitAuth:20 | 28 |
| `B/services/order.service.ts` | createOrder:22, processPayOSWebhook:215, getOrders:241, cancelOrderById:255, getOrderById:324, getAllOrdersAdmin:335, updateOrderStatus:371 | 447 |
| `B/services/product-variant.service.ts` | getVariantById:27, getVariantBySku:35, createVariant:46, updateVariant:79 | 125 |
| `B/services/product.service.ts` | getActiveProducts:101, getProducts:287, getProductById:319, getActiveProductById:330, getVariantsByProductId:341, createProduct:354, updateProduct:387 | 429 |
| `B/services/user.service.ts` | getUsers:14, getUserById:23, getUserProfile:34, updateUser:57, deleteUser:85, getUserAddresses:101, createUserAddress:125, updateUserAddress:149, deleteUserAddress:184 | 201 |
| `B/types/express.d.ts` | Xem toàn tệp | 15 |
| `B/utils/auth.ts` | hashPassword:5, verifyPassword:9 | 15 |
| `B/utils/jwt.ts` | signToken:14, verifyToken:21 | 25 |

## Phụ lục A. Schema Prisma hiện hành

Nguồn `backend/prisma/schema.prisma`. Không chứa thông tin kết nối.

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model User {
  id           String   @id @default(cuid())
  name         String
  email        String   @unique
  passwordHash String
  role         UserRole @default(CUSTOMER)

  addresses Address[]
  cart      Cart?
  orders    Order[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Address {
  id     String @id @default(cuid())
  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  recipient String
  phone     String
  address   String
  city      String
  district  String
  ward      String
  isDefault Boolean @default(false)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Category {
  id       String     @id @default(cuid())
  parentId String?
  parent   Category?  @relation("CategoryHierarchy", fields: [parentId], references: [id])
  children Category[] @relation("CategoryHierarchy")

  name        String
  slug        String  @unique
  description String?
  coverImage  String?

  products Product[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Product {
  id         String   @id @default(cuid())
  categoryId String
  category   Category @relation(fields: [categoryId], references: [id])

  name        String
  slug        String        @unique
  description String?
  status      ProductStatus @default(ACTIVE)

  variants ProductVariant[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model ProductVariant {
  id        String  @id @default(cuid())
  productId String
  product   Product @relation(fields: [productId], references: [id])

  isActive      Boolean  @default(true)
  size          String?
  color         String?
  price         Decimal
  sku           String   @unique
  stockQuantity Int      @default(0)
  images        String[]

  cartItems  CartItem[]
  orderItems OrderItem[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Cart {
  id     String @id @default(cuid())
  userId String @unique
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  items CartItem[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model CartItem {
  id        String @id @default(cuid())
  cartId    String
  variantId String
  quantity  Int    @default(1)

  cart    Cart           @relation(fields: [cartId], references: [id], onDelete: Cascade)
  variant ProductVariant @relation(fields: [variantId], references: [id])

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([cartId, variantId])
}

model Order {
  id     String @id @default(cuid())
  userId String
  user   User   @relation(fields: [userId], references: [id])

  status        OrderStatus   @default(PENDING)
  paymentStatus PaymentStatus @default(PENDING)

  recipient String
  phone     String
  address   String
  city      String
  district  String
  ward      String?

  totalAmount Decimal

  items   OrderItem[]
  payment Payment?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model OrderItem {
  id        String @id @default(cuid())
  orderId   String
  variantId String

  order   Order          @relation(fields: [orderId], references: [id], onDelete: Cascade)
  variant ProductVariant @relation(fields: [variantId], references: [id])

  productName String
  size        String
  color       String
  sku         String
  price       Decimal
  quantity    Int

  createdAt DateTime @default(now())
}

model Payment {
  id      String @id @default(cuid())
  orderId String @unique
  order   Order  @relation(fields: [orderId], references: [id], onDelete: Cascade)

  method        PaymentMethod
  status        PaymentStatus @default(PENDING)
  transactionId String?
  payosOrderCode Int? @unique

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

enum UserRole {
  CUSTOMER
  ADMIN
}

enum ProductStatus {
  ACTIVE
  INACTIVE
  ARCHIVED
}

enum OrderStatus {
  PENDING
  PROCESSING
  SHIPPED
  DELIVERED
  CANCELLED
}

enum PaymentStatus {
  PENDING
  COMPLETED
  FAILED
  REFUNDED
}

enum PaymentMethod {
  BANK_TRANSFER
  COD
}
```

## Phụ lục B. Quy tắc đầu vào Zod

Các tệp dưới đây là bằng chứng mã nguồn. Đối chiếu §8 để biết schema nào được controller gọi.

### B/schemas/auth.schema.ts

```ts
import { z } from "zod";

export const registerUserSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email().trim().min(1),
  password: z.string().trim().min(1),
});

export const loginUserSchema = z.object({
  email: z.string().email().trim().min(1),
  password: z.string().trim().min(1),
});
```

### B/schemas/cart.schema.ts

```ts
import { z } from "zod";

export const createCartItemSchema = z.object({
  variantId: z.string().trim().min(1),
  quantity: z.number().int().positive(),
});
export const updateCartItemSchema = z.object({
  quantity: z.number().int().positive(),
});
```

### B/schemas/category.schema.ts

```ts
import { z } from "zod";

export const createCategorySchema = z.object({
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  description: z.string().trim().optional(),
  parentId: z.string().nullable().optional(),
  coverImage: z.string().trim().optional(),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(1).optional(),
  slug: z.string().trim().min(1).optional(),
  description: z.string().trim().optional(),
  parentId: z.string().nullable().optional(),
  coverImage: z.string().trim().optional(),
});
```

### B/schemas/order.schema.ts

```ts
import { z } from "zod";

const deliveryAddressSchema = z.object({
  recipient: z.string().trim().min(1),
  phone: z.string().trim().min(1),
  address: z.string().trim().min(1),
  city: z.string().trim().min(1),
  district: z.string().trim().min(1),
  ward: z.string().trim().optional(),
});

const paymentMethodSchema = z.enum(["BANK_TRANSFER", "COD"]);

export const checkoutSchema = z.union([
  z.object({
    paymentMethod: paymentMethodSchema,
    addressId: z.string().trim().min(1),
  }),
  z.object({
    paymentMethod: paymentMethodSchema,
    address: deliveryAddressSchema,
    saveAddress: z.boolean().optional(),
  }),
]);

const orderStatusSchema = z.enum([
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

const paymentStatusSchema = z.enum([
  "PENDING",
  "COMPLETED",
  "FAILED",
  "REFUNDED",
]);

export const adminOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(200).optional().default(""),
  status: orderStatusSchema.optional(),
  paymentStatus: paymentStatusSchema.optional(),
});

export const updateOrderStatusSchema = z
  .object({
    orderStatus: orderStatusSchema.optional(),
    paymentStatus: paymentStatusSchema.optional(),
  })
  .refine(
    (data) =>
      data.orderStatus !== undefined || data.paymentStatus !== undefined,
    { message: "At least one field must be provided" },
  );
```

### B/schemas/product-variant.schema.ts

```ts
import z from "zod";

export const createProductVariantSchema = z.object({
  productId: z.string().trim().min(1),
  price: z.number().positive(),
  stock: z.number().int().nonnegative(),
  sku: z.string().trim().min(1),
  size: z.string().trim().optional(),
  color: z.string().trim().optional(),
  images: z.array(z.string().url()).optional(),
});

export const updateProductVariantSchema = z.object({
  isActive: z.boolean().optional(),
  price: z.number().positive().optional(),
  stock: z.number().int().nonnegative().optional(),
  sku: z.string().trim().min(1).optional(),
  size: z.string().trim().optional(),
  color: z.string().trim().optional(),
  images: z.array(z.string().url()).optional(),
});
```

### B/schemas/product.schema.ts

```ts
import { z } from "zod";

export const productSortValues = [
  "newest",
  "price_asc",
  "price_desc",
  "name",
  "name_desc",
] as const;

const csvListSchema = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((value) => {
    if (!value) return undefined;
    const raw = Array.isArray(value) ? value : [value];
    const items = raw
      .flatMap((entry) => entry.split(","))
      .map((item) => item.trim())
      .filter(Boolean);
    return items.length > 0 ? Array.from(new Set(items)) : undefined;
  });

const optionalPriceSchema = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z.coerce.number().min(0).optional(),
);

export const storeProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().trim().max(200).optional().default(""),
  categoryId: z.string().trim().min(1).optional(),
  sizes: csvListSchema,
  colors: csvListSchema,
  minPrice: optionalPriceSchema,
  maxPrice: optionalPriceSchema,
  sort: z.enum(productSortValues).default("newest"),
});

export const adminProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(200).optional().default(""),
  categoryId: z.string().trim().min(1).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
});

export const createProductSchema = z.object({
  categoryId: z.string().trim().min(1),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  description: z.string().trim().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
});

export const updateProductSchema = z.object({
  categoryId: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1).optional(),
  slug: z.string().trim().min(1).optional(),
  description: z.string().trim().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
});
```

### B/schemas/user.schema.ts

```ts
import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email().trim().min(1),
  passwordHash: z.string().trim().min(1),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().min(1).optional(),
  role: z.string().trim().optional(),
});

export const loginUserSchema = z.object({
  email: z.string().email().trim().min(1),
  password: z.string().trim().min(1),
});

export const createUserAddressSchema = z.object({
  recipient: z.string().trim().min(1),
  phone: z.string().trim().min(1),
  address: z.string().trim().min(1),
  ward: z.string().trim().min(1),
  district: z.string().trim().min(1),
  city: z.string().trim().min(1),
  isDefault: z.boolean().optional(),
});

export const updateUserAddressSchema = z.object({
  recipient: z.string().trim().min(1).optional(),
  phone: z.string().trim().min(1).optional(),
  address: z.string().trim().min(1).optional(),
  ward: z.string().trim().min(1).optional(),
  district: z.string().trim().min(1).optional(),
  city: z.string().trim().min(1).optional(),
  isDefault: z.boolean().optional(),
});
```

## Kết luận kiểm toán

Mã đã bao phủ luồng bán hàng và quản trị cốt lõi, với 15 đích định tuyến gồm fallback, 43 thao tác API, 10 model và 5 enum. Bằng chứng mạnh nhất là giao dịch đặt đơn và hoàn tồn có điều kiện. Giới hạn chính là chênh lệch quyền chuyển trạng thái, rủi ro tiền về sau hủy, phản hồi tài khoản quá rộng và thiếu kết quả kiểm thử nghiệp vụ. Bước tiếp theo là xác nhận quy tắc với chủ dự án, chạy TC trên môi trường cách ly, thu ảnh và log đã che dữ liệu, sau đó vẽ các sơ đồ ưu tiên E.

Tệp bàn giao duy nhất tại gốc kho mã: `VINH_ECOMMERCE_CODEBASE_AUDIT.md`. Hai phụ lục nằm trong cùng tệp.
