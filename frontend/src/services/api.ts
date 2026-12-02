/**
 * Grace Beauty Store - FastAPI REST Client
 * Connects the React Vite frontend with the FastAPI backend at http://localhost:8000/api
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('grace_auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const api = {
  // Authentication & Profile
  auth: {
    async register(data: { email: string; password: string; display_name: string; phone?: string }) {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Registration failed');
      const json = await res.json();
      if (json.access_token) localStorage.setItem('grace_auth_token', json.access_token);
      return json;
    },

    async login(email: string, password: string) {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Login failed');
      const json = await res.json();
      if (json.access_token) localStorage.setItem('grace_auth_token', json.access_token);
      return json;
    },

    async getMe() {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },

    async updateProfile(updates: { display_name?: string; phone?: string }) {
      const res = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error('Failed to update profile');
      return res.json();
    },

    logout() {
      localStorage.removeItem('grace_auth_token');
    },

    async addAddress(address: any) {
      const res = await fetch(`${API_BASE_URL}/auth/addresses`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(address),
      });
      if (!res.ok) throw new Error('Failed to save address');
      return res.json();
    },

    async deleteAddress(addressId: string) {
      const res = await fetch(`${API_BASE_URL}/auth/addresses/${addressId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to delete address');
      return true;
    },

    async setDefaultAddress(addressId: string) {
      const res = await fetch(`${API_BASE_URL}/auth/addresses/${addressId}/default`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to set default address');
      return res.json();
    },
  },

  // Products & Formulations
  products: {
    async getAll(params?: { category?: string; search?: string; min_price?: number; max_price?: number; sort_by?: string }) {
      const query = new URLSearchParams();
      if (params?.category && params.category !== 'All') query.set('category', params.category);
      if (params?.search) query.set('search', params.search);
      if (params?.min_price) query.set('min_price', params.min_price.toString());
      if (params?.max_price) query.set('max_price', params.max_price.toString());
      if (params?.sort_by) query.set('sort_by', params.sort_by);

      const res = await fetch(`${API_BASE_URL}/products?${query.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch products');
      return res.json();
    },

    async getById(productId: string) {
      const res = await fetch(`${API_BASE_URL}/products/${productId}`);
      if (!res.ok) throw new Error('Product not found');
      return res.json();
    },

    async uploadImage(file: File, productId?: string): Promise<{ url: string; filename: string; storage_folder?: string }> {
      const formData = new FormData();
      formData.append('file', file);
      const token = localStorage.getItem('grace_auth_token');
      const query = productId ? `?product_id=${encodeURIComponent(productId)}` : '';
      const res = await fetch(`${API_BASE_URL}/products/upload-image${query}`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Failed to upload image');
      return res.json();
    },

    async getReviews(productId: string) {
      const res = await fetch(`${API_BASE_URL}/products/${productId}/reviews`);
      if (!res.ok) throw new Error('Failed to fetch reviews');
      return res.json();
    },

    async addReview(productId: string, data: { rating: number; comment: string; user_name?: string }) {
      const res = await fetch(`${API_BASE_URL}/products/${productId}/reviews`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ product_id: productId, ...data }),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Failed to submit review');
      return res.json();
    },

    async bulkImport(items: any[]) {
      const res = await fetch(`${API_BASE_URL}/products/bulk-import`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(items),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Failed to bulk import');
      return res.json();
    },

    async getMediaLibrary(): Promise<{
      storage_folder: string;
      public_url_prefix: string;
      total: number;
      files: { filename: string; url: string; size_kb: number }[];
    }> {
      const res = await fetch(`${API_BASE_URL}/products/media-library`);
      if (!res.ok) throw new Error('Failed to load stored media library');
      return res.json();
    },

    async create(productData: any) {
      const res = await fetch(`${API_BASE_URL}/products`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(productData),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Failed to create product');
      return res.json();
    },

    async update(productId: string, updates: any) {
      const res = await fetch(`${API_BASE_URL}/products/${productId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error('Failed to update product');
      return res.json();
    },

    async toggleStock(productId: string) {
      const res = await fetch(`${API_BASE_URL}/products/${productId}/stock`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to toggle stock');
      return res.json();
    },

    async delete(productId: string) {
      const res = await fetch(`${API_BASE_URL}/products/${productId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to delete product');
      return true;
    },
  },

  // Orders & Checkout
  orders: {
    async place(orderData: any) {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(orderData),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Failed to place order');
      return res.json();
    },

    async getMyOrders() {
      const res = await fetch(`${API_BASE_URL}/orders/my`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to fetch orders');
      return res.json();
    },

    async getById(orderId: string) {
      const res = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Order not found');
      return res.json();
    },

    async getAll(params?: { status?: string; search?: string }) {
      const query = new URLSearchParams();
      if (params?.status) query.set('status_filter', params.status);
      if (params?.search) query.set('search', params.search);

      const res = await fetch(`${API_BASE_URL}/orders?${query.toString()}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to fetch orders');
      return res.json();
    },

    async updateStatus(orderId: number, status: string) {
      const res = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ order_status: status }),
      });
      if (!res.ok) throw new Error('Failed to update order status');
      return res.json();
    },
  },

  // Coupons
  coupons: {
    async getAll() {
      const res = await fetch(`${API_BASE_URL}/coupons`);
      if (!res.ok) throw new Error('Failed to fetch coupons');
      return res.json();
    },

    async validate(code: string, subtotal: number) {
      const res = await fetch(`${API_BASE_URL}/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal }),
      });
      if (!res.ok) throw new Error('Failed to validate coupon');
      return res.json();
    },

    async create(couponData: any) {
      const res = await fetch(`${API_BASE_URL}/coupons`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(couponData),
      });
      if (!res.ok) throw new Error('Failed to create coupon');
      return res.json();
    },

    async delete(code: string) {
      const res = await fetch(`${API_BASE_URL}/coupons/${code}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to delete coupon');
      return true;
    },
  },

  // Admin Analytics
  admin: {
    async getAnalytics() {
      const res = await fetch(`${API_BASE_URL}/admin/analytics`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to fetch analytics');
      return res.json();
    },
  },
};
