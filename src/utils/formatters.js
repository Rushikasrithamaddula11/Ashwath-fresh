export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
};

export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return dateString;
  }
};

export const formatTimeAgo = (dateString) => {
  if (!dateString) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateString).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return formatDate(dateString);
};

export const getOrderStatusColor = (status) => {
  switch (status) {
    case 'Pending':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Payment Processing':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'Confirmed':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'Accepted':
      return 'bg-cyan-100 text-cyan-800 border-cyan-200';
    case 'Preparing':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'Packed':
      return 'bg-violet-100 text-violet-800 border-violet-200';
    case 'Out for Delivery':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'Delivered':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Cancelled':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    case 'Refund Initiated':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'Refunded':
      return 'bg-teal-100 text-teal-800 border-teal-200';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-200';
  }
};

export const getPaymentStatusColor = (status) => {
  switch (status) {
    case 'Paid':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    case 'Pending':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'Failed':
      return 'bg-rose-100 text-rose-700 border-rose-200';
    case 'Refund Initiated':
      return 'bg-orange-100 text-orange-700 border-orange-200';
    case 'Refunded':
      return 'bg-teal-100 text-teal-700 border-teal-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

export const ORDER_LIFECYCLE_STEPS = [
  'Confirmed',
  'Accepted',
  'Preparing',
  'Packed',
  'Out for Delivery',
  'Delivered',
];

export const ALL_ORDER_STATUSES = [
  'Pending',
  'Payment Processing',
  'Confirmed',
  'Accepted',
  'Preparing',
  'Packed',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Refund Initiated',
  'Refunded',
];
