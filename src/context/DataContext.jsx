import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getProductsService,
  saveProductService,
  deleteProductService,
  getCategoriesService,
  saveCategoryService,
  deleteCategoryService,
  getOrdersService,
  updateOrderStatusService,
  assignDeliveryPartnerService,
  getSettingsService,
  saveSettingsService,
  getCouponsService,
  saveCouponService,
  deleteCouponService,
  getReviewsService,
  addReviewService,
  getDeliveryPartnersService,
  saveDeliveryPartnerService,
  getPaymentsService,
  seedDatabase,
} from '../firebase/storeService';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_COUPONS,
  INITIAL_DELIVERY_PARTNERS,
  INITIAL_REVIEWS,
} from '../firebase/seedData';

const DataContext = createContext();

export const DataProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  const [payments, setPayments] = useState([]);
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        prodsData,
        catsData,
        ordersData,
        settingsData,
        couponsData,
        partnersData,
        reviewsData,
        paymentsData,
      ] = await Promise.all([
        getProductsService(),
        getCategoriesService(),
        getOrdersService(),
        getSettingsService(),
        getCouponsService(),
        getDeliveryPartnersService(),
        getReviewsService(),
        getPaymentsService(),
      ]);

      setProducts(prodsData || INITIAL_PRODUCTS);
      setCategories(catsData || INITIAL_CATEGORIES);
      setOrders(ordersData || []);
      setSettings(settingsData || INITIAL_SETTINGS);
      setCoupons(couponsData || INITIAL_COUPONS);
      setDeliveryPartners(partnersData || INITIAL_DELIVERY_PARTNERS);
      setReviews(reviewsData || INITIAL_REVIEWS);
      setPayments(paymentsData || []);
    } catch (err) {
      console.error('Error refreshing store data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Product Actions
  const addOrUpdateProduct = async (productData) => {
    const saved = await saveProductService(productData);
    await refreshData();
    return saved;
  };

  const deleteProduct = async (productId) => {
    await deleteProductService(productId);
    await refreshData();
  };

  const toggleProductActive = async (productId, currentActive) => {
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      await saveProductService({ ...prod, active: !currentActive });
      await refreshData();
    }
  };

  const toggleProductFeatured = async (productId, currentFeatured) => {
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      await saveProductService({ ...prod, featured: !currentFeatured });
      await refreshData();
    }
  };

  // Category Actions
  const addOrUpdateCategory = async (categoryData) => {
    const saved = await saveCategoryService(categoryData);
    await refreshData();
    return saved;
  };

  const deleteCategory = async (categoryId) => {
    await deleteCategoryService(categoryId);
    await refreshData();
  };

  // Coupon Actions
  const addOrUpdateCoupon = async (couponData) => {
    const saved = await saveCouponService(couponData);
    await refreshData();
    return saved;
  };

  const deleteCoupon = async (couponId) => {
    await deleteCouponService(couponId);
    await refreshData();
  };

  // Review Actions
  const submitReview = async (reviewData) => {
    const saved = await addReviewService(reviewData);
    const prod = products.find((p) => p.id === reviewData.productId);
    if (prod) {
      const prodReviews = [saved, ...reviews.filter((r) => r.productId === prod.id)];
      const avg =
        prodReviews.reduce((s, r) => s + Number(r.rating), 0) / prodReviews.length;
      await saveProductService({
        ...prod,
        rating: Math.round(avg * 10) / 10,
        reviewCount: prodReviews.length,
      });
    }
    await refreshData();
    return saved;
  };

  // Delivery Partner Actions
  const addOrUpdatePartner = async (partnerData) => {
    const saved = await saveDeliveryPartnerService(partnerData);
    await refreshData();
    return saved;
  };

  const assignPartnerToOrder = async (orderId, partner) => {
    await assignDeliveryPartnerService(orderId, partner);
    await refreshData();
  };

  // Order Status Actions
  const updateOrderStatus = async (orderId, orderStatus, paymentStatus, extraFields = {}) => {
    await updateOrderStatusService(orderId, orderStatus, paymentStatus, extraFields);
    await refreshData();
  };

  // Settings Action
  const updateSettings = async (newSettings) => {
    const updated = await saveSettingsService(newSettings);
    setSettings(updated);
    return updated;
  };

  // Seed Action
  const triggerSeedDatabase = async () => {
    const res = await seedDatabase();
    await refreshData();
    return res;
  };

  // Sales Analytics Helper
  const formatAnalyticsResult = (filteredOrders) => {
    const validOrders = filteredOrders.filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Refunded');
    const totalSales = validOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    const totalOrders = filteredOrders.length;
    const deliveredOrders = filteredOrders.filter((o) => o.orderStatus === 'Delivered').length;
    const cancelledOrders = filteredOrders.filter((o) => o.orderStatus === 'Cancelled').length;
    const codOrders = filteredOrders.filter((o) => o.paymentMethod === 'COD').length;
    const onlineOrders = filteredOrders.filter((o) => o.paymentMethod !== 'COD').length;
    const productsSold = validOrders.reduce((sum, o) => {
      const itemsCount = (o.items || []).reduce((iSum, i) => iSum + (Number(i.quantity) || 1), 0);
      return sum + itemsCount;
    }, 0);
    const avgOrderValue = validOrders.length > 0 ? Math.round(totalSales / validOrders.length) : 0;

    return {
      totalSales,
      totalOrders,
      deliveredOrders,
      cancelledOrders,
      codOrders,
      onlineOrders,
      productsSold,
      avgOrderValue,
      orders: filteredOrders,
    };
  };

  const calculateSalesAnalytics = (timeframe = 'today', customStartDate = null, customEndDate = null) => {
    const now = new Date();
    let startDate = new Date();
    startDate.setHours(0, 0, 0, 0);

    if (timeframe === 'all') {
      return formatAnalyticsResult(orders);
    } else if (timeframe === 'yesterday') {
      startDate.setDate(now.getDate() - 1);
      const endDate = new Date(startDate);
      endDate.setHours(23, 59, 59, 999);
      const filtered = orders.filter((o) => {
        const d = new Date(o.createdAt);
        return d >= startDate && d <= endDate;
      });
      return formatAnalyticsResult(filtered);
    } else if (timeframe === '7days') {
      startDate.setDate(now.getDate() - 7);
    } else if (timeframe === 'month') {
      startDate.setDate(1);
    } else if (timeframe === 'custom' && customStartDate && customEndDate) {
      startDate = new Date(customStartDate);
      const endDate = new Date(customEndDate);
      endDate.setHours(23, 59, 59, 999);
      const filtered = orders.filter((o) => {
        const d = new Date(o.createdAt);
        return d >= startDate && d <= endDate;
      });
      return formatAnalyticsResult(filtered);
    }

    const filtered = orders.filter((o) => new Date(o.createdAt) >= startDate);
    return formatAnalyticsResult(filtered);
  };

  const filteredProducts = products.filter((product) => {
    if (!product.active) return false;
    const matchesSearch =
      searchQuery.trim() === '' ||
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.category && product.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (product.description && product.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory =
      selectedCategory === 'All' ||
      (product.category && product.category.toLowerCase() === selectedCategory.toLowerCase());
    return matchesSearch && matchesCategory;
  });

  const value = {
    products,
    filteredProducts,
    categories,
    orders,
    coupons,
    reviews,
    deliveryPartners,
    payments,
    settings,
    loading,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    refreshData,
    addOrUpdateProduct,
    deleteProduct,
    toggleProductActive,
    toggleProductFeatured,
    addOrUpdateCategory,
    deleteCategory,
    addOrUpdateCoupon,
    deleteCoupon,
    submitReview,
    addOrUpdatePartner,
    assignPartnerToOrder,
    updateOrderStatus,
    updateSettings,
    triggerSeedDatabase,
    calculateSalesAnalytics,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export const useData = () => useContext(DataContext);
