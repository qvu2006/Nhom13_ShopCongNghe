import { Request, Response } from "express";
import { prisma } from "../../prisma";

export const getPublicVouchers = async (_req: Request, res: Response) => {
  try {
    const now = new Date();
    const vouchers = await prisma.voucher.findMany({
      where: {
        isActive: true,
        endsAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
    });

    const available = vouchers.filter((v) => v.usedCount < v.usageLimit);
    return res.json({ success: true, data: available });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: "FETCH_VOUCHERS_FAILED", message: err.message },
    });
  }
};

export const getAdminVouchers = async (_req: Request, res: Response) => {
  try {
    const vouchers = await prisma.voucher.findMany({
      orderBy: { createdAt: "desc" },
    });
    return res.json({ success: true, data: vouchers });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: "FETCH_ADMIN_VOUCHERS_FAILED", message: err.message },
    });
  }
};

export const createAdminVoucher = async (req: Request, res: Response) => {
  try {
    const {
      code,
      type = "fixed",
      value,
      maxDiscount,
      minOrder = 0,
      usageLimit = 100,
      endsAt,
      isActive = true,
    } = req.body;

    if (!code || typeof value !== "number" || value <= 0) {
      return res.status(400).json({
        success: false,
        error: { code: "INVALID_INPUT", message: "Mã voucher và giá trị giảm phải hợp lệ." },
      });
    }

    const normalizedCode = String(code).trim().toUpperCase();
    const normalizedType = type === "percent" ? "percent" : "fixed";
    const expiryDate = endsAt ? new Date(endsAt) : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

    const voucher = await prisma.voucher.upsert({
      where: { code: normalizedCode },
      update: {
        type: normalizedType,
        value: Math.round(value),
        maxDiscount: maxDiscount ? Math.round(Number(maxDiscount)) : null,
        minOrder: Math.max(0, Math.round(Number(minOrder) || 0)),
        usageLimit: Math.max(1, Math.round(Number(usageLimit) || 100)),
        endsAt: expiryDate,
        isActive: Boolean(isActive),
      },
      create: {
        code: normalizedCode,
        type: normalizedType,
        value: Math.round(value),
        maxDiscount: maxDiscount ? Math.round(Number(maxDiscount)) : null,
        minOrder: Math.max(0, Math.round(Number(minOrder) || 0)),
        usageLimit: Math.max(1, Math.round(Number(usageLimit) || 100)),
        endsAt: expiryDate,
        isActive: Boolean(isActive),
      },
    });

    return res.status(201).json({ success: true, data: voucher });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: "CREATE_VOUCHER_FAILED", message: err.message },
    });
  }
};

export const toggleAdminVoucher = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.voucher.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Không tìm thấy voucher." },
      });
    }

    const updated = await prisma.voucher.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });
    return res.json({ success: true, data: updated });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: "TOGGLE_VOUCHER_FAILED", message: err.message },
    });
  }
};
