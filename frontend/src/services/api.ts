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

async function parseErrorDetail(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body?.detail === 'string') return body.detail;
    if (Array.isArray(body?.detail) && body.detail[0]?.msg) return body.detail[0].msg;
  } catch {
    // ignore non-json responses
  }
  return fallback;
}

function handleUnauthorizedIfAuthenticated(res: Response) {
  if (res.status === 401 && localStorage.getItem('grace_auth_token')) {
    localStorage.removeItem('grace_auth_token');
    window.dispatchEvent(new CustomEvent('grace:auth-expired'));
  }
}

export const api = {
  // Authentication & Profile
  auth: {
    async register(data: { email: string; password: string; display_name: string; phone?: string }) {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Registration failed'));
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
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Login failed'));
      const json = await res.json();
      if (json.access_token) localStorage.setItem('grace_auth_token', json.access_token);
      return json;
    },

    async requestOtp(phone: string) {
      const res = await fetch(`${API_BASE_URL}/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to send OTP'));
      return res.json();
    },

    async verifyOtp(phone: string, code: string, displayName?: string) {
      const res = await fetch(`${API_BASE_URL}/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code, ...(displayName ? { display_name: displayName } : {}) }),
      });
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Invalid OTP code'));
      const json = await res.json();
      if (json.access_token) localStorage.setItem('grace_auth_token', json.access_token);
      return json;
    },

    async forgotPassword(email: string) {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to request password reset'));
      return res.json();
    },

    async resetPassword(email: string, code: string, newPassword: string) {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, new_password: newPassword }),
      });
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to reset password'));
      return res.json();
    },

    async getMe() {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch profile'));
      return res.json();
    },

    async updateProfile(updates: { display_name?: string; phone?: string }) {
      const res = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to update profile'));
      return res.json();
    },

    async changePassword(currentPassword: string, newPassword: string) {
      const res = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to change password'));
      return res.json();
    },

    async logout() {
      const token = localStorage.getItem('grace_auth_token');
      localStorage.removeItem('grace_auth_token');
      if (token) {
        try {
          await fetch(`${API_BASE_URL}/auth/logout`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          });
        } catch {
          // best-effort token revocation
        }
      }
    },

    async addAddress(address: any) {
      const res = await fetch(`${API_BASE_URL}/auth/addresses`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(address),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to save address'));
      return res.json();
    },

    async updateAddress(addressId: string, address: any) {
      const res = await fetch(`${API_BASE_URL}/auth/addresses/${addressId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(address),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to update address'));
      return res.json();
    },

    async deleteAddress(addressId: string) {
      const res = await fetch(`${API_BASE_URL}/auth/addresses/${addressId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to delete address'));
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

    async bulkImportExcel(
      file: File,
      updateExisting = true
    ): Promise<{
      imported: number;
      updated: number;
      skipped: number;
      photos_extracted: number;
      total_processed: number;
      message: string;
    }> {
      const formData = new FormData();
      formData.append('file', file);
      const token = localStorage.getItem('grace_auth_token');
      const res = await fetch(
        `${API_BASE_URL}/products/bulk-import-excel?update_existing=${updateExisting ? 'true' : 'false'}`,
        {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData,
        }
      );
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to import Excel catalog'));
      return res.json();
    },

    async downloadExcelTemplate() {
      const res = await fetch(`${API_BASE_URL}/products/excel-template`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to download template'));
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'grace_catalog_template.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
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
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to place order'));
      return res.json();
    },

    async getMyOrders() {
      const res = await fetch(`${API_BASE_URL}/orders/my`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch orders'));
      return res.json();
    },

    async getById(orderId: string) {
      const res = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Order not found'));
      return res.json();
    },

    async track(orderNumber: string, contact: string) {
      const query = new URLSearchParams({ contact });
      const res = await fetch(
        `${API_BASE_URL}/orders/track/${encodeURIComponent(orderNumber)}?${query.toString()}`
      );
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Could not find matching order'));
      return res.json();
    },

    async getAll(params?: { status?: string; search?: string }) {
      const query = new URLSearchParams();
      if (params?.status) query.set('status_filter', params.status);
      if (params?.search) query.set('search', params.search);

      const res = await fetch(`${API_BASE_URL}/orders?${query.toString()}`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch orders'));
      return res.json();
    },

    async updateStatus(
      orderId: number,
      status: string,
      tracking?: { courier_name?: string; tracking_number?: string; tracking_url?: string }
    ) {
      const res = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ order_status: status, ...(tracking || {}) }),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to update order status'));
      return res.json();
    },

    async cancel(orderId: number) {
      const res = await fetch(`${API_BASE_URL}/orders/${orderId}/cancel`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Could not cancel order'));
      return res.json();
    },

    async getInvoice(orderId: number) {
      const res = await fetch(`${API_BASE_URL}/orders/${orderId}/invoice`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Could not load invoice'));
      return res.json();
    },

    async requestReturn(orderId: number, reason: string) {
      const res = await fetch(`${API_BASE_URL}/orders/${orderId}/return`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ reason }),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Could not submit return request'));
      return res.json();
    },

    async getMyReturns() {
      const res = await fetch(`${API_BASE_URL}/orders/returns/my`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Could not fetch returns'));
      return res.json();
    },
  },

  // Shopping Cart
  cart: {
    async get() {
      const res = await fetch(`${API_BASE_URL}/cart`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch cart'));
      return res.json();
    },

    async replace(items: { product_id: string; quantity: number; selected_volume?: string }[]) {
      const res = await fetch(`${API_BASE_URL}/cart`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ items }),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to save cart'));
      return res.json();
    },

    async merge(items: { product_id: string; quantity: number; selected_volume?: string }[]) {
      const res = await fetch(`${API_BASE_URL}/cart/merge`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ items }),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to merge cart'));
      return res.json();
    },

    async clear() {
      const res = await fetch(`${API_BASE_URL}/cart`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      return res.ok;
    },
  },

  // Coupons
  coupons: {
    async getAll() {
      const res = await fetch(`${API_BASE_URL}/coupons`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch coupons'));
      return res.json();
    },

    async validate(code: string, subtotal: number) {
      const res = await fetch(`${API_BASE_URL}/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal }),
      });
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to validate coupon'));
      return res.json();
    },

    async create(couponData: any) {
      const res = await fetch(`${API_BASE_URL}/coupons`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(couponData),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to create coupon'));
      return res.json();
    },

    async delete(code: string) {
      const res = await fetch(`${API_BASE_URL}/coupons/${code}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to delete coupon'));
      return true;
    },
  },

  // Payments (Test Mode)
  payments: {
    async createSession(orderId: number, provider = 'test_gateway') {
      const res = await fetch(`${API_BASE_URL}/payments/create-session`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ order_id: orderId, provider }),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Could not initialize payment session'));
      return res.json();
    },

    async verify(payload: {
      order_id: number;
      gateway_order_id: string;
      gateway_payment_id: string;
      signature: string;
      outcome?: 'paid' | 'failed';
    }) {
      const res = await fetch(`${API_BASE_URL}/payments/verify`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Payment verification failed'));
      return res.json();
    },
  },

  // Admin Analytics & Operations
  admin: {
    async getAnalytics() {
      const res = await fetch(`${API_BASE_URL}/admin/analytics`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch analytics'));
      return res.json();
    },

    async getReturns() {
      const res = await fetch(`${API_BASE_URL}/admin/returns`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch returns'));
      return res.json();
    },

    async updateReturn(returnId: number, status: string, admin_notes?: string) {
      const res = await fetch(`${API_BASE_URL}/admin/returns/${returnId}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status, ...(admin_notes !== undefined ? { admin_notes } : {}) }),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to update return'));
      return res.json();
    },

    async getCustomers(search?: string) {
      const q = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await fetch(`${API_BASE_URL}/admin/customers${q}`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch customers'));
      return res.json();
    },

    async toggleCustomerActive(uid: string) {
      const res = await fetch(`${API_BASE_URL}/admin/customers/${uid}/toggle-active`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to update customer account'));
      return res.json();
    },

    async getAuditLogs(limit = 50) {
      const res = await fetch(`${API_BASE_URL}/admin/audit-logs?limit=${limit}`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch audit logs'));
      return res.json();
    },

    async getCategories() {
      const res = await fetch(`${API_BASE_URL}/categories`);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch categories'));
      return res.json();
    },

    async getPublicBanners() {
      const res = await fetch(`${API_BASE_URL}/banners`);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch banners'));
      return res.json();
    },

    async createCategory(data: { name: string; description?: string }) {
      const res = await fetch(`${API_BASE_URL}/admin/categories`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to create category'));
      return res.json();
    },

    async deleteCategory(categoryId: number) {
      const res = await fetch(`${API_BASE_URL}/admin/categories/${categoryId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to delete category'));
      return true;
    },

    async getBanners() {
      const res = await fetch(`${API_BASE_URL}/admin/banners`, {
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to fetch banners'));
      return res.json();
    },

    async createBanner(data: { title: string; subtitle?: string; image_url: string; link_url?: string }) {
      const res = await fetch(`${API_BASE_URL}/admin/banners`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to create banner'));
      return res.json();
    },

    async deleteBanner(bannerId: number) {
      const res = await fetch(`${API_BASE_URL}/admin/banners/${bannerId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to delete banner'));
      return true;
    },

    async markOrderRefunded(orderId: number) {
      const res = await fetch(`${API_BASE_URL}/admin/orders/${orderId}/mark-refunded`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      handleUnauthorizedIfAuthenticated(res);
      if (!res.ok) throw new Error(await parseErrorDetail(res, 'Failed to mark order refunded'));
      return res.json();
    },
  },
};
