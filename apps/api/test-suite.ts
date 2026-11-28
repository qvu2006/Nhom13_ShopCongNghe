import express from "express";
import cors from "cors";
import { prisma } from "./src/prisma";
import authRoutes from "./src/modules/auth/auth.routes";
import productRoutes from "./src/modules/products/products.routes";
import cartRoutes from "./src/modules/cart/cart.routes";
import orderRoutes from "./src/modules/orders/orders.routes";
import warrantyRoutes from "./src/modules/warranty/warranty.routes";
import dashboardRoutes from "./src/modules/admin/dashboard.routes";

async function runTestSuite() {
  console.log("==================================================");
  console.log("🚀 BẮT ĐẦU CHẠY BỘ KIỂM THỬ ĐỘC LẬP (API TEST SUITE)");
  console.log("==================================================");

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.json({ status: "OK", timestamp: new Date().toISOString() });
  });

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1", productRoutes);
  app.use("/api/v1/cart", cartRoutes);
  app.use("/api/v1", orderRoutes);
  app.use("/api/v1/warranty", warrantyRoutes);
  app.use("/api/v1/admin", dashboardRoutes);

  const TEST_PORT = 5099;
  const server = app.listen(TEST_PORT);
  const BASE = `http://127.0.0.1:${TEST_PORT}`;

  let passed = 0;
  let failed = 0;

  async function test(name: string, fn: () => Promise<void>) {
    try {
      await fn();
      console.log(`  ✅ [PASS] ${name}`);
      passed++;
    } catch (err: any) {
      console.error(`  ❌ [FAIL] ${name} ->`, err.message || err);
      failed++;
    }
  }

  function assert(condition: boolean, msg: string) {
    if (!condition) throw new Error(msg);
  }

  let customerToken = "";
  let adminToken = "";
  let sampleVariantId = "";
  let sampleOrderCode = "";
  let sampleOrderId = "";

  try {
    // 1. Health check
    await test("1. Health Check GET /health", async () => {
      const res = await fetch(`${BASE}/health`);
      const data = await res.json();
      assert(res.status === 200 && data.status === "OK", "Health check failed");
    });

    // 2. Categories
    await test("2. Lấy danh mục đa cấp GET /api/v1/categories", async () => {
      const res = await fetch(`${BASE}/api/v1/categories`);
      const data = await res.json();
      assert(data.success === true, "success != true");
      assert(Array.isArray(data.data) && data.data.length > 0, "No categories returned");
    });

    // 3. Brands
    await test("3. Lấy danh sách thương hiệu GET /api/v1/brands", async () => {
      const res = await fetch(`${BASE}/api/v1/brands`);
      const data = await res.json();
      assert(data.success === true, "success != true");
      assert(Array.isArray(data.data) && data.data.length >= 9, "Expected at least 9 brands");
    });

    // 4. Products list & filters
    await test("4. Lấy danh sách sản phẩm GET /api/v1/products", async () => {
      const res = await fetch(`${BASE}/api/v1/products?limit=10`);
      const data = await res.json();
      assert(data.success === true, "success != true");
      assert(Array.isArray(data.data) && data.data.length > 0, "Products empty");
      sampleVariantId = data.data[0].variants[0]?.id;
      assert(!!sampleVariantId, "No variant ID found in product");
    });

    // 5. Products filter category
    await test("5. Bộ lọc sản phẩm theo danh mục GET /api/v1/products?category=laptop-gaming", async () => {
      const res = await fetch(`${BASE}/api/v1/products?category=laptop-gaming`);
      const data = await res.json();
      assert(data.success === true, "Failed filtering by category");
      assert(Array.isArray(data.data), "Not array");
    });

    // 6. Product by slug
    await test("6. Xem chi tiết sản phẩm GET /api/v1/products/:slug", async () => {
      const slug = "laptop-gaming-asus-rog-strix-g16-2024";
      const res = await fetch(`${BASE}/api/v1/products/${slug}`);
      const data = await res.json();
      assert(data.success === true, "Failed getting product by slug");
      assert(data.data.slug === slug, "Slug mismatch");
    });

    // 7. Search suggestions
    await test("7. Gợi ý tìm kiếm nhanh GET /api/v1/search/suggest?q=ROG", async () => {
      const res = await fetch(`${BASE}/api/v1/search/suggest?q=ROG`);
      const data = await res.json();
      assert(data.success === true, "Failed suggest");
      assert(Array.isArray(data.data), "Suggestions not array");
    });

    // 8. Warranty lookup valid
    await test("8. Tra cứu bảo hành hợp lệ GET /api/v1/warranty/lookup?serial=ROG16-2024-001", async () => {
      const res = await fetch(`${BASE}/api/v1/warranty/lookup?serial=ROG16-2024-001`);
      const data = await res.json();
      assert(data.success === true, "Failed warranty lookup");
      assert(data.data.serialNumber === "ROG16-2024-001", "Serial mismatch");
    });

    // 9. Warranty lookup not found
    await test("9. Tra cứu bảo hành không tồn tại GET /api/v1/warranty/lookup?serial=SERIAL_FAKE_999", async () => {
      const res = await fetch(`${BASE}/api/v1/warranty/lookup?serial=SERIAL_FAKE_999`);
      const data = await res.json();
      assert(res.status === 404, "Expected 404 for invalid serial");
      assert(data.success === false, "success must be false");
    });

    // 10. Auth: Customer login
    await test("10. Đăng nhập Khách hàng POST /api/v1/auth/login", async () => {
      const res = await fetch(`${BASE}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "customer@gmail.com", password: "123456" }),
      });
      const data = await res.json();
      assert(res.status === 200 && data.success === true, "Customer login failed");
      assert(!!data.data.token, "No token returned");
      customerToken = data.data.token;
    });

    // 11. Auth: Customer login wrong password
    await test("11. Đăng nhập sai mật khẩu (Bảo mật) POST /api/v1/auth/login", async () => {
      const res = await fetch(`${BASE}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "customer@gmail.com", password: "WRONG_PASSWORD" }),
      });
      const data = await res.json();
      assert(res.status === 401 && data.success === false, "Expected 401 on wrong password");
    });

    // 12. Auth: Register new user
    await test("12. Đăng ký tài khoản mới POST /api/v1/auth/register", async () => {
      const testEmail = `testuser_${Date.now()}@example.com`;
      const res = await fetch(`${BASE}/api/v1/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: testEmail,
          password: "Password@123",
          fullName: "Người Dùng Thử Nghiệm",
          phone: `09${Math.floor(10000000 + Math.random() * 90000000)}`,
        }),
      });
      const data = await res.json();
      assert(res.status === 201 && data.success === true, "Register failed");
    });

    // 13. Auth: GET /api/v1/auth/me
    await test("13. Lấy thông tin tài khoản hiện tại GET /api/v1/auth/me", async () => {
      const res = await fetch(`${BASE}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      const data = await res.json();
      assert(res.status === 200 && data.success === true, "Get me failed");
      assert(data.data.email === "customer@gmail.com", "User email mismatch");
    });

    // 14. Auth: Admin login
    await test("14. Đăng nhập Quản trị viên POST /api/v1/auth/login", async () => {
      const res = await fetch(`${BASE}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@techcore.vn", password: "Admin@123" }),
      });
      const data = await res.json();
      assert(res.status === 200 && data.success === true, "Admin login failed");
      assert(data.data.user.role === "admin", "Role is not admin");
      adminToken = data.data.token;
    });

    // 15. Admin: Dashboard Stats
    await test("15. Thống kê Dashboard Quản trị viên GET /api/v1/admin/dashboard", async () => {
      const res = await fetch(`${BASE}/api/v1/admin/dashboard`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      assert(res.status === 200 && data.success === true, "Dashboard stats failed");
      assert(typeof data.data.totalOrders === "number", "Invalid dashboard stats shape");
    });

    // 16. Cart operations
    await test("16. Quản lý Giỏ hàng (Thêm & Xem giỏ)", async () => {
      const sessionId = `test-session-${Date.now()}`;
      // Add item
      const addRes = await fetch(`${BASE}/api/v1/cart/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-session-id": sessionId,
        },
        body: JSON.stringify({ variantId: sampleVariantId, quantity: 1 }),
      });
      const addData = await addRes.json();
      assert(addData.success === true, "Failed adding to cart");

      // Get cart
      const getRes = await fetch(`${BASE}/api/v1/cart`, {
        headers: { "x-session-id": sessionId },
      });
      const getData = await getRes.json();
      assert(getData.success === true && getData.data.items.length > 0, "Cart items empty");
    });

    // 17. Place Order (COD + Voucher)
    await test("17. Đặt hàng thành công POST /api/v1/checkout/place-order", async () => {
      const res = await fetch(`${BASE}/api/v1/checkout/place-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          receiverName: "Khách Hàng Kiểm Thử",
          phone: "0901234567",
          province: "Hà Nội",
          district: "Cầu Giấy",
          ward: "Dịch Vọng Hậu",
          street: "Số 8 Phạm Hùng",
          paymentMethod: "cod",
          shippingMethod: "express",
          voucherCode: "TECHNEW100K",
          items: [{ variantId: sampleVariantId, quantity: 1 }],
        }),
      });
      const data = await res.json();
      assert(res.status === 201 && data.success === true, "Place order failed: " + JSON.stringify(data));
      assert(!!data.data.code, "Order code missing");
      sampleOrderCode = data.data.code;
      sampleOrderId = data.data.id;
      assert(data.data.discountTotal === 100000, "Voucher discount not applied correctly");
    });

    // 18. Track Order by code & phone
    await test("18. Tra cứu đơn hàng GET /api/v1/orders/track", async () => {
      const res = await fetch(`${BASE}/api/v1/orders/track?code=${sampleOrderCode}&phone=0901234567`);
      const data = await res.json();
      assert(res.status === 200 && data.success === true, "Track order failed");
      assert(data.data.code === sampleOrderCode, "Code mismatch");
    });

    // 19. Customer get order history
    await test("19. Lịch sử đơn hàng của tôi GET /api/v1/me/orders", async () => {
      const res = await fetch(`${BASE}/api/v1/me/orders`, {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      const data = await res.json();
      assert(res.status === 200 && data.success === true, "Get my orders failed");
      assert(data.data.some((o: any) => o.code === sampleOrderCode), "Created order not in list");
    });

    // 20. Admin get all orders
    await test("20. Quản lý đơn hàng Admin GET /api/v1/admin/orders", async () => {
      const res = await fetch(`${BASE}/api/v1/admin/orders`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      assert(res.status === 200 && data.success === true, "Admin orders list failed");
      assert(data.data.length > 0, "Admin orders list is empty");
    });

    // 21. State Machine: Valid transition pending -> packing
    await test("21. Chuyển trạng thái đơn hợp lệ (pending -> packing)", async () => {
      const res = await fetch(`${BASE}/api/v1/admin/orders/${sampleOrderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: "packing", note: "Kho chuẩn bị hàng" }),
      });
      const data = await res.json();
      assert(res.status === 200 && data.success === true, "Failed transition to packing");
      assert(data.data.status === "packing", "Status is not packing");
    });

    // 22. State Machine: Invalid transition packing -> completed directly
    await test("22. Chặn chuyển trạng thái sai quy trình (packing -> completed trực tiếp)", async () => {
      const res = await fetch(`${BASE}/api/v1/admin/orders/${sampleOrderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: "completed", note: "Cố tình nhảy cóc trạng thái" }),
      });
      const data = await res.json();
      assert(res.status === 400 && data.success === false, "State machine should block invalid jump");
      assert(data.error.code === "INVALID_TRANSITION", "Expected INVALID_TRANSITION code");
    });

  } finally {
    server.close();
    await prisma.$disconnect();
  }

  console.log("==================================================");
  console.log(`📊 TỔNG KẾT KIỂM THỬ: ${passed} PASS / ${failed} FAIL`);
  console.log("==================================================");
  if (failed > 0) process.exit(1);
}

runTestSuite().catch((e) => {
  console.error("FATAL ERROR IN TEST SUITE:", e);
  process.exit(1);
});
