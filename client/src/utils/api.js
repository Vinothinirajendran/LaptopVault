import axios from 'axios';

export const laptopAPI = {
  getAll:      (p)      => axios.get('/laptops', { params: p }),
  getById:     (id)     => axios.get(`/laptops/${id}`),
  getStats:    ()       => axios.get('/laptops/stats'),
  create:      (d)      => axios.post('/laptops', d),
  update:      (id, d)  => axios.put(`/laptops/${id}`, d),
  delete:      (id)     => axios.delete(`/laptops/${id}`),
  adjustStock: (id, d)  => axios.patch(`/laptops/${id}/stock`, d),
};

export const salesAPI = {
  getAll:        (p)       => axios.get('/sales', { params: p }),
  getById:       (id)      => axios.get(`/sales/${id}`),
  getInvoice:    (id)      => axios.get(`/sales/${id}/invoice`),
  create:        (d)       => axios.post('/sales', d),
  processReturn: (id, d)   => axios.post(`/sales/${id}/return`, d),
};

export const analyticsAPI = {
  getDashboard: () => axios.get('/analytics/dashboard'),
  getForecast:  () => axios.get('/analytics/forecast'),
};

export const customerAPI = {
  getAll:  (p)      => axios.get('/customers', { params: p }),
  getById: (id)     => axios.get(`/customers/${id}`),
  create:  (d)      => axios.post('/customers', d),
  update:  (id, d)  => axios.put(`/customers/${id}`, d),
  delete:  (id)     => axios.delete(`/customers/${id}`),
};

export const supplierAPI = {
  getAll:  ()       => axios.get('/suppliers'),
  create:  (d)      => axios.post('/suppliers', d),
  update:  (id, d)  => axios.put(`/suppliers/${id}`, d),
  delete:  (id)     => axios.delete(`/suppliers/${id}`),
};

export const purchaseOrderAPI = {
  getAll:  (p)   => axios.get('/purchase-orders', { params: p }),
  create:  (d)   => axios.post('/purchase-orders', d),
  update:  (id, d) => axios.put(`/purchase-orders/${id}`, d),
  receive: (id)  => axios.patch(`/purchase-orders/${id}/receive`),
  cancel:  (id)  => axios.patch(`/purchase-orders/${id}/cancel`),
};

export const discountAPI = {
  getAll:   ()       => axios.get('/discounts'),
  create:   (d)      => axios.post('/discounts', d),
  update:   (id, d)  => axios.put(`/discounts/${id}`, d),
  delete:   (id)     => axios.delete(`/discounts/${id}`),
  validate: (d)      => axios.post('/discounts/validate', d),
};

export const notificationAPI = {
  getAll:     () => axios.get('/notifications'),
  readAll:    () => axios.patch('/notifications/read-all'),
  readOne:    (id) => axios.patch(`/notifications/${id}/read`),
  checkStock: () => axios.post('/notifications/check-stock'),
};

export const reportAPI = {
  getSales:     (p)         => axios.get('/reports/sales', { params: p }),
  getInventory: (p)         => axios.get('/reports/inventory', { params: p }),
  getCustomers: (p)         => axios.get('/reports/customers', { params: p }),
  exportCSV:    (type, p)   => axios.get(`/reports/${type}`, { params: { ...p, format:'csv' }, responseType:'blob' }),
};

export default axios;