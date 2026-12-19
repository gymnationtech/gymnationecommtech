import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { sendOrderDispatchedEmail } from '../utils/mailer.js';
import { recordAuditLog } from '../services/auditService.js';
import { refundRazorpayPayment } from '../services/razorpay/razorpayService.js';
import {
  checkPincodeServiceability,
  createShiprocketShipment,
  scheduleShipmentPickup,
  trackShiprocketAwb,
  getShiprocketOrderStatus,
  cancelShiprocketOrder,
} from '../services/shipping/shiprocketService.js';
import { OrderStatus, PaymentStatus, PaymentMethod } from '@prisma/client';

const mapShiprocketStatus = (rawStatus: string): OrderStatus | undefined => {
  const s = rawStatus.toUpperCase();
  if (s.includes('CANCEL')) return OrderStatus.CANCELLED;
  if (s.includes('DELIVERED')) return OrderStatus.DELIVERED;
  if (s.includes('OUT FOR DELIVERY')) return OrderStatus.OUT_FOR_DELIVERY;
  if (s.includes('TRANSIT') || s.includes('PICKED UP') || s.includes('SHIPPED')) return OrderStatus.SHIPPED;
  if (s.includes('RTO') || s.includes('RETURN')) return OrderStatus.RETURNED;
  return undefined;
};

// ================= PUBLIC SHIPPING SERVICEABILITY =================
export const checkShippingServiceability = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { pincode, weightKg, isCod } = req.body;
    const result = await checkPincodeServiceability({
      deliveryPincode: pincode,
      weightKg,
      isCod,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// ================= ADMIN ORDER LIST =================
export const listAdminOrders = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string || '20', 10)));
    const skip = (page - 1) * limit;

    const { status, paymentStatus, paymentMethod, search, from, to } = req.query;

    const where: any = {};

    if (status && Object.values(OrderStatus).includes(status as OrderStatus)) {
      where.status = status;
    }

    if (paymentStatus && Object.values(PaymentStatus).includes(paymentStatus as PaymentStatus)) {
      where.paymentStatus = paymentStatus;
    }

    if (paymentMethod && Object.values(PaymentMethod).includes(paymentMethod as PaymentMethod)) {
      where.paymentMethod = paymentMethod;
    }

    if (search) {
      const q = String(search).trim();
      where.OR = [
        { orderNumber: { contains: q, mode: 'insensitive' } },
        { guestEmail: { contains: q, mode: 'insensitive' } },
        { guestPhone: { contains: q, mode: 'insensitive' } },
        { customer: { name: { contains: q, mode: 'insensitive' } } },
        { customer: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt.gte = new Date(from as string);
      if (to) where.createdAt.lte = new Date(to as string);
    }

    const [orders, total, statusCountsRaw] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, name: true, email: true, phone: true } },
          items: {
            select: {
              id: true,
              nameSnapshot: true,
              skuSnapshot: true,
              priceSnapshot: true,
              qty: true,
            },
          },
          shipment: {
            select: {
              id: true,
              awb: true,
              courierName: true,
              status: true,
              trackingUrl: true,
              labelUrl: true,
            },
          },
          payments: {
            select: {
              id: true,
              provider: true,
              status: true,
              amount: true,
              razorpayPaymentId: true,
            },
            take: 1,
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
      prisma.order.count({ where }),
      prisma.order.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
    ]);

    // Build counts dictionary for UI tab badges without an extra DB count query
    let allOrdersCount = 0;
    const statusCounts: Record<string, number> = { ALL: 0 };
    for (const group of statusCountsRaw) {
      statusCounts[group.status] = group._count.id;
      allOrdersCount += group._count.id;
    }
    statusCounts.ALL = allOrdersCount;

    res.json({
      success: true,
      data: {
        orders,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        statusCounts,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ================= ADMIN ORDER DETAIL =================
export const getAdminOrderDetail = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
      },
      include: {
        customer: true,
        items: {
          include: {
            variant: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                    images: true,
                    category: { select: { name: true } },
                  },
                },
              },
            },
          },
        },
        shipment: true,
        payments: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    // Auto-sync live Shiprocket status (e.g. if cancelled directly on Shiprocket dashboard)
    if (
      order.shipment?.shiprocketOrderId &&
      order.status !== OrderStatus.CANCELLED &&
      order.status !== OrderStatus.DELIVERED
    ) {
      const srStatus = await getShiprocketOrderStatus(order.shipment.shiprocketOrderId);
      if (srStatus) {
        const mapped = mapShiprocketStatus(srStatus);
        if (mapped && mapped !== order.status) {
          await prisma.$transaction([
            prisma.shipment.update({
              where: { id: order.shipment.id },
              data: { status: srStatus },
            }),
            prisma.order.update({
              where: { id: order.id },
              data: { status: mapped },
            }),
          ]);
          order.status = mapped;
          order.shipment.status = srStatus;
        }
      }
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (err) {
    next(err);
  }
};

