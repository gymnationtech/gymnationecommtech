import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../config/db.js';
import { sendSuccess, AppError } from '../../utils/response.js';
import { calculateCartTotals } from '../../services/pricingEngine.js';
import {
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from '../../services/razorpay/razorpayService.js';
import { trackShiprocketAwb, createShiprocketOrderOnly } from '../../services/shipping/shiprocketService.js';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';
import { sendOrderConfirmationEmail } from '../../utils/mailer.js';
import { broadcastNewOrderEvent } from '../../services/realtime/liveEvents.js';
import { AuthenticatedCustomerRequest } from '../../middlewares/authMiddleware.js';
import { OrderStatus, PaymentStatus, PaymentMethod } from '@prisma/client';

const generateOrderNumber = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const prefix = `GN-${year}-`;
  const latestOrder = await prisma.order.findFirst({
    where: { orderNumber: { startsWith: prefix } },
    orderBy: { orderNumber: 'desc' },
    select: { orderNumber: true },
  });

  let nextSeq = 101;
  if (latestOrder?.orderNumber) {
    const tail = Number(latestOrder.orderNumber.slice(prefix.length));
    if (Number.isFinite(tail) && tail >= 1) {
      nextSeq = Math.max(101, tail + 1);
    }
  }

  return `${prefix}${nextSeq.toString().padStart(6, '0')}`;
};

