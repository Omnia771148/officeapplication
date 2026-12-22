'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

function getTodayKey() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function shiftDateKey(dateKey, days) {
    const base = dateKey && dateKey !== 'all' ? dateKey : getTodayKey();
    const [y, m, d] = base.split('-').map(Number);
    const dt = new Date(y, m - 1, d + days);
    const year = dt.getFullYear();
    const month = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatCurrency(val) {
    return `₹${Number(val || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function formatDateTime(val) {
    if (!val) return 'N/A';
    const d = new Date(val);
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    });
}

export default function DeliveryFeesPage() {
    const router = useRouter();
    const [selectedDate, setSelectedDate] = useState(getTodayKey());
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchDeliveryFees = async (dateValue) => {
        try {
            setLoading(true);
            setError(null);
            const res = await fetch(`/api/delivery-fees?date=${encodeURIComponent(dateValue)}`);
            const result = await res.json();
            if (result.success) {
                setData(result);
            } else {
                setError(result.error || 'Failed to load delivery fees');
            }
        } catch (err) {
            console.error('Error fetching delivery fees:', err);
            setError('Failed to load delivery fees');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDeliveryFees(selectedDate);
    }, [selectedDate]);

    const byDeliveryBoy = data?.byDeliveryBoy || [];
    const orders = data?.orders || [];
    const totalOrders = data?.totalOrders || 0;
    const totalDeliveryFee = data?.totalDeliveryFee || 0;

    return (
        <div style={{ padding: '32px 20px', backgroundColor: '#f8fafc', minHeight: '100vh', fontFamily: 'sans-serif', color: '#1e293b' }}>
            <div style={{ maxWidth: '1150px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {/* Header */}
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
                        🚴 Delivery Boy Delivery Fees
                    </h1>

                    <button
                        onClick={() => fetchDeliveryFees(selectedDate)}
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

                {/* Day-to-Day Filter Bar */}
                <div style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '16px 20px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
                }}>
                    <button
                        onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
                        style={filterBtnStyle}
                    >
                        ◀ Prev Day
                    </button>

                    <input
                        type="date"
                        value={selectedDate === 'all' ? '' : selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value || getTodayKey())}
                        style={{
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '0.95rem',
                            fontWeight: '600',
                            color: '#0f172a',
                        }}
                    />

                    <button
                        onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
                        style={filterBtnStyle}
                    >
                        Next Day ▶
                    </button>

                    <button
                        onClick={() => setSelectedDate(getTodayKey())}
                        style={{
                            ...filterBtnStyle,
                            backgroundColor: selectedDate === getTodayKey() ? '#0d9488' : '#f1f5f9',
                            color: selectedDate === getTodayKey() ? '#ffffff' : '#1e293b',
                        }}
                    >
                        Today
                    </button>

                    <button
                        onClick={() => setSelectedDate('all')}
                        style={{
                            ...filterBtnStyle,
                            backgroundColor: selectedDate === 'all' ? '#0d9488' : '#f1f5f9',
                            color: selectedDate === 'all' ? '#ffffff' : '#1e293b',
                        }}
                    >
                        All Days
                    </button>
                </div>

                {loading ? (
                    <div style={{ padding: '40px', textAlign: 'center' }}>Loading delivery fees...</div>
                ) : error ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: '#b91c1c' }}>{error}</div>
                ) : (
                    <>
                        {/* Summary Cards */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                            <div style={cardStyle}>
                                <div style={cardLabelStyle}>Filter Date</div>
                                <div style={{ ...cardValueStyle, color: '#0f172a', fontSize: '1.4rem' }}>
                                    {selectedDate === 'all' ? 'All Days' : selectedDate}
                                </div>
                            </div>
                            <div style={cardStyle}>
                                <div style={cardLabelStyle}>Completed Orders</div>
                                <div style={{ ...cardValueStyle, color: '#2563eb' }}>{totalOrders}</div>
                            </div>
                            <div style={cardStyle}>
                                <div style={cardLabelStyle}>Total Delivery Fee</div>
                                <div style={{ ...cardValueStyle, color: '#059669' }}>{formatCurrency(totalDeliveryFee)}</div>
                            </div>
                        </div>

                        {/* By Delivery Boy Summary Table */}
                        <div style={tableWrapperStyle}>
                            <h3 style={{ margin: '0 0 14px 0', fontSize: '1.1rem', color: '#0f172a' }}>
                                Delivery Boy Wise Delivery Fees ({byDeliveryBoy.length})
                            </h3>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr>
                                        <th style={thStyle}>#</th>
                                        <th style={thStyle}>Delivery Boy</th>
                                        <th style={thStyle}>Phone</th>
                                        <th style={thStyle}>Orders</th>
                                        <th style={thStyle}>Total Delivery Fee</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {byDeliveryBoy.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }}>
                                                No completed orders found for {selectedDate === 'all' ? 'all days' : selectedDate}.
                                            </td>
                                        </tr>
                                    ) : (
                                        byDeliveryBoy.map((boy, idx) => (
                                            <tr key={idx}>
                                                <td style={tdStyle}>{idx + 1}</td>
                                                <td style={{ ...tdStyle, fontWeight: '600' }}>{boy.deliveryBoyName}</td>
                                                <td style={tdStyle}>{boy.deliveryBoyPhone}</td>
                                                <td style={tdStyle}>{boy.ordersCount}</td>
                                                <td style={{ ...tdStyle, fontWeight: '700', color: '#059669' }}>
                                                    {formatCurrency(boy.totalDeliveryFee)}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Order-wise Table */}
                        <div style={tableWrapperStyle}>
                            <h3 style={{ margin: '0 0 14px 0', fontSize: '1.1rem', color: '#0f172a' }}>
                                Order Wise Delivery Fees ({orders.length})
                            </h3>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr>
                                        <th style={thStyle}>#</th>
                                        <th style={thStyle}>Order ID</th>
                                        <th style={thStyle}>Restaurant</th>
                                        <th style={thStyle}>Delivery Boy</th>
                                        <th style={thStyle}>Date &amp; Time</th>
                                        <th style={thStyle}>Delivery Fee</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {orders.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }}>
                                                No orders found.
                                            </td>
                                        </tr>
                                    ) : (
                                        orders.map((ord, idx) => (
                                            <tr key={ord._id}>
                                                <td style={tdStyle}>{idx + 1}</td>
                                                <td style={{ ...tdStyle, fontWeight: '600' }}>{ord.orderId}</td>
                                                <td style={tdStyle}>{ord.restaurantName}</td>
                                                <td style={tdStyle}>{ord.deliveryBoyName}</td>
                                                <td style={tdStyle}>{formatDateTime(ord.orderDate)}</td>
                                                <td style={{ ...tdStyle, fontWeight: '700', color: '#0f766e' }}>
                                                    {formatCurrency(ord.deliveryFee)}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

const filterBtnStyle = {
    backgroundColor: '#f1f5f9',
    color: '#1e293b',
    border: '1px solid #cbd5e1',
    padding: '8px 14px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '0.9rem',
};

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

const tableWrapperStyle = {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '20px',
    overflowX: 'auto',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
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
