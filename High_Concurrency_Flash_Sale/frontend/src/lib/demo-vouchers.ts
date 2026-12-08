import type { OrderRecord, VoucherItem } from "@/lib/types";

export interface DemoVoucher {
  code: string;
  headline: string;
  discount: number;
  minimum: number;
  limit: number;
  endsAt: number | null;
  published: boolean;
}

export const INITIAL_VOUCHERS: DemoVoucher[] = [
  { code: "MEDIA50K", headline: "Giảm 50.000đ khi đặt vé hoặc mua ưu đãi", discount: 50000, minimum: 0, limit: 50, endsAt: null, published: true },
  { code: "VIP100K", headline: "Giảm 100.000đ cho đơn hàng của bạn", discount: 100000, minimum: 0, limit: 25, endsAt: null, published: false },
];

export function voucherStatus(voucher: DemoVoucher, orders: OrderRecord[], now: number) {
  const used = orders.filter((order) => order.status === "PAID" && order.voucherCode === voucher.code).length;
  return {
    remaining: Math.max(0, voucher.limit - used),
    expired: voucher.endsAt !== null && voucher.endsAt <= now,
  };
}

export function quoteVoucher(voucher: DemoVoucher | undefined, orders: OrderRecord[], total: number, now: number): { error: string } | { discount: number } {
  if (!voucher) return { error: "Không tìm thấy mã ưu đãi." };
  const { expired, remaining } = voucherStatus(voucher, orders, now);
  if (expired) return { error: "Mã ưu đãi đã hết hạn." };
  if (!remaining) return { error: "Mã ưu đãi đã hết lượt sử dụng." };
  if (total < voucher.minimum) return { error: "Đơn hàng chưa đạt giá trị tối thiểu." };
  return { discount: Math.min(voucher.discount, total) };
}

export function quoteCheckoutVoucher(
  code: string,
  vouchers: DemoVoucher[],
  goldenVouchers: VoucherItem[],
  claimedVouchers: string[],
  orders: OrderRecord[],
  order: OrderRecord,
  now: number,
): { error: string } | { discount: number } {
  const voucher = vouchers.find((entry) => entry.code === code);
  const golden = goldenVouchers.find((entry) => entry.code === code);
  if (voucher || !golden) return quoteVoucher(voucher, orders, order.totalAmount, now);
  if (!claimedVouchers.includes(code)) return { error: "Hãy nhận mã này trong kho voucher." };
  if (orders.some((entry) => entry.status === "PAID" && entry.voucherCode === code)) {
    return { error: "Voucher giờ vàng này đã được sử dụng." };
  }
  if (order.totalAmount < golden.minOrderValue) return { error: "Đơn hàng chưa đạt giá trị tối thiểu." };
  if (golden.appliesTo !== "ALL" && golden.appliesTo !== order.itemType) {
    return { error: "Mã không áp dụng cho loại đơn hàng này." };
  }
  const discount = golden.discountType === "FIXED"
    ? golden.discountValue
    : Math.min(golden.maxDiscount, Math.round(order.totalAmount * golden.discountValue / 100));
  return { discount: Math.min(discount, order.totalAmount) };
}
