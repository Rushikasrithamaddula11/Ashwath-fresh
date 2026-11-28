import React, { useState } from 'react';
import { Plus, Search, Edit3, Trash2, X, Star, Eye, EyeOff, Upload } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import AdminHeader from '../../components/admin/AdminHeader';
import { uploadImage } from '../../firebase/storageService';
import { formatCurrency } from '../../utils/formatters';

export const AdminProductsPage = () => {
  const { products, categories, addOrUpdateProduct, deleteProduct, toggleProductActive, toggleProductFeatured } = useData();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'Fresh Fruits',
    originalPrice: '',
    price: '',
    unit: 'Kg',
    weight: '1 Kg',
    imageUrl: '',
    images: [],
    stock: 50,
    featured: false,
    trending: false,
    bestSeller: false,
    active: true,
  });

  const UNITS = ['Kg', '500g', '250g', '250 grams', 'Dozen', 'Piece', 'Box', 'Pack'];

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      description: '',
      category: categories[0]?.name || 'Fresh Fruits',
      originalPrice: '',
      price: '',
      unit: 'Kg',
      weight: '1 Kg',
      imageUrl: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&q=80&w=600',
      images: ['https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&q=80&w=600'],
      stock: 50,
      featured: false,
      trending: false,
      bestSeller: false,
      active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (product) => {
    setEditingProduct(product);
    const imgs =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.imageUrl
        ? [product.imageUrl]
        : [];
    setFormData({
      id: product.id,
      slug: product.slug,
      name: product.name || '',
      description: product.description || '',
      category: product.category || 'Fresh Fruits',
      originalPrice: product.originalPrice || product.price || '',
      price: product.price || '',
      unit: product.unit || 'Kg',
      weight: product.weight || '',
      imageUrl: product.imageUrl || imgs[0] || '',
      images: imgs,
      stock: product.stock ?? 50,
      featured: Boolean(product.featured),
      trending: Boolean(product.trending),
      bestSeller: Boolean(product.bestSeller),
      active: product.active !== undefined ? Boolean(product.active) : true,
    });
    setIsModalOpen(true);
  };

  const handleMultiImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploadedUrls = await Promise.all(files.map((f) => uploadImage(f, 'products')));
      setFormData((prev) => {
        const nextImages = [...(prev.images || []), ...uploadedUrls];
        return {
          ...prev,
          images: nextImages,
          imageUrl: prev.imageUrl || nextImages[0] || '',
        };
      });
      toast?.success(`${uploadedUrls.length} image(s) uploaded!`);
    } catch {
      toast?.error('Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = (idx) => {
    setFormData((prev) => {
      const nextImages = prev.images.filter((_, i) => i !== idx);
      return {
        ...prev,
        images: nextImages,
        imageUrl: nextImages[0] || '',
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.price) {
      toast?.error('Product name and selling price are required.');
      return;
    }
    const payload = {
      ...formData,
      originalPrice: Number(formData.originalPrice || formData.price),
      price: Number(formData.price),
      imageUrl: formData.imageUrl || formData.images?.[0] || '',
    };
    await addOrUpdateProduct(payload);
    toast?.success(editingProduct ? 'Product updated!' : 'New product added!');
    setIsModalOpen(false);
  };

  const handleDelete = async (productId) => {
    if (window.confirm('Delete this product permanently?')) {
      setDeletingProductId(productId);
      try {
        await deleteProduct(productId);
        toast?.info('Product deleted.');
      } finally {
        setDeletingProductId(null);
      }
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6 pt-14 lg:pt-0">
      <AdminHeader
        title="Product & Inventory Management"
        subtitle="Manage multi-image galleries, discounted pricing, units & stock levels"
      />

      <div className="px-4 sm:px-6 space-y-6 pb-16">
        <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 text-xs font-semibold rounded-xl px-3 py-2"
            >
              <option value="All">All Categories ({products.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-6 py-2.5 rounded-2xl shadow-md flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>ADD PRODUCT</span>
          </button>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price / MRP</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Featured</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-10 h-10 object-cover rounded-xl border border-slate-100 shrink-0"
                        />
                        <div>
                          <span className="font-extrabold text-slate-900 block">{product.name}</span>
                          <span className="text-[10px] text-slate-400">{product.weight}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded text-[10px]">
                        {product.category}
                      </span>
                    </td>
                    <td className="p-3 font-bold text-slate-900">
                      {formatCurrency(product.price)} / {product.unit}
                      {product.originalPrice > product.price && (
                        <span className="text-[10px] text-slate-400 line-through block">
                          MRP {formatCurrency(product.originalPrice)} ({product.discountPercent}% off)
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                          product.stock < 10 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {product.stock} left
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => toggleProductActive(product.id, product.active)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1 ${
                          product.active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {product.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{product.active ? 'Active' : 'Disabled'}</span>
                      </button>
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => toggleProductFeatured(product.id, product.featured)}
                        className={`p-1.5 rounded-lg ${product.featured ? 'text-amber-500 bg-amber-50' : 'text-slate-300'}`}
                      >
                        <Star className="w-4 h-4 fill-current" />
                      </button>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenEditModal(product)}
                          className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          disabled={deletingProductId === product.id}
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-lg font-black text-slate-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Primary Unit *</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    value={formData.originalPrice}
                    onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                    placeholder="220"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Selling Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="180"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Weight Label</label>
                  <input
                    type="text"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    placeholder="1 Kg"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Stock</label>
                  <input
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              {/* Multiple Images Upload */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-700 uppercase">
                  Product Gallery Images (Multiple Supported)
                </label>
                <div className="flex flex-wrap gap-2">
                  {(formData.images || []).map((imgUrl, idx) => (
                    <div key={idx} className="relative">
                      <img src={imgUrl} alt="" className="w-16 h-16 object-cover rounded-xl border border-slate-200" />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white p-0.5 rounded-full"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-xl font-bold text-slate-700">
                    <Upload className="w-4 h-4 text-emerald-600" />
                    <span>{uploading ? 'Uploading...' : 'Upload Images'}</span>
                    <input type="file" accept="image/*" multiple onChange={handleMultiImageUpload} className="hidden" />
                  </label>
                  <input
                    type="text"
                    value={formData.imageUrl}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        imageUrl: e.target.value,
                        images: formData.images?.length ? [e.target.value, ...formData.images.slice(1)] : [e.target.value],
                      })
                    }
                    placeholder="Or paste primary image URL..."
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-1.5 font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-1.5 font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={formData.trending}
                    onChange={(e) => setFormData({ ...formData, trending: e.target.checked })}
                  />
                  <span>Trending</span>
                </label>
                <label className="flex items-center gap-1.5 font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={formData.bestSeller}
                    onChange={(e) => setFormData({ ...formData, bestSeller: e.target.checked })}
                  />
                  <span>Best Seller</span>
                </label>
                <label className="flex items-center gap-1.5 font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  />
                  <span>Active</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 border rounded-xl font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl shadow-md"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductsPage;