const syncConfirmedOrderToShiprocket = async (orderId: string): Promise<void> => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      customer: true,
      items: { include: { variant: { select: { weightGrams: true } } } },
      shipment: true,
    },
  });

  if (!order || order.paymentMethod === PaymentMethod.STORE_PICKUP || order.shipment?.shiprocketOrderId) {
    return;
  }

  const shippingAddr: any = order.shippingAddress || {};
  const result = await createShiprocketOrderOnly({
    orderNumber: order.orderNumber,
    orderDate: order.createdAt,
    customerName: shippingAddr.name || order.customer?.name || 'Customer',
    email: order.guestEmail || order.customer?.email || shippingAddr.email || 'customer@gymnation.in',
    phone: shippingAddr.phone || order.guestPhone || order.customer?.phone || '9876543210',
    shippingAddress: {
      line1: shippingAddr.line1 || 'Floor 2, Fitness Boulevard',
      line2: shippingAddr.line2,
      city: shippingAddr.city || 'Surat',
      state: shippingAddr.state || 'Gujarat',
      pincode: shippingAddr.pincode || '395009',
      country: shippingAddr.country || 'India',
    },
    items: order.items.map((it) => ({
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
    weightKg: Math.max(
      0.5,
      Number(
        (
          order.items.reduce(
            (sum, it) => sum + (it.variant?.weightGrams || 500) * (it.qty || 1),
            0
          ) / 1000
        ).toFixed(2)
      )
    ),
  });

  if (!result) return;

  await prisma.shipment.upsert({
    where: { orderId: order.id },
    create: {
      orderId: order.id,
      shiprocketOrderId: result.shiprocketOrderId,
      shipmentId: result.shipmentId,
      status: 'NEW',
    },
    update: {
      shiprocketOrderId: result.shiprocketOrderId,
      shipmentId: result.shipmentId,
      status: 'NEW',
    },
  });

  logger.info(
    { orderNumber: order.orderNumber, shiprocketOrderId: result.shiprocketOrderId },
    'Order synced to Shiprocket at checkout'
  );
};

export const createOrderEndpoint = async (req: AuthenticatedCustomerRequest, res: Response, next: NextFunction) => {
  try {
    const {
      items,
      shippingAddress,
      billingAddress,
      couponCode,
      courierId,
      paymentMethod,
      guestEmail,
      guestPhone,
      notes,
    } = req.body;

    const customerId = req.customer?.id || null;
    const finalBillingAddress = billingAddress || shippingAddress;

    // 1. Re-price all items directly from database & generate order number in parallel
    const [calculation, orderNumber] = await Promise.all([
      calculateCartTotals({
        items,
        couponCode,
        state: shippingAddress.state,
        pincode: shippingAddress.pincode,
        courierId,
        paymentMethod,
      }),
      generateOrderNumber(),
    ]);
    const stockReservedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 mins lock

    // 2. Execute atomic order creation transaction
    const createdOrder = await prisma.$transaction(async (tx) => {
      // Re-verify stock inside transaction in a single query
      const variantIds = calculation.items.map((i) => i.variantId);
      const dbVars = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        select: { id: true, stock: true },
      });
      const stockMap = new Map(dbVars.map((v) => [v.id, v.stock]));
      for (const item of calculation.items) {
        const avail = stockMap.get(item.variantId);
        if (avail === undefined || avail < item.qty) {
          throw new AppError(`Stock for "${item.productName} - ${item.variantLabel}" is no longer available`, 400);
        }
      }

      const initialStatus: OrderStatus =
        paymentMethod === PaymentMethod.COD ? OrderStatus.PROCESSING : OrderStatus.PENDING_PAYMENT;

      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId,
          guestEmail: guestEmail || (customerId ? null : shippingAddress.email),
          guestPhone: guestPhone || shippingAddress.phone,
          shippingAddress,
          billingAddress: finalBillingAddress,
          subtotal: calculation.subtotal,
          discount: calculation.discount,
          shippingFee: calculation.shippingFee,
          taxAmount: calculation.taxAmount,
          total: calculation.total,
          couponCode: calculation.appliedCoupon?.code || null,
          status: initialStatus,
          paymentStatus: PaymentStatus.PENDING,
          paymentMethod,
          notes,
          stockReservedUntil: paymentMethod === PaymentMethod.ONLINE ? stockReservedUntil : null,
          items: {
            create: calculation.items.map((i) => ({
              variantId: i.variantId,
              nameSnapshot: `${i.productName} - ${i.variantLabel}`,
              skuSnapshot: i.sku,
              priceSnapshot: i.unitPrice,
              qty: i.qty,
              gstRate: i.gstRate,
              cgstAmount: i.cgstAmount,
              sgstAmount: i.sgstAmount,
              igstAmount: i.igstAmount,
            })),
          },
        },
      });

      // If COD, decrement stock atomically (prevents negative-stock race condition)
      if (paymentMethod === PaymentMethod.COD) {
        for (const i of calculation.items) {
          const updatedStock = await tx.productVariant.updateMany({
            where: { id: i.variantId, stock: { gte: i.qty } },
            data: { stock: { decrement: i.qty } },
          });
          if (updatedStock.count === 0) {
            throw new AppError(`Stock for "${i.productName} - ${i.variantLabel}" is no longer available`, 400);
          }
        }
      }

      return order;
    });

    // 3. If Online Payment, generate Razorpay Order
    let razorpayData = null;
    if (paymentMethod === PaymentMethod.ONLINE) {
      const rzpOrder = await createRazorpayOrder({
        amountPaise: createdOrder.total,
        orderNumber: createdOrder.orderNumber,
        notes: {
          orderId: createdOrder.id,
          phone: shippingAddress.phone,
        },
      });

      const paymentCreatePromise = prisma.payment.create({
        data: {
          orderId: createdOrder.id,
          provider: 'RAZORPAY',
          razorpayOrderId: rzpOrder.id,
          amount: createdOrder.total,
          currency: 'INR',
          status: 'PENDING',
        },
      });

      const cartClearPromise = customerId
        ? prisma.cartItem.deleteMany({ where: { cart: { customerId } } }).catch(() => {})
        : Promise.resolve();

      await Promise.all([paymentCreatePromise, cartClearPromise]);

      razorpayData = {
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        key: env.RAZORPAY_KEY_ID,
      };
    } else if (customerId) {
      await prisma.cartItem.deleteMany({
        where: { cart: { customerId } },
      }).catch(() => {});
    }

    // Send Order Confirmation email immediately for non-online (COD / Store Pickup) orders
    if (paymentMethod !== PaymentMethod.ONLINE) {
      const recipientEmail = guestEmail || req.customer?.email || shippingAddress.email;
      if (recipientEmail) {
        void sendOrderConfirmationEmail({
          toEmail: recipientEmail,
          customerName: shippingAddress.name || req.customer?.name || 'Athlete',
          orderNumber: createdOrder.orderNumber,
          paymentMethod: String(paymentMethod),
          subtotalPaise: createdOrder.subtotal,
          discountPaise: createdOrder.discount,
          shippingFeePaise: createdOrder.shippingFee,
          totalPaise: createdOrder.total,
          items: calculation.items.map((i) => ({
            name: `${i.productName} - ${i.variantLabel}`,
            qty: i.qty,
            pricePaise: i.unitPrice,
          })),
        }).catch((mailErr: any) =>
          logger.warn({ error: mailErr?.message, orderNumber: createdOrder.orderNumber }, 'Order confirmation email failed')
        );
      }
    }

    if (paymentMethod === PaymentMethod.COD) {
      void syncConfirmedOrderToShiprocket(createdOrder.id).catch((err: any) =>
        logger.warn({ error: err?.message, orderNumber: createdOrder.orderNumber }, 'Checkout Shiprocket sync failed')
      );
    }

    if (paymentMethod !== PaymentMethod.ONLINE) {
      broadcastNewOrderEvent({
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        customerName: shippingAddress.name || req.customer?.name || 'Customer',
        totalPaise: createdOrder.total,
        paymentMethod: String(paymentMethod),
        ts: Date.now(),
      });
    }

    return sendSuccess(
      res,
      {
        order: createdOrder,
        razorpay: razorpayData,
      },
      'Order created successfully',
      undefined,
      201
    );
  } catch (error) {
    next(error);
  }
};

