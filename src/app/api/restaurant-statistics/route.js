import dbConnect from '../../../../lib/mongoose';
import FinalCompletedOrder from '../../../../models/FinalCompletedOrder';
import RestuarentUser from '../../../../models/RestuarentUser';
import User from '../../../../models/User';
import mongoose from 'mongoose';
import { NextResponse } from 'next/server';

function normalizePhone(phone) {
    if (!phone) return '';
    const digits = String(phone).replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
}

function normalizeEmail(email) {
    if (!email) return '';
    return String(email).trim().toLowerCase();
}

function getOrderAmount(order) {
    return (
        Number(order.grandTotal) ||
        Number(order.finalAmount) ||
        Number(order.totalPrice) ||
        Number(order.totalAmount) ||
        Number(order.total) ||
        0
    );
}

export async function GET(request) {
    try {
        await dbConnect();
        const { searchParams } = new URL(request.url);
        const restaurantId = searchParams.get('restaurantId');

        if (!restaurantId) {
            return NextResponse.json(
                { success: false, error: 'Restaurant ID is required' },
                { status: 400 }
            );
        }

        const numericRestId = !isNaN(Number(restaurantId)) ? Number(restaurantId) : null;
        const isObjId =
            mongoose.Types.ObjectId.isValid(restaurantId) &&
            String(new mongoose.Types.ObjectId(restaurantId)) === String(restaurantId);

        const restaurant = await RestuarentUser.findOne({
            $or: [
                { restId: String(restaurantId) },
                ...(numericRestId !== null ? [{ restId: numericRestId }] : []),
                { name: String(restaurantId) },
                { phone: String(restaurantId) },
                ...(isObjId ? [{ _id: restaurantId }] : []),
            ],
        }).lean();

        const possibleIds = Array.from(
            new Set(
                [
                    String(restaurantId),
                    ...(numericRestId !== null ? [numericRestId, String(numericRestId)] : []),
                    ...(restaurant?.restId ? [String(restaurant.restId), Number(restaurant.restId)] : []),
                    ...(restaurant?.name ? [String(restaurant.name)] : []),
                    ...(restaurant?.phone ? [String(restaurant.phone)] : []),
                ].filter((v) => v !== null && v !== undefined && v !== '' && !Number.isNaN(v))
            )
        );

        const orders = await FinalCompletedOrder.find({
            $or: [
                { restaurantId: { $in: possibleIds } },
                { restId: { $in: possibleIds } },
                { restaurantName: { $in: possibleIds } },
                { rest: { $in: possibleIds } },
            ],
        }).lean();

        // Load users for customer name/phone/email enrichment
        const users = await User.find({}, { name: 1, email: 1, phone: 1 }).lean();
        const userById = new Map();
        const userByPhone = new Map();
        const userByEmail = new Map();

        for (const u of users) {
            userById.set(String(u._id), u);
            const np = normalizePhone(u.phone);
            if (np && !userByPhone.has(np)) userByPhone.set(np, u);
            const ne = normalizeEmail(u.email);
            if (ne && !userByEmail.has(ne)) userByEmail.set(ne, u);
        }

        const itemMap = new Map();
        const customerMap = new Map();
        let highestOrder = null;
        let highestItem = null;
        const pricedOrders = [];
        let totalRevenue = 0;

        for (const order of orders) {
            const amount = getOrderAmount(order);
            totalRevenue += amount;

            const orderDate = order.completedAt || order.createdAt || order.orderDate || order.date || null;

            // Track highest priced order
            const orderInfo = {
                orderId: order.orderId || String(order._id),
                amount,
                customerName: order.userName || order.name || order.customerName || 'Customer',
                date: orderDate,
            };
            pricedOrders.push(orderInfo);

            if (!highestOrder || amount > highestOrder.amount) {
                highestOrder = orderInfo;
            }

            // Aggregate items
            if (Array.isArray(order.items)) {
                const seenInOrder = new Set();
                for (const item of order.items) {
                    const rawName =
                        typeof item === 'object'
                            ? item.name || item.itemName || 'Unknown Item'
                            : String(item);
                    const name = String(rawName).trim() || 'Unknown Item';
                    const key = name.toLowerCase();
                    const qty =
                        typeof item === 'object' ? Number(item.quantity || item.qty || 1) || 1 : 1;
                    const price =
                        typeof item === 'object' ? Number(item.price || item.itemPrice || 0) || 0 : 0;

                    if (!highestItem || price > highestItem.price) {
                        highestItem = { name, price };
                    }

                    if (!itemMap.has(key)) {
                        itemMap.set(key, {
                            name,
                            totalQuantity: 0,
                            orderCount: 0,
                            maxPrice: price,
                            totalRevenue: 0,
                        });
                    }
                    const entry = itemMap.get(key);
                    entry.totalQuantity += qty;
                    if (!seenInOrder.has(key)) {
                        entry.orderCount += 1;
                        seenInOrder.add(key);
                    }
                    if (price > entry.maxPrice) {
                        entry.maxPrice = price;
                    }
                    entry.totalRevenue += price * qty;
                }
            }

            // Identify customer
            const rawUserId = order.userId || order.user_id || order.customerId;
            const rawPhone = order.userPhone || order.phone || '';
            const rawEmail = order.userEmail || order.email || '';
            const normPhone = normalizePhone(rawPhone);
            const normEmail = normalizeEmail(rawEmail);

            const matchedUser =
                (rawUserId && userById.get(String(rawUserId))) ||
                (normPhone && userByPhone.get(normPhone)) ||
                (normEmail && userByEmail.get(normEmail)) ||
                null;

            const customerKey = matchedUser
                ? `u:${String(matchedUser._id)}`
                : rawUserId
                    ? `id:${String(rawUserId)}`
                    : normPhone
                        ? `p:${normPhone}`
                        : normEmail
                            ? `e:${normEmail}`
                            : null;

            if (customerKey) {
                if (!customerMap.has(customerKey)) {
                    customerMap.set(customerKey, {
                        name:
                            matchedUser?.name ||
                            order.userName ||
                            order.name ||
                            order.customerName ||
                            'N/A',
                        phone: matchedUser?.phone || rawPhone || 'N/A',
                        email: matchedUser?.email || rawEmail || 'N/A',
                        orderCount: 0,
                        totalSpent: 0,
                        lastOrderAt: null,
                    });
                }
                const cust = customerMap.get(customerKey);
                cust.orderCount += 1;
                cust.totalSpent = Number((cust.totalSpent + amount).toFixed(2));
                if (orderDate) {
                    const d = new Date(orderDate);
                    if (!isNaN(d.getTime())) {
                        if (!cust.lastOrderAt || d > new Date(cust.lastOrderAt)) {
                            cust.lastOrderAt = d.toISOString();
                        }
                    }
                }
            }
        }

        const mostOrderedItems = Array.from(itemMap.values()).sort(
            (a, b) => b.totalQuantity - a.totalQuantity || b.orderCount - a.orderCount
        );

        const highestPriceOrders = pricedOrders
            .sort((a, b) => b.amount - a.amount);

        const repeatedCustomers = Array.from(customerMap.values())
            .filter((c) => c.orderCount >= 2)
            .sort((a, b) => b.orderCount - a.orderCount || b.totalSpent - a.totalSpent);

        return NextResponse.json({
            success: true,
            restaurantName: restaurant?.name || restaurant?.phone || `Restaurant ${restaurantId}`,
            summary: {
                totalOrders: orders.length,
                totalRevenue: Number(totalRevenue.toFixed(2)),
                highestOrder,
                highestItem,
                uniqueCustomers: customerMap.size,
                repeatedCustomersCount: repeatedCustomers.length,
            },
            mostOrderedItems,
            highestPriceOrders,
            repeatedCustomers,
        });
    } catch (error) {
        console.error('Error fetching restaurant statistics:', error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}
