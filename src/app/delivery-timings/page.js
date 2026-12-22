'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

function formatTime(val) {
    if (!val) return 'N/A';
    const d = new Date(val);
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
    });
}

function formatDuration(ms) {
    if (ms === null || ms === undefined || isNaN(ms)) return 'N/A';
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
        return `${hours}h ${minutes}m ${seconds}s`;
    }
    return `${minutes}m ${seconds}s`;
}

export default function DeliveryTimingsPage() {
    const router = useRouter();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchTimings = async () => {
        try {
            setLoading(true);
            setError(null);
            const res = await fetch('/api/delivery-timings');
            const result = await res.json();
            if (result.success) {
                setData(result);
            } else {
                setError(result.error || 'Failed to load delivery timings');
            }
        } catch (err) {
            console.error('Error fetching delivery timings:', err);
            setError('Failed to load delivery timings');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTimings();
    }, []);

    if (loading) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'sans-serif' }}>
                Loading today&apos;s delivery timings...
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', color: '#b91c1c', fontFamily: 'sans-serif' }}>
                {error}
            </div>
        );
    }

    const { date, summary, orders } = data || { date: '', summary: {}, orders: [] };

    return (
        <div style={{ padding: '32px 20px', backgroundColor: '#f8fafc', minHeight: '100vh', fontFamily: 'sans-serif', color: '#1e293b' }}>
            <div style={{ maxWidth: '1150px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', borderBottom: '2px solid #e2e8f0', paddingBottom: '16px' }}>
                    <button
                        onClick={() => router.back()}
                        style={{
                            background: '#ffffff',
                            border: '1px solid #cbd5e1',
                            padding: '8px 16px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontWeight: '600',
                            color: '#1e293b',
                        }}
                    >
                        ← Back
                    </button>

                    <h1 style={{ margin: 0, fontSize: '1.75rem', color: '#0f766e', textAlign: 'center' }}>
                        ⏱️ Today&apos;s Delivery Timings ({date})
                    </h1>

                    <button
                        onClick={fetchTimings}
                        style={{
                            backgroundColor: '#0d9488',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontWeight: '600',
                        }}
                    >
                        🔄 Refresh
                    </button>
                </div>

                {/* Summary Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                    <div style={cardStyle}>
                        <div style={cardLabelStyle}>Today&apos;s Orders</div>
                        <div style={{ ...cardValueStyle, color: '#0f172a' }}>{summary.totalOrders || 0}</div>
                    </div>
                    <div style={cardStyle}>
                        <div style={cardLabelStyle}>Average Delivery Time</div>
                        <div style={{ ...cardValueStyle, color: '#2563eb' }}>{formatDuration(summary.averageDurationMs)}</div>
                    </div>
                    <div style={cardStyle}>
                        <div style={cardLabelStyle}>Fastest Delivery</div>
                        <div style={{ ...cardValueStyle, color: '#059669' }}>{formatDuration(summary.fastestMs)}</div>
                    </div>
                    <div style={cardStyle}>
                        <div style={cardLabelStyle}>Slowest Delivery</div>
                        <div style={{ ...cardValueStyle, color: '#be123c' }}>{formatDuration(summary.slowestMs)}</div>
                    </div>
                </div>

                {/* Orders Timing Table */}
                <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', overflowX: 'auto', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr>
                                <th style={thStyle}>#</th>
                                <th style={thStyle}>Order ID</th>
                                <th style={thStyle}>Restaurant</th>
                                <th style={thStyle}>Customer</th>
                                <th style={thStyle}>Address</th>
                                <th style={thStyle}>Delivery Boy</th>
                                <th style={thStyle}>Order Placed</th>
                                <th style={thStyle}>Completed Time</th>
                                <th style={thStyle}>Delivery Timing</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.length === 0 ? (
                                <tr>
                                    <td colSpan={9} style={{ ...tdStyle, textAlign: 'center', color: '#64748b', padding: '24px' }}>
                                        No completed orders found for today ({date}).
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order, idx) => (
                                    <tr key={order._id}>
                                        <td style={tdStyle}>{idx + 1}</td>
                                        <td style={{ ...tdStyle, fontWeight: '600' }}>{order.orderId}</td>
                                        <td style={tdStyle}>{order.restaurantName}</td>
                                        <td style={tdStyle}>{order.customerName}</td>
                                        <td style={tdStyle}>{order.deliveryAddress || 'N/A'}</td>
                                        <td style={tdStyle}>{order.deliveryBoyName}</td>
                                        <td style={tdStyle}>{formatTime(order.placedAt)}</td>
                                        <td style={tdStyle}>{formatTime(order.completedAt)}</td>
                                        <td style={{ ...tdStyle, fontWeight: '700', color: '#0f766e' }}>
                                            {formatDuration(order.durationMs)}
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

const cardStyle = {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
};

const cardLabelStyle = {
    fontSize: '0.82rem',
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
};

const cardValueStyle = {
    fontSize: '1.7rem',
    fontWeight: '700',
    marginTop: '6px',
};

const thStyle = {
    textAlign: 'left',
    padding: '10px 12px',
    borderBottom: '2px solid #e2e8f0',
    fontSize: '0.82rem',
    textTransform: 'uppercase',
    color: '#475569',
    backgroundColor: '#f8fafc',
};

const tdStyle = {
    padding: '10px 12px',
    borderBottom: '1px solid #f1f5f9',
    fontSize: '0.9rem',
    color: '#1e293b',
};
