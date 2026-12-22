import dbConnect from '../../../../lib/mongoose';
import FinalCompletedOrder from '../../../../models/FinalCompletedOrder';
import { NextResponse } from 'next/server';

function getLocalDateKey(dateVal) {
    if (!dateVal) return '';
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '';
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export async function GET() {
    try {
        await dbConnect();

        const now = new Date();
        const todayKey = getLocalDateKey(now);

        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

        // Include a 1-day buffer on query then filter strictly by today's local date key
        const queryStart = new Date(startOfDay.getTime() - 24 * 60 * 60 * 1000);
        const queryEnd = new Date(endOfDay.getTime() + 24 * 60 * 60 * 1000);

        const orders = await FinalCompletedOrder.find({
            $or: [
                { completedAt: { $gte: queryStart, $lte: queryEnd } },
                { createdAt: { $gte: queryStart, $lte: queryEnd } },
                { orderDate: { $gte: queryStart, $lte: queryEnd } },
            ],
        })
            .sort({ completedAt: -1, createdAt: -1, _id: -1 })
            .lean();

        const todaysOrders = [];
        let totalDurationMs = 0;
        let validDurationCount = 0;
        let fastestMs = null;
        let slowestMs = null;

        for (const order of orders) {
            const placedRaw = order.createdAt || order.orderDate || order.placedAt || order.date || null;
            const completedRaw = order.completedAt || order.deliveredAt || order.updatedAt || null;

            const refDateKey = getLocalDateKey(completedRaw || placedRaw);
            if (refDateKey !== todayKey) {
                continue;
            }

            const placedDate = placedRaw ? new Date(placedRaw) : null;
            const completedDate = completedRaw ? new Date(completedRaw) : null;

            let durationMs = null;
            if (
                placedDate &&
                completedDate &&
                !isNaN(placedDate.getTime()) &&
                !isNaN(completedDate.getTime())
            ) {
                const diff = completedDate.getTime() - placedDate.getTime();
                if (diff >= 0) {
                    durationMs = diff;
                    totalDurationMs += diff;
                    validDurationCount += 1;
                    if (fastestMs === null || diff < fastestMs) fastestMs = diff;
                    if (slowestMs === null || diff > slowestMs) slowestMs = diff;
                }
            }

            const deliveryAddress =
                [order.flatNo, order.flat, order.street, order.landmark, order.deliveryAddress]
                    .filter(Boolean)
                    .join(', ') ||
                order.address ||
                'N/A';

            todaysOrders.push({
                _id: String(order._id),
                orderId: order.orderId || String(order._id),
                restaurantName: order.restaurantName || order.rest || 'N/A',
                customerName: order.userName || order.name || order.customerName || 'N/A',
                deliveryBoyName: order.deliveryBoyName || order.deliveryboyName || order.driverName || 'N/A',
                deliveryAddress,
                grandTotal: Number(order.grandTotal) || Number(order.totalPrice) || 0,
                placedAt: placedDate && !isNaN(placedDate.getTime()) ? placedDate.toISOString() : null,
                completedAt: completedDate && !isNaN(completedDate.getTime()) ? completedDate.toISOString() : null,
                durationMs,
            });
        }

        const averageDurationMs =
            validDurationCount > 0 ? Math.round(totalDurationMs / validDurationCount) : null;

        return NextResponse.json({
            success: true,
            date: todayKey,
            summary: {
                totalOrders: todaysOrders.length,
                averageDurationMs,
                fastestMs,
                slowestMs,
            },
            orders: todaysOrders,
        });
    } catch (error) {
        console.error('Error fetching delivery timings:', error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}
