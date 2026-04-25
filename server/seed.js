const mongoose = require('mongoose');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/laptop_showroom';

const User = require('./models/User');
const Laptop = require('./models/Laptop');
const Customer = require('./models/Customer');
const Supplier = require('./models/Supplier');
const Sale = require('./models/Sale');
const PurchaseOrder = require('./models/PurchaseOrder');
const Discount = require('./models/Discount');
const Notification = require('./models/Notification');

const suppliers = [
  { name:'TechDistrib India Pvt Ltd', contactPerson:'Ramesh Gupta', email:'ramesh@techdistrib.in', phone:'+91 98765 43210', city:'Delhi', gstin:'07AAPFT0939F1ZV', brands:['Apple','Dell','HP'], paymentTerms:'Net 30', rating:5 },
  { name:'Digital World Distributors', contactPerson:'Priya Mehta', email:'priya@digitalworld.in', phone:'+91 87654 32109', city:'Mumbai', gstin:'27AAPFU0939F1ZV', brands:['Lenovo','Asus','Acer'], paymentTerms:'Net 45', rating:4 },
  { name:'GamingGear Solutions', contactPerson:'Arun Kumar', email:'arun@gaminggear.in', phone:'+91 76543 21098', city:'Bangalore', gstin:'29AAPFV0939F1ZV', brands:['MSI','Razer','Asus'], paymentTerms:'Net 30', rating:4 },
  { name:'Samsung Enterprise Sales', contactPerson:'Lee Min Ho', email:'leeminho@samsung.in', phone:'+91 65432 10987', city:'Chennai', gstin:'33AAPFW0939F1ZV', brands:['Samsung','Microsoft'], paymentTerms:'Net 60', rating:5 },
];