// ================= ADMIN UPDATE ORDER STATUS =================
export const updateAdminOrderStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { status, notes } = req.body;
    const admin = (req as any).adminUser;

    const existingOrder = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!existingOrder) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    const previousStatus = existingOrder.status;

    // If changing to CANCELLED and not already cancelled, restore inventory stock
    if (status === OrderStatus.CANCELLED && previousStatus !== OrderStatus.CANCELLED) {
      await prisma.$transaction(async (tx: any) => {
        for (const item of existingOrder.items) {
          if (item.variantId) {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stock: { increment: item.qty } },
            });
          }
        }
      });
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status,
        ...(notes && {
          notes: existingOrder.notes
            ? `${existingOrder.notes}\n[${new Date().toISOString().slice(0, 16)}] ${admin.name}: ${notes}`
            : `[${new Date().toISOString().slice(0, 16)}] ${admin.name}: ${notes}`,
        }),
      },
      include: { shipment: true, items: true, payments: true },
    });

    if (status === OrderStatus.CANCELLED && updated.shipment?.shiprocketOrderId) {
      await cancelShiprocketOrder(updated.shipment.shiprocketOrderId);
    }

    await recordAuditLog({
      adminUserId: admin.id,
      action: 'UPDATE',
      entity: 'ORDER_STATUS',
      entityId: id,
      diff: { previousStatus, newStatus: status, notes },
    });

    res.json({
      success: true,
      message: `Order status updated to ${status}`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

const computeOrderWeightKg = (items: Array<{ qty: number; variant?: { weightGrams?: number | null } | null }>): number => {
  const totalGrams = items.reduce((sum, item) => {
    const grams = item.variant?.weightGrams || 500;
    return sum + grams * (item.qty || 1);
  }, 0);
  return Math.max(0.05, Number((totalGrams / 1000).toFixed(3)));
};

// ================= ADMIN GET AVAILABLE COURIERS FOR ORDER =================
export const getOrderCourierOptions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const requestedWeight = Number(req.query.weightKg);

    const order = await prisma.order.findUnique({
      where: { id },
      select: {
        id: true,
        orderNumber: true,
        paymentMethod: true,
        shippingAddress: true,
        items: {
          include: {
            variant: { select: { weightGrams: true } },
          },
        },
      },
    });

    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    const weightKg = Math.max(
      0.05,
      Number.isFinite(requestedWeight) && requestedWeight > 0
        ? requestedWeight
        : computeOrderWeightKg(order.items)
    );

    const shippingAddr: any = order.shippingAddress || {};
    const deliveryPincode = String(shippingAddr.pincode || '395009');
    const isCod = order.paymentMethod === 'COD';

    const serviceability = await checkPincodeServiceability({
      deliveryPincode,
      weightKg,
      isCod,
    });

    res.json({
      success: true,
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        deliveryPincode,
        isCod,
        weightKg,
        couriers: serviceability.couriers,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ================= ADMIN DISPATCH SHIPROCKET SHIPMENT =================
export const dispatchShiprocketOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { weightKg, courierId } = req.body;
    const admin = (req as any).adminUser;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
        items: {
          include: {
            variant: { select: { weightGrams: true } },
          },
        },
        shipment: true,
      },
    });

    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (order.status === OrderStatus.CANCELLED) {
      res.status(400).json({ success: false, message: 'Cannot dispatch a cancelled order' });
      return;
    }

    const shippingAddr: any = order.shippingAddress || {};
    const customerName = shippingAddr.name || order.customer?.name || 'Customer';
    const customerEmail = order.guestEmail || order.customer?.email || 'customer@gymnation.in';
    const customerPhone = shippingAddr.phone || order.guestPhone || order.customer?.phone || '9876543210';

    const shipmentResult = await createShiprocketShipment({
      orderNumber: order.orderNumber,
      orderDate: order.createdAt,
      customerName,
      email: customerEmail,
      phone: customerPhone,
      shippingAddress: {
        line1: shippingAddr.line1 || 'Floor 2, Fitness Boulevard',
        line2: shippingAddr.line2,
        city: shippingAddr.city || 'Surat',
        state: shippingAddr.state || 'Gujarat',
        pincode: shippingAddr.pincode || '395009',
        country: shippingAddr.country || 'India',
      },
      items: order.items.map((it: any) => ({
        name: it.nameSnapshot,
        sku: it.skuSnapshot,
        qty: it.qty,
        pricePaise: it.priceSnapshot,
      })),
      paymentMethod: order.paymentMethod,
      subtotalPaise: order.subtotal,
      discountPaise: order.discount,
      shippingFeePaise: order.shippingFee,
      totalPaise: order.total,
      weightKg: weightKg ? Number(weightKg) : computeOrderWeightKg(order.items),
      courierId: courierId ? Number(courierId) : undefined,
      existingShiprocketOrderId: order.shipment?.shiprocketOrderId,
      existingShipmentId: order.shipment?.shipmentId,
    });

    // Upsert shipment record in database
    const shipment = await prisma.shipment.upsert({
      where: { orderId: order.id },
      create: {
        orderId: order.id,
        shiprocketOrderId: shipmentResult.shiprocketOrderId,
        shipmentId: shipmentResult.shipmentId,
        awb: shipmentResult.awb,
        courierName: shipmentResult.courierName,
        status: shipmentResult.status,
        labelUrl: shipmentResult.labelUrl,
        manifestUrl: shipmentResult.manifestUrl,
        trackingUrl: shipmentResult.trackingUrl,
      },
      update: {
        shiprocketOrderId: shipmentResult.shiprocketOrderId,
        shipmentId: shipmentResult.shipmentId,
        awb: shipmentResult.awb,
        courierName: shipmentResult.courierName,
        status: shipmentResult.status,
        labelUrl: shipmentResult.labelUrl || undefined,
        manifestUrl: shipmentResult.manifestUrl || undefined,
        trackingUrl: shipmentResult.trackingUrl || undefined,
      },
    });

    // Advance order to PROCESSING or SHIPPED
    const nextOrderStatus = order.status === OrderStatus.PAID ? OrderStatus.PROCESSING : order.status;
    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: { status: nextOrderStatus },
      include: { shipment: true, items: true, payments: true },
    });

    await recordAuditLog({
      adminUserId: admin.id,
      action: 'CREATE',
      entity: 'SHIPROCKET_DISPATCH',
      entityId: order.id,
      diff: {
        awb: shipmentResult.awb,
        courier: shipmentResult.courierName,
        status: shipmentResult.status,
      },
    });

    const dispatchRecipientEmail = order.guestEmail || order.customer?.email || shippingAddr.email;
    if (dispatchRecipientEmail && dispatchRecipientEmail !== 'customer@gymnation.in') {
      void sendOrderDispatchedEmail({
        toEmail: dispatchRecipientEmail,
        customerName,
        orderNumber: order.orderNumber,
        courierName: shipmentResult.courierName,
        awb: shipmentResult.awb,
        trackingUrl: shipmentResult.trackingUrl,
      }).catch((mailErr: any) =>
        logger.warn({ error: mailErr?.message, orderNumber: order.orderNumber }, 'Dispatch tracking email failed')
      );
    }

    res.json({
      success: true,
      message: `Shiprocket order created with AWB ${shipmentResult.awb}`,
      data: {
        order: updatedOrder,
        shipment,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ================= ADMIN SCHEDULE SHIPMENT PICKUP =================
export const scheduleOrderPickup = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const admin = (req as any).adminUser;

    const shipment = await prisma.shipment.findUnique({
      where: { orderId: id },
    });

    if (!shipment || !shipment.shipmentId) {
      res.status(400).json({ success: false, message: 'Shipment has not been created yet' });
      return;
    }

    const pickupRes = await scheduleShipmentPickup(shipment.shipmentId);

    const updatedShipment = await prisma.shipment.update({
      where: { id: shipment.id },
      data: {
        pickupScheduledAt: pickupRes.date ? new Date(pickupRes.date) : new Date(),
        status: 'PICKUP_SCHEDULED',
      },
    });

    await recordAuditLog({
      adminUserId: admin.id,
      action: 'UPDATE',
      entity: 'SHIPMENT_PICKUP',
      entityId: id,
      diff: pickupRes,
    });

    res.json({
      success: true,
      message: pickupRes.message,
      data: updatedShipment,
    });
  } catch (err) {
    next(err);
  }
};

// ================= ADMIN CANCEL ORDER =================
export const cancelAdminOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const admin = (req as any).adminUser;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (order.status === OrderStatus.CANCELLED) {
      res.status(400).json({ success: false, message: 'Order is already cancelled' });
      return;
    }

    if (order.status === OrderStatus.DELIVERED) {
      res.status(400).json({ success: false, message: 'Cannot cancel an already delivered order' });
      return;
    }

    // Atomically restore variant stock
    await prisma.$transaction(async (tx: any) => {
      for (const item of order.items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.qty } },
          });
        }
      }

      await tx.order.update({
        where: { id },
        data: {
          status: OrderStatus.CANCELLED,
          notes: order.notes
            ? `${order.notes}\n[${new Date().toISOString().slice(0, 16)}] ${admin.name}: Cancelled order and restored stock`
            : `[${new Date().toISOString().slice(0, 16)}] ${admin.name}: Cancelled order and restored stock`,
        },
      });
    });

    await recordAuditLog({
      adminUserId: admin.id,
      action: 'CANCEL',
      entity: 'ORDER',
      entityId: id,
      diff: { previousStatus: order.status, newStatus: OrderStatus.CANCELLED },
    });

    res.json({
      success: true,
      message: 'Order cancelled successfully and stock restored',
    });
  } catch (err) {
    next(err);
  }
};

