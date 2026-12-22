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

export async function GET(request) {
    try {
        await dbConnect();
        const { searchParams } = new URL(request.url);
        const dateParam = searchParams.get('date'); // YYYY-MM-DD or 'all'

        const todayKey = getLocalDateKey(new Date());
        const targetDate = dateParam === 'all' ? 'all' : (dateParam || todayKey);

        let query = {};
        if (targetDate !== 'all') {
            const [y, m, d] = targetDate.split('-').map(Number);
            if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
                const startOfDay = new Date(y, m - 1, d, 0, 0, 0, 0);
                const endOfDay = new Date(y, m - 1, d, 23, 59, 59, 999);
                const queryStart = new Date(startOfDay.getTime() - 24 * 60 * 60 * 1000);
                const queryEnd = new Date(endOfDay.getTime() + 24 * 60 * 60 * 1000);

                query = {
                    $or: [
                        { completedAt: { $gte: queryStart, $lte: queryEnd } },
                        { createdAt: { $gte: queryStart, $lte: queryEnd } },
                        { orderDate: { $gte: queryStart, $lte: queryEnd } },
                        { date: { $gte: queryStart, $lte: queryEnd } },
                    ],
                };
            }
        }

        const orders = await FinalCompletedOrder.find(query)
            .sort({ completedAt: -1, createdAt: -1, orderDate: -1, _id: -1 })
            .lean();

        const filteredOrders = [];
        const deliveryBoyMap = new Map();
        let totalDeliveryFee = 0;

        for (const order of orders) {
            const orderDateRaw =
                order.completedAt || order.orderDate || order.createdAt || order.date || null;
            const orderDateKey = getLocalDateKey(orderDateRaw);

            if (targetDate !== 'all' && orderDateKey !== targetDate) {
                continue;
            }

            const deliveryFee =
                Number(order.deliveryCharge ?? order.deliveryFee ?? 0) || 0;

            const deliveryBoyName =
                order.deliveryBoyName ||
                order.deliveryboyName ||
                order.driverName ||
                'Not Assigned';
            const deliveryBoyPhone =
                order.deliveryBoyPhone || order.deliveryboyPhone || 'N/A';
            const deliveryBoyId = order.deliveryBoyId ? String(order.deliveryBoyId) : '';

            totalDeliveryFee += deliveryFee;

            filteredOrders.push({
                _id: String(order._id),
                orderId: order.orderId || String(order._id),
                restaurantName: order.restaurantName || order.rest || 'N/A',
                deliveryBoyId: deliveryBoyId || 'N/A',
                deliveryBoyName,
                deliveryBoyPhone,
                deliveryFee: Number(deliveryFee.toFixed(2)),
                orderDate: orderDateRaw ? new Date(orderDateRaw).toISOString() : null,
            });

            const boyKey = deliveryBoyId || `${deliveryBoyName}__${deliveryBoyPhone}`;
            if (!deliveryBoyMap.has(boyKey)) {
                deliveryBoyMap.set(boyKey, {
                    deliveryBoyId: deliveryBoyId || 'N/A',
                    deliveryBoyName,
                    deliveryBoyPhone,
                    ordersCount: 0,
                    totalDeliveryFee: 0,
                });
            }
            const boyEntry = deliveryBoyMap.get(boyKey);
            boyEntry.ordersCount += 1;
            boyEntry.totalDeliveryFee = Number(
                (boyEntry.totalDeliveryFee + deliveryFee).toFixed(2)
            );
        }

        const byDeliveryBoy = Array.from(deliveryBoyMap.values()).sort(
            (a, b) => b.totalDeliveryFee - a.totalDeliveryFee
        );

        return NextResponse.json({
            success: true,
            date: targetDate,
            totalOrders: filteredOrders.length,
            totalDeliveryFee: Number(totalDeliveryFee.toFixed(2)),
            byDeliveryBoy,
            orders: filteredOrders,
        });
    } catch (error) {
        console.error('Error fetching delivery fees:', error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}