const laptops = [
  { name:'MacBook Pro 14', brand:'Apple', model:'MNW83HN/A', sku:'APL-MBP14-M2', category:'Ultrabook', warranty:'1 Year', specs:{processor:'Apple M2 Pro 10-core',ram:'16GB Unified',storage:'512GB SSD',display:'14.2" Liquid Retina XDR',gpu:'16-core GPU',battery:'18 hrs',os:'macOS Ventura',weight:'1.61 kg'}, pricing:{costPrice:145000,sellingPrice:179900,discount:0}, inventory:{quantity:8,minStockLevel:3,location:'Main Showroom'} },
  { name:'MacBook Air 15', brand:'Apple', model:'MQKR3HN/A', sku:'APL-MBA15-M2', category:'Ultrabook', warranty:'1 Year', specs:{processor:'Apple M2 8-core',ram:'8GB Unified',storage:'256GB SSD',display:'15.3" Liquid Retina',gpu:'10-core GPU',battery:'18 hrs',os:'macOS Sonoma',weight:'1.51 kg'}, pricing:{costPrice:98000,sellingPrice:119900,discount:5}, inventory:{quantity:12,minStockLevel:4,location:'Main Showroom'} },
  { name:'XPS 15', brand:'Dell', model:'9530-IN', sku:'DEL-XPS15-I7', category:'Business', warranty:'1 Year', specs:{processor:'Intel Core i7-13700H',ram:'16GB DDR5',storage:'512GB NVMe SSD',display:'15.6" OLED Touch',gpu:'NVIDIA RTX 4060',battery:'13 hrs',os:'Windows 11 Home',weight:'1.86 kg'}, pricing:{costPrice:110000,sellingPrice:139990,discount:5}, inventory:{quantity:5,minStockLevel:2,location:'Main Showroom'} },
  { name:'Inspiron 15', brand:'Dell', model:'3520-IN', sku:'DEL-INS15-I5', category:'Budget', warranty:'1 Year', specs:{processor:'Intel Core i5-1235U',ram:'8GB DDR4',storage:'512GB SSD',display:'15.6" FHD WVA',gpu:'Intel Iris Xe',battery:'8 hrs',os:'Windows 11 Home',weight:'1.65 kg'}, pricing:{costPrice:42000,sellingPrice:52990,discount:8}, inventory:{quantity:18,minStockLevel:5,location:'Store Room'} },
  { name:'ROG Strix G15', brand:'Asus', model:'G513RC-HN065W', sku:'ASU-ROG15-R7', category:'Gaming', warranty:'1 Year', specs:{processor:'AMD Ryzen 7 6800H',ram:'16GB DDR5',storage:'512GB NVMe SSD',display:'15.6" FHD 144Hz',gpu:'NVIDIA RTX 3050',battery:'7 hrs',os:'Windows 11 Home',weight:'2.0 kg'}, pricing:{costPrice:72000,sellingPrice:89990,discount:8}, inventory:{quantity:10,minStockLevel:4,location:'Gaming Section'} },
  { name:'TUF Gaming F15', brand:'Asus', model:'FX506HF-HN024W', sku:'ASU-TUF15-I5', category:'Gaming', warranty:'1 Year', specs:{processor:'Intel Core i5-11400H',ram:'8GB DDR4',storage:'512GB SSD',display:'15.6" FHD 144Hz',gpu:'NVIDIA RTX 2050',battery:'6 hrs',os:'Windows 11 Home',weight:'2.3 kg'}, pricing:{costPrice:58000,sellingPrice:72990,discount:10}, inventory:{quantity:7,minStockLevel:3,location:'Gaming Section'} },
  { name:'Pavilion 15', brand:'HP', model:'EH3025TX', sku:'HP-PAV15-I5', category:'Budget', warranty:'1 Year', specs:{processor:'Intel Core i5-1235U',ram:'8GB DDR4',storage:'512GB SSD',display:'15.6" FHD IPS',gpu:'Intel Iris Xe',battery:'8 hrs',os:'Windows 11 Home',weight:'1.75 kg'}, pricing:{costPrice:42000,sellingPrice:54990,discount:10}, inventory:{quantity:15,minStockLevel:5,location:'Main Showroom'} },
  { name:'Spectre x360 14', brand:'HP', model:'EW0097TU', sku:'HP-SPX360-I7', category:'2-in-1', warranty:'1 Year', specs:{processor:'Intel Core i7-1255U',ram:'16GB LPDDR5',storage:'512GB SSD',display:'13.5" OLED Touch',gpu:'Intel Iris Xe',battery:'17 hrs',os:'Windows 11 Pro',weight:'1.36 kg'}, pricing:{costPrice:118000,sellingPrice:149990,discount:5}, inventory:{quantity:4,minStockLevel:2,location:'Premium Section'} },
  { name:'ThinkPad X1 Carbon Gen 11', brand:'Lenovo', model:'21HM0054IN', sku:'LEN-X1C-I7', category:'Business', warranty:'3 Years', specs:{processor:'Intel Core i7-1365U',ram:'16GB LPDDR5',storage:'512GB SSD',display:'14" IPS Anti-glare',gpu:'Intel Iris Xe',battery:'15 hrs',os:'Windows 11 Pro',weight:'1.12 kg'}, pricing:{costPrice:105000,sellingPrice:129990,discount:5}, inventory:{quantity:6,minStockLevel:2,location:'Business Section'} },
  { name:'IdeaPad Slim 5', brand:'Lenovo', model:'82XF004DIN', sku:'LEN-IDS5-R5', category:'Budget', warranty:'1 Year', specs:{processor:'AMD Ryzen 5 7530U',ram:'16GB DDR4',storage:'512GB SSD',display:'14" FHD IPS',gpu:'AMD Radeon',battery:'10 hrs',os:'Windows 11 Home',weight:'1.46 kg'}, pricing:{costPrice:45000,sellingPrice:58990,discount:7}, inventory:{quantity:20,minStockLevel:6,location:'Main Showroom'} },
  { name:'Katana GF66', brand:'MSI', model:'12UC-887IN', sku:'MSI-KAT66-I5', category:'Gaming', warranty:'1 Year', specs:{processor:'Intel Core i5-12450H',ram:'8GB DDR4',storage:'512GB NVMe SSD',display:'15.6" FHD 144Hz',gpu:'NVIDIA RTX 3050',battery:'6 hrs',os:'Windows 11 Home',weight:'1.86 kg'}, pricing:{costPrice:58000,sellingPrice:74990,discount:7}, inventory:{quantity:7,minStockLevel:3,location:'Gaming Section'} },
  { name:'Swift 3', brand:'Acer', model:'SF314-512', sku:'ACR-SWF3-I5', category:'Ultrabook', warranty:'1 Year', specs:{processor:'Intel Core i5-1240P',ram:'8GB LPDDR4X',storage:'512GB SSD',display:'14" FHD IPS',gpu:'Intel Iris Xe',battery:'10 hrs',os:'Windows 11 Home',weight:'1.25 kg'}, pricing:{costPrice:48000,sellingPrice:62990,discount:5}, inventory:{quantity:9,minStockLevel:3,location:'Main Showroom'} },
  { name:'Nitro 5', brand:'Acer', model:'AN515-58', sku:'ACR-NIT5-I5', category:'Gaming', warranty:'1 Year', specs:{processor:'Intel Core i5-12500H',ram:'8GB DDR4',storage:'512GB SSD',display:'15.6" FHD 144Hz',gpu:'NVIDIA RTX 3050',battery:'7 hrs',os:'Windows 11 Home',weight:'2.5 kg'}, pricing:{costPrice:55000,sellingPrice:69990,discount:8}, inventory:{quantity:11,minStockLevel:4,location:'Gaming Section'} },
  { name:'Galaxy Book3 Pro', brand:'Samsung', model:'NP960XFG', sku:'SAM-GBK3-I7', category:'Ultrabook', warranty:'1 Year', specs:{processor:'Intel Core i7-1360P',ram:'16GB LPDDR5',storage:'512GB NVMe SSD',display:'14" Dynamic AMOLED 2X',gpu:'Intel Iris Xe',battery:'22 hrs',os:'Windows 11 Home',weight:'1.17 kg'}, pricing:{costPrice:112000,sellingPrice:139990,discount:5}, inventory:{quantity:3,minStockLevel:2,location:'Premium Section'} },
  { name:'Surface Laptop 5', brand:'Microsoft', model:'RBH-00028', sku:'MSF-SFL5-I5', category:'Business', warranty:'1 Year', specs:{processor:'Intel Core i5-1245U',ram:'8GB LPDDR5',storage:'256GB SSD',display:'13.5" PixelSense Touch',gpu:'Intel Iris Xe',battery:'17 hrs',os:'Windows 11 Home',weight:'1.27 kg'}, pricing:{costPrice:85000,sellingPrice:106990,discount:5}, inventory:{quantity:4,minStockLevel:2,location:'Premium Section'} },
  { name:'Blade 15', brand:'Razer', model:'RZ09-0421', sku:'RAZ-BLD15-I7', category:'Gaming', warranty:'1 Year', specs:{processor:'Intel Core i7-12800H',ram:'16GB DDR5',storage:'1TB NVMe SSD',display:'15.6" QHD 240Hz',gpu:'NVIDIA RTX 3070 Ti',battery:'5 hrs',os:'Windows 11 Home',weight:'2.01 kg'}, pricing:{costPrice:185000,sellingPrice:229990,discount:0}, inventory:{quantity:2,minStockLevel:1,location:'Premium Section'} },
];