// ================= ADMIN REFUND ORDER =================
export const refundAdminOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { amountPaise, reason, restoreStock } = req.body;
    const admin = (req as any).adminUser;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true, payments: true },
    });

    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    // Find the latest successful payment
    const payment = order.payments.find(
      (p: any) => p.status === 'PAID' || p.status === 'CAPTURED' || p.razorpayPaymentId
    );

    const paymentId = payment?.razorpayPaymentId || `pay_sim_${order.orderNumber}`;
    const refundAmount = amountPaise || order.total;

    // Trigger Razorpay refund via service
    const refundResult = await refundRazorpayPayment({
      paymentId,
      amountPaise: refundAmount,
      notes: {
        orderNumber: order.orderNumber,
        reason,
        refundedBy: admin.name,
      },
    });

    // Update order and stock in a single transaction
    await prisma.$transaction(async (tx: any) => {
      if (restoreStock) {
        for (const item of order.items) {
          if (item.variantId) {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stock: { increment: item.qty } },
            });
          }
        }
      }

      await tx.payment.create({
        data: {
          orderId: order.id,
          provider: payment?.provider || 'RAZORPAY',
          amount: refundAmount,
          status: 'REFUNDED',
          refundId: refundResult.id,
          refundAmount,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.REFUNDED,
          paymentStatus: PaymentStatus.REFUNDED,
          notes: order.notes
            ? `${order.notes}\n[${new Date().toISOString().slice(0, 16)}] ${admin.name}: Refund processed: ₹${(refundAmount / 100).toFixed(2)} (Refund ID: ${refundResult.id}, Reason: ${reason})`
            : `[${new Date().toISOString().slice(0, 16)}] ${admin.name}: Refund processed: ₹${(refundAmount / 100).toFixed(2)} (Refund ID: ${refundResult.id}, Reason: ${reason})`,
        },
      });
    });

    await recordAuditLog({
      adminUserId: admin.id,
      action: 'REFUND',
      entity: 'ORDER',
      entityId: id,
      diff: { refundResult, amount: refundAmount, reason, restoreStock },
    });

    res.json({
      success: true,
      message: `Refund of ₹${(refundAmount / 100).toFixed(2)} processed successfully`,
      data: {
        refundId: refundResult.id,
        amount: refundAmount,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ================= ADMIN ADD ORDER NOTES =================
export const addAdminOrderNote = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { note } = req.body;
    const admin = (req as any).adminUser;

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    const formattedNote = `[${timestamp} - ${admin.name}]: ${note}`;

    const updated = await prisma.order.update({
      where: { id },
      data: {
        notes: order.notes ? `${order.notes}\n${formattedNote}` : formattedNote,
      },
    });

    res.json({
      success: true,
      message: 'Note added to order',
      data: { notes: updated.notes },
    });
  } catch (err) {
    next(err);
  }
};

// ================= PRINTABLE GST TAX INVOICE HTML =================
export const generateOrderInvoiceHtml = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;

    const [order, settings] = await Promise.all([
      prisma.order.findFirst({
        where: { OR: [{ id }, { orderNumber: id }] },
        include: {
          customer: true,
          items: true,
          shipment: true,
          payments: { take: 1, orderBy: { createdAt: 'desc' } },
        },
      }),
      prisma.siteSetting.findUnique({ where: { id: 'singleton' } }),
    ]);

    if (!order) {
      res.status(404).send('<h1>Order not found</h1>');
      return;
    }

    const shipping: any = order.shippingAddress || {};
    const billing: any = order.billingAddress || shipping;
    const invoiceNumber = order.invoiceNumber || `INV-${order.orderNumber}`;
    const invoiceDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const isGujarat = (shipping.state || '').toLowerCase().includes('gujarat');
    const totalGst = (order.taxAmount / 100).toFixed(2);
    const subtotal = (order.subtotal / 100).toFixed(2);
    const discount = (order.discount / 100).toFixed(2);
    const shippingFee = (order.shippingFee / 100).toFixed(2);
    const total = (order.total / 100).toFixed(2);

    const escapeHtml = (val: unknown): string =>
      String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const itemsRows = order.items
      .map((item: any, idx: number) => {
        const itemTaxable = (item.priceSnapshot * item.qty) / (1 + item.gstRate / 100);
        const taxableRs = (itemTaxable / 100).toFixed(2);
        const lineTotalRs = ((item.priceSnapshot * item.qty) / 100).toFixed(2);
        const cgstRs = (item.cgstAmount / 100).toFixed(2);
        const sgstRs = (item.sgstAmount / 100).toFixed(2);
        const igstRs = (item.igstAmount / 100).toFixed(2);

        return `
          <tr style="border-bottom: 1px solid #E2E8F0;">
            <td style="padding: 12px 10px; text-align: center; color: #64748B;">${idx + 1}</td>
            <td style="padding: 12px 10px; color: #0F172A; font-weight: 600;">
              ${escapeHtml(item.nameSnapshot)}
              <div style="font-size: 11px; color: #64748B; font-family: monospace; margin-top: 2px;">SKU: ${escapeHtml(item.skuSnapshot)}</div>
            </td>
            <td style="padding: 12px 10px; text-align: center; color: #475569; font-family: monospace;">21069099</td>
            <td style="padding: 12px 10px; text-align: center; color: #0F172A; font-weight: 600;">${item.qty}</td>
            <td style="padding: 12px 10px; text-align: right; color: #334155;">₹${(item.priceSnapshot / 100).toFixed(2)}</td>
            <td style="padding: 12px 10px; text-align: right; color: #475569;">₹${taxableRs}</td>
            <td style="padding: 12px 10px; text-align: center; color: #64748B;">${item.gstRate}%</td>
            <td style="padding: 12px 10px; text-align: right; color: #475569; font-size: 12px;">${isGujarat ? `CGST: ₹${cgstRs}<br/>SGST: ₹${sgstRs}` : `IGST: ₹${igstRs}`}</td>
            <td style="padding: 12px 10px; text-align: right; color: #0F172A; font-weight: 700;">₹${lineTotalRs}</td>
          </tr>
        `;
      })
      .join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Tax Invoice - ${invoiceNumber}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Manrope:wght@400;500;600;700&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: #F1F5F9;
      color: #0F172A;
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      padding: 32px 16px;
    }
    .invoice-card {
      max-width: 880px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 36px 40px;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.06);
    }
    .brand-title {
      font-family: 'Barlow Condensed', sans-serif;
      font-size: 28px;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #0F172A;
      line-height: 1.1;
    }
    .brand-accent {
      color: #7A1F25;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      background: #F1F5F9;
      color: #334155;
      border: 1px solid #CBD5E1;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 24px 0;
    }
    th {
      background: #F8FAFC;
      padding: 11px 10px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #475569;
      border-top: 1px solid #CBD5E1;
      border-bottom: 2px solid #7A1F25;
    }
    .print-btn {
      background: #0F172A;
      color: #FFFFFF;
      border: none;
      border-radius: 4px;
      padding: 10px 22px;
      font-family: 'Manrope', sans-serif;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
      cursor: pointer;
      text-transform: uppercase;
      margin-bottom: 16px;
    }
    .print-btn:hover { background: #7A1F25; }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .invoice-card { border: none; box-shadow: none; padding: 0; }
      .print-btn { display: none; }
    }
  </style>
