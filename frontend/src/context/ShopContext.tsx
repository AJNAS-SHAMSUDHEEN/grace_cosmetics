import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Product, Order, OrderStatus, Coupon, CartItem, Address, PaymentMethod, PaymentStatus } from '../types';
import { PRODUCTS as INITIAL_PRODUCTS } from '../data/products';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { collection, addDoc, getDocs, doc, updateDoc, query, orderBy, Firestore } from 'firebase/firestore';

interface ShopContextType {
  products: Product[];
  orders: Order[];
  coupons: Coupon[];
  refreshProducts: () => Promise<void>;
  // Product actions (Admin)
  addProduct: (product: Omit<Product, 'id'>) => Promise<Product>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  bulkImportProducts: (items: Omit<Product, 'id'>[]) => Promise<number>;
  deleteProduct: (id: string) => Promise<void>;
  toggleStock: (id: string) => Promise<void>;
  // Order actions
  placeOrder: (data: {
    userId?: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: Address;
    items: CartItem[];
    subtotal: number;
    shippingFee: number;
    discount: number;
    total: number;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    couponCode?: string;
    notes?: string;
  }) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  getUserOrders: (userId?: string, email?: string) => Order[];
  getOrderById: (orderId: string) => Order | undefined;
  // Coupon actions
  applyCoupon: (code: string, subtotal: number) => { valid: boolean; discountAmount: number; message: string };
  addCoupon: (coupon: Coupon) => Promise<void>;
  deleteCoupon: (code: string) => Promise<void>;
  // Analytics
  analytics: {
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    processingOrdersCount: number;
  };
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

const LOCAL_PRODUCTS_KEY = 'grace_catalog_products_v2';
const LOCAL_ORDERS_KEY = 'grace_store_orders';
const LOCAL_COUPONS_KEY = 'grace_store_coupons';

const INITIAL_COUPONS: Coupon[] = [
  {
    code: 'GRACE10',
    discountPercent: 10,
    minOrder: 25,
    description: '10% off on all authentic skincare orders above $25',
    isActive: true,
  },
  {
    code: 'GLOW20',
    discountPercent: 20,
    minOrder: 50,
    description: '20% off on luxury glowing routines over $50',
    isActive: true,
  },
  {
    code: 'WELCOME15',
    discountPercent: 15,
    minOrder: 30,
    description: '15% off first order for new Grace Beauty members',
    isActive: true,
  },
];

const INITIAL_DEMO_ORDERS: Order[] = [
  {
    id: 'ord-1001',
    orderNumber: 'GBS-98241',
    userId: 'cust-101',
    customerName: 'Aisha Sharma',
    customerEmail: 'aisha.sharma@example.com',
    customerPhone: '+91 91234 56789',
    shippingAddress: {
      id: 'addr-cust-1',
      fullName: 'Aisha Sharma',
      phone: '+91 91234 56789',
      streetAddress: '702 Lotus Boulevard, Marine Drive',
      apartment: 'Tower B, 7th Floor',
      city: 'Kochi',
      state: 'Kerala',
      postalCode: '682011',
      country: 'India',
      isDefault: true,
    },
    items: [
      { product: INITIAL_PRODUCTS[1] || INITIAL_PRODUCTS[0], quantity: 1 },
      { product: INITIAL_PRODUCTS[2] || INITIAL_PRODUCTS[0], quantity: 1 },
    ],
    subtotal: 58,
    shippingFee: 0,
    discount: 5.8,
    total: 52.2,
    paymentMethod: 'card_test',
    paymentStatus: 'paid',
    orderStatus: 'delivered',
    couponCode: 'GRACE10',
    createdAt: '2026-11-20T10:14:00.000Z',
    updatedAt: '2026-11-23T15:30:00.000Z',
    estimatedDelivery: 'Nov 23, 2026',
  },
];

// Snake_case (FastAPI) -> CamelCase (React) Mappers
const mapApiProduct = (p: any): Product => ({
  id: String(p.id),
  name: p.name,
  subTitle: p.sub_title ?? p.subTitle ?? '',
  category: p.category || 'Skincare',
  price: Number(p.price ?? 0),
  originalPrice: p.original_price !== undefined && p.original_price !== null ? Number(p.original_price) : p.originalPrice,
  rating: Number(p.rating ?? 5.0),
  reviewCount: Number(p.review_count ?? p.reviewCount ?? 0),
  volume: p.volume || 'Standard Size',
  tag: p.tag || undefined,
  image: p.image || '/products/placeholder-abib.svg',
  gallery: Array.isArray(p.gallery) && p.gallery.length > 0 ? p.gallery : [p.image || '/products/placeholder-abib.svg'],
  description: p.description || '',
  shortDescription: p.short_description ?? p.shortDescription ?? '',
  keyBenefits: Array.isArray(p.key_benefits) ? p.key_benefits : p.keyBenefits || [],
  ingredientsList: Array.isArray(p.ingredients_list) ? p.ingredients_list : p.ingredientsList || [],
  activeCompounds: Array.isArray(p.active_compounds) ? p.active_compounds : p.activeCompounds || [],
  usageDirections: p.usage_directions ?? p.usageDirections ?? '',
  skinType: Array.isArray(p.skin_type) ? p.skin_type : p.skinType || ['All Skin Types'],
  texture: p.texture || '',
  inStock: p.in_stock ?? p.inStock ?? true,
  stockCount: Number(p.stock_count ?? p.stockCount ?? 50),
});

const toApiProductPayload = (p: Partial<Product>) => {
  const payload: Record<string, unknown> = {};
  if (p.name !== undefined) payload.name = p.name;
  if (p.subTitle !== undefined) payload.sub_title = p.subTitle;
  if (p.category !== undefined) payload.category = p.category;
  if (p.price !== undefined) payload.price = p.price;
  if (p.originalPrice !== undefined) payload.original_price = p.originalPrice;
  if (p.rating !== undefined) payload.rating = p.rating;
  if (p.reviewCount !== undefined) payload.review_count = p.reviewCount;
  if (p.volume !== undefined) payload.volume = p.volume;
  if (p.tag !== undefined) payload.tag = p.tag;
  if (p.image !== undefined) payload.image = p.image;
  if (p.gallery !== undefined) payload.gallery = p.gallery;
  if (p.description !== undefined) payload.description = p.description;
  if (p.shortDescription !== undefined) payload.short_description = p.shortDescription;
  if (p.keyBenefits !== undefined) payload.key_benefits = p.keyBenefits;
  if (p.ingredientsList !== undefined) payload.ingredients_list = p.ingredientsList;
  if (p.activeCompounds !== undefined) payload.active_compounds = p.activeCompounds;
  if (p.usageDirections !== undefined) payload.usage_directions = p.usageDirections;
  if (p.skinType !== undefined) payload.skin_type = p.skinType;
  if (p.texture !== undefined) payload.texture = p.texture;
  if (p.inStock !== undefined) payload.in_stock = p.inStock;
  if (p.stockCount !== undefined) payload.stock_count = p.stockCount;
  return payload;
};

const mapApiOrder = (o: any): Order => ({
  id: String(o.id),
  orderNumber: o.order_number || o.orderNumber,
  userId: o.user_id ?? o.userId,
  customerName: o.customer_name || o.customerName,
  customerEmail: o.customer_email || o.customerEmail,
  customerPhone: o.customer_phone || o.customerPhone,
  shippingAddress: o.shipping_address || o.shippingAddress,
  items: o.items || [],
  subtotal: Number(o.subtotal ?? 0),
  shippingFee: Number(o.shipping_fee ?? o.shippingFee ?? 0),
  discount: Number(o.discount ?? 0),
  total: Number(o.total ?? 0),
  paymentMethod: (o.payment_method || o.paymentMethod || 'card_test') as PaymentMethod,
  paymentStatus: (o.payment_status || o.paymentStatus || 'pending') as PaymentStatus,
  orderStatus: (o.order_status || o.orderStatus || 'processing') as OrderStatus,
  couponCode: o.coupon_code ?? o.couponCode,
  notes: o.notes,
  createdAt: o.created_at || o.createdAt || new Date().toISOString(),
  updatedAt: o.updated_at || o.updatedAt || new Date().toISOString(),
  estimatedDelivery: o.estimated_delivery || o.estimatedDelivery || '3-5 Business Days',
});

const mapApiCoupon = (c: any): Coupon => ({
  code: c.code,
  discountPercent: Number(c.discount_percent ?? c.discountPercent ?? 0),
  minOrder: Number(c.min_order ?? c.minOrder ?? 0),
  description: c.description || '',
  isActive: Boolean(c.is_active ?? c.isActive ?? true),
});

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAdmin } = useAuth();

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_PRODUCTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_ORDERS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return INITIAL_DEMO_ORDERS;
    } catch {
      return INITIAL_DEMO_ORDERS;
    }
  });

  const [coupons, setCoupons] = useState<Coupon[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_COUPONS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return INITIAL_COUPONS;
    } catch {
      return INITIAL_COUPONS;
    }
  });

  // Sync to localStorage cache
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(products));
    } catch (e) {
      console.warn('Failed to save products to localStorage', e);
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
    } catch (e) {
      console.warn('Failed to save orders to localStorage', e);
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_COUPONS_KEY, JSON.stringify(coupons));
    } catch (e) {
      console.warn('Failed to save coupons to localStorage', e);
    }
  }, [coupons]);

  const refreshProducts = useCallback(async () => {
    try {
      const remoteProducts = await api.products.getAll();
      if (Array.isArray(remoteProducts) && remoteProducts.length > 0) {
        setProducts(remoteProducts.map(mapApiProduct));
      }
    } catch {
      // Offline / backend not running -> keep local catalog
    }
  }, []);

  // Load live catalog & coupons from FastAPI on mount
  useEffect(() => {
    refreshProducts();
    api.coupons
      .getAll()
      .then((remoteCoupons) => {
        if (Array.isArray(remoteCoupons) && remoteCoupons.length > 0) {
          setCoupons(remoteCoupons.map(mapApiCoupon));
        }
      })
      .catch(() => {
        // Offline fallback
      });
  }, [refreshProducts]);

  // Load live orders from FastAPI whenever authenticated user changes (or Firebase fallback)
  useEffect(() => {
    const token = localStorage.getItem('grace_auth_token');
    if (token && user) {
      const loader = isAdmin ? api.orders.getAll() : api.orders.getMyOrders();
      loader
        .then((remoteOrders) => {
          if (Array.isArray(remoteOrders)) {
            setOrders(remoteOrders.map(mapApiOrder));
          }
        })
        .catch(() => {
          // Offline fallback
        });
      return;
    }

    if (isFirebaseConfigured && db) {
      const firestore = db;
      const fetchFirebaseOrders = async () => {
        try {
          const q = query(collection(firestore, 'orders'), orderBy('createdAt', 'desc'));
          const snapshot = await getDocs(q);
          if (!snapshot.empty) {
            const remoteOrders: Order[] = [];
            snapshot.forEach((docSnap) => {
              remoteOrders.push({ id: docSnap.id, ...docSnap.data() } as Order);
            });
            setOrders(remoteOrders);
          }
        } catch (e) {
          console.warn('Could not sync orders from Firestore', e);
        }
      };
      fetchFirebaseOrders();
    }
  }, [user, isAdmin]);

  // Admin Product Actions
  const addProduct = async (productData: Omit<Product, 'id'>): Promise<Product> => {
    try {
      const created = await api.products.create(toApiProductPayload(productData));
      const mapped = mapApiProduct(created);
      setProducts((prev) => [mapped, ...prev]);
      return mapped;
    } catch {
      // Offline fallback
    }

    const id = 'prod-' + Date.now();
    const newProduct: Product = {
      ...productData,
      id,
      rating: productData.rating || 5.0,
      reviewCount: productData.reviewCount || 1,
      inStock: productData.inStock !== false,
      stockCount: productData.stockCount ?? 50,
      activeCompounds: productData.activeCompounds || [],
      usageDirections: productData.usageDirections || 'Apply gently onto clean face morning and evening.',
      skinType: productData.skinType || ['All Skin Types'],
      texture: productData.texture || 'Silky Liquid',
    };

    setProducts((prev) => [newProduct, ...prev]);

    if (isFirebaseConfigured && db) {
      try {
        await addDoc(collection(db as Firestore, 'products'), newProduct);
      } catch (e) {
        console.warn('Error saving to Firestore:', e);
      }
    }

    return newProduct;
  };

  const updateProduct = async (id: string, updates: Partial<Product>): Promise<void> => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );

    try {
      const payload = toApiProductPayload(updates);
      if (Object.keys(payload).length > 0) {
        await api.products.update(id, payload);
      }
    } catch {
      // Offline fallback
    }

    if (isFirebaseConfigured && db) {
      try {
        const prodRef = doc(db as Firestore, 'products', id);
        await updateDoc(prodRef, updates);
      } catch (e) {
        console.warn('Error updating in Firestore:', e);
      }
    }
  };

  const bulkImportProducts = async (items: Omit<Product, 'id'>[]): Promise<number> => {
    try {
      const payload = items.map((item) => toApiProductPayload(item));
      const res = await api.products.bulkImport(payload);
      await refreshProducts();
      return res?.imported ?? items.length;
    } catch {
      // Offline fallback
    }

    const newOnes: Product[] = items.map((item, idx) => ({
      ...item,
      id: `excel-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}-${Date.now().toString().slice(-4)}-${idx}`,
      rating: item.rating || 4.9,
      reviewCount: item.reviewCount || 50,
      inStock: item.inStock !== false,
      stockCount: item.stockCount ?? 50,
      activeCompounds: item.activeCompounds || [],
      usageDirections: item.usageDirections || 'Apply gently as directed.',
      skinType: item.skinType || ['All Skin Types'],
      texture: item.texture || 'Original Formulation',
    }));

    setProducts((prev) => {
      const existingNames = new Set(prev.map((p) => p.name.toLowerCase().trim()));
      const filtered = newOnes.filter((p) => !existingNames.has(p.name.toLowerCase().trim()));
      return [...filtered, ...prev];
    });
    return newOnes.length;
  };

  const deleteProduct = async (id: string): Promise<void> => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    try {
      await api.products.delete(id);
    } catch {
      // Offline fallback
    }
  };

  const toggleStock = async (id: string) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, inStock: p.inStock === false ? true : false } : p
      )
    );
    try {
      await api.products.toggleStock(id);
    } catch {
      // Offline fallback
    }
  };

  // Order Placement
  const placeOrder = async (data: {
    userId?: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: Address;
    items: CartItem[];
    subtotal: number;
    shippingFee: number;
    discount: number;
    total: number;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    couponCode?: string;
    notes?: string;
  }): Promise<Order> => {
    try {
      const created = await api.orders.place({
        customer_name: data.customerName,
        customer_email: data.customerEmail,
        customer_phone: data.customerPhone,
        shipping_address: data.shippingAddress,
        items: data.items,
        subtotal: data.subtotal,
        shipping_fee: data.shippingFee,
        discount: data.discount,
        total: data.total,
        payment_method: data.paymentMethod,
        payment_status: data.paymentStatus,
        coupon_code: data.couponCode,
        notes: data.notes,
      });
      const mapped = mapApiOrder(created);
      setOrders((prev) => [mapped, ...prev]);
      return mapped;
    } catch {
      // Offline fallback
    }

    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const orderNumber = `GBS-${randomSuffix}`;
    const id = `ord-${Date.now()}`;
    const now = new Date();
    const deliveryDate = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);
    const estimatedDelivery = deliveryDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const newOrder: Order = {
      id,
      orderNumber,
      userId: data.userId,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      shippingAddress: data.shippingAddress,
      items: data.items,
      subtotal: data.subtotal,
      shippingFee: data.shippingFee,
      discount: data.discount,
      total: data.total,
      paymentMethod: data.paymentMethod,
      paymentStatus: data.paymentStatus,
      orderStatus: 'processing',
      couponCode: data.couponCode,
      notes: data.notes,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      estimatedDelivery,
    };

    setOrders((prev) => [newOrder, ...prev]);

    if (isFirebaseConfigured && db) {
      try {
        await addDoc(collection(db as Firestore, 'orders'), newOrder);
      } catch (e) {
        console.warn('Failed to add order to Firestore:', e);
      }
    }

    return newOrder;
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus): Promise<void> => {
    const updatedAt = new Date().toISOString();
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, orderStatus: status, updatedAt } : o))
    );

    if (/^\d+$/.test(String(orderId))) {
      try {
        await api.orders.updateStatus(Number(orderId), status);
      } catch {
        // Offline fallback
      }
    }

    if (isFirebaseConfigured && db) {
      try {
        const orderRef = doc(db as Firestore, 'orders', orderId);
        await updateDoc(orderRef, { orderStatus: status, updatedAt });
      } catch (e) {
        console.warn('Failed to update status in Firestore:', e);
      }
    }
  };

  const getUserOrders = (userId?: string, email?: string): Order[] => {
    return orders.filter((o) => {
      if (userId && o.userId === userId) return true;
      if (email && o.customerEmail.toLowerCase() === email.toLowerCase()) return true;
      return false;
    });
  };

  const getOrderById = (orderId: string): Order | undefined => {
    return orders.find((o) => o.id === orderId || o.orderNumber === orderId);
  };

  const applyCoupon = (
    code: string,
    subtotal: number
  ): { valid: boolean; discountAmount: number; message: string } => {
    const clean = code.trim().toUpperCase();
    const found = coupons.find((c) => c.code.toUpperCase() === clean && c.isActive);

    if (!found) {
      return { valid: false, discountAmount: 0, message: 'Invalid or expired coupon code.' };
    }

    if (subtotal < found.minOrder) {
      return {
        valid: false,
        discountAmount: 0,
        message: `This coupon requires a minimum subtotal of $${found.minOrder}.`,
      };
    }

    const discountAmount = Number(((subtotal * found.discountPercent) / 100).toFixed(2));
    return {
      valid: true,
      discountAmount,
      message: `Coupon applied: ${found.discountPercent}% off (-$${discountAmount})`,
    };
  };

  const addCoupon = async (coupon: Coupon) => {
    setCoupons((prev) => [...prev, coupon]);
    try {
      await api.coupons.create({
        code: coupon.code,
        discount_percent: coupon.discountPercent,
        min_order: coupon.minOrder,
        description: coupon.description,
        is_active: coupon.isActive,
      });
    } catch {
      // Offline fallback
    }
  };

  const deleteCoupon = async (code: string) => {
    setCoupons((prev) => prev.filter((c) => c.code.toUpperCase() !== code.toUpperCase()));
    try {
      await api.coupons.delete(code);
    } catch {
      // Offline fallback
    }
  };

  const analytics = {
    totalRevenue: Number(
      orders
        .filter((o) => o.orderStatus !== 'cancelled')
        .reduce((sum, o) => sum + o.total, 0)
        .toFixed(2)
    ),
    totalOrders: orders.length,
    totalProducts: products.length,
    processingOrdersCount: orders.filter((o) => o.orderStatus === 'processing').length,
  };

  return (
    <ShopContext.Provider
      value={{
        products,
        orders,
        coupons,
        refreshProducts,
        addProduct,
        updateProduct,
        bulkImportProducts,
        deleteProduct,
        toggleStock,
        placeOrder,
        updateOrderStatus,
        getUserOrders,
        getOrderById,
        applyCoupon,
        addCoupon,
        deleteCoupon,
        analytics,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return context;
};
