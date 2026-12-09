import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { CurrencyCode, useCurrency } from '../context/CurrencyContext';
import { Product, ProductVariant, OrderStatus, Coupon, ReturnRequest } from '../types';
import { api } from '../services/api';

async function compressImageForUpload(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || typeof document === 'undefined') return file;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        const needsResize = img.naturalWidth > maxDim || img.naturalHeight > maxDim;
        const needsCompress = file.size > 150 * 1024 || needsResize;
        if (!needsCompress) {
          resolve(file);
          return;
        }
        const scale = needsResize
          ? Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight)
          : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^/.]+$/, '');
            resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
          },
          'image/webp',
          0.85
        );
      };
      img.onerror = () => resolve(file);
      img.src = (ev.target?.result as string) || '';
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}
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
  FolderOpen,
  FileSpreadsheet,
  Camera,
  KeyRound,
} from 'lucide-react';

interface StoredMediaFile {
  filename: string;
  url: string;
  size_kb: number;
}

export const AdminPage: React.FC = () => {
  const { user, isAdmin, openLoginModal } = useAuth();
  const { formatPrice } = useCurrency();
  const {
    products,
    orders,
    coupons,
    refreshProducts,
    addProduct,
    updateProduct,
    bulkImportProducts,
    deleteProduct,
    toggleStock,
    updateOrderStatus,
    addCoupon,
    deleteCoupon,
    analytics,
  } = useShop();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'photos' | 'orders' | 'returns' | 'customers' | 'coupons' | 'categories' | 'logs'>('dashboard');
  const [returnsList, setReturnsList] = useState<ReturnRequest[]>([]);
  const [customersList, setCustomersList] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [bannersList, setBannersList] = useState<any[]>([]);
  const [newCategoryForm, setNewCategoryForm] = useState({ name: '', description: '' });
  const [newBannerForm, setNewBannerForm] = useState({ title: '', subtitle: '', image_url: '', link_url: '/catalog' });
  const [refundedOrderIds, setRefundedOrderIds] = useState<Record<string, boolean>>({});
  const [trackingForm, setTrackingForm] = useState({ courier_name: '', tracking_number: '', tracking_url: '' });

  useEffect(() => {
    if (!isAdmin || !localStorage.getItem('grace_auth_token')) return;
    api.admin.getCategories().then((rows) => {
      if (Array.isArray(rows)) setCategoriesList(rows);
    }).catch(() => { });
    if (activeTab === 'dashboard') {
      api.admin.getAnalytics().then((data) => {
        if (Array.isArray(data?.low_stock_products)) setLowStockProducts(data.low_stock_products);
      }).catch(() => { });
    } else if (activeTab === 'returns') {
      api.admin.getReturns().then((rows) => {
        if (Array.isArray(rows)) setReturnsList(rows);
      }).catch(() => { });
    } else if (activeTab === 'customers') {
      api.admin.getCustomers().then((rows) => {
        if (Array.isArray(rows)) setCustomersList(rows);
      }).catch(() => { });
    } else if (activeTab === 'categories') {
      api.admin.getBanners().then((rows) => {
        if (Array.isArray(rows)) setBannersList(rows);
      }).catch(() => { });
    } else if (activeTab === 'logs') {
      api.admin.getAuditLogs().then((rows) => {
        if (Array.isArray(rows)) setAuditLogs(rows);
      }).catch(() => { });
    }
  }, [isAdmin, activeTab]);

  // Search in products & orders
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');

  // Add Product Modal
  // Photo Session state
  const [photoFilter, setPhotoFilter] = useState<'all' | 'missing' | 'ready'>('missing');
  const [photoBrandFilter, setPhotoBrandFilter] = useState<string>('All');
  const [photoSearch, setPhotoSearch] = useState('');
  const [mediaLibrary, setMediaLibrary] = useState<StoredMediaFile[]>([]);
  const [mediaFolderPath, setMediaFolderPath] = useState<string>('frontend/public/products/');
  const [isScanningMedia, setIsScanningMedia] = useState(false);
  const [activeFolderPickerProdId, setActiveFolderPickerProdId] = useState<string | null>(null);
  const [uploadingForProdId, setUploadingForProdId] = useState<string | null>(null);
  const csvImportInputRef = useRef<HTMLInputElement>(null);
  const [isExcelImportOpen, setIsExcelImportOpen] = useState(false);
  const [excelUpdateExisting, setExcelUpdateExisting] = useState(true);
  const [isImportingExcel, setIsImportingExcel] = useState(false);
  const [excelImportResult, setExcelImportResult] = useState<{
    imported: number;
    updated: number;
    skipped: number;
    photos_extracted: number;
    total_processed: number;
    message: string;
  } | null>(null);

  // Admin Change Password Modal
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMessage, setPwMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [isUpdatingPw, setIsUpdatingPw] = useState(false);

  // Add / Edit Product Modal
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [newProd, setNewProd] = useState<Partial<Product>>({
    brand: '',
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
    keyBenefits: [],
    ingredientsList: [],
    skinType: ['All Skin Types'],
    usageDirections: '',
    productDetails: '',
    inStock: true,
    stockCount: 50,
    variants: [],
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
    expiresAt: '',
    usageLimit: undefined,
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
    const optimizedFile = await compressImageForUpload(file);
    const sizeInKb = (optimizedFile.size / 1024).toFixed(1);
    const sizeFormatted = optimizedFile.size > 1024 * 1024 ? `${(optimizedFile.size / (1024 * 1024)).toFixed(2)} MB` : `${sizeInKb} KB`;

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
          fileName: optimizedFile.name,
        });

        // Attempt upload to backend API if available, or fallback to Data URL
        try {
          const uploaded = await api.products.uploadImage(optimizedFile);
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
    reader.readAsDataURL(optimizedFile);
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

    for (const rawFile of files) {
      if (!rawFile.type.startsWith('image/')) continue;
      if (rawFile.size > 5 * 1024 * 1024) continue;

      const file = await compressImageForUpload(rawFile);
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
            {user
              ? 'Your current account does not have administrator permissions. Sign in with an authorized store administrator account.'
              : 'You must be signed in with an authorized store administrator account to view the Grace Beauty Store operations dashboard.'}
          </p>
        </div>
        <button
          onClick={openLoginModal}
          className="w-full py-3 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-md cursor-pointer"
        >
          Sign In as Administrator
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

  const isPlaceholderImage = (imgUrl: string) =>
    !imgUrl || imgUrl.includes('placeholder-');

  const scanStoredMediaLibrary = async () => {
    setIsScanningMedia(true);
    try {
      const res = await api.products.getMediaLibrary();
      setMediaLibrary(res.files || []);
      if (res.storage_folder) setMediaFolderPath(res.storage_folder);
    } catch {
      // Fallback list of known bundled assets when offline
      setMediaLibrary([
        { filename: 'abib-glutathiosome-dark-spot-pad.jpg', url: '/products/abib-glutathiosome-dark-spot-pad.jpg', size_kb: 45 },
        { filename: 'abib-glutathiosome-dark-spot-serum.jpg', url: '/products/abib-glutathiosome-dark-spot-serum.jpg', size_kb: 42 },
        { filename: 'abib-flawless-glow-routine.jpg', url: '/products/abib-flawless-glow-routine.jpg', size_kb: 54 },
        { filename: 'abib-heartleaf-teca-capsule-serum.jpg', url: '/products/abib-heartleaf-teca-capsule-serum.jpg', size_kb: 38 },
        { filename: 'abib-glutathiosome-pad-exosome.jpg', url: '/products/abib-glutathiosome-pad-exosome.jpg', size_kb: 49 },
      ]);
    } finally {
      setIsScanningMedia(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'photos' || activeFolderPickerProdId) {
      scanStoredMediaLibrary();
    }
  }, [activeTab, activeFolderPickerProdId]);

  const openEditProductModal = (prod: Product) => {
    setEditingProductId(prod.id);
    setNewProd({
      brand: prod.brand || '',
      name: prod.name,
      subTitle: prod.subTitle,
      category: prod.category,
      price: prod.price,
      originalPrice: prod.originalPrice,
      volume: prod.volume,
      tag: prod.tag || 'New',
      image: prod.image,
      description: prod.description,
      shortDescription: prod.shortDescription,
      keyBenefits: prod.keyBenefits || [],
      ingredientsList: prod.ingredientsList || [],
      skinType: prod.skinType || ['All Skin Types'],
      usageDirections: prod.usageDirections || '',
      productDetails: prod.productDetails || '',
      inStock: prod.inStock !== false,
      stockCount: prod.stockCount ?? 50,
      variants: prod.variants ? [...prod.variants] : [],
    });
    setUploadedImagePreview(prod.image);
    setImageMeta(null);
    const extras = (prod.gallery || []).filter((u) => u && u !== prod.image);
    setGalleryItems(
      extras.map((url, i) => ({
        id: `existing-${i}-${Date.now()}`,
        url,
        name: url.split('/').pop() || `Photo ${i + 1}`,
        isSquare: true,
      }))
    );
    setIsAddProductOpen(true);
  };

  // Direct upload handler for a product inside Photo Session
  const handleSessionUploadForProduct = async (
    product: Product,
    files: FileList | File[],
    mode: 'cover' | 'gallery'
  ) => {
    const validFiles = Array.from(files).filter(
      (f) => f.type.startsWith('image/') && f.size <= 5 * 1024 * 1024
    );
    if (validFiles.length === 0) return;

    setUploadingForProdId(product.id);
    const uploadedUrls: string[] = [];

    for (const rawFile of validFiles) {
      const file = await compressImageForUpload(rawFile);
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => resolve((ev.target?.result as string) || '');
        reader.readAsDataURL(file);
      });

      let finalUrl = dataUrl;
      try {
        const res = await api.products.uploadImage(file, product.id);
        if (res?.url) finalUrl = res.url;
      } catch {
        // Offline Data URL fallback
      }
      if (finalUrl) uploadedUrls.push(finalUrl);
    }

    if (uploadedUrls.length > 0) {
      const currentGallery = (product.gallery || []).filter((u) => !isPlaceholderImage(u));
      if (mode === 'cover') {
        const newCover = uploadedUrls[0];
        const rest = uploadedUrls.slice(1);
        const mergedGallery = Array.from(new Set([newCover, ...rest, ...currentGallery]));
        await updateProduct(product.id, {
          image: newCover,
          gallery: mergedGallery,
        });
      } else {
        const currentCover = isPlaceholderImage(product.image) ? uploadedUrls[0] : product.image;
        const mergedGallery = Array.from(new Set([currentCover, ...currentGallery, ...uploadedUrls]));
        await updateProduct(product.id, {
          image: currentCover,
          gallery: mergedGallery,
        });
      }
      scanStoredMediaLibrary();
    }

    setUploadingForProdId(null);
  };

  // Bulk Excel (.xlsx with embedded images) / CSV Importer
  const handleCsvFileImport = async (file: File) => {
    setIsImportingExcel(true);
    setExcelImportResult(null);
    const lowerName = file.name.toLowerCase();

    // Primary path: upload .xlsx or .csv directly to backend importer (handles embedded Excel images at scale!)
    if (lowerName.endsWith('.xlsx') || localStorage.getItem('grace_auth_token')) {
      try {
        const res = await api.products.bulkImportExcel(file, excelUpdateExisting);
        await refreshProducts();
        setExcelImportResult(res);
        setIsImportingExcel(false);
        return;
      } catch (err: any) {
        if (lowerName.endsWith('.xlsx')) {
          alert(err?.message || 'Failed to import .xlsx workbook. Verify you are signed in as Admin.');
          setIsImportingExcel(false);
          return;
        }
        // For .csv when offline, continue to local CSV fallback below
      }
    }

    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    // Simple RFC-4180 aware CSV line parser
    const parseCsv = (raw: string): string[][] => {
      const result: string[][] = [];
      let row: string[] = [];
      let field = '';
      let inQuotes = false;
      for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        const next = raw[i + 1];
        if (inQuotes) {
          if (ch === '"' && next === '"') {
            field += '"';
            i++;
          } else if (ch === '"') {
            inQuotes = false;
          } else {
            field += ch;
          }
        } else {
          if (ch === '"') {
            inQuotes = true;
          } else if (ch === ',') {
            row.push(field);
            field = '';
          } else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && next === '\n') i++;
            row.push(field);
            result.push(row);
            row = [];
            field = '';
          } else {
            field += ch;
          }
        }
      }
      if (field || row.length > 0) {
        row.push(field);
        result.push(row);
      }
      return result;
    };

    const rows = parseCsv(text);
    const headerIndex = rows.findIndex((r) => r[0]?.trim() === 'No.' || r[3]?.trim() === 'Product Name');
    if (headerIndex === -1 && lines.length === 0) {
      alert('Could not find CSV header row (No., Image, Brand, Product Name, ...)');
      return;
    }

    const startIdx = headerIndex >= 0 ? headerIndex + 1 : 0;
    const parsedItems: Omit<Product, 'id'>[] = [];
    for (let i = startIdx; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.length < 4 || !r[3]?.trim()) continue;
      const brand = (r[2] || 'Abib').trim();
      const name = r[3].trim();
      const desc = (r[4] || '').trim();
      const suitableRaw = (r[7] || '').trim();
      const suitableList = suitableRaw && suitableRaw !== '—'
        ? suitableRaw.split(/[,\n]+/).map((s) => s.trim()).filter(Boolean)
        : ['All Skin Types'];
      const detailsText = (r[9] && r[9] !== '—') ? r[9].trim() : `Brand: ${brand}\nProduct: ${name}`;
      const bKey = brand.toLowerCase();
      const placeholder = `/products/placeholder-${['abib', 'anua', 'skala', 'medicube'].includes(bKey) ? bKey : 'abib'}.svg`;
      const img = r[1]?.trim() || placeholder;
      parsedItems.push({
        brand,
        name,
        subTitle: `${brand} Formulation`,
        category: name.toLowerCase().includes('serum')
          ? 'Serums'
          : name.toLowerCase().includes('cream') || name.toLowerCase().includes('moistur')
            ? 'Moisturizers'
            : name.toLowerCase().includes('cleans')
              ? 'Cleansers'
              : name.toLowerCase().includes('sun')
                ? 'Sunscreen'
                : 'Skincare',
        price: 26,
        originalPrice: 32,
        rating: 4.9,
        reviewCount: 60,
        volume: 'Standard Size',
        tag: 'New',
        image: img,
        gallery: [img],
        description: desc || `${name} by ${brand}.`,
        shortDescription: desc.slice(0, 140) || name,
        keyBenefits: (r[5] || '').split('\n').filter((x) => x.trim() && x.trim() !== '—'),
        ingredientsList: (r[6] || '').split('\n').filter((x) => x.trim() && x.trim() !== '—'),
        activeCompounds: [],
        usageDirections: (r[8] && r[8] !== '—') ? r[8] : 'Apply as directed.',
        skinType: suitableList,
        texture: `Brand: ${brand}`,
        productDetails: detailsText,
        inStock: true,
        stockCount: 50,
      });
    }

    if (parsedItems.length === 0) {
      alert('No product rows found in the uploaded CSV.');
      setIsImportingExcel(false);
      return;
    }
    const count = await bulkImportProducts(parsedItems);
    setExcelImportResult({
      imported: count,
      updated: 0,
      skipped: 0,
      photos_extracted: 0,
      total_processed: parsedItems.length,
      message: `Imported ${count} rows from CSV.`,
    });
    setIsImportingExcel(false);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProd.name || !newProd.price) return;

    const primary = newProd.image || '/products/abib-glutathiosome-dark-spot-pad.jpg';
    const allGallery = Array.from(
      new Set([primary, ...galleryItems.map((g) => g.url)].filter(Boolean))
    );
    const cleanedVariants = (newProd.variants || [])
      .filter((v) => v.label && v.label.trim().length > 0 && Number(v.price) > 0)
      .map((v) => ({
        label: v.label.trim(),
        price: Number(v.price),
        stockCount: Math.max(0, Number(v.stockCount ?? 0)),
      }));

    if (editingProductId) {
      await updateProduct(editingProductId, {
        brand: newProd.brand || '',
        name: newProd.name,
        subTitle: newProd.subTitle || 'Clinical formulation',
        category: (newProd.category as any) || 'Skincare',
        price: Number(newProd.price),
        originalPrice: newProd.originalPrice ? Number(newProd.originalPrice) : undefined,
        volume: newProd.volume || '50ml',
        tag: (newProd.tag as any) || 'New',
        image: primary,
        gallery: allGallery,
        description: newProd.description || 'Authentic K-Beauty formulation.',
        shortDescription: newProd.shortDescription || newProd.subTitle || '',
        keyBenefits: newProd.keyBenefits && newProd.keyBenefits.length > 0 ? newProd.keyBenefits : ['Original imported formulation', 'Clinically verified'],
        ingredientsList: newProd.ingredientsList && newProd.ingredientsList.length > 0 ? newProd.ingredientsList : ['Active Botanicals', 'Cellular Peptides'],
        usageDirections: newProd.usageDirections || 'Apply onto cleansed skin.',
        skinType: newProd.skinType && newProd.skinType.length > 0 ? newProd.skinType : ['All Skin Types'],
        productDetails: newProd.productDetails || '',
        inStock: newProd.inStock !== false,
        stockCount: newProd.stockCount || 50,
        variants: cleanedVariants,
      });
    } else {
      await addProduct({
        brand: newProd.brand || '',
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
        keyBenefits: newProd.keyBenefits && newProd.keyBenefits.length > 0 ? newProd.keyBenefits : ['Original imported formulation', 'Clinically verified'],
        ingredientsList: newProd.ingredientsList && newProd.ingredientsList.length > 0 ? newProd.ingredientsList : ['Active Botanicals', 'Cellular Peptides'],
        activeCompounds: [],
        usageDirections: newProd.usageDirections || 'Apply onto cleansed skin.',
        skinType: newProd.skinType && newProd.skinType.length > 0 ? newProd.skinType : ['All Skin Types'],
        texture: newProd.brand ? `Brand: ${newProd.brand}` : 'Silky Texture',
        productDetails: newProd.productDetails || '',
        inStock: newProd.inStock !== false,
        stockCount: newProd.stockCount || 50,
        variants: cleanedVariants,
      });
    }

    setIsAddProductOpen(false);
    setEditingProductId(null);
    setGalleryItems([]);
    setGalleryUrlInput('');
    setShowGalleryUrlInput(false);
    setNewProd({
      brand: '',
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
      keyBenefits: [],
      ingredientsList: [],
      skinType: ['All Skin Types'],
      usageDirections: '',
      productDetails: '',
      inStock: true,
      stockCount: 50,
      variants: [],
    });
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code) return;
    addCoupon({
      ...newCoupon,
      code: newCoupon.code.toUpperCase().trim(),
      expiresAt: newCoupon.expiresAt ? new Date(newCoupon.expiresAt).toISOString() : undefined,
      usageLimit: newCoupon.usageLimit && Number(newCoupon.usageLimit) > 0 ? Number(newCoupon.usageLimit) : undefined,
    });
    setIsAddCouponOpen(false);
    setNewCoupon({
      code: '',
      discountPercent: 15,
      minOrder: 25,
      description: '',
      isActive: true,
      expiresAt: '',
      usageLimit: undefined,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-[#F3F4F6]">
        <div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wider text-[#003835] mb-1">
            <span className="flex items-center space-x-2">
              <Shield className="w-4 h-4" />
              <span>Store Operations</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                setPwMessage(null);
                setIsPasswordModalOpen(true);
              }}
              className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-[#E6F4F1] hover:bg-[#003835] hover:text-white text-[#003835] border border-[#CBD5E1] text-[10px] font-bold tracking-wider transition-colors cursor-pointer"
            >
              <KeyRound className="w-3 h-3" />
              <span>Change Admin Password</span>
            </button>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111827]">
            Grace Beauty Admin Dashboard
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Manage live inventory, customer orders, fulfillment pipelines, and promotional campaigns.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex flex-wrap p-1 bg-[#F1F5F9] rounded-full border border-[#CBD5E1] text-xs font-semibold gap-1">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'dashboard'
              ? 'bg-[#003835] text-white shadow-xs'
              : 'text-[#374151] hover:text-[#003835]'
              }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'products'
              ? 'bg-[#003835] text-white shadow-xs'
              : 'text-[#374151] hover:text-[#003835]'
              }`}
          >
            Products ({products.length})
          </button>
          <button
            onClick={() => setActiveTab('photos')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer flex items-center space-x-1.5 ${activeTab === 'photos'
              ? 'bg-[#003835] text-white shadow-xs'
              : 'text-[#374151] hover:text-[#003835]'
              }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Photo Session</span>
            {products.filter((p) => isPlaceholderImage(p.image)).length > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === 'photos'
                  ? 'bg-white text-[#003835]'
                  : 'bg-amber-100 text-amber-800'
                  }`}
              >
                {products.filter((p) => isPlaceholderImage(p.image)).length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'orders'
              ? 'bg-[#003835] text-white shadow-xs'
              : 'text-[#374151] hover:text-[#003835]'
              }`}
          >
            Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('returns')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'returns'
              ? 'bg-[#003835] text-white shadow-xs'
              : 'text-[#374151] hover:text-[#003835]'
              }`}
          >
            Returns
          </button>
          <button
            onClick={() => setActiveTab('customers')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'customers'
              ? 'bg-[#003835] text-white shadow-xs'
              : 'text-[#374151] hover:text-[#003835]'
              }`}
          >
            Customers
          </button>
          <button
            onClick={() => setActiveTab('coupons')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'coupons'
              ? 'bg-[#003835] text-white shadow-xs'
              : 'text-[#374151] hover:text-[#003835]'
              }`}
          >
            Coupons ({coupons.length})
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'categories'
              ? 'bg-[#003835] text-white shadow-xs'
              : 'text-[#374151] hover:text-[#003835]'
              }`}
          >
            Categories &amp; Banners
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'logs'
              ? 'bg-[#003835] text-white shadow-xs'
              : 'text-[#374151] hover:text-[#003835]'
              }`}
          >
            Audit Logs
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
                {formatPrice(analytics.totalRevenue)}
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
                        {formatPrice(ord.total, (ord.currencyCode as CurrencyCode) || 'USD', ord.exchangeRate)}
                      </td>
                      <td className="py-3 capitalize text-[#374151]">
                        {ord.paymentMethod === 'cod' ? `COD (${ord.paymentStatus})` : `Online (${ord.paymentStatus})`}
                      </td>
                      <td className="py-3">
                        <select
                          value={ord.orderStatus}
                          onChange={(e) => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                          className="bg-white border border-[#E5E7EB] rounded-lg px-2 py-1 text-xs font-semibold focus:outline-none focus:border-[#003835] cursor-pointer"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="packed">Packed</option>
                          <option value="shipped">Shipped</option>
                          <option value="out_for_delivery">Out for Delivery</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => {
                            setSelectedOrder(ord);
                            setTrackingForm({
                              courier_name: ord.courierName || '',
                              tracking_number: ord.trackingNumber || '',
                              tracking_url: ord.trackingUrl || '',
                            });
                          }}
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

          {lowStockProducts.length > 0 && (
            <div className="bg-white rounded-3xl border border-amber-200 p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-semibold text-amber-900 flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Low &amp; Out-of-Stock Alerts ({lowStockProducts.length})</span>
                </h3>
                <button
                  onClick={() => setActiveTab('products')}
                  className="text-xs font-semibold text-[#003835] hover:underline"
                >
                  Restock Inventory →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {lowStockProducts.slice(0, 6).map((lp) => (
                  <div key={lp.id} className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between">
                    <span className="font-medium text-amber-950 truncate pr-2">{lp.name}</span>
                    <span className="font-bold text-rose-700 shrink-0">{lp.stock_count} left</span>
                  </div>
                ))}
              </div>
            </div>
          )}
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
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={csvImportInputRef}
                type="file"
                accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                className="hidden"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  e.target.value = '';
                  if (chosen) handleCsvFileImport(chosen);
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setExcelImportResult(null);
                  setIsExcelImportOpen(true);
                }}
                className="px-4 py-2.5 rounded-full bg-[#E6F4F1] hover:bg-[#003835] hover:text-white border border-[#CBD5E1] text-[#003835] text-xs font-bold uppercase tracking-wider transition-colors shadow-xs flex items-center space-x-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Import Excel (.xlsx / Photos)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('photos')}
                className="px-4 py-2.5 rounded-full bg-[#E6F4F1] hover:bg-[#D1EBE4] border border-[#003835]/20 text-[#003835] text-xs font-bold uppercase tracking-wider transition-colors flex items-center space-x-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Photo Session</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingProductId(null);
                  setIsAddProductOpen(true);
                }}
                className="px-5 py-2.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </button>
            </div>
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
                    <td className="py-3 font-bold text-[#111827]">{formatPrice(p.price)}</td>
                    <td className="py-3 text-[#6B7280]">{p.volume}</td>
                    <td className="py-3">
                      <button
                        onClick={() => toggleStock(p.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${p.inStock !== false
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
                      <div className="inline-flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => openEditProductModal(p)}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#003835] bg-[#E6F4F1] hover:bg-[#D1EBE4] transition-colors inline-flex items-center space-x-1 cursor-pointer"
                          title="Edit Product & Add Photos"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit / Photos</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(p.id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete Product"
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
      )}

      {/* TAB 2B: PHOTO SESSION STUDIO */}
      {activeTab === 'photos' && (
        <div className="space-y-6">
          {/* Storage Location Info Card */}
          <div className="bg-gradient-to-r from-[#003835] to-[#014745] text-white rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest text-emerald-200">
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Photo Storage Location</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold">
                Product Photo Session ({products.length} Catalog Products)
              </h2>
              <p className="text-xs text-white/80 max-w-2xl">
                Every photo uploaded here is stored directly inside{' '}
                <code className="px-2 py-0.5 rounded bg-black/30 text-emerald-200 font-mono text-[11px]">
                  {mediaFolderPath}
                </code>{' '}
                and served automatically at{' '}
                <code className="px-1.5 py-0.5 rounded bg-black/30 text-emerald-200 font-mono text-[11px]">
                  /products/&lt;filename&gt;
                </code>
                . Drop or upload photos directly onto any product row below—no need to re-create products manually.
              </p>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                type="button"
                onClick={scanStoredMediaLibrary}
                disabled={isScanningMedia}
                className="px-4 py-2.5 rounded-full bg-white text-[#003835] hover:bg-emerald-50 text-xs font-bold uppercase tracking-wider flex items-center space-x-2 shadow-xs cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanningMedia ? 'animate-spin' : ''}`} />
                <span>Scan Folder ({mediaLibrary.length} Files)</span>
              </button>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white rounded-2xl border border-[#E5E7EB] p-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                {
                  id: 'missing' as const,
                  label: `Missing Photo (${products.filter((p) => isPlaceholderImage(p.image)).length})`,
                },
                {
                  id: 'ready' as const,
                  label: `Photo Ready (${products.filter((p) => !isPlaceholderImage(p.image)).length})`,
                },
                { id: 'all' as const, label: `All (${products.length})` },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setPhotoFilter(pill.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${photoFilter === pill.id
                    ? 'bg-[#0B1324] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                >
                  {pill.label}
                </button>
              ))}

              <select
                value={photoBrandFilter}
                onChange={(e) => setPhotoBrandFilter(e.target.value)}
                className="bg-gray-100 border border-gray-200 rounded-full px-3 py-1.5 text-xs font-semibold text-gray-800 focus:outline-none"
              >
                <option value="All">All Brands</option>
                <option value="Abib">Abib</option>
                <option value="Anua">Anua</option>
                <option value="Skala">Skala</option>
                <option value="Medicube">Medicube</option>
              </select>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={photoSearch}
                onChange={(e) => setPhotoSearch(e.target.value)}
                placeholder="Filter by product name..."
                className="w-full pl-9 pr-4 py-1.5 rounded-full bg-[#F8FAFC] border border-gray-200 text-xs focus:outline-none focus:border-[#003835]"
              />
            </div>
          </div>

          {/* Photo Session Cards List */}
          <div className="space-y-3">
            {products
              .filter((p) => {
                const missing = isPlaceholderImage(p.image);
                if (photoFilter === 'missing' && !missing) return false;
                if (photoFilter === 'ready' && missing) return false;
                if (
                  photoBrandFilter !== 'All' &&
                  !p.name.toLowerCase().includes(photoBrandFilter.toLowerCase())
                ) {
                  return false;
                }
                if (
                  photoSearch.trim() &&
                  !p.name.toLowerCase().includes(photoSearch.toLowerCase())
                ) {
                  return false;
                }
                return true;
              })
              .map((p) => {
                const missing = isPlaceholderImage(p.image);
                const realGallery = (p.gallery || []).filter((u) => !isPlaceholderImage(u));
                const isBusy = uploadingForProdId === p.id;

                return (
                  <div
                    key={p.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                        handleSessionUploadForProduct(
                          p,
                          e.dataTransfer.files,
                          missing ? 'cover' : 'gallery'
                        );
                      }
                    }}
                    className="bg-white rounded-2xl border border-[#E5E7EB] hover:border-[#003835] p-4 shadow-2xs transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    {/* Left: Thumbnail + Product Info */}
                    <div className="flex items-start space-x-3.5 min-w-0 flex-1">
                      <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#F6F6F6] border border-gray-200 p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-full h-full object-contain"
                        />
                        {isBusy && (
                          <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                            <RefreshCw className="w-4 h-4 text-[#003835] animate-spin" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {missing ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase">
                              Needs Photo
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold uppercase">
                              Photo Ready ({realGallery.length || 1})
                            </span>
                          )}
                          <span className="text-[10px] font-semibold text-gray-500 uppercase">
                            {p.category} • {p.volume}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-[#111827] truncate">
                          {p.name}
                        </h3>
                        <p className="text-[11px] text-gray-500 truncate">
                          Saved file ID: <code className="font-mono">{p.id}</code>
                        </p>

                        {/* Existing Real Gallery Thumbnails Strip */}
                        {realGallery.length > 0 && (
                          <div className="flex items-center space-x-2 pt-1 overflow-x-auto">
                            {realGallery.map((gUrl, gi) => (
                              <div
                                key={gUrl + gi}
                                className="relative w-10 h-10 rounded-lg border border-gray-200 bg-[#F6F6F6] p-0.5 shrink-0 group"
                              >
                                <img
                                  src={gUrl}
                                  alt={`Gallery ${gi + 1}`}
                                  className="w-full h-full object-contain rounded"
                                />
                                {gUrl === p.image && (
                                  <span className="absolute -top-1 -left-1 w-3.5 h-3.5 rounded-full bg-[#003835] text-white text-[8px] font-bold flex items-center justify-center">
                                    ★
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const filtered = realGallery.filter((u) => u !== gUrl);
                                    const brandKey = p.name.split(' ')[0].toLowerCase();
                                    const fallback = `/products/placeholder-${['abib', 'anua', 'skala', 'medicube'].includes(brandKey) ? brandKey : 'abib'}.svg`;
                                    updateProduct(p.id, {
                                      image: filtered[0] || fallback,
                                      gallery: filtered.length > 0 ? filtered : [fallback],
                                    });
                                  }}
                                  className="hidden group-hover:flex absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white items-center justify-center text-[9px] cursor-pointer"
                                  title="Remove photo"
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Direct Upload & Folder Picker Buttons */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <label className="px-3.5 py-2 rounded-full bg-[#0B1324] hover:bg-[#003835] text-white text-[11px] font-bold uppercase tracking-wider cursor-pointer inline-flex items-center space-x-1.5 transition-colors">
                        <UploadCloud className="w-3.5 h-3.5" />
                        <span>{missing ? 'Upload Cover' : 'Replace Cover'}</span>
                        <input
                          type="file"
                          accept="image/png, image/jpeg, image/jpg, image/webp"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              handleSessionUploadForProduct(p, e.target.files, 'cover');
                            }
                          }}
                        />
                      </label>

                      <label className="px-3.5 py-2 rounded-full bg-[#E6F4F1] hover:bg-[#D1EBE4] border border-[#003835]/20 text-[#003835] text-[11px] font-bold uppercase tracking-wider cursor-pointer inline-flex items-center space-x-1.5 transition-colors">
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Gallery Photos</span>
                        <input
                          type="file"
                          multiple
                          accept="image/png, image/jpeg, image/jpg, image/webp"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              handleSessionUploadForProduct(p, e.target.files, 'gallery');
                            }
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => setActiveFolderPickerProdId(p.id)}
                        className="px-3 py-2 rounded-full border border-gray-200 hover:border-[#003835] text-gray-700 hover:text-[#003835] text-[11px] font-semibold inline-flex items-center space-x-1.5 cursor-pointer"
                        title="Pick from images saved in frontend/public/products/"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>From Folder</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditProductModal(p)}
                        className="p-2 rounded-full border border-gray-200 hover:border-[#003835] text-gray-600 hover:text-[#003835] cursor-pointer"
                        title="Edit Full Details"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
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
                      {formatPrice(ord.total, (ord.currencyCode as CurrencyCode) || 'USD', ord.exchangeRate)}
                    </td>
                    <td className="py-3 capitalize text-[#374151]">
                      <div>
                        {ord.paymentMethod === 'cod' ? `COD (${ord.paymentStatus})` : `Online (${ord.paymentStatus})`}
                      </div>
                      {ord.refundStatus === 'pending' && !refundedOrderIds[ord.id] && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api.admin.markOrderRefunded(Number(ord.id));
                              setRefundedOrderIds((prev) => ({ ...prev, [ord.id]: true }));
                            } catch (err: any) {
                              alert(err?.message || 'Unable to mark order as refunded.');
                            }
                          }}
                          className="mt-1 px-2 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold cursor-pointer"
                        >
                          Mark Refunded
                        </button>
                      )}
                      {(ord.refundStatus === 'completed' || ord.refundStatus === 'refunded' || refundedOrderIds[ord.id]) && (
                        <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                          Refunded
                        </span>
                      )}
                    </td>
                    <td className="py-3">
                      <select
                        value={ord.orderStatus}
                        onChange={(e) => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                        className="bg-white border border-[#E5E7EB] rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:border-[#003835] cursor-pointer"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="packed">Packed</option>
                        <option value="shipped">Shipped</option>
                        <option value="out_for_delivery">Out for Delivery</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => {
                          setSelectedOrder(ord);
                          setTrackingForm({
                            courier_name: ord.courierName || '',
                            tracking_number: ord.trackingNumber || '',
                            tracking_url: ord.trackingUrl || '',
                          });
                        }}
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

                <p className="text-[#374151] leading-relaxed">{c.description}</p>
                <div className="space-y-1 text-[11px] text-[#6B7280]">
                  <p>Min. Order Requirement: {formatPrice(c.minOrder)}</p>
                  <p>
                    Redemptions: <strong>{c.usedCount ?? 0}</strong>
                    {c.usageLimit ? ` / ${c.usageLimit}` : ' / Unlimited'}
                  </p>
                  {c.expiresAt && (
                    <p>Expires: {new Date(c.expiresAt).toLocaleDateString()}</p>
                  )}
                </div>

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

      {/* TAB: CATEGORIES & BANNERS */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Categories Manager */}
          <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#111827]">
              Store Categories ({categoriesList.length})
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newCategoryForm.name.trim()) return;
                try {
                  const created = await api.admin.createCategory({
                    name: newCategoryForm.name.trim(),
                    description: newCategoryForm.description.trim(),
                  });
                  setCategoriesList((prev) => [...prev, created]);
                  setNewCategoryForm({ name: '', description: '' });
                } catch (err: any) {
                  alert(err?.message || 'Unable to create category.');
                }
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                required
                placeholder="Category name (e.g. Toners)"
                value={newCategoryForm.name}
                onChange={(e) => setNewCategoryForm({ ...newCategoryForm, name: e.target.value })}
                className="flex-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Short description"
                value={newCategoryForm.description}
                onChange={(e) => setNewCategoryForm({ ...newCategoryForm, description: e.target.value })}
                className="flex-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#003835] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Add
              </button>
            </form>

            {categoriesList.length === 0 ? (
              <p className="text-xs text-[#6B7280] py-4">
                No custom database categories created yet. Default storefront categories remain active.
              </p>
            ) : (
              <div className="divide-y divide-[#F3F4F6]">
                {categoriesList.map((cat) => (
                  <div key={cat.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-[#111827] block">{cat.name}</span>
                      <span className="text-[11px] text-[#6B7280]">
                        /{cat.slug} {cat.description ? `• ${cat.description}` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.admin.deleteCategory(cat.id);
                        setCategoriesList((prev) => prev.filter((item) => item.id !== cat.id));
                      }}
                      className="text-gray-400 hover:text-rose-600 p-1 cursor-pointer"
                      title="Delete Category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Banners Manager */}
          <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#111827]">
              Promotional Banners ({bannersList.length})
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newBannerForm.title.trim()) return;
                try {
                  const created = await api.admin.createBanner({
                    title: newBannerForm.title.trim(),
                    subtitle: newBannerForm.subtitle.trim(),
                    image_url: newBannerForm.image_url.trim(),
                    link_url: newBannerForm.link_url.trim() || '/catalog',
                  });
                  setBannersList((prev) => [created, ...prev]);
                  setNewBannerForm({ title: '', subtitle: '', image_url: '', link_url: '/catalog' });
                } catch (err: any) {
                  alert(err?.message || 'Unable to create banner.');
                }
              }}
              className="space-y-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Banner title (e.g. K-Beauty Glass Skin Event)"
                  value={newBannerForm.title}
                  onChange={(e) => setNewBannerForm({ ...newBannerForm, title: e.target.value })}
                  className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Subtitle / Offer tag"
                  value={newBannerForm.subtitle}
                  onChange={(e) => setNewBannerForm({ ...newBannerForm, subtitle: e.target.value })}
                  className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Image URL (optional)"
                  value={newBannerForm.image_url}
                  onChange={(e) => setNewBannerForm({ ...newBannerForm, image_url: e.target.value })}
                  className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Link path (e.g. /catalog?category=Serums)"
                  value={newBannerForm.link_url}
                  onChange={(e) => setNewBannerForm({ ...newBannerForm, link_url: e.target.value })}
                  className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#003835] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Publish Banner
              </button>
            </form>

            {bannersList.length === 0 ? (
              <p className="text-xs text-[#6B7280] py-4">No promotional banners published yet.</p>
            ) : (
              <div className="divide-y divide-[#F3F4F6]">
                {bannersList.map((b) => (
                  <div key={b.id} className="py-3 flex items-center justify-between text-xs gap-3">
                    <div className="min-w-0">
                      <span className="font-semibold text-[#111827] block truncate">{b.title}</span>
                      {b.subtitle && <span className="text-[11px] text-[#6B7280] block truncate">{b.subtitle}</span>}
                      <span className="text-[10px] font-mono text-[#003835]">{b.link_url || '/catalog'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.admin.deleteBanner(b.id);
                        setBannersList((prev) => prev.filter((item) => item.id !== b.id));
                      }}
                      className="text-gray-400 hover:text-rose-600 p-1 shrink-0 cursor-pointer"
                      title="Delete Banner"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: RETURNS & REFUNDS */}
      {activeTab === 'returns' && (
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4">
          <h2 className="font-serif text-lg font-semibold text-[#111827]">
            Return Requests &amp; Refunds ({returnsList.length})
          </h2>
          {returnsList.length === 0 ? (
            <p className="text-xs text-[#6B7280] py-6">No return requests submitted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#F3F4F6] text-[#6B7280] uppercase text-[10px]">
                    <th className="pb-2">Order #</th>
                    <th className="pb-2">Reason</th>
                    <th className="pb-2">Refund Amount</th>
                    <th className="pb-2">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {returnsList.map((ret) => (
                    <tr key={ret.id}>
                      <td className="py-3 font-mono font-bold text-[#003835]">#{ret.order_number}</td>
                      <td className="py-3 text-[#374151]">{ret.reason}</td>
                      <td className="py-3 font-bold">{formatPrice(ret.refund_amount)}</td>
                      <td className="py-3">
                        <select
                          value={ret.status}
                          onChange={async (e) => {
                            try {
                              const updated = await api.admin.updateReturn(ret.id, e.target.value);
                              setReturnsList((prev) => prev.map((r) => (r.id === ret.id ? updated : r)));
                            } catch (err: any) {
                              alert(err?.message || 'Invalid return stage transition');
                            }
                          }}
                          className="bg-white border border-[#E5E7EB] rounded-lg px-2 py-1 text-xs font-semibold"
                        >
                          <option value="requested">Requested</option>
                          <option value="approved">Approved</option>
                          <option value="rejected">Rejected</option>
                          <option value="picked_up">Picked Up</option>
                          <option value="checked">Checked</option>
                          <option value="refunded">Refunded</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: CUSTOMERS */}
      {activeTab === 'customers' && (
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4">
          <h2 className="font-serif text-lg font-semibold text-[#111827]">
            Registered Customers ({customersList.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#F3F4F6] text-[#6B7280] uppercase text-[10px]">
                  <th className="pb-2">Customer</th>
                  <th className="pb-2">Phone</th>
                  <th className="pb-2">Orders</th>
                  <th className="pb-2">Account Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {customersList.map((c) => (
                  <tr key={c.uid}>
                    <td className="py-3">
                      <span className="font-semibold text-[#111827] block">{c.display_name}</span>
                      <span className="text-[11px] text-[#6B7280]">{c.email}</span>
                    </td>
                    <td className="py-3 text-[#374151]">{c.phone || '—'}</td>
                    <td className="py-3 font-semibold">{c.orders_count}</td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.admin.toggleCustomerActive(c.uid);
                          setCustomersList((prev) =>
                            prev.map((row) => (row.uid === c.uid ? { ...row, is_active: res.is_active } : row))
                          );
                        }}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${c.is_active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                      >
                        {c.is_active ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4">
          <h2 className="font-serif text-lg font-semibold text-[#111827]">
            Administrator Activity Audit Logs
          </h2>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-[#6B7280] py-6">No admin actions recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#F3F4F6] text-[#6B7280] uppercase text-[10px]">
                    <th className="pb-2">Time</th>
                    <th className="pb-2">Admin</th>
                    <th className="pb-2">Action</th>
                    <th className="pb-2">Target</th>
                    <th className="pb-2">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 text-[#6B7280]">{new Date(log.created_at).toLocaleString()}</td>
                      <td className="py-2.5 font-medium">{log.admin_email}</td>
                      <td className="py-2.5 font-mono text-[#003835] font-semibold">{log.action}</td>
                      <td className="py-2.5">{log.target_type} #{log.target_id}</td>
                      <td className="py-2.5 text-[#374151]">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
                {editingProductId ? 'Edit Product & Manage Photos' : 'Add Formulation to Catalog'}
              </h3>
              <button
                onClick={() => {
                  setIsAddProductOpen(false);
                  setEditingProductId(null);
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Brand *
                  </label>
                  <input
                    type="text"
                    value={newProd.brand || ''}
                    onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                    placeholder="e.g. Abib, ANUA, Skala"
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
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
                    {Array.from(
                      new Set([
                        'Skincare',
                        'Serums',
                        'Moisturizers',
                        'Cleansers',
                        'Sunscreen',
                        'Face Masks',
                        'Beauty Essentials',
                        ...categoriesList.map((c) => c.name).filter(Boolean),
                      ])
                    ).map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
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
                      className={`px-3 py-1 rounded-full transition-all cursor-pointer ${imageSourceMode === 'upload'
                        ? 'bg-[#003835] text-white shadow-2xs'
                        : 'text-[#374151] hover:text-[#003835]'
                        }`}
                    >
                      📁 Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageSourceMode('url')}
                      className={`px-3 py-1 rounded-full transition-all cursor-pointer ${imageSourceMode === 'url'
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
                      className={`relative rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition-all ${isDragging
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

              {/* FULL PRODUCT INFO FIELDS MATCHING EXCEL COLUMNS */}
              <div className="space-y-3 pt-2 border-t border-[#F3F4F6]">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={newProd.description || ''}
                    onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                    placeholder="Detailed product overview..."
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Key Benefits (one per line)
                    </label>
                    <textarea
                      rows={2}
                      value={(newProd.keyBenefits || []).join('\n')}
                      onChange={(e) =>
                        setNewProd({
                          ...newProd,
                          keyBenefits: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                        })
                      }
                      placeholder="Brightens dark spots&#10;Deep hydration"
                      className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Key Ingredients (comma separated)
                    </label>
                    <textarea
                      rows={2}
                      value={(newProd.ingredientsList || []).join(', ')}
                      onChange={(e) =>
                        setNewProd({
                          ...newProd,
                          ingredientsList: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                        })
                      }
                      placeholder="Glutathione, Niacinamide, Panthenol"
                      className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Suitable For (comma separated)
                    </label>
                    <input
                      type="text"
                      value={(newProd.skinType || []).join(', ')}
                      onChange={(e) =>
                        setNewProd({
                          ...newProd,
                          skinType: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                        })
                      }
                      placeholder="All Skin Types, Sensitive Skin"
                      className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      How to Use
                    </label>
                    <input
                      type="text"
                      value={newProd.usageDirections || ''}
                      onChange={(e) => setNewProd({ ...newProd, usageDirections: e.target.value })}
                      placeholder="Apply gently morning & evening"
                      className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Product Details (Specs, Quantity, Variant)
                  </label>
                  <textarea
                    rows={2}
                    value={newProd.productDetails || ''}
                    onChange={(e) => setNewProd({ ...newProd, productDetails: e.target.value })}
                    placeholder="Brand: Abib&#10;Variant: Vita Jelly&#10;Quantity: 60 patches"
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              {/* PRODUCT VARIANTS (SIZE / PRICE / STOCK) */}
              <div className="space-y-2.5 pt-2 border-t border-[#F3F4F6]">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#374151] flex items-center space-x-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#003835]" />
                    <span>Size / Shade Variants ({(newProd.variants || []).length})</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const current: ProductVariant[] = newProd.variants || [];
                      setNewProd({
                        ...newProd,
                        variants: [
                          ...current,
                          {
                            label: '30ml',
                            price: Number(newProd.price || 24),
                            stockCount: Number(newProd.stockCount ?? 25),
                          },
                        ],
                      });
                    }}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-[#E6F4F1] text-[#003835] text-[10px] font-bold hover:bg-[#CBD5E1]/40 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Variant</span>
                  </button>
                </div>

                {(newProd.variants || []).length > 0 && (
                  <div className="space-y-2 bg-[#F8FAFC] p-2.5 rounded-2xl border border-[#E5E7EB]">
                    {(newProd.variants || []).map((v, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5 items-center text-[11px]">
                        <input
                          type="text"
                          placeholder="e.g. 50ml / Shade 21"
                          value={v.label}
                          onChange={(e) => {
                            const updated = [...(newProd.variants || [])];
                            updated[idx] = { ...updated[idx], label: e.target.value };
                            setNewProd({ ...newProd, variants: updated });
                          }}
                          className="col-span-5 bg-white border border-[#E5E7EB] rounded-lg px-2 py-1 text-xs"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min={0.01}
                          placeholder="Price $"
                          value={v.price}
                          onChange={(e) => {
                            const updated = [...(newProd.variants || [])];
                            updated[idx] = { ...updated[idx], price: Number(e.target.value) };
                            setNewProd({ ...newProd, variants: updated });
                          }}
                          className="col-span-3 bg-white border border-[#E5E7EB] rounded-lg px-2 py-1 text-xs"
                        />
                        <input
                          type="number"
                          min={0}
                          placeholder="Stock"
                          value={v.stockCount}
                          onChange={(e) => {
                            const updated = [...(newProd.variants || [])];
                            updated[idx] = { ...updated[idx], stockCount: Number(e.target.value) };
                            setNewProd({ ...newProd, variants: updated });
                          }}
                          className="col-span-3 bg-white border border-[#E5E7EB] rounded-lg px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = (newProd.variants || []).filter((_, i) => i !== idx);
                            setNewProd({ ...newProd, variants: updated });
                          }}
                          className="col-span-1 text-gray-400 hover:text-rose-600 flex justify-center cursor-pointer"
                          title="Remove Variant"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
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

              <div className="pt-2 border-t border-[#F3F4F6] flex items-center justify-between font-bold text-sm text-[#111827]">
                <div>
                  <span>Total Amount:</span>
                  {(selectedOrder.refundStatus === 'pending' && !refundedOrderIds[selectedOrder.id]) && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api.admin.markOrderRefunded(Number(selectedOrder.id));
                          setRefundedOrderIds((prev) => ({ ...prev, [selectedOrder.id]: true }));
                          setSelectedOrder({ ...selectedOrder, refundStatus: 'refunded', paymentStatus: 'refunded' });
                        } catch (err: any) {
                          alert(err?.message || 'Unable to mark order refunded.');
                        }
                      }}
                      className="ml-3 px-3 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold cursor-pointer"
                    >
                      Mark Refunded
                    </button>
                  )}
                </div>
                <span className="text-[#003835]">
                  {formatPrice(selectedOrder.total, (selectedOrder.currencyCode as CurrencyCode) || 'USD', selectedOrder.exchangeRate)}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] space-y-2 pt-3">
                <span className="font-bold text-[#111827] block">Courier Tracking &amp; Dispatch</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Courier (e.g. Delhivery / BlueDart)"
                    value={trackingForm.courier_name}
                    onChange={(e) => setTrackingForm({ ...trackingForm, courier_name: e.target.value })}
                    className="bg-white border border-[#E5E7EB] rounded-xl px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Tracking Number"
                    value={trackingForm.tracking_number}
                    onChange={(e) => setTrackingForm({ ...trackingForm, tracking_number: e.target.value })}
                    className="bg-white border border-[#E5E7EB] rounded-xl px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <input
                  type="url"
                  placeholder="Tracking URL (optional)"
                  value={trackingForm.tracking_url}
                  onChange={(e) => setTrackingForm({ ...trackingForm, tracking_url: e.target.value })}
                  className="w-full bg-white border border-[#E5E7EB] rounded-xl px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await updateOrderStatus(selectedOrder.id, selectedOrder.orderStatus, trackingForm);
                    setSelectedOrder({
                      ...selectedOrder,
                      courierName: trackingForm.courier_name,
                      trackingNumber: trackingForm.tracking_number,
                      trackingUrl: trackingForm.tracking_url,
                    });
                  }}
                  className="px-4 py-1.5 rounded-full bg-[#003835] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Courier Tracking
                </button>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Expiry Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={newCoupon.expiresAt || ''}
                    onChange={(e) => setNewCoupon({ ...newCoupon, expiresAt: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Usage Limit (Optional)
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Unlimited"
                    value={newCoupon.usageLimit ?? ''}
                    onChange={(e) =>
                      setNewCoupon({
                        ...newCoupon,
                        usageLimit: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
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

      {/* MODAL: PICK PHOTO FROM STORED FOLDER (frontend/public/products/) */}
      {activeFolderPickerProdId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setActiveFolderPickerProdId(null)}
          />
          <div className="relative w-full max-w-2xl bg-white rounded-3xl p-6 shadow-2xl border border-[#E5E7EB] z-10 max-h-[85vh] flex flex-col space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-[#111827] flex items-center space-x-2">
                  <FolderOpen className="w-4 h-4 text-[#003835]" />
                  <span>Select Photo from Stored Folder</span>
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Reading images stored in <code className="font-mono text-[#003835]">{mediaFolderPath}</code>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveFolderPickerProdId(null)}
                className="text-gray-400 hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 gap-3 py-1">
              {mediaLibrary.map((file) => {
                const targetProd = products.find((p) => p.id === activeFolderPickerProdId);
                return (
                  <div
                    key={file.url}
                    className="border border-gray-200 rounded-xl p-2 bg-[#F8FAFC] flex flex-col justify-between space-y-2"
                  >
                    <div className="aspect-square bg-white rounded-lg p-1 flex items-center justify-center overflow-hidden">
                      <img
                        src={file.url}
                        alt={file.filename}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span
                      className="text-[10px] font-mono text-gray-600 truncate block"
                      title={file.filename}
                    >
                      {file.filename}
                    </span>
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!targetProd) return;
                          const realExisting = (targetProd.gallery || []).filter(
                            (u) => !isPlaceholderImage(u)
                          );
                          await updateProduct(targetProd.id, {
                            image: file.url,
                            gallery: Array.from(new Set([file.url, ...realExisting])),
                          });
                          setActiveFolderPickerProdId(null);
                        }}
                        className="w-full py-1 rounded-lg bg-[#0B1324] hover:bg-[#003835] text-white text-[10px] font-bold cursor-pointer"
                      >
                        Set as Cover
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!targetProd) return;
                          const realExisting = (targetProd.gallery || []).filter(
                            (u) => !isPlaceholderImage(u)
                          );
                          const cover = isPlaceholderImage(targetProd.image)
                            ? file.url
                            : targetProd.image;
                          await updateProduct(targetProd.id, {
                            image: cover,
                            gallery: Array.from(new Set([cover, ...realExisting, file.url])),
                          });
                          setActiveFolderPickerProdId(null);
                        }}
                        className="w-full py-1 rounded-lg bg-[#E6F4F1] text-[#003835] text-[10px] font-bold cursor-pointer"
                      >
                        + Add to Gallery
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: 1-CLICK LARGE-SCALE EXCEL (.XLSX + EMBEDDED PHOTOS) IMPORT */}
      {isExcelImportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => !isImportingExcel && setIsExcelImportOpen(false)}
          />
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-[#E5E7EB] z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F3F4F6]">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#111827]">
                  Bulk Import Catalog via Excel (.xlsx)
                </h3>
                <p className="text-[11px] text-[#6B7280]">
                  Import hundreds of products &amp; embedded column images in a single click.
                </p>
              </div>
              <button
                type="button"
                disabled={isImportingExcel}
                onClick={() => setIsExcelImportOpen(false)}
                className="text-gray-400 hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] text-[11px] space-y-2">
              <span className="font-bold text-[#003835] block">
                Supported Excel Columns (Standard Order):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'No.',
                  'Image (Embedded Photo / URL)',
                  'Brand',
                  'Product Name',
                  'Description',
                  'Key Benefits',
                  'Key Ingredients',
                  'Suitable For',
                  'How to Use',
                  'Product Details',
                ].map((col) => (
                  <span
                    key={col}
                    className="px-2 py-0.5 rounded-md bg-white border border-[#E5E7EB] text-[#374151] font-medium"
                  >
                    {col}
                  </span>
                ))}
              </div>
              <p className="text-[10px] text-[#6B7280]">
                Optional extra columns supported: <strong>Category</strong>, <strong>Price</strong>,{' '}
                <strong>Original Price</strong>, <strong>Stock</strong>, <strong>Volume</strong>.
              </p>
            </div>

            <label className="flex items-center space-x-2 text-xs text-[#374151] cursor-pointer">
              <input
                type="checkbox"
                checked={excelUpdateExisting}
                onChange={(e) => setExcelUpdateExisting(e.target.checked)}
                className="rounded border-gray-300 text-[#003835] focus:ring-[#003835]"
              />
              <span>
                Update existing products if <strong>Product Name</strong> already exists (recommended)
              </span>
            </label>

            {excelImportResult && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <div className="font-bold flex items-center space-x-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>Import Completed Successfully!</span>
                </div>
                <p>
                  New Created: <strong>{excelImportResult.imported}</strong> • Updated Existing:{' '}
                  <strong>{excelImportResult.updated}</strong> • Embedded Photos Extracted:{' '}
                  <strong>{excelImportResult.photos_extracted}</strong> • Skipped:{' '}
                  <strong>{excelImportResult.skipped}</strong>
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-[#F3F4F6]">
              <button
                type="button"
                onClick={() => api.products.downloadExcelTemplate().catch((err) => alert(err?.message || 'Download failed'))}
                className="px-4 py-2 rounded-full border border-[#CBD5E1] text-xs font-semibold text-[#003835] hover:bg-[#E6F4F1] transition-colors cursor-pointer"
              >
                Download Sample .xlsx Template
              </button>
              <button
                type="button"
                disabled={isImportingExcel}
                onClick={() => csvImportInputRef.current?.click()}
                className="px-5 py-2.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider shadow-xs flex items-center justify-center space-x-2 disabled:opacity-60 cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" />
                <span>{isImportingExcel ? 'Importing Catalog & Photos...' : 'Choose Excel (.xlsx / .csv) & Import'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADMIN CHANGE PASSWORD */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => !isUpdatingPw && setIsPasswordModalOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-[#E5E7EB] z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F3F4F6]">
              <h3 className="font-serif text-base font-bold text-[#111827] flex items-center space-x-2">
                <KeyRound className="w-4 h-4 text-[#003835]" />
                <span>Update Admin Password</span>
              </h3>
              <button
                type="button"
                disabled={isUpdatingPw}
                onClick={() => setIsPasswordModalOpen(false)}
                className="text-gray-400 hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {pwMessage && (
              <div
                className={`p-3 rounded-xl text-xs border ${
                  pwMessage.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {pwMessage.text}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setPwMessage(null);
                if (pwForm.newPassword.length < 8) {
                  setPwMessage({ type: 'error', text: 'New password must be at least 8 characters with letters and numbers.' });
                  return;
                }
                if (pwForm.newPassword !== pwForm.confirmPassword) {
                  setPwMessage({ type: 'error', text: 'New password and confirmation do not match.' });
                  return;
                }
                setIsUpdatingPw(true);
                try {
                  await api.auth.changePassword(pwForm.currentPassword, pwForm.newPassword);
                  setPwMessage({ type: 'success', text: 'Admin password updated securely!' });
                  setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                } catch (err: any) {
                  setPwMessage({ type: 'error', text: err?.message || 'Unable to update password.' });
                } finally {
                  setIsUpdatingPw(false);
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Current Password *
                </label>
                <input
                  type="password"
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  New Password * (min 8 chars, letters + numbers)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Confirm New Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPw}
                  className="px-5 py-2 rounded-full bg-[#003835] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60 cursor-pointer"
                >
                  {isUpdatingPw ? 'Saving...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