</head>
<body>
  <div style="max-width: 880px; margin: 0 auto; display: flex; justify-content: flex-end;">
    <button class="print-btn" onclick="window.print()">Print / Download PDF Bill</button>
  </div>

  <div class="invoice-card">
    <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #7A1F25; padding-bottom: 22px; gap: 20px;">
      <div style="display: flex; align-items: flex-start; gap: 16px;">
        <img src="/gymnationlogo.png" alt="GymNation Logo" style="width: 64px; height: 64px; object-fit: contain; border-radius: 6px; background: #0F172A; padding: 4px;" />
        <div>
          <div class="brand-title">GYMNATION <span class="brand-accent">|</span> TAX INVOICE</div>
          <div style="color: #475569; font-size: 12px; font-weight: 600; margin-top: 4px;">The Fitness Hub &amp; Supplement Store</div>
          <div style="color: #64748B; font-size: 12px; margin-top: 2px;">${settings?.address || '2nd floor, Sheetal Shopping Centre, Bhatar Rd, Surat, Gujarat 395001'}</div>
          ${settings?.gstNumber && settings.gstNumber !== '24AAAAA0000A1Z5' ? `<div style="color: #0F172A; font-size: 12px; font-weight: 700; margin-top: 4px;">GSTIN: ${settings.gstNumber}</div>` : ''}
        </div>
      </div>
      <div style="text-align: right;">
        <span class="badge">ORIGINAL FOR RECIPIENT</span>
        <div style="font-size: 18px; font-weight: 800; color: #0F172A; margin-top: 10px;">${invoiceNumber}</div>
        <div style="color: #475569; font-size: 12px; margin-top: 4px;">Date: <strong>${invoiceDate}</strong></div>
        <div style="color: #475569; font-size: 12px;">Order ID: <strong>${order.orderNumber}</strong></div>
      </div>
    </div>

    <!-- Addresses -->
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 22px;">
      <div style="background: #F8FAFC; padding: 16px; border: 1px solid #E2E8F0; border-left: 3px solid #7A1F25; border-radius: 4px;">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748B; font-weight: 700; margin-bottom: 6px;">BILLED TO</div>
        <div style="font-size: 14px; font-weight: 700; color: #0F172A;">${billing.name || order.customer?.name || 'Valued Customer'}</div>
        <div style="color: #475569; font-size: 12px; margin-top: 4px;">${billing.line1 || ''} ${billing.line2 || ''}</div>
        <div style="color: #475569; font-size: 12px;">${billing.city || ''}, ${billing.state || ''} - ${billing.pincode || ''}</div>
        <div style="color: #475569; font-size: 12px; margin-top: 6px;">Phone: <strong>${billing.phone || order.guestPhone || ''}</strong></div>
        <div style="color: #475569; font-size: 12px;">Email: ${order.guestEmail || order.customer?.email || ''}</div>
      </div>

      <div style="background: #F8FAFC; padding: 16px; border: 1px solid #E2E8F0; border-left: 3px solid #0F172A; border-radius: 4px;">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748B; font-weight: 700; margin-bottom: 6px;">SHIPPED TO</div>
        <div style="font-size: 14px; font-weight: 700; color: #0F172A;">${shipping.name || order.customer?.name || 'Valued Customer'}</div>
        <div style="color: #475569; font-size: 12px; margin-top: 4px;">${shipping.line1 || ''} ${shipping.line2 || ''}</div>
        <div style="color: #475569; font-size: 12px;">${shipping.city || ''}, ${shipping.state || ''} - ${shipping.pincode || ''}</div>
        <div style="color: #475569; font-size: 12px; margin-top: 6px;">Payment: <strong>${order.paymentMethod}</strong> (${order.paymentStatus})</div>
        ${order.shipment?.awb ? `<div style="color: #7A1F25; font-size: 12px; margin-top: 2px;">AWB: <strong>${order.shipment.awb}</strong> (${order.shipment.courierName || 'Shiprocket'})</div>` : ''}
      </div>
    </div>

    <!-- Items Table -->
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th style="text-align: left;">Item Description</th>
          <th>HSN</th>
          <th>Qty</th>
          <th style="text-align: right;">Unit Price</th>
          <th style="text-align: right;">Taxable</th>
          <th>GST %</th>
          <th style="text-align: right;">Tax Amount</th>
          <th style="text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>

    <!-- Totals & Tax Summary -->
    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-top: 20px; gap: 24px;">
      <div style="max-width: 460px; font-size: 11px; color: #64748B; line-height: 1.7;">
        <div style="color: #0F172A; font-weight: 700; margin-bottom: 4px;">DECLARATION &amp; TERMS</div>
        <div>1. We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.</div>
        <div>2. Goods sold are 100% genuine and sealed from GymNation authorized nutrition stock.</div>
        <div>3. All disputes are subject to Surat jurisdiction only.</div>
      </div>

      <div style="width: 320px; background: #F8FAFC; padding: 18px; border: 1px solid #CBD5E1; border-radius: 4px;">
        <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #475569;">
          <span>Subtotal:</span>
          <span style="font-weight: 600; color: #0F172A;">₹${subtotal}</span>
        </div>
        ${
          order.discount > 0
            ? `
        <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #15803D;">
          <span>Discount (${order.couponCode || 'Promo'}):</span>
          <span>-₹${discount}</span>
        </div>`
            : ''
        }
        <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #475569;">
          <span>Shipping Fee:</span>
          <span style="font-weight: 600; color: #0F172A;">${order.shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #475569; border-bottom: 1px solid #CBD5E1; padding-bottom: 10px;">
          <span>Total GST Included:</span>
          <span>₹${totalGst}</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding-top: 10px; font-size: 18px; font-weight: 800; color: #0F172A;">
          <span>FINAL AMOUNT:</span>
          <span style="color: #7A1F25;">₹${total}</span>
        </div>
      </div>
    </div>

    <!-- Signatory -->
    <div style="margin-top: 44px; display: flex; justify-content: space-between; align-items: flex-end;">
      <div style="font-size: 11px; color: #64748B;">Thank you for training &amp; shopping with GymNation!</div>
      <div style="width: 220px; border-top: 1px dashed #94A3B8; padding-top: 8px; text-align: center;">
        <div style="font-weight: 700; color: #0F172A;">FOR GYMNATION</div>
        <div style="font-size: 11px; color: #64748B;">Authorized Signatory</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (err) {
    next(err);
  }
};

