"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";
import { Cart } from "../types";

export interface PublicVoucher {
  id: string;
  code: string;
  type: "fixed" | "percent" | string;
  value: number;
  maxDiscount?: number | null;
  minOrder: number;
  usageLimit?: number;
  usedCount?: number;
}

interface CartContextType {
  cart: Cart | null;
  loading: boolean;
  itemCount: number;
  totalAmount: number;
  voucherCode: string | null;
  discount: number;
  availableVouchers: PublicVoucher[];
  applyVoucher: (code: string) => { success: boolean; message?: string };
  removeVoucher: () => void;
  addToCart: (variantId: string, quantity?: number) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const VOUCHER_STORAGE_KEY = "techcore_cart_voucher";

function calculateVoucherDiscount(
  code: string | null,
  totalAmount: number,
  vouchers: PublicVoucher[]
): number {
  if (!code || totalAmount <= 0) return 0;
  const upper = code.trim().toUpperCase();
  const matched = vouchers.find((v) => v.code.toUpperCase() === upper);
  if (matched) {
    if (totalAmount < (matched.minOrder || 0)) return 0;
    if (matched.type === "percent") {
      const raw = Math.round((totalAmount * matched.value) / 100);
      return matched.maxDiscount ? Math.min(raw, matched.maxDiscount) : raw;
    }
    return matched.value;
  }
  if (upper === "TECHNEW100K" && totalAmount >= 1000000) return 100000;
  if (upper === "GAMING2026" && totalAmount >= 15000000) {
    return Math.min(1500000, Math.round(totalAmount * 0.05));
  }
  if (upper === "FREESHIP") return 30000;
  return 0;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [voucherCode, setVoucherCode] = useState<string | null>(null);
  const [availableVouchers, setAvailableVouchers] = useState<PublicVoucher[]>([]);

  const loadVouchers = async () => {
    try {
      const res = await api.getPublicVouchers();
      if (res.success && Array.isArray(res.data)) {
        setAvailableVouchers(res.data);
      }
    } catch {}
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VOUCHER_STORAGE_KEY);
      if (saved) setVoucherCode(saved);
    } catch {}
    loadVouchers();
    window.addEventListener("techcore:vouchers-changed", loadVouchers);
    return () => window.removeEventListener("techcore:vouchers-changed", loadVouchers);
  }, []);

  const refreshCart = async () => {
    try {
      setLoading(true);
      const res = await api.getCart();
      if (res.success) {
        setCart(res.data);
      }
    } catch (e) {
      console.error("Lỗi khi tải giỏ hàng:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshCart();
  }, []);

  const addToCart = async (variantId: string, quantity: number = 1) => {
    try {
      const res = await api.addToCart(variantId, quantity);
      if (res.success) {
        setCart(res.data);
      } else {
        alert(res.error?.message || "Không thể thêm vào giỏ hàng");
      }
    } catch (e: any) {
      alert("Đã xảy ra lỗi khi thêm vào giỏ hàng");
    }
  };

  const updateQuantity = async (itemId: string, quantity: number) => {
    try {
      const res = await api.updateCartItem(itemId, quantity);
      if (res.success) {
        setCart(res.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const res = await api.removeCartItem(itemId);
      if (res.success) {
        setCart(res.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const clearCart = async () => {
    try {
      setLoading(true);
      await api.clearCart();
      setCart({ id: "cart-local", items: [] });
      setVoucherCode(null);
      try {
        localStorage.removeItem(VOUCHER_STORAGE_KEY);
      } catch {}
    } catch (e) {
      console.error("Lỗi khi làm trống giỏ hàng:", e);
      setCart({ id: "cart-local", items: [] });
    } finally {
      setLoading(false);
    }
  };

  const itemCount = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
  const totalAmount =
    cart?.items?.reduce((sum, item) => sum + item.quantity * item.variant.price, 0) || 0;
  const discount = calculateVoucherDiscount(voucherCode, totalAmount, availableVouchers);

  const applyVoucher = (rawCode: string): { success: boolean; message?: string } => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return { success: false, message: "Vui lòng nhập mã giảm giá." };

    const matched = availableVouchers.find((v) => v.code.toUpperCase() === code);
    if (matched) {
      if (totalAmount < (matched.minOrder || 0)) {
        return {
          success: false,
          message: `Mã ${code} chỉ áp dụng cho đơn hàng từ ${matched.minOrder.toLocaleString("vi-VN")}đ`,
        };
      }
    } else if (code === "TECHNEW100K") {
      if (totalAmount < 1000000) {
        return { success: false, message: "Mã TECHNEW100K chỉ áp dụng cho đơn hàng từ 1.000.000đ" };
      }
    } else if (code === "GAMING2026") {
      if (totalAmount < 15000000) {
        return { success: false, message: "Mã GAMING2026 chỉ áp dụng cho đơn hàng từ 15.000.000đ" };
      }
    } else if (code !== "FREESHIP") {
      return { success: false, message: "Mã giảm giá không hợp lệ hoặc đã hết hạn." };
    }

    setVoucherCode(code);
    try {
      localStorage.setItem(VOUCHER_STORAGE_KEY, code);
    } catch {}
    return { success: true };
  };

  const removeVoucher = () => {
    setVoucherCode(null);
    try {
      localStorage.removeItem(VOUCHER_STORAGE_KEY);
    } catch {}
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        itemCount,
        totalAmount,
        voucherCode,
        discount,
        availableVouchers,
        applyVoucher,
        removeVoucher,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}

