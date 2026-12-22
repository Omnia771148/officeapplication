'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import './dashboard.css';
import { requestForToken, onMessageListener } from '../../../lib/firebase';

const ORDER_BELL_SOUND = '/School%20bell%20sound%20effect%20%23shorts.mp3';

export default function Dashboard() {
    const router = useRouter();
    const [alertedOrders, setAlertedOrders] = useState(new Set());
    const [userInteracted, setUserInteracted] = useState(false);
    const [showMoreOptions, setShowMoreOptions] = useState(false);
    const audioRef = useRef(null);

    const playOrderBell = () => {
        if (typeof window === 'undefined') return;
        try {
            if (!audioRef.current) {
                audioRef.current = new Audio(ORDER_BELL_SOUND);
            }
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => { });
        } catch (err) {
            console.error('Failed to play order bell:', err);
        }
    };

    useEffect(() => {
        // Request Firebase Token for Push Notifications
        requestForToken();

        // Handle foreground notifications
        onMessageListener()
            .then((payload) => {
                playOrderBell();
                if (typeof Notification !== "undefined" && payload?.notification) {
                    new Notification(payload.notification.title || "Notification", {
                        body: payload.notification.body || "",
                        icon: '/next.svg'
                    });
                }
            })
            .catch((err) => console.log('failed: ', err));

        const handleInteraction = () => setUserInteracted(true);
        window.addEventListener('mousedown', handleInteraction);
        window.addEventListener('keydown', handleInteraction);
        return () => {
            window.removeEventListener('mousedown', handleInteraction);
            window.removeEventListener('keydown', handleInteraction);
        };
    }, []);

    // Polling logic for pending orders > 30 seconds
    useEffect(() => {
        const checkPendingOrders = async () => {
            try {
                const res = await fetch('/api/check-pending');
                if (!res.ok) return;
                const data = await res.json();

                if (data.success && data.status === 'ALERT') {
                    const newStaleOrders = (data.orders || []).filter(o => !alertedOrders.has(String(o.id)));

                    if (newStaleOrders.length > 0) {
                        setAlertedOrders(prev => {
                            const next = new Set(prev);
                            newStaleOrders.forEach(o => next.add(String(o.id)));
                            return next;
                        });
                    }
                }
            } catch (err) {
                console.error('Failed to check pending orders:', err);
            }
        };

        const intervalId = setInterval(checkPendingOrders, 20000);
        checkPendingOrders();

        return () => clearInterval(intervalId);
    }, [alertedOrders, userInteracted]);

    return (
        <div className="dashboardContainer">
            <h1 className="dashboardTitle">Management Dashboard</h1>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#E91E63' }}
                    onClick={() => router.push('/live')}
                >
                    🔴 Live Orders
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#4338ca' }}
                    onClick={() => router.push('/total-orders')}
                >
                    📦 Total Orders
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#0d9488' }}
                    onClick={() => router.push('/delivery-timings')}
                >
                    ⏱️ Delivery Timings
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#14b8a6' }}
                    onClick={() => router.push('/delivery-fees')}
                >
                    🚴 Delivery Fees
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#00bcd4' }}
                    onClick={() => router.push('/controls')}
                >
                    🎛️ Controls
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#8e44ad' }}
                    onClick={() => router.push('/viewdeliveryboys')}
                >
                    🚴 New Delivery Boys
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#009688' }}
                    onClick={() => router.push('/restaurants')}
                >
                    🏪 Restaurants
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#9b59b6' }}
                    onClick={() => router.push('/deliveryboy-details')}
                >
                    📋 Delivery Boy Details
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#3F51B5' }}
                    onClick={() => router.push('/restaurant-timings')}
                >
                    ⏰ Manage Restaurant Timings & Status
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#009688' }}
                    onClick={() => router.push('/customers')}
                >
                    👥 Customers and Details
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#0284c7' }}
                    onClick={() => router.push('/customer-order-counts')}
                >
                    📊 Customers &amp; Order Counts
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#10b981' }}
                    onClick={() => router.push('/whitelist')}
                >
                    🛡️ Whitelist Customer Access
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#673AB7' }}
                    onClick={() => router.push('/deliveryboypendingpayments')}
                >
                    💳 Delivery Boy Pending Payments
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#e11d48' }}
                    onClick={() => router.push('/pending-payments')}
                >
                    💰 Pending Payments
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#d35400' }}
                    onClick={() => router.push('/settings-fees')}
                >
                    ⚙️ Delivery & Surge Fee Settings
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#FF9800' }}
                    onClick={() => router.push('/restaurant-register')}
                >
                    ➕ Register New Restaurant
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#e67e22' }}
                    onClick={() => router.push('/catagoryfilterinmainpage')}
                >
                    🏷️ Add Main Page Category Filter
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#E91E63' }}
                    onClick={() => router.push('/restaurant-positions')}
                >
                    🔢 Restaurants Position
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#2196F3' }}
                    onClick={() => router.push('/send-notification')}
                >
                    📢 Send Customer Notification
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#16a085' }}
                    onClick={() => router.push('/income-records')}
                >
                    📊 Total Records of Income
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#0284c7' }}
                    onClick={() => router.push('/restaurant-coupons')}
                >
                    🏷️ Coupon Code for Restaurant
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#0ea5e9' }}
                    onClick={() => router.push('/restaurant-cart-offers')}
                >
                    🎁 Restaurant Item & Delivery Offers
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#059669' }}
                    onClick={() => router.push('/completed-order-coupons')}
                >
                    🎟️ Coupons Used in Completed Orders
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#10b981' }}
                    onClick={() => router.push('/total-income')}
                >
                    💰 Total Income
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#4f46e5' }}
                    onClick={() => router.push('/invoice')}
                >
                    🧾 Invoices
                </button>
            </div>

            <div style={{ width: '90%', maxWidth: '800px', marginBottom: '20px' }}>
                <button
                    className="branchButton"
                    style={{ '--btn-color': '#607D8B' }}
                    onClick={() => setShowMoreOptions(!showMoreOptions)}
                >
                    {showMoreOptions ? 'Hide Options ▲' : 'More Options ▼'}
                </button>
            </div>

            {showMoreOptions && (
                <div style={{ width: '90%', maxWidth: '800px', display: 'flex', flexDirection: 'column', gap: '15px', alignItems: 'center' }}>
                    <button
                        className="branchButton"
                        style={{ '--btn-color': '#9C27B0' }}
                        onClick={() => router.push('/influencer-coupons')}
                    >
                        🎟️ Coupon Codes for Influencers
                    </button>

                    <button
                        className="branchButton"
                        style={{ '--btn-color': '#34495e' }}
                        onClick={() => router.push('/add-carousel')}
                    >
                        🖼️ Add Carousel Slide
                    </button>
                </div>
            )}
        </div>
    );
}
