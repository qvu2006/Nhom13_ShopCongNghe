import { Request, Response } from "express";
import { prisma } from "../../prisma";

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const [
      totalOrders,
      totalProducts,
      totalCustomers,
      completedOrders,
      recentOrders,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.product.count(),
      prisma.user.count({ where: { role: "customer" } }),
      prisma.order.findMany({
        where: { status: "completed" },
        select: { grandTotal: true },
      }),
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          items: true,
          user: { select: { fullName: true } },
        },
      }),
    ]);

    const totalRevenue = completedOrders.reduce((acc, curr) => acc + curr.grandTotal, 0);

    return res.json({
      success: true,
      data: {
        totalRevenue,
        totalOrders,
        totalProducts,
        totalCustomers,
        recentOrders,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: { message: error.message } });
  }
};

export const getAdminCustomers = async (_req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: "customer" },
      orderBy: { createdAt: "desc" },
      include: {
        orders: {
          include: { items: true },
          orderBy: { createdAt: "desc" },
        },
        addresses: true,
      },
    });

    const customers = users.map((u, idx) => {
      const totalSpent = u.orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
      const defaultAddr = u.addresses.find((a) => a.isDefault) || u.addresses[0];
      const addrStr = defaultAddr
        ? [defaultAddr.street, defaultAddr.ward, defaultAddr.district, defaultAddr.province]
            .filter(Boolean)
            .join(", ")
        : "Chưa cập nhật địa chỉ";
      const latestItem = u.orders[0]?.items?.[0]?.productName || "Chưa phát sinh đơn hàng";

      let vipTier = "Standard";
      let vipTierCode = "standard";
      if (totalSpent >= 500000000) {
        vipTier = "VIP Titanium";
        vipTierCode = "titanium";
      } else if (totalSpent >= 150000000) {
        vipTier = "VIP Platinum";
        vipTierCode = "platinum";
      } else if (totalSpent >= 50000000) {
        vipTier = "VIP Gold";
        vipTierCode = "gold";
      }

      return {
        id: u.id,
        code: `KH-USER-${String(idx + 1).padStart(3, "0")}`,
        name: u.fullName,
        representative: u.fullName,
        type: "personal",
        email: u.email,
        phone: u.phone || "Chưa cập nhật",
        taxCode: "Cá nhân",
        address: addrStr,
        hub: defaultAddr?.province?.includes("Hồ Chí Minh") ? "Kho Landmark 81" : "Kho Keangnam HN",
        vipTier,
        vipTierCode,
        techPoints: Math.floor(totalSpent / 10000),
        ltvAmount: totalSpent,
        ordersCount: u.orders.length,
        status: u.status === "locked" ? "locked" : "active",
        statusText: u.status === "locked" ? "Đã khóa" : "Hoạt động",
        joinedDate: new Date(u.createdAt).toLocaleDateString("vi-VN"),
        primaryHardware: latestItem,
        assignedEngineer: "KTV Hỗ trợ TechCore",
        note: "Tài khoản khách hàng đăng ký trên hệ thống TechCore",
      };
    });

    return res.json({ success: true, data: customers });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: { message: error.message } });
  }
};