export const verifyPaymentEndpoint = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payments: true, customer: { select: { name: true, email: true } } },
    });

    if (!order) throw new AppError('Order not found', 404);

    // Idempotency: if already paid, return success immediately
    if (order.status === OrderStatus.PAID || order.paymentStatus === PaymentStatus.PAID) {
      return sendSuccess(res, { orderNumber: order.orderNumber, status: 'PAID' }, 'Payment already verified');
    }

    // Bind verification to the exact Razorpay Order ID & amount created by our server
    const matchingPayment = order.payments.find(
      (p) => p.razorpayOrderId === razorpayOrderId && p.amount === order.total
    );
    if (!matchingPayment) {
      throw new AppError('Razorpay order mismatch. Possible tampering attempt.', 400);
    }

    // Verify HMAC SHA256 signature
    const isValid = verifyRazorpaySignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isValid) {
      throw new AppError('Payment signature verification failed. Possible fraud attempt.', 400);
    }

    // Atomic claim + stock decrement (prevents concurrent double-verify race condition)
    const txResult = await prisma.$transaction(async (tx) => {
      // 1. Atomically claim order as PAID only if not already PAID
      const claimed = await tx.order.updateMany({
        where: { id: order.id, paymentStatus: { not: PaymentStatus.PAID } },
        data: {
          status: OrderStatus.PAID,
          paymentStatus: PaymentStatus.PAID,
          stockReservedUntil: null,
        },
      });

      if (claimed.count === 0) {
        return { alreadyProcessed: true as const, ord: order };
      }

      // 2. Decrement stock atomically for each item
      for (const item of order.items) {
        if (item.variantId) {
          await tx.productVariant.updateMany({
            where: { id: item.variantId, stock: { gte: item.qty } },
            data: { stock: { decrement: item.qty } },
          });
        }
      }

      // 3. Update payment record
      await tx.payment.updateMany({
        where: { orderId: order.id, razorpayOrderId },
        data: {
          status: 'CAPTURED',
          razorpayPaymentId,
          signature: razorpaySignature,
          rawPayload: { razorpayOrderId, razorpayPaymentId },
        },
      });

      // 4. Increment coupon usage
      if (order.couponCode) {
        await tx.coupon.updateMany({
          where: { code: order.couponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      const ord = await tx.order.findUniqueOrThrow({ where: { id: order.id } });
      return { alreadyProcessed: false as const, ord };
    });

    if (txResult.alreadyProcessed) {
      return sendSuccess(res, { orderNumber: order.orderNumber, status: 'PAID' }, 'Payment already verified');
    }
    const updatedOrder = txResult.ord;

    logger.info(`Order ${order.orderNumber} successfully marked PAID with payment ID ${razorpayPaymentId}`);

    void syncConfirmedOrderToShiprocket(updatedOrder.id).catch((err: any) =>
      logger.warn({ error: err?.message, orderNumber: updatedOrder.orderNumber }, 'Verify Shiprocket sync failed')
    );

    broadcastNewOrderEvent({
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      customerName: (order.shippingAddress as any)?.name || order.customer?.name || 'Customer',
      totalPaise: updatedOrder.total,
      paymentMethod: String(updatedOrder.paymentMethod),
      ts: Date.now(),
    });

    const verifyRecipientEmail = order.guestEmail || order.customer?.email || (order.shippingAddress as any)?.email;
    if (verifyRecipientEmail) {
      void sendOrderConfirmationEmail({
        toEmail: verifyRecipientEmail,
        customerName: (order.shippingAddress as any)?.name || order.customer?.name || 'Athlete',
        orderNumber: updatedOrder.orderNumber,
        paymentMethod: String(updatedOrder.paymentMethod),
        subtotalPaise: updatedOrder.subtotal,
        discountPaise: updatedOrder.discount,
        shippingFeePaise: updatedOrder.shippingFee,
        totalPaise: updatedOrder.total,
        items: order.items.map((it) => ({
          name: it.nameSnapshot,
          qty: it.qty,
          pricePaise: it.priceSnapshot,
        })),
      }).catch((mailErr: any) =>
        logger.warn({ error: mailErr?.message, orderNumber: updatedOrder.orderNumber }, 'Order confirmation email failed')
      );
    }

    return sendSuccess(
      res,
      {
        order: updatedOrder,
        orderNumber: updatedOrder.orderNumber,
        status: OrderStatus.PAID,
      },
      'Payment verified successfully'
    );
  } catch (error) {
    next(error);
  }
};

export const razorpayWebhookEndpoint = async (req: Request, res: Response) => {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    const rawBody = (req as any).rawBody || JSON.stringify(req.body);

    const isValid = verifyRazorpayWebhookSignature(rawBody, signature);
    if (!isValid) {
      logger.warn('Invalid Razorpay webhook signature received');
      return res.status(400).json({ status: 'invalid_signature' });
    }

    const event = req.body.event;
    const payload = req.body.payload;

    logger.info(`Received Razorpay Webhook Event: ${event}`);

    if (event === 'payment.captured') {
      const paymentObj = payload.payment.entity;
      const rzpOrderId = paymentObj.order_id;
      const rzpPaymentId = paymentObj.id;

      const payment = await prisma.payment.findFirst({
        where: { razorpayOrderId: rzpOrderId },
        include: {
          order: {
            include: {
              items: true,
              customer: { select: { name: true, email: true } },
            },
          },
        },
      });

      if (payment && payment.order && payment.order.status !== OrderStatus.PAID) {
        await prisma.$transaction(async (tx) => {
          for (const item of payment.order.items) {
            if (item.variantId) {
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { stock: { decrement: item.qty } },
              });
            }
          }

          await tx.order.update({
            where: { id: payment.order.id },
            data: {
              status: OrderStatus.PAID,
              paymentStatus: PaymentStatus.PAID,
              stockReservedUntil: null,
            },
          });

          await tx.payment.update({
            where: { id: payment.id },
            data: {
              status: 'CAPTURED',
              razorpayPaymentId: rzpPaymentId,
              rawPayload: paymentObj,
            },
          });
        });
        logger.info(`Webhook successfully processed payment.captured for order ${payment.order.orderNumber}`);

        void syncConfirmedOrderToShiprocket(payment.order.id).catch((err: any) =>
          logger.warn({ error: err?.message, orderNumber: payment.order.orderNumber }, 'Webhook Shiprocket sync failed')
        );

        broadcastNewOrderEvent({
          orderId: payment.order.id,
          orderNumber: payment.order.orderNumber,
          customerName: (payment.order.shippingAddress as any)?.name || payment.order.customer?.name || 'Customer',
          totalPaise: payment.order.total,
          paymentMethod: String(payment.order.paymentMethod),
          ts: Date.now(),
        });

        const webhookRecipientEmail =
          payment.order.guestEmail ||
          payment.order.customer?.email ||
          (payment.order.shippingAddress as any)?.email;
        if (webhookRecipientEmail) {
          void sendOrderConfirmationEmail({
            toEmail: webhookRecipientEmail,
            customerName:
              (payment.order.shippingAddress as any)?.name || payment.order.customer?.name || 'Athlete',
            orderNumber: payment.order.orderNumber,
            paymentMethod: String(payment.order.paymentMethod),
            subtotalPaise: payment.order.subtotal,
            discountPaise: payment.order.discount,
            shippingFeePaise: payment.order.shippingFee,
            totalPaise: payment.order.total,
            items: payment.order.items.map((it) => ({
              name: it.nameSnapshot,
              qty: it.qty,
              pricePaise: it.priceSnapshot,
            })),
          }).catch((mailErr: any) =>
            logger.warn(
              { error: mailErr?.message, orderNumber: payment.order.orderNumber },
              'Webhook order confirmation email failed'
            )
          );
        }
      }
    } else if (event === 'payment.failed') {
      const paymentObj = payload.payment.entity;
      const rzpOrderId = paymentObj.order_id;

      await prisma.payment.updateMany({
        where: { razorpayOrderId: rzpOrderId },
        data: {
          status: 'FAILED',
          rawPayload: paymentObj,
        },
      });
    }

    return res.status(200).json({ status: 'ok' });
  } catch (error) {
    logger.error(error, 'Error processing Razorpay webhook');
    return res.status(500).json({ status: 'error' });
  }
};

