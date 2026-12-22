'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

function formatCurrency(val) {
    return `₹${Number(val || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function formatDate(val) {
    if (!val) return 'N/A';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function HorizontalBarChart({ title, data, labelKey, valueKey, valueFormatter, barColor }) {
    if (!data || data.length === 0) {
        return (
            <div style={chartCardStyle}>
                <h3 style={chartTitleStyle}>{title}</h3>
                <p style={{ color: '#64748b', margin: 0 }}>No data available.</p>
            </div>
        );
    }

    const chartData = data;
    const maxVal = Math.max(...chartData.map((d) => Number(d[valueKey]) || 0), 1);

    return (
        <div style={chartCardStyle}>
            <h3 style={chartTitleStyle}>{title}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '420px', overflowY: 'auto', paddingRight: '4px' }}>
                {chartData.map((item, idx) => {
                    const val = Number(item[valueKey]) || 0;
                    const pct = Math.max(4, Math.round((val / maxVal) * 100));
                    return (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div
                                style={{
                                    width: '180px',
                                    minWidth: '180px',
                                    fontSize: '0.88rem',
                                    fontWeight: '600',
                                    color: '#334155',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                }}
                                title={String(item[labelKey])}
                            >
                                {idx + 1}. {item[labelKey]}
                            </div>
                            <div
                                style={{
                                    flex: 1,
                                    backgroundColor: '#f1f5f9',
                                    borderRadius: '6px',
                                    height: '24px',
                                    overflow: 'hidden',
                                }}
                            >
                                <div
                                    style={{
                                        width: `${pct}%`,
                                        height: '100%',
                                        backgroundColor: barColor,
                                        borderRadius: '6px',
                                        transition: 'width 0.3s ease',
                                    }}
                                />
                            </div>
                            <div
                                style={{
                                    width: '95px',
                                    minWidth: '95px',
                                    textAlign: 'right',
                                    fontSize: '0.88rem',
                                    fontWeight: '700',
                                    color: '#0f172a',
                                }}
                            >
                                {valueFormatter ? valueFormatter(val, item) : val}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

const chartCardStyle = {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
};

const chartTitleStyle = {
    margin: '0 0 16px 0',
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#0f172a',
};

const tableWrapperStyle = {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
    overflowX: 'auto',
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

export default function RestaurantStatisticsPage({ params }) {
    const router = useRouter();
    const { id } = use(params);

    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchStatistics = async () => {
            try {
                const res = await fetch(`/api/restaurant-statistics?restaurantId=${encodeURIComponent(id)}`);
                const data = await res.json();
                if (data.success) {
                    setStats(data);
                } else {
                    setError(data.error || 'Failed to load statistics');
                }
            } catch (err) {
                console.error('Error loading restaurant statistics:', err);
                setError('Failed to load statistics');
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            fetchStatistics();
        }
    }, [id]);

    const handleDownloadWord = () => {
        if (!stats) return;

        const { restaurantName, summary, mostOrderedItems, highestPriceOrders, repeatedCustomers } = stats;

        const itemsRows = mostOrderedItems
            .map(
                (item, idx) => `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${escapeHtml(item.name)}</td>
                    <td>${item.totalQuantity}</td>
                    <td>${item.orderCount}</td>
                    <td>${formatCurrency(item.maxPrice)}</td>
                    <td>${formatCurrency(item.totalRevenue)}</td>
                </tr>`
            )
            .join('');

        const highestRows = highestPriceOrders
            .map(
                (ord, idx) => `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${escapeHtml(ord.orderId)}</td>
                    <td>${escapeHtml(ord.customerName)}</td>
                    <td>${escapeHtml(formatDate(ord.date))}</td>
                    <td>${formatCurrency(ord.amount)}</td>
                </tr>`
            )
            .join('');

        const repeatedRows = repeatedCustomers
            .map(
                (cust, idx) => `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${escapeHtml(cust.name)}</td>
                    <td>${escapeHtml(cust.phone)}</td>
                    <td>${escapeHtml(cust.email)}</td>
                    <td>${cust.orderCount}</td>
                    <td>${formatCurrency(cust.totalSpent)}</td>
                    <td>${escapeHtml(formatDate(cust.lastOrderAt))}</td>
                </tr>`
            )
            .join('');

        const htmlContent = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office"
                  xmlns:w="urn:schemas-microsoft-com:office:word"
                  xmlns="http://www.w3.org/TR/REC-html40">
            <head>
                <meta charset="utf-8" />
                <title>${escapeHtml(restaurantName)} - Statistics</title>
                <style>
                    body { font-family: Arial, sans-serif; color: #1e293b; }
                    h1 { color: #0f766e; }
                    h2 { color: #1e293b; margin-top: 24px; }
                    table { border-collapse: collapse; width: 100%; margin-top: 8px; margin-bottom: 18px; }
                    th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-size: 12px; }
                    th { background-color: #f1f5f9; font-weight: bold; }
                </style>
            </head>
            <body>
                <h1>${escapeHtml(restaurantName)} - Statistics Report</h1>
                <p><strong>Generated On:</strong> ${escapeHtml(new Date().toLocaleString('en-IN'))}</p>

                <h2>Summary</h2>
                <table>
                    <tr><th>Metric</th><th>Value</th></tr>
                    <tr><td>Total Completed Orders</td><td>${summary.totalOrders}</td></tr>
                    <tr><td>Total Revenue</td><td>${formatCurrency(summary.totalRevenue)}</td></tr>
                    <tr><td>Highest Order Price</td><td>${summary.highestOrder ? `${formatCurrency(summary.highestOrder.amount)} (Order #${escapeHtml(summary.highestOrder.orderId)})` : 'N/A'}</td></tr>
                    <tr><td>Highest Item Price</td><td>${summary.highestItem ? `${formatCurrency(summary.highestItem.price)} (${escapeHtml(summary.highestItem.name)})` : 'N/A'}</td></tr>
                    <tr><td>Repeated Customers (2+ orders)</td><td>${summary.repeatedCustomersCount}</td></tr>
                </table>

                <h2>Most Ordered Items</h2>
                <table>
                    <tr>
                        <th>#</th>
                        <th>Item Name</th>
                        <th>Total Qty Ordered</th>
                        <th>Orders Count</th>
                        <th>Price</th>
                        <th>Total Revenue</th>
                    </tr>
                    ${itemsRows || '<tr><td colspan="6">No items found.</td></tr>'}
                </table>

                <h2>Highest Price Orders</h2>
                <table>
                    <tr>
                        <th>#</th>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Order Total</th>
                    </tr>
                    ${highestRows || '<tr><td colspan="5">No orders found.</td></tr>'}
                </table>

                <h2>Repeated Customers (2+ Orders)</h2>
                <table>
                    <tr>
                        <th>#</th>
                        <th>Customer Name</th>
                        <th>Phone</th>
                        <th>Email</th>
                        <th>Total Orders</th>
                        <th>Total Spent</th>
                        <th>Last Order Date</th>
                    </tr>
                    ${repeatedRows || '<tr><td colspan="7">No repeated customers found.</td></tr>'}
                </table>
            </body>
            </html>
        `;

        const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const safeName = String(restaurantName || id).replace(/[^a-zA-Z0-9_-]/g, '_');
        link.href = url;
        link.download = `${safeName}_statistics.doc`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    if (loading) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'sans-serif' }}>
                Loading restaurant statistics...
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

    const { restaurantName, summary, mostOrderedItems, highestPriceOrders, repeatedCustomers } = stats;

    return (
        <div style={{ padding: '32px 20px', backgroundColor: '#f8fafc', minHeight: '100vh', fontFamily: 'sans-serif', color: '#1e293b' }}>
            <div style={{ maxWidth: '1150px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '28px' }}>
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
                        📊 {restaurantName} — Statistics
                    </h1>

                    <button
                        onClick={handleDownloadWord}
                        style={{
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            padding: '10px 18px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontWeight: '600',
                            fontSize: '0.95rem',
                            boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)',
                        }}
                    >
                        📥 Download Word (.doc)
                    </button>
                </div>

                {/* Summary Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                    <div style={chartCardStyle}>
                        <div style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Total Orders</div>
                        <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#0f172a', marginTop: '6px' }}>{summary.totalOrders}</div>
                        <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>Revenue: {formatCurrency(summary.totalRevenue)}</div>
                    </div>

                    <div style={chartCardStyle}>
                        <div style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Highest Order Price</div>
                        <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#be123c', marginTop: '6px' }}>
                            {summary.highestOrder ? formatCurrency(summary.highestOrder.amount) : 'N/A'}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>
                            {summary.highestOrder ? `Order #${summary.highestOrder.orderId}` : 'No orders'}
                        </div>
                    </div>

                    <div style={chartCardStyle}>
                        <div style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Highest Item Price</div>
                        <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#d97706', marginTop: '6px' }}>
                            {summary.highestItem ? formatCurrency(summary.highestItem.price) : 'N/A'}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>
                            {summary.highestItem ? summary.highestItem.name : 'No items'}
                        </div>
                    </div>

                    <div style={chartCardStyle}>
                        <div style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Repeated Customers</div>
                        <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#059669', marginTop: '6px' }}>{summary.repeatedCustomersCount}</div>
                        <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>Ordered 2+ times</div>
                    </div>
                </div>

                {/* Charts Section */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
                    <HorizontalBarChart
                        title="📈 Most Ordered Items (All)"
                        data={mostOrderedItems}
                        labelKey="name"
                        valueKey="totalQuantity"
                        valueFormatter={(val) => `${val} qty`}
                        barColor="#0d9488"
                    />

                    <HorizontalBarChart
                        title="💰 Orders by Price (All Orders)"
                        data={highestPriceOrders}
                        labelKey="orderId"
                        valueKey="amount"
                        valueFormatter={(val) => formatCurrency(val)}
                        barColor="#e11d48"
                    />

                    <HorizontalBarChart
                        title="🔁 Repeated Customers (All)"
                        data={repeatedCustomers}
                        labelKey="name"
                        valueKey="orderCount"
                        valueFormatter={(val) => `${val} orders`}
                        barColor="#2563eb"
                    />
                </div>

                {/* Tables Section */}
                <div style={tableWrapperStyle}>
                    <h3 style={chartTitleStyle}>🍽️ Most Ordered Items (Table)</h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr>
                                <th style={thStyle}>#</th>
                                <th style={thStyle}>Item Name</th>
                                <th style={thStyle}>Total Qty Ordered</th>
                                <th style={thStyle}>Orders Count</th>
                                <th style={thStyle}>Price</th>
                                <th style={thStyle}>Total Revenue</th>
                            </tr>
                        </thead>
                        <tbody>
                            {mostOrderedItems.length === 0 ? (
                                <tr>
                                    <td colSpan={6} style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }}>No items found.</td>
                                </tr>
                            ) : (
                                mostOrderedItems.map((item, idx) => (
                                    <tr key={idx}>
                                        <td style={tdStyle}>{idx + 1}</td>
                                        <td style={{ ...tdStyle, fontWeight: '600' }}>{item.name}</td>
                                        <td style={tdStyle}>{item.totalQuantity}</td>
                                        <td style={tdStyle}>{item.orderCount}</td>
                                        <td style={tdStyle}>{formatCurrency(item.maxPrice)}</td>
                                        <td style={tdStyle}>{formatCurrency(item.totalRevenue)}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div style={tableWrapperStyle}>
                    <h3 style={chartTitleStyle}>💵 Highest Price Orders (Table)</h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr>
                                <th style={thStyle}>#</th>
                                <th style={thStyle}>Order ID</th>
                                <th style={thStyle}>Customer</th>
                                <th style={thStyle}>Date</th>
                                <th style={thStyle}>Order Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {highestPriceOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={5} style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }}>No orders found.</td>
                                </tr>
                            ) : (
                                highestPriceOrders.map((ord, idx) => (
                                    <tr key={idx}>
                                        <td style={tdStyle}>{idx + 1}</td>
                                        <td style={{ ...tdStyle, fontWeight: '600' }}>{ord.orderId}</td>
                                        <td style={tdStyle}>{ord.customerName}</td>
                                        <td style={tdStyle}>{formatDate(ord.date)}</td>
                                        <td style={{ ...tdStyle, fontWeight: '700', color: '#be123c' }}>{formatCurrency(ord.amount)}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div style={tableWrapperStyle}>
                    <h3 style={chartTitleStyle}>👥 Repeated Customers — 2+ Orders (Table)</h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr>
                                <th style={thStyle}>#</th>
                                <th style={thStyle}>Customer Name</th>
                                <th style={thStyle}>Phone</th>
                                <th style={thStyle}>Email</th>
                                <th style={thStyle}>Orders Count</th>
                                <th style={thStyle}>Total Spent</th>
                                <th style={thStyle}>Last Order</th>
                            </tr>
                        </thead>
                        <tbody>
                            {repeatedCustomers.length === 0 ? (
                                <tr>
                                    <td colSpan={7} style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }}>No repeated customers found.</td>
                                </tr>
                            ) : (
                                repeatedCustomers.map((cust, idx) => (
                                    <tr key={idx}>
                                        <td style={tdStyle}>{idx + 1}</td>
                                        <td style={{ ...tdStyle, fontWeight: '600' }}>{cust.name}</td>
                                        <td style={tdStyle}>{cust.phone}</td>
                                        <td style={tdStyle}>{cust.email}</td>
                                        <td style={{ ...tdStyle, fontWeight: '700', color: '#2563eb' }}>{cust.orderCount}</td>
                                        <td style={tdStyle}>{formatCurrency(cust.totalSpent)}</td>
                                        <td style={tdStyle}>{formatDate(cust.lastOrderAt)}</td>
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
