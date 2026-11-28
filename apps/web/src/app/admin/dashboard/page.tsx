"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  DollarSign,
  ShoppingBag,
  Package,
  Users,
  TrendingUp,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Truck,
  ShieldCheck,
  Tag,
  RefreshCw,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatVND } from "@/lib/utils";

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalCustomers: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [dashRes, ordersRes, custRes] = await Promise.all([
        api.getDashboardStats(),
        api.getAdminOrders(),
        api.getAdminCustomers(),
      ]);

      const orders = ordersRes.success && Array.isArray(ordersRes.data) ? ordersRes.data : [];
      const customers = custRes.success && Array.isArray(custRes.data) ? custRes.data : [];
      const dash = dashRes.success && dashRes.data ? dashRes.data : {};

      const computedRevenue =
        orders.length > 0
          ? orders
              .filter((o: any) => o.status !== "cancelled")
              .reduce((sum: number, o: any) => sum + (Number(o.grandTotal) || 0), 0)
          : dash.totalRevenue || 0;

      setStats({
        totalRevenue: computedRevenue,
        totalOrders: orders.length || dash.totalOrders || 0,
        totalProducts: dash.totalProducts || 12,
        totalCustomers: customers.length || dash.totalCustomers || 0,
      });

      setRecentOrders(orders.slice(0, 6));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const statusBadge = (status: string) => {
    switch ((status || "").toLowerCase()) {
      case "completed":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "shipping":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "packing":
      case "confirmed":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "cancelled":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  };

  const statusText = (status: string) => {
    switch ((status || "").toLowerCase()) {
      case "completed":
        return "Hoàn tất";
      case "shipping":
        return "Đang giao";
      case "packing":
      case "confirmed":
        return "Đang đóng gói";
      case "cancelled":
        return "Đã hủy";
      default:
        return "Chờ xử lý";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Bảng Điều Khiển Tổng Quan (KPI)
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Realtime Sync
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tổng hợp chỉ số vận hành, doanh thu, đơn hàng và khách hàng toàn hệ thống TechCore
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          className="self-start sm:self-auto px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2 transition shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-blue-600" : ""}`} />
          <span>Làm mới số liệu</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Tổng Doanh Thu
            </span>
            <span className="text-xl font-black text-slate-900 block truncate">
              {formatVND(stats.totalRevenue)}
            </span>
            <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-0.5">
              <ArrowUpRight className="w-3.5 h-3.5" /> Tính từ đơn hợp lệ
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Tổng Đơn Hàng
            </span>
            <span className="text-2xl font-black text-slate-900 block">
              {stats.totalOrders}
            </span>
            <Link href="/admin/don-hang" className="text-[11px] font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
              Xem xử lý đơn <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Sản Phẩm Kinh Doanh
            </span>
            <span className="text-2xl font-black text-slate-900 block">
              {stats.totalProducts}
            </span>
            <Link href="/admin/san-pham" className="text-[11px] font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
              Quản lý kho SKU <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Khách Hàng Hệ Thống
            </span>
            <span className="text-2xl font-black text-slate-900 block">
              {stats.totalCustomers}
            </span>
            <Link href="/admin/khach-hang" className="text-[11px] font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
              Hồ sơ CRM VIP <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/admin/doanh-thu"
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-blue-400 transition flex items-center gap-3 group"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-900 group-hover:text-blue-600">Doanh thu &amp; Dòng tiền</p>
            <p className="text-[11px] text-slate-400">Đối soát &amp; Sổ quỹ</p>
          </div>
        </Link>

        <Link
          href="/admin/don-hang"
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-blue-400 transition flex items-center gap-3 group"
        >
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-900 group-hover:text-blue-600">Quản lý đơn hàng</p>
            <p className="text-[11px] text-slate-400">State Machine vận hành</p>
          </div>
        </Link>

        <Link
          href="/admin/bao-hanh"
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-blue-400 transition flex items-center gap-3 group"
        >
          <div className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-900 group-hover:text-blue-600">Bảo hành TechCare+</p>
            <p className="text-[11px] text-slate-400">Tra cứu &amp; RMA</p>
          </div>
        </Link>

        <Link
          href="/admin/voucher"
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-blue-400 transition flex items-center gap-3 group"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Tag className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-900 group-hover:text-blue-600">Mã giảm giá &amp; Voucher</p>
            <p className="text-[11px] text-slate-400">Đồng bộ Storefront</p>
          </div>
        </Link>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-black text-slate-900">Đơn Hàng Mới Nhất</h2>
          </div>
          <Link href="/admin/don-hang" className="text-xs font-bold text-blue-600 hover:underline">
            Xem tất cả →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Mã Đơn</th>
                <th className="py-3 px-4">Khách Hàng</th>
                <th className="py-3 px-4">Ngày Tạo</th>
                <th className="py-3 px-4 text-right">Tổng Tiền</th>
                <th className="py-3 px-4">Trạng Thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Chưa có đơn hàng nào.
                  </td>
                </tr>
              ) : (
                recentOrders.map((ord) => (
                  <tr key={ord.id || ord.code} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-bold text-blue-700">#{ord.code}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {ord.receiverName || ord.customer?.name || "Khách hàng"}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {ord.createdAt ? new Date(ord.createdAt).toLocaleString("vi-VN") : "—"}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      {formatVND(ord.grandTotal || 0)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadge(
                          ord.status
                        )}`}
                      >
                        {ord.status === "completed" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {statusText(ord.status)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
