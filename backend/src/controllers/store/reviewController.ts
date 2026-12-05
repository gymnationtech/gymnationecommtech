import { Response, NextFunction } from 'express';
import { prisma } from '../../config/db.js';
import { sendSuccess, AppError } from '../../utils/response.js';
import { AuthenticatedCustomerRequest } from '../../middlewares/authMiddleware.js';
import { clearApiCache } from '../../middlewares/responseCache.js';

export const getProductReviews = async (
  req: AuthenticatedCustomerRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const slugOrId = req.params.slug as string;

    const product = await prisma.product.findFirst({
      where: {
        deletedAt: null,
        OR: [{ slug: slugOrId }, { id: slugOrId }],
      },
      select: { id: true, name: true, slug: true },
    });

    if (!product) {
      throw new AppError('Product not found', 404);
    }

    const [reviews, agg] = await Promise.all([
      prisma.productReview.findMany({
        where: { productId: product.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.productReview.aggregate({
        where: { productId: product.id },
        _avg: { rating: true },
        _count: { id: true },
      }),
    ]);

    const avgRating = agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : 0;
    const reviewsCount = agg._count.id || 0;

    return sendSuccess(
      res,
      {
        productId: product.id,
        avgRating,
        reviewsCount,
        reviews,
      },
      'Product reviews retrieved'
    );
  } catch (error) {
    next(error);
  }
};

export const createProductReview = async (
  req: AuthenticatedCustomerRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const slugOrId = req.params.slug as string;
    const { reviewerName, rating, title, comment } = req.body || {};

    const parsedRating = Number(rating);
    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      throw new AppError('Rating must be an integer between 1 and 5', 400);
    }

    const cleanComment = String(comment || '').trim();
    if (cleanComment.length < 3 || cleanComment.length > 1000) {
      throw new AppError('Review comment must be between 3 and 1000 characters', 400);
    }

    const cleanName = String(req.customer?.name || reviewerName || '').trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      throw new AppError('Reviewer name is required (min 2 characters)', 400);
    }

    const cleanTitle = title ? String(title).trim().slice(0, 120) : null;

    const product = await prisma.product.findFirst({
      where: {
        deletedAt: null,
        OR: [{ slug: slugOrId }, { id: slugOrId }],
      },
      select: { id: true },
    });

    if (!product) {
      throw new AppError('Product not found', 404);
    }

    // Mark as verified purchase if logged-in customer bought this product
    let isVerified = false;
    if (req.customer?.id) {
      const purchased = await prisma.orderItem.findFirst({
        where: {
          variant: { productId: product.id },
          order: {
            customerId: req.customer.id,
            status: { not: 'CANCELLED' },
          },
        },
        select: { id: true },
      });
      isVerified = Boolean(purchased);
    }

    const review = await prisma.productReview.create({
      data: {
        productId: product.id,
        customerId: req.customer?.id || null,
        reviewerName: cleanName,
        rating: parsedRating,
        title: cleanTitle,
        comment: cleanComment,
        isVerified,
      },
    });

    clearApiCache();

    const agg = await prisma.productReview.aggregate({
      where: { productId: product.id },
      _avg: { rating: true },
      _count: { id: true },
    });

    return sendSuccess(
      res,
      {
        review,
        avgRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : parsedRating,
        reviewsCount: agg._count.id || 1,
      },
      'Review submitted successfully',
      undefined,
      201
    );
  } catch (error) {
    next(error);
  }
};