const customers = [
  { name:'Rajesh Kumar', email:'rajesh.kumar@gmail.com', phone:'+91 98765 43210', city:'Chennai', address:'12 Anna Nagar, Chennai', totalPurchases:3, totalSpent:389870, loyaltyPoints:3898 },
  { name:'Priya Sharma', email:'priya.sharma@outlook.com', phone:'+91 87654 32109', city:'Mumbai', address:'45 Bandra West, Mumbai', totalPurchases:2, totalSpent:269890, loyaltyPoints:2698 },
  { name:'Arun Patel', email:'arun.patel@yahoo.com', phone:'+91 76543 21098', city:'Ahmedabad', address:'8 Satellite Road, Ahmedabad', totalPurchases:1, totalSpent:89990, loyaltyPoints:899 },
  { name:'Sneha Reddy', email:'sneha.reddy@gmail.com', phone:'+91 65432 10987', city:'Hyderabad', address:'23 Jubilee Hills, Hyderabad', totalPurchases:4, totalSpent:524960, loyaltyPoints:5249 },
  { name:'Vikram Singh', email:'vikram.singh@gmail.com', phone:'+91 54321 09876', city:'Delhi', address:'67 Connaught Place, Delhi', totalPurchases:2, totalSpent:219980, loyaltyPoints:2199 },
  { name:'Ananya Menon', email:'ananya.menon@gmail.com', phone:'+91 43210 98765', city:'Bangalore', address:'34 Koramangala, Bangalore', totalPurchases:1, totalSpent:179900, loyaltyPoints:1799 },
  { name:'Rohit Joshi', email:'rohit.joshi@gmail.com', phone:'+91 32109 87654', city:'Pune', address:'15 Hinjewadi, Pune', totalPurchases:3, totalSpent:234970, loyaltyPoints:2349 },
  { name:'Kavya Nair', email:'kavya.nair@gmail.com', phone:'+91 21098 76543', city:'Kochi', address:'78 MG Road, Kochi', totalPurchases:1, totalSpent:74990, loyaltyPoints:749 },
  { name:'Suresh Babu', email:'suresh.babu@gmail.com', phone:'+91 10987 65432', city:'Coimbatore', address:'9 RS Puram, Coimbatore', totalPurchases:2, totalSpent:127980, loyaltyPoints:1279 },
  { name:'Meera Iyer', email:'meera.iyer@gmail.com', phone:'+91 98765 12345', city:'Chennai', address:'56 Velachery, Chennai', totalPurchases:1, totalSpent:62990, loyaltyPoints:629 },
];

// ✅ All dates use current year + 1 so they never expire
const now = new Date();
const nextYear = new Date(now.getFullYear() + 1, 11, 31); // Dec 31 next year
const startOfYear = new Date(now.getFullYear(), 0, 1);    // Jan 1 this year
const midYear = new Date(now.getFullYear(), 5, 30);       // Jun 30 this year (past - for expired example)

const discounts = [
  { code:'SAVE10', description:'10% off on all laptops', type:'percentage', value:10, minOrderValue:50000, maxDiscount:15000, usageLimit:100, usedCount:23, validFrom:startOfYear, validUntil:nextYear, isActive:true },
  { code:'FLAT5000', description:'Flat Rs.5000 off on orders above Rs.1 Lakh', type:'flat', value:5000, minOrderValue:100000, usageLimit:50, usedCount:12, validFrom:startOfYear, validUntil:nextYear, isActive:true },
  { code:'GAMING15', description:'15% off on Gaming laptops', type:'percentage', value:15, minOrderValue:60000, maxDiscount:20000, usageLimit:30, usedCount:8, validFrom:startOfYear, validUntil:nextYear, isActive:true },
  { code:'NEWUSER', description:'Welcome discount for new customers', type:'flat', value:2000, minOrderValue:30000, usageLimit:200, usedCount:67, validFrom:startOfYear, validUntil:nextYear, isActive:true },
  { code:'SUMMER20', description:'Summer sale 20% off (expired)', type:'percentage', value:20, minOrderValue:80000, maxDiscount:25000, usageLimit:25, usedCount:25, validFrom:new Date(now.getFullYear()-1,4,1), validUntil:midYear, isActive:false },
];

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  await Promise.all([User.deleteMany({}),Laptop.deleteMany({}),Customer.deleteMany({}),Supplier.deleteMany({}),Sale.deleteMany({}),PurchaseOrder.deleteMany({}),Discount.deleteMany({}),Notification.deleteMany({})]);
  console.log('Cleared existing data');

  const admin = await User.create({ name:'Admin User', email:'admin@laptopvault.com', password:'admin123', role:'admin' });
  const manager = await User.create({ name:'Store Manager', email:'manager@laptopvault.com', password:'manager123', role:'manager' });
  const staff = await User.create({ name:'Sales Staff', email:'staff@laptopvault.com', password:'staff123', role:'staff' });
  console.log('Users created');

  const createdSuppliers = await Supplier.insertMany(suppliers);
  console.log('Suppliers created:', createdSuppliers.length);

  const laptopsWithSupplier = laptops.map((l,i) => ({ ...l, supplier:createdSuppliers[i % createdSuppliers.length]._id, addedBy:admin._id }));
  const createdLaptops = await Laptop.insertMany(laptopsWithSupplier);
  console.log('Laptops created:', createdLaptops.length);

  const createdCustomers = await Customer.insertMany(customers.map(c => ({ ...c, addedBy:admin._id })));
  console.log('Customers created:', createdCustomers.length);

  await Discount.insertMany(discounts.map(d => ({ ...d, createdBy:admin._id })));
  console.log('Discounts created — valid until:', nextYear.toDateString());

  // Sales — spread across last 6 months
  const salesData = [];
  const monthOffsets = [5,4,3,2,1,0];
  const salesPerMonth = [4,6,5,8,7,9];
  let invoiceCount = 1;

  for (let m = 0; m < monthOffsets.length; m++) {
    for (let s = 0; s < salesPerMonth[m]; s++) {
      const laptop = createdLaptops[Math.floor(Math.random() * createdLaptops.length)];
      const customer = createdCustomers[Math.floor(Math.random() * createdCustomers.length)];
      const quantity = Math.floor(Math.random() * 2) + 1;
      const unitPrice = laptop.pricing.sellingPrice * (1 - laptop.pricing.discount / 100);
      const total = unitPrice * quantity;
      const taxAmount = total * 0.18;
      const totalAmount = total + taxAmount;
      const saleDate = new Date();
      saleDate.setMonth(saleDate.getMonth() - monthOffsets[m]);
      saleDate.setDate(Math.floor(Math.random() * 28) + 1);
      const methods = ['Cash','Card','UPI','Bank Transfer','EMI'];
      salesData.push({
        invoiceNumber: 'INV-' + now.getFullYear() + '-' + String(invoiceCount++).padStart(4,'0'),
        customer: { ref:customer._id, name:customer.name, email:customer.email, phone:customer.phone },
        items: [{ laptop:laptop._id, laptopName:laptop.brand+' '+laptop.name, sku:laptop.sku, quantity, unitPrice, discount:laptop.pricing.discount, total }],
        subtotal:total, couponDiscount:0, taxRate:18, taxAmount, totalAmount,
        paymentMethod: methods[Math.floor(Math.random() * methods.length)],
        paymentStatus: 'Paid',
        soldBy: [admin._id,manager._id,staff._id][Math.floor(Math.random()*3)],
        createdAt: saleDate, updatedAt: saleDate
      });
    }
  }
  await Sale.insertMany(salesData);
  console.log('Sales created:', salesData.length);

  await PurchaseOrder.insertMany([
    { poNumber:'PO-'+now.getFullYear()+'-0001', supplier:createdSuppliers[0]._id, supplierName:createdSuppliers[0].name, items:[{laptop:createdLaptops[0]._id,laptopName:'Apple MacBook Pro 14',sku:'APL-MBP14-M2',quantity:5,unitCost:145000,total:725000},{laptop:createdLaptops[1]._id,laptopName:'Apple MacBook Air 15',sku:'APL-MBA15-M2',quantity:8,unitCost:98000,total:784000}], subtotal:1509000, taxAmount:0, totalAmount:1509000, status:'Received', receivedDate:new Date(), expectedDelivery:new Date(), createdBy:admin._id },
    { poNumber:'PO-'+now.getFullYear()+'-0002', supplier:createdSuppliers[1]._id, supplierName:createdSuppliers[1].name, items:[{laptop:createdLaptops[8]._id,laptopName:'Lenovo ThinkPad X1 Carbon',sku:'LEN-X1C-I7',quantity:4,unitCost:105000,total:420000}], subtotal:420000, taxAmount:0, totalAmount:420000, status:'Ordered', expectedDelivery:new Date(Date.now()+7*24*60*60*1000), createdBy:manager._id },
    { poNumber:'PO-'+now.getFullYear()+'-0003', supplier:createdSuppliers[2]._id, supplierName:createdSuppliers[2].name, items:[{laptop:createdLaptops[4]._id,laptopName:'Asus ROG Strix G15',sku:'ASU-ROG15-R7',quantity:6,unitCost:72000,total:432000}], subtotal:432000, taxAmount:0, totalAmount:432000, status:'Draft', expectedDelivery:new Date(Date.now()+14*24*60*60*1000), createdBy:admin._id },
  ]);
  console.log('Purchase Orders created');

  await Notification.insertMany([
    { type:'low_stock', title:'Low Stock Alert', message:'Razer Blade 15 has only 2 units left', severity:'warning' },
    { type:'low_stock', title:'Low Stock Alert', message:'Samsung Galaxy Book3 Pro has only 3 units left', severity:'warning' },
    { type:'po_received', title:'Purchase Order Received', message:'PO received from TechDistrib India. Stock updated.', severity:'success' },
    { type:'new_sale', title:'New Sale Recorded', message:'Invoice recorded successfully', severity:'success' },
    { type:'system', title:'Welcome to LaptopVault', message:'Sample data loaded. All coupons valid until '+nextYear.toDateString(), severity:'info' },
  ]);
  console.log('Notifications created');

  console.log('\n===== SEED COMPLETE =====');
  console.log('Active coupon codes:');
  console.log('  SAVE10   -> 10% off (min order Rs.50,000)');
  console.log('  FLAT5000 -> Rs.5000 off (min order Rs.1,00,000)');
  console.log('  GAMING15 -> 15% off (min order Rs.60,000)');
  console.log('  NEWUSER  -> Rs.2000 off (min order Rs.30,000)');
  console.log('\nLogin credentials:');
  console.log('  Admin   -> admin@laptopvault.com   / admin123');
  console.log('  Manager -> manager@laptopvault.com / manager123');
  console.log('  Staff   -> staff@laptopvault.com   / staff123');
  console.log('=========================\n');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => { console.error('Seed failed:', err.message); mongoose.disconnect(); process.exit(1); });