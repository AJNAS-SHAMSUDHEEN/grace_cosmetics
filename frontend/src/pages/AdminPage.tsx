import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { Product, OrderStatus, Coupon } from '../types';
import { api } from '../services/api';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Percent,
  Plus,
  Trash2,
  Edit,
  CheckCircle,
  AlertCircle,
  Search,
  DollarSign,
  TrendingUp,
  Clock,
  Truck,
  Shield,
  Eye,
  X,
  Sparkles,
  UploadCloud,
  Image as ImageIcon,
  Check,
  RefreshCw,
  AlertTriangle,
  FileCheck,
  Star,
  Layers,
} from 'lucide-react';

export const AdminPage: React.FC = () => {
  const { user, isAdmin, loginAsDemoAdmin } = useAuth();
  const {
    products,
    orders,
    coupons,
    addProduct,
    deleteProduct,
    toggleStock,
    updateOrderStatus,
    addCoupon,
    deleteCoupon,
    analytics,
  } = useShop();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'orders' | 'coupons'>('dashboard');

  // Search in products & orders
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');

  // Add Product Modal
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [newProd, setNewProd] = useState<Partial<Product>>({
    name: '',
    subTitle: '',
    category: 'Skincare',
    price: 24,
    originalPrice: 30,
    volume: '50ml',
    tag: 'New',
    image: '/products/abib-glutathiosome-dark-spot-pad.jpg',
    description: '',
    shortDescription: '',
    inStock: true,
    stockCount: 50,
  });

  // Order Details Modal
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  // Add Coupon Modal
  const [isAddCouponOpen, setIsAddCouponOpen] = useState(false);
  const [newCoupon, setNewCoupon] = useState<Coupon>({
    code: '',
    discountPercent: 15,
    minOrder: 25,
    description: '',
    isActive: true,
  });

  // Image Upload & Dimension Inspection State
  const [imageSourceMode, setImageSourceMode] = useState<'upload' | 'url'>('upload');
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string>('/products/abib-glutathiosome-dark-spot-pad.jpg');
  const [imageMeta, setImageMeta] = useState<{
    width: number;
    height: number;
    aspectRatio: string;
    isSquare: boolean;
    sizeFormatted: string;
    fileName: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Multiple Gallery Images State
  interface GalleryItem {
    id: string;
    url: string;
    name: string;
    width?: number;
    height?: number;
    isSquare?: boolean;
    sizeFormatted?: string;
  }
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [showGalleryUrlInput, setShowGalleryUrlInput] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

  // Read dimensions & file data
  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (PNG, JPG, JPEG, WEBP)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image file size exceeds 5MB limit. Please choose an optimized image.');
      return;
    }

    setIsProcessingImage(true);
    const sizeInKb = (file.size / 1024).toFixed(1);
    const sizeFormatted = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : `${sizeInKb} KB`;

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = async () => {
        const width = img.naturalWidth;
        const height = img.naturalHeight;
        const isSquare = Math.abs(width - height) <= 2;
        const ratio = (width / height).toFixed(2);

        setImageMeta({
          width,
          height,
          aspectRatio: isSquare ? '1:1 Square' : `${width}:${height} (${ratio})`,
          isSquare,
          sizeFormatted,
          fileName: file.name,
        });

        // Attempt upload to backend API if available, or fallback to Data URL
        try {
          const uploaded = await api.products.uploadImage(file);
          if (uploaded && uploaded.url) {
            setNewProd((prev) => ({ ...prev, image: uploaded.url }));
            setUploadedImagePreview(uploaded.url);
          } else {
            setNewProd((prev) => ({ ...prev, image: dataUrl }));
            setUploadedImagePreview(dataUrl);
          }
        } catch {
          // Offline / LocalStorage fallback with Data URL
          setNewProd((prev) => ({ ...prev, image: dataUrl }));
          setUploadedImagePreview(dataUrl);
        }

        setIsProcessingImage(false);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // One-click Auto Square to ideal 1:1 format (800x800)
  const autoSquareAndFit = () => {
    if (!uploadedImagePreview) return;
    setIsProcessingImage(true);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const targetSize = 800; // Optimal luxury e-commerce product square
      canvas.width = targetSize;
      canvas.height = targetSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clean pure white background for clinical cosmetics
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetSize, targetSize);

      // Fit proportionally within 720px with 40px safe luxury padding
      const maxDim = 720;
      const scale = Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight);
      const drawWidth = img.naturalWidth * scale;
      const drawHeight = img.naturalHeight * scale;
      const offsetX = (targetSize - drawWidth) / 2;
      const offsetY = (targetSize - drawHeight) / 2;

      ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
      const squaredDataUrl = canvas.toDataURL('image/png', 0.95);

      setNewProd((prev) => ({ ...prev, image: squaredDataUrl }));
      setUploadedImagePreview(squaredDataUrl);
      setImageMeta({
        width: 800,
        height: 800,
        aspectRatio: '1:1 Square (Auto-Optimized)',
        isSquare: true,
        sizeFormatted: 'Optimized 800×800',
        fileName: 'auto-squared-formulation.png',
      });
      setIsProcessingImage(false);
    };
    img.src = uploadedImagePreview;
  };

  // Handle multiple files for product gallery
  const handleGalleryFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setIsUploadingGallery(true);

    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      if (file.size > 5 * 1024 * 1024) continue;

      const sizeInKb = (file.size / 1024).toFixed(1);
      const sizeFormatted = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : `${sizeInKb} KB`;

      await new Promise<void>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const dataUrl = e.target?.result as string;
          const img = new Image();
          img.onload = async () => {
            const width = img.naturalWidth;
            const height = img.naturalHeight;
            const isSquare = Math.abs(width - height) <= 2;

            let finalUrl = dataUrl;
            try {
              const uploaded = await api.products.uploadImage(file);
              if (uploaded && uploaded.url) {
                finalUrl = uploaded.url;
              }
            } catch {
              // local fallback
            }

            setGalleryItems((prev) => [
              ...prev,
              {
                id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                url: finalUrl,
                name: file.name,
                width,
                height,
                isSquare,
                sizeFormatted,
              },
            ]);
            resolve();
          };
          img.src = dataUrl;
        };
        reader.readAsDataURL(file);
      });
    }

    setIsUploadingGallery(false);
  };

  const addGalleryFromUrl = (url: string) => {
    if (!url.trim()) return;
    const cleanUrl = url.trim();
    const img = new Image();
    img.onload = () => {
      setGalleryItems((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          url: cleanUrl,
          name: 'Web Image',
          width: img.naturalWidth,
          height: img.naturalHeight,
          isSquare: Math.abs(img.naturalWidth - img.naturalHeight) <= 2,
          sizeFormatted: 'URL',
        },
      ]);
      setGalleryUrlInput('');
      setShowGalleryUrlInput(false);
    };
    img.onerror = () => {
      setGalleryItems((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          url: cleanUrl,
          name: 'Web Image',
          isSquare: true,
          sizeFormatted: 'URL',
        },
      ]);
      setGalleryUrlInput('');
      setShowGalleryUrlInput(false);
    };
    img.src = cleanUrl;
  };

  const removeGalleryItem = (id: string) => {
    setGalleryItems((prev) => prev.filter((item) => item.id !== id));
  };

  const makeCover = (id: string) => {
    const item = galleryItems.find((g) => g.id === id);
    if (!item) return;

    const currentCover = uploadedImagePreview;
    const currentCoverMeta = imageMeta;

    setNewProd((prev) => ({ ...prev, image: item.url }));
    setUploadedImagePreview(item.url);
    if (item.width && item.height) {
      setImageMeta({
        width: item.width,
        height: item.height,
        aspectRatio: item.isSquare ? '1:1 Square' : `${item.width}:${item.height}`,
        isSquare: !!item.isSquare,
        sizeFormatted: item.sizeFormatted || 'Cover Image',
        fileName: item.name,
      });
    }

    setGalleryItems((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              id: g.id,
              url: currentCover,
              name: currentCoverMeta?.fileName || 'Previous Cover',
              width: currentCoverMeta?.width,
              height: currentCoverMeta?.height,
              isSquare: currentCoverMeta?.isSquare,
              sizeFormatted: currentCoverMeta?.sizeFormatted,
            }
          : g
      )
    );
  };

  const autoSquareGalleryItem = (id: string) => {
    const item = galleryItems.find((g) => g.id === id);
    if (!item) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const targetSize = 800;
      canvas.width = targetSize;
      canvas.height = targetSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetSize, targetSize);

      const maxDim = 720;
      const scale = Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight);
      const drawWidth = img.naturalWidth * scale;
      const drawHeight = img.naturalHeight * scale;
      const offsetX = (targetSize - drawWidth) / 2;
      const offsetY = (targetSize - drawHeight) / 2;

      ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
      const squaredDataUrl = canvas.toDataURL('image/png', 0.95);

      setGalleryItems((prev) =>
        prev.map((g) =>
          g.id === id
            ? {
                ...g,
                url: squaredDataUrl,
                width: 800,
                height: 800,
                isSquare: true,
                sizeFormatted: 'Optimized 800×800',
              }
            : g
        )
      );
    };
    img.src = item.url;
  };

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
          <Shield className="w-8 h-8" />
        </div>
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#111827]">
            Admin Privileges Required
          </h2>
          <p className="text-xs text-[#6B7280] mt-1">
            You must be signed in with an authorized store administrator account to view the Grace Beauty Store operations dashboard.
          </p>
        </div>
        <button
          onClick={loginAsDemoAdmin}
          className="w-full py-3 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-md cursor-pointer"
        >
          ⚡ Sign In as Demo Admin
        </button>
      </div>
    );
  }

  // Filtered products
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(productSearch.toLowerCase())
  );

  // Filtered orders
  const filteredOrders = orders.filter(
    (o) =>
      o.orderNumber.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.customerEmail.toLowerCase().includes(orderSearch.toLowerCase())
  );

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProd.name || !newProd.price) return;

    const primary = newProd.image || '/products/abib-glutathiosome-dark-spot-pad.jpg';
    const allGallery = Array.from(
      new Set([primary, ...galleryItems.map((g) => g.url)].filter(Boolean))
    );

    await addProduct({
      name: newProd.name,
      subTitle: newProd.subTitle || 'Clinical formulation',
      category: (newProd.category as any) || 'Skincare',
      price: Number(newProd.price),
      originalPrice: newProd.originalPrice ? Number(newProd.originalPrice) : undefined,
      rating: 5.0,
      reviewCount: 1,
      volume: newProd.volume || '50ml',
      tag: (newProd.tag as any) || 'New',
      image: primary,
      gallery: allGallery,
      description: newProd.description || 'Authentic K-Beauty formulation.',
      shortDescription: newProd.shortDescription || newProd.subTitle || '',
      keyBenefits: ['Original imported formulation', 'Clinically verified'],
      ingredientsList: ['Active Botanicals', 'Cellular Peptides'],
      activeCompounds: [],
      usageDirections: 'Apply onto cleansed skin.',
      skinType: ['All Skin Types'],
      texture: 'Silky Texture',
      inStock: newProd.inStock !== false,
      stockCount: newProd.stockCount || 50,
    });

    setIsAddProductOpen(false);
    setGalleryItems([]);
    setGalleryUrlInput('');
    setShowGalleryUrlInput(false);
    setNewProd({
      name: '',
      subTitle: '',
      category: 'Skincare',
      price: 24,
      originalPrice: 30,
      volume: '50ml',
      tag: 'New',
      image: '/products/abib-glutathiosome-dark-spot-pad.jpg',
      description: '',
      shortDescription: '',
      inStock: true,
      stockCount: 50,
    });
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code) return;
    addCoupon({
      ...newCoupon,
      code: newCoupon.code.toUpperCase().trim(),
    });
    setIsAddCouponOpen(false);
    setNewCoupon({
      code: '',
      discountPercent: 15,
      minOrder: 25,
      description: '',
      isActive: true,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-[#F3F4F6]">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-[#003835] mb-1">
            <Shield className="w-4 h-4" />
            <span>Store Operations</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111827]">
            Grace Beauty Admin Dashboard
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Manage live inventory, customer orders, fulfillment pipelines, and promotional campaigns.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex p-1 bg-[#F1F5F9] rounded-full border border-[#CBD5E1] text-xs font-semibold">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-[#003835] text-white shadow-xs'
                : 'text-[#374151] hover:text-[#003835]'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${
              activeTab === 'products'
                ? 'bg-[#003835] text-white shadow-xs'
                : 'text-[#374151] hover:text-[#003835]'
            }`}
          >
            Products ({products.length})
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-[#003835] text-white shadow-xs'
                : 'text-[#374151] hover:text-[#003835]'
            }`}
          >
            Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('coupons')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${
              activeTab === 'coupons'
                ? 'bg-[#003835] text-white shadow-xs'
                : 'text-[#374151] hover:text-[#003835]'
            }`}
          >
            Coupons ({coupons.length})
          </button>
        </div>
      </div>

      {/* TAB 1: DASHBOARD METRICS */}
      {activeTab === 'dashboard' && (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-emerald-700">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Total Sales</span>
                <DollarSign className="w-4 h-4" />
              </div>
              <div className="text-2xl sm:text-3xl font-serif font-bold text-[#111827]">
                ${analytics.totalRevenue.toFixed(2)}
              </div>
              <span className="text-[11px] text-emerald-600 font-medium flex items-center space-x-1">
                <TrendingUp className="w-3 h-3" />
                <span>Active Revenue</span>
              </span>
            </div>

            <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-[#003835]">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Customer Orders</span>
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="text-2xl sm:text-3xl font-serif font-bold text-[#111827]">
                {analytics.totalOrders}
              </div>
              <span className="text-[11px] text-[#6B7280]">
                {analytics.processingOrdersCount} pending dispatch
              </span>
            </div>

            <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-blue-700">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Active Products</span>
                <Package className="w-4 h-4" />
              </div>
              <div className="text-2xl sm:text-3xl font-serif font-bold text-[#111827]">
                {analytics.totalProducts}
              </div>
              <span className="text-[11px] text-[#6B7280]">
                100% Authentic Catalog
              </span>
            </div>

            <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-purple-700">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Active Discounts</span>
                <Percent className="w-4 h-4" />
              </div>
              <div className="text-2xl sm:text-3xl font-serif font-bold text-[#111827]">
                {coupons.filter((c) => c.isActive).length}
              </div>
              <span className="text-[11px] text-[#6B7280]">
                Live Promotions
              </span>
            </div>
          </div>

          {/* Recent Orders Overview */}
          <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-[#111827]">
                Recent Customer Orders
              </h2>
              <button
                onClick={() => setActiveTab('orders')}
                className="text-xs font-semibold text-[#003835] hover:underline"
              >
                View All Orders →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#F3F4F6] text-[#6B7280] uppercase tracking-wider text-[10px]">
                    <th className="pb-3 font-semibold">Order</th>
                    <th className="pb-3 font-semibold">Customer</th>
                    <th className="pb-3 font-semibold">Date</th>
                    <th className="pb-3 font-semibold">Amount</th>
                    <th className="pb-3 font-semibold">Payment</th>
                    <th className="pb-3 font-semibold">Status</th>
                    <th className="pb-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {orders.slice(0, 5).map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 font-mono font-bold text-[#003835]">
                        #{ord.orderNumber}
                      </td>
                      <td className="py-3 font-medium text-[#111827]">
                        {ord.customerName}
                      </td>
                      <td className="py-3 text-[#6B7280]">
                        {new Date(ord.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 font-bold text-[#111827]">
                        ${ord.total.toFixed(2)}
                      </td>
                      <td className="py-3 capitalize text-[#374151]">
                        {ord.paymentMethod === 'cod' ? 'COD (Pending)' : 'Card (Paid)'}
                      </td>
                      <td className="py-3">
                        <select
                          value={ord.orderStatus}
                          onChange={(e) => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                          className="bg-white border border-[#E5E7EB] rounded-lg px-2 py-1 text-xs font-semibold focus:outline-none focus:border-[#003835] cursor-pointer"
                        >
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => setSelectedOrder(ord)}
                          className="p-1 rounded-lg text-gray-400 hover:text-[#003835] hover:bg-rose-50"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS MANAGER */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name or category..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-[#E5E7EB] text-xs focus:outline-none focus:border-[#003835]"
              />
            </div>

            <button
              onClick={() => setIsAddProductOpen(true)}
              className="px-5 py-2.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          </div>

          {/* Products Table */}
          <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#F3F4F6] text-[#6B7280] uppercase tracking-wider text-[10px]">
                  <th className="pb-3 font-semibold">Product</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold">Price</th>
                  <th className="pb-3 font-semibold">Volume</th>
                  <th className="pb-3 font-semibold">Stock Status</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3">
                      <div className="flex items-center space-x-3">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-10 h-10 object-contain rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-1"
                        />
                        <div className="relative shrink-0">
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-10 h-10 object-contain rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-1"
                          />
                          {p.gallery && p.gallery.length > 1 && (
                            <span
                              className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-full bg-[#003835] text-white text-[9px] font-bold shadow-xs"
                              title={`${p.gallery.length} photos in gallery`}
                            >
                              {p.gallery.length}
                            </span>
                          )}
                        </div>
                        <div className="max-w-xs">
                          <span className="font-semibold text-[#111827] block truncate">
                            {p.name}
                          </span>
                          <span className="text-[11px] text-[#6B7280] block truncate">
                            {p.subTitle}
                          </span>
                          {p.gallery && p.gallery.length > 1 && (
                            <span className="text-[9px] text-[#003835] font-medium block">
                              📸 {p.gallery.length} photos in formulation gallery
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-[#374151] font-medium">{p.category}</td>
                    <td className="py-3 font-bold text-[#111827]">${p.price}</td>
                    <td className="py-3 text-[#6B7280]">{p.volume}</td>
                    <td className="py-3">
                      <button
                        onClick={() => toggleStock(p.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                          p.inStock !== false
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {p.inStock !== false ? 'In Stock' : 'Out of Stock'}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => deleteProduct(p.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS MANAGER */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search by order #, customer name or email..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-[#E5E7EB] text-xs focus:outline-none focus:border-[#003835]"
            />
          </div>

          <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#F3F4F6] text-[#6B7280] uppercase tracking-wider text-[10px]">
                  <th className="pb-3 font-semibold">Order</th>
                  <th className="pb-3 font-semibold">Customer</th>
                  <th className="pb-3 font-semibold">Items</th>
                  <th className="pb-3 font-semibold">Total</th>
                  <th className="pb-3 font-semibold">Payment</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 font-mono font-bold text-[#003835]">
                      #{ord.orderNumber}
                    </td>
                    <td className="py-3">
                      <span className="font-semibold text-[#111827] block">
                        {ord.customerName}
                      </span>
                      <span className="text-[11px] text-[#6B7280] block">
                        {ord.customerEmail}
                      </span>
                    </td>
                    <td className="py-3 text-[#374151]">
                      {ord.items.length} items
                    </td>
                    <td className="py-3 font-bold text-[#111827]">
                      ${ord.total.toFixed(2)}
                    </td>
                    <td className="py-3 capitalize text-[#374151]">
                      {ord.paymentMethod === 'cod' ? 'COD' : 'Card (Paid)'}
                    </td>
                    <td className="py-3">
                      <select
                        value={ord.orderStatus}
                        onChange={(e) => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                        className="bg-white border border-[#E5E7EB] rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:border-[#003835] cursor-pointer"
                      >
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => setSelectedOrder(ord)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-[#003835] hover:bg-rose-50"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: COUPONS MANAGER */}
      {activeTab === 'coupons' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#111827]">
              Active Promotional Discount Codes
            </h2>
            <button
              onClick={() => setIsAddCouponOpen(true)}
              className="px-5 py-2 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs flex items-center space-x-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Coupon</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {coupons.map((c) => (
              <div
                key={c.code}
                className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-3 relative"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-base font-bold text-[#003835] bg-[#E6F4F1] px-3 py-1 rounded-xl border border-[#CBD5E1]">
                    {c.code}
                  </span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    {c.discountPercent}% OFF
                  </span>
                </div>

                <p className="text-xs text-[#374151] leading-relaxed">{c.description}</p>
                <p className="text-[11px] text-[#6B7280]">Min. Order Requirement: ${c.minOrder}</p>

                <div className="pt-2 border-t border-[#F3F4F6] flex justify-end">
                  <button
                    onClick={() => deleteCoupon(c.code)}
                    className="text-gray-400 hover:text-rose-600 p-1"
                    title="Delete Coupon"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: ADD PRODUCT */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => {
              setIsAddProductOpen(false);
              setGalleryItems([]);
              setGalleryUrlInput('');
              setShowGalleryUrlInput(false);
            }}
          />
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-[#E5E7EB] z-10 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F3F4F6]">
              <h3 className="font-serif text-lg font-bold text-[#111827]">
                Add Formulation to Catalog
              </h3>
              <button
                onClick={() => {
                  setIsAddProductOpen(false);
                  setGalleryItems([]);
                  setGalleryUrlInput('');
                  setShowGalleryUrlInput(false);
                }}
                className="text-gray-400 hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  placeholder="e.g. Abib Heartleaf Calming Cream"
                  className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Subtitle / Key Ingredient Focus *
                </label>
                <input
                  type="text"
                  required
                  value={newProd.subTitle}
                  onChange={(e) => setNewProd({ ...newProd, subTitle: e.target.value })}
                  placeholder="e.g. Soothing & Barrier Repair"
                  className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Category *
                  </label>
                  <select
                    value={newProd.category}
                    onChange={(e) => setNewProd({ ...newProd, category: e.target.value as any })}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="Skincare">Skincare</option>
                    <option value="Serums">Serums</option>
                    <option value="Moisturizers">Moisturizers</option>
                    <option value="Cleansers">Cleansers</option>
                    <option value="Sunscreen">Sunscreen</option>
                    <option value="Beauty Essentials">Beauty Essentials</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Price ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProd.price}
                    onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Volume / Size
                  </label>
                  <input
                    type="text"
                    value={newProd.volume}
                    onChange={(e) => setNewProd({ ...newProd, volume: e.target.value })}
                    placeholder="e.g. 50ml / 1.7 fl.oz"
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Product Badge / Tag
                  </label>
                  <select
                    value={newProd.tag}
                    onChange={(e) => setNewProd({ ...newProd, tag: e.target.value as any })}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="New">New</option>
                    <option value="Best Seller">Best Seller</option>
                    <option value="Award Winner">Award Winner</option>
                    <option value="Limited Edition">Limited Edition</option>
                  </select>
                </div>
              </div>

              {/* Product Imagery & Dimension Uploader */}
              <div className="space-y-2 pt-1 border-t border-[#F3F4F6]">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#374151]">
                    Product Formulation Image *
                  </label>

                  {/* Mode Selector */}
                  <div className="flex p-0.5 bg-[#F1F5F9] rounded-full border border-[#CBD5E1] text-[10px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setImageSourceMode('upload')}
                      className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
                        imageSourceMode === 'upload'
                          ? 'bg-[#003835] text-white shadow-2xs'
                          : 'text-[#374151] hover:text-[#003835]'
                      }`}
                    >
                      📁 Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageSourceMode('url')}
                      className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
                        imageSourceMode === 'url'
                          ? 'bg-[#003835] text-white shadow-2xs'
                          : 'text-[#374151] hover:text-[#003835]'
                      }`}
                    >
                      🔗 Image URL
                    </button>
                  </div>
                </div>

                {imageSourceMode === 'upload' ? (
                  <div className="space-y-3">
                    {/* Hidden file input */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png, image/jpeg, image/jpg, image/webp"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleImageFile(e.target.files[0]);
                        }
                      }}
                    />

                    {/* Drag & Drop Zone */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                          handleImageFile(e.dataTransfer.files[0]);
                        }
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={`relative rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition-all ${
                        isDragging
                          ? 'border-[#003835] bg-[#E6F4F1]'
                          : 'border-[#CBD5E1] hover:border-[#003835] bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="flex flex-col items-center justify-center space-y-1.5">
                        <div className="w-10 h-10 rounded-full bg-white border border-[#CBD5E1] text-[#003835] flex items-center justify-center shadow-2xs">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#111827]">
                            Click to upload or drag & drop product photo
                          </p>
                          <p className="text-[11px] text-[#6B7280] mt-0.5">
                            PNG, JPG, or WEBP up to 5MB
                          </p>
                        </div>

                        {/* Dimension requirement badge */}
                        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white border border-[#CBD5E1] text-[10px] text-[#003835] font-medium shadow-2xs">
                          <span>📐 Recommended: <strong>800 × 800 px (1:1 Square)</strong></span>
                        </div>
                      </div>
                    </div>

                    {/* Live Preview with Dimension Indicator */}
                    {uploadedImagePreview && (
                      <div className="p-3 bg-white rounded-2xl border border-[#E5E7EB] shadow-xs flex items-center space-x-3.5">
                        <div className="w-16 h-16 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-1 flex items-center justify-center shrink-0 overflow-hidden relative group">
                          <img
                            src={uploadedImagePreview}
                            alt="Preview"
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#111827] truncate block">
                              {imageMeta?.fileName || 'Selected Product Image'}
                            </span>
                            {imageMeta?.sizeFormatted && (
                              <span className="text-[10px] text-[#6B7280]">
                                {imageMeta.sizeFormatted}
                              </span>
                            )}
                          </div>

                          {/* Dimension Status Badge */}
                          {imageMeta ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {imageMeta.isSquare ? (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>{imageMeta.width} × {imageMeta.height} px • Optimal 1:1 Aspect Ratio</span>
                                </span>
                              ) : (
                                <>
                                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                                    <span>{imageMeta.width} × {imageMeta.height} px • Non-Square</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={autoSquareAndFit}
                                    disabled={isProcessingImage}
                                    className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#003835] text-white hover:bg-[#002C2A] transition-colors shadow-2xs flex items-center space-x-1 cursor-pointer"
                                    title="Fit onto a clean 800x800 square canvas"
                                  >
                                    <RefreshCw className={`w-2.5 h-2.5 ${isProcessingImage ? 'animate-spin' : ''}`} />
                                    <span>⚡ Auto-Square (800×800)</span>
                                  </button>
                                </>
                              )}
                            </div>
                          ) : (
                            <span className="text-[10px] text-[#6B7280]">
                              Default clinical preview
                            </span>
                          )}
                        </div>

                        {/* Replace button */}
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-2.5 py-1 rounded-full border border-[#E5E7EB] hover:border-[#003835] text-[10px] font-semibold text-[#374151] hover:text-[#003835] transition-colors"
                        >
                          Replace
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <input
                      type="text"
                      value={newProd.image}
                      onChange={(e) => {
                        setNewProd({ ...newProd, image: e.target.value });
                        setUploadedImagePreview(e.target.value);
                      }}
                      placeholder="https://example.com/images/product.jpg"
                      className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                    />
                    <p className="text-[10px] text-[#6B7280] mt-1">
                      Ensure the URL points to a square 1:1 ratio image (e.g. 800×800px) for optimal display.
                    </p>
                  </div>
                )}
              </div>

              {/* SECTION: MULTIPLE GALLERY IMAGES */}
              <div className="space-y-2.5 pt-3 border-t border-[#F3F4F6]">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151]">
                      Additional Product Gallery Photos
                    </label>
                    <p className="text-[10px] text-[#6B7280]">
                      Add texture swatches, packaging details, ingredients & alternative angles ({galleryItems.length} added)
                    </p>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => galleryFileInputRef.current?.click()}
                      disabled={isUploadingGallery}
                      className="px-2.5 py-1 rounded-full bg-[#F1F5F9] hover:bg-[#F7DCE3] border border-[#CBD5E1] text-[10px] font-bold text-[#003835] transition-colors flex items-center space-x-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{isUploadingGallery ? 'Uploading...' : 'Upload Photos'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowGalleryUrlInput((prev) => !prev)}
                      className="px-2.5 py-1 rounded-full border border-[#CBD5E1] hover:border-[#003835] text-[10px] font-semibold text-[#374151] hover:text-[#003835] transition-colors cursor-pointer"
                    >
                      {showGalleryUrlInput ? 'Close' : 'Add URL'}
                    </button>
                  </div>
                </div>

                {/* Hidden Multi-file input */}
                <input
                  ref={galleryFileInputRef}
                  type="file"
                  multiple
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleGalleryFiles(e.target.files);
                    }
                  }}
                />

                {/* Optional URL input row */}
                {showGalleryUrlInput && (
                  <div className="flex items-center space-x-2 p-2 bg-[#F1F5F9] rounded-xl border border-[#CBD5E1]">
                    <input
                      type="text"
                      value={galleryUrlInput}
                      onChange={(e) => setGalleryUrlInput(e.target.value)}
                      placeholder="Paste image URL (https://...)"
                      className="flex-1 bg-white border border-[#E5E7EB] rounded-lg px-2.5 py-1.5 text-xs text-[#111827]"
                    />
                    <button
                      type="button"
                      onClick={() => addGalleryFromUrl(galleryUrlInput)}
                      className="px-3 py-1.5 rounded-lg bg-[#003835] text-white text-[11px] font-bold hover:bg-[#002C2A] cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                )}

                {/* Gallery Items Grid / List */}
                {galleryItems.length > 0 ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto p-1 bg-[#F8FAFC] rounded-2xl border border-[#E5E7EB]">
                      {galleryItems.map((item, idx) => (
                        <div
                          key={item.id}
                          className="group relative bg-white rounded-xl border border-[#E5E7EB] p-2 shadow-2xs hover:shadow-xs transition-all space-y-1.5"
                        >
                          <div className="relative aspect-square w-full rounded-lg bg-[#F8FAFC] overflow-hidden border border-[#F3F4F6] flex items-center justify-center">
                            <img
                              src={item.url}
                              alt={`Gallery ${idx + 1}`}
                              className="w-full h-full object-contain"
                            />
                            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[9px] font-mono font-bold backdrop-blur-xs">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeGalleryItem(item.id)}
                              className="absolute top-1 right-1 w-5 h-5 rounded-md bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                              title="Delete photo from formulation"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] font-medium text-[#111827] block truncate" title={item.name}>
                              {item.name}
                            </span>

                            <div className="flex items-center justify-between text-[9px]">
                              {item.isSquare ? (
                                <span className="text-emerald-700 font-semibold flex items-center space-x-0.5">
                                  <Check className="w-2.5 h-2.5" />
                                  <span>1:1 Square</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => autoSquareGalleryItem(item.id)}
                                  className="text-[#003835] font-bold hover:underline flex items-center space-x-0.5 cursor-pointer"
                                  title="Auto-Square to 1:1 format"
                                >
                                  <RefreshCw className="w-2.5 h-2.5" />
                                  <span>⚡ Square</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => makeCover(item.id)}
                                className="text-[#003835] hover:text-[#002C2A] font-bold inline-flex items-center space-x-0.5 cursor-pointer"
                                title="Set as primary catalog cover photo"
                              >
                                <Star className="w-2.5 h-2.5 fill-[#003835]" />
                                <span>Cover</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between px-2 py-1 bg-white rounded-xl border border-[#E5E7EB] text-[10px]">
                      <span className="text-[#374151]">
                        Total Views: <strong>1 Cover Photo + {galleryItems.length} Gallery Photos = {galleryItems.length + 1} Visible on Store</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => galleryFileInputRef.current?.click()}
                        className="text-[#003835] font-bold hover:underline cursor-pointer"
                      >
                        + Add More
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => galleryFileInputRef.current?.click()}
                    className="p-3 bg-[#F8FAFC] rounded-xl border border-dashed border-[#CBD5E1] text-center cursor-pointer hover:border-[#003835] transition-colors"
                  >
                    <p className="text-[11px] font-medium text-[#6B7280]">
                      Click here to select multiple photos at once, or use the <strong>Upload Photos</strong> button above.
                    </p>
                    <p className="text-[10px] text-[#A08894] mt-0.5">
                      Recommended 800×800 1:1 ratio. You can swap any photo to be the primary cover at any time.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddProductOpen(false);
                    setGalleryItems([]);
                    setGalleryUrlInput('');
                    setShowGalleryUrlInput(false);
                  }}
                  className="px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-full bg-[#003835] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#002C2A]"
                >
                  Save Formulation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ORDER DETAILS */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-[#E5E7EB] z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F3F4F6]">
              <div>
                <span className="text-xs text-[#6B7280] block">Order Details</span>
                <span className="font-mono text-base font-bold text-[#003835]">
                  #{selectedOrder.orderNumber}
                </span>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="text-gray-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] space-y-1">
                <span className="font-bold text-[#111827] block">Shipping Destination</span>
                <p className="text-[#374151]">
                  <strong>{selectedOrder.shippingAddress.fullName}</strong> — {selectedOrder.shippingAddress.streetAddress}, {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} {selectedOrder.shippingAddress.postalCode}
                </p>
                <p className="text-[#6B7280]">Phone: {selectedOrder.shippingAddress.phone}</p>
                <p className="text-[#6B7280]">Email: {selectedOrder.customerEmail}</p>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {selectedOrder.items.map((it: any, i: number) => (
                  <div key={i} className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <div>
                      <span className="font-semibold text-[#111827] block">{it.product.name}</span>
                      <span className="text-[11px] text-[#6B7280]">Qty: {it.quantity} × ${it.product.price}</span>
                    </div>
                    <span className="font-bold">${(it.quantity * it.product.price).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[#F3F4F6] flex justify-between font-bold text-sm text-[#111827]">
                <span>Total Amount:</span>
                <span className="text-[#003835]">${selectedOrder.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD COUPON */}
      {isAddCouponOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsAddCouponOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-[#E5E7EB] z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F3F4F6]">
              <h3 className="font-serif text-base font-bold text-[#111827]">
                Create Discount Code
              </h3>
              <button onClick={() => setIsAddCouponOpen(false)} className="text-gray-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SUMMER25"
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Discount % *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={newCoupon.discountPercent}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountPercent: Number(e.target.value) })}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Min Order ($) *
                  </label>
                  <input
                    type="number"
                    required
                    value={newCoupon.minOrder}
                    onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: Number(e.target.value) })}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="e.g. 25% off all glowing serums"
                  value={newCoupon.description}
                  onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddCouponOpen(false)}
                  className="px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#003835] text-white text-xs font-bold uppercase tracking-wider"
                >
                  Save Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