const normalizePhone10 = (val?: string | null): string => {
  if (!val) return '';
  const digits = String(val).replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

export const trackOrderEndpoint = async (req: AuthenticatedCustomerRequest, res: Response, next: NextFunction) => {
  try {
    const orderNumber = req.query.orderNumber as string;
    const phone = req.query.phone as string;

    if (!orderNumber) {
      throw new AppError('Order number is required', 400);
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber: orderNumber.trim().toUpperCase() },
      include: {
        items: true,
        shipment: true,
        customer: { select: { phone: true } },
      },
    });

    if (!order) {
      throw new AppError('No order found with this order number', 404);
    }

    const isOwner = Boolean(req.customer?.id && order.customerId && order.customerId === req.customer.id);

    if (!isOwner) {
      const providedPhone = normalizePhone10(phone);
      const orderPhones = [
        normalizePhone10(order.guestPhone),
        normalizePhone10((order.shippingAddress as any)?.phone),
        normalizePhone10(order.customer?.phone),
      ].filter((p) => p.length === 10);

      if (providedPhone.length !== 10 || !orderPhones.includes(providedPhone)) {
        if (req.customer?.id && !phone) {
          throw new AppError('This order does not belong to your account', 403);
        }
        throw new AppError('Please enter the exact 10-digit registered phone number for this order', 403);
      }
    }

    // Build timeline stages
    const stages = [
      { key: 'ORDER_PLACED', label: 'Order Placed', completed: true, date: order.createdAt },
      {
        key: 'PAID',
        label: 'Payment Verified',
        completed: order.status !== OrderStatus.PENDING_PAYMENT,
      },
      {
        key: 'PROCESSING',
        label: 'Packed & Ready',
        completed: ['PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.status),
      },
      {
        key: 'SHIPPED',
        label: 'Handed to Courier',
        completed: ['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.status),
      },
      {
        key: 'DELIVERED',
        label: 'Delivered',
        completed: order.status === OrderStatus.DELIVERED,
      },
    ];

    // Fetch live Shiprocket ETD & scan activities if real AWB exists
    let liveTracking: {
      etd: string | null;
      currentStatus: string | null;
      activities: Array<{ date?: string; activity?: string; location?: string }>;
    } | null = null;

    if (order.shipment?.awb && !order.shipment.awb.startsWith('AWB')) {
      try {
        const trackingData = await trackShiprocketAwb(order.shipment.awb);
        if (trackingData) {
          const trackList = Array.isArray(trackingData.shipment_track_activities)
            ? trackingData.shipment_track_activities
            : Array.isArray(trackingData.shipment_track)
              ? trackingData.shipment_track
              : [];
          const etdRaw =
            trackingData.etd ||
            trackingData.shipment_track?.[0]?.edd ||
            null;
          liveTracking = {
            etd: etdRaw ? String(etdRaw) : null,
            currentStatus:
              trackingData.shipment_track?.[0]?.current_status ||
              order.shipment.status ||
              null,
            activities: trackList.slice(0, 8).map((a: any) => ({
              date: a.date || a['sr-status-label'] || undefined,
              activity: a.activity || a.current_status || '',
              location: a.location || '',
            })),
          };
        }
      } catch {
        // Non-blocking: return order tracking even if Shiprocket live API times out
      }
    }

    return sendSuccess(
      res,
      {
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        subtotal: order.subtotal,
        discount: order.discount,
        shippingFee: order.shippingFee,
        total: order.total,
        items: order.items,
        shippingAddress: order.shippingAddress,
        shipment: order.shipment,
        liveTracking,
        timeline: stages,
      },
      'Order tracking details retrieved'
    );
  } catch (error) {
    next(error);
  }
};

export const getMyOrdersEndpoint = async (
  req: AuthenticatedCustomerRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const customer = req.customer!;
    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { customerId: customer.id },
          {
            AND: [
              { customerId: null },
              { guestEmail: { equals: customer.email, mode: 'insensitive' } },
            ],
          },
        ],
      },
      include: {
        items: true,
        shipment: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = orders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      subtotal: order.subtotal,
      discount: order.discount,
      shippingFee: order.shippingFee,
      total: order.total,
      createdAt: order.createdAt,
      items: order.items,
      shippingAddress: order.shippingAddress,
      shipment: order.shipment,
      timeline: [
        { key: 'ORDER_PLACED', label: 'Order Placed', completed: true, date: order.createdAt },
        {
          key: 'PAID',
          label: 'Payment Verified',
          completed: order.status !== OrderStatus.PENDING_PAYMENT && order.status !== OrderStatus.CANCELLED,
        },
        {
          key: 'PROCESSING',
          label: 'Packed & Ready',
          completed: ['PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.status),
        },
        {
          key: 'SHIPPED',
          label: 'Handed to Courier',
          completed: ['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.status),
        },
        {
          key: 'DELIVERED',
          label: 'Delivered',
          completed: order.status === OrderStatus.DELIVERED,
        },
      ],
    }));

    return sendSuccess(res, formatted, 'Customer orders retrieved');
  } catch (error) {
    next(error);
  }
};