// ================= SHIPROCKET WEBHOOK =================
export const shiprocketWebhook = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const payload = req.body;
    logger.info({ payload }, 'Received Shiprocket Webhook Event');

    const awb = payload.awb || payload.awb_code;
    const srOrderId = payload.sr_order_id ? String(payload.sr_order_id) : undefined;
    const shipmentId = payload.shipment_id ? String(payload.shipment_id) : undefined;
    const orderNumber = payload.order_id ? String(payload.order_id) : undefined;
    const currentStatus = (payload.current_status || payload.status || '').toUpperCase();

    if (!awb && !srOrderId && !shipmentId && !orderNumber) {
      res.json({ success: true, message: 'No order/tracking identifier found in webhook payload' });
      return;
    }

    const shipment = await prisma.shipment.findFirst({
      where: {
        OR: [
          ...(awb ? [{ awb }] : []),
          ...(shipmentId ? [{ shipmentId }] : []),
          ...(srOrderId ? [{ shiprocketOrderId: srOrderId }] : []),
          ...(orderNumber ? [{ order: { orderNumber } }] : []),
        ],
      },
      include: { order: true },
    });

    if (!shipment) {
      logger.warn({ awb, srOrderId, orderNumber }, 'Shipment not found in database for Shiprocket webhook');
      res.json({ success: true, message: 'Shipment not mapped' });
      return;
    }

    // Map Shiprocket status to GymNation OrderStatus
    const orderStatus = mapShiprocketStatus(currentStatus);

    await prisma.shipment.update({
      where: { id: shipment.id },
      data: {
        status: currentStatus,
        events: payload,
      },
    });

    if (orderStatus && shipment.order.status !== orderStatus) {
      await prisma.order.update({
        where: { id: shipment.orderId },
        data: {
          status: orderStatus,
          notes: shipment.order.notes
            ? `${shipment.order.notes}\n[Webhook]: Status updated to ${orderStatus} via Shiprocket tracking (${currentStatus})`
            : `[Webhook]: Status updated to ${orderStatus} via Shiprocket tracking (${currentStatus})`,
        },
      });
      logger.info(`Order ${shipment.order.orderNumber} updated to ${orderStatus} via Shiprocket webhook`);
    }

    res.json({ success: true, message: 'Webhook processed' });
  } catch (err) {
    next(err);
  }
};
