// بيانات تجريبية للمنتجات
let products = [
    {
        id: 1,
        name: 'منتج 1',
        productionDate: '2024-01-01',
        expiryDate: '2024-12-31',
        quantity: 100,
        purchasePrice: 50,
        sellingPrice: 75,
        minQuantity: 20,
        maxQuantity: 200,
        sales: 30,
        barcode: '123456789',
        sector: 'صناعي'
    },
    {
        id: 2,
        name: 'منتج 2',
        productionDate: '2024-02-01',
        expiryDate: '2024-11-30',
        quantity: 15,
        purchasePrice: 30,
        sellingPrice: 45,
        minQuantity: 10,
        maxQuantity: 100,
        sales: 50,
        barcode: '987654321',
        sector: 'تجاري'
    },
    {
        id: 3,
        name: 'منتج 3',
        productionDate: '2024-01-15',
        expiryDate: '2024-10-30',
        quantity: 5,
        purchasePrice: 100,
        sellingPrice: 150,
        minQuantity: 8,
        maxQuantity: 50,
        sales: 20,
        barcode: '555555555',
        sector: 'الكترونيات'
    }
];

let transactions = [];
let debts = [];
let invoices = [];

// نظام إدارة المخزون
const InventoryManager = {
    // حفظ البيانات
    saveData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    },

    // تحميل البيانات
    loadData(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    },

    // إظهار إشعار
    showNotification(message, type = 'info') {
        const notificationArea = document.getElementById('notificationArea');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas ${this.getIcon(type)}"></i>
            <span>${message}</span>
        `;
        
        notificationArea.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    },

    getIcon(type) {
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            info: 'fa-info-circle'
        };
        return icons[type] || 'fa-info-circle';
    },

    // تحديث الإحصائيات
    updateStats() {
        document.getElementById('totalProducts').textContent = products.length;
        
        const lowStock = products.filter(p => p.quantity <= p.minQuantity).length;
        document.getElementById('lowStockProducts').textContent = lowStock;
        
        const today = new Date().toDateString();
        const todaySales = transactions
            .filter(t => t.type === 'sale' && new Date(t.date).toDateString() === today)
            .reduce((sum, t) => sum + t.total, 0);
        document.getElementById('todaySales').textContent = todaySales;
        
        const totalDebts = debts.reduce((sum, d) => sum + d.remaining, 0);
        document.getElementById('totalDebts').textContent = totalDebts;
    }
};

// تبديل الصفحات
function showLogin() {
    document.getElementById('loginPage').classList.add('active-page');
    document.getElementById('registerPage').classList.remove('active-page');
    document.getElementById('appPage').classList.remove('active-page');
}

function showRegister() {
    document.getElementById('loginPage').classList.remove('active-page');
    document.getElementById('registerPage').classList.add('active-page');
    document.getElementById('appPage').classList.remove('active-page');
}

function showForgotPassword() {
    InventoryManager.showNotification('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني', 'info');
}

// تسجيل الدخول
document.getElementById('loginForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    document.getElementById('loginPage').classList.remove('active-page');
    document.getElementById('appPage').classList.add('active-page');
    loadProductsTable();
    loadProductSelect();
    InventoryManager.updateStats();
    InventoryManager.showNotification('مرحباً بك في نظام SIMS', 'success');
});

// تسجيل الخروج
function logout() {
    document.getElementById('appPage').classList.remove('active-page');
    document.getElementById('loginPage').classList.add('active-page');
    InventoryManager.showNotification('تم تسجيل الخروج بنجاح', 'info');
}

// إظهار الصفحات داخل التطبيق
function showPage(pageId) {
    document.querySelectorAll('.content-page').forEach(page => {
        page.style.display = 'none';
    });
    
    document.getElementById(pageId).style.display = 'block';
    
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    event.currentTarget.classList.add('active');
    
    // تحميل البيانات حسب الصفحة
    switch(pageId) {
        case 'dashboard':
            loadProductsTable();
            InventoryManager.updateStats();
            break;
        case 'sellProduct':
            loadProductSelect();
            break;
        case 'forecast':
            loadForecast();
            break;
        case 'economicOrder':
            calculateEconomicOrder();
            break;
        case 'transactions':
            loadTransactions();
            break;
        case 'debts':
            loadDebts();
            break;
        case 'invoices':
            loadInvoices('daily');
            break;
    }
}

// تحميل جدول المنتجات
function loadProductsTable() {
    const tbody = document.getElementById('productsTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    // ترتيب أبجدي
    products.sort((a, b) => a.name.localeCompare(b.name, 'ar')).forEach(product => {
        const status = getStockStatus(product.quantity, product.minQuantity);
        const rop = calculateROP(product);
        const eoq = calculateEOQ(product);
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.name}</td>
            <td>${product.productionDate}</td>
            <td>${product.expiryDate}</td>
            <td><span class="status-${status.class}">${status.text}</span></td>
            <td>${eoq}</td>
            <td>${product.minQuantity}</td>
            <td>${rop}</td>
            <td>${product.purchasePrice}</td>
            <td>${product.sellingPrice}</td>
            <td>${product.quantity}</td>
            <td>${product.sales || 0}</td>
        `;
        tbody.appendChild(row);
    });
}

// حساب حالة المخزون
function getStockStatus(quantity, minQuantity) {
    if (quantity <= minQuantity * 0.3) {
        return { class: 'critical', text: 'حرج' };
    } else if (quantity <= minQuantity) {
        return { class: 'medium', text: 'متوسط' };
    } else {
        return { class: 'good', text: 'جيد' };
    }
}

// حساب الكمية الاقتصادية
function calculateEOQ(product) {
    const annualDemand = (product.sales || 10) * 12;
    const orderingCost = 50;
    const holdingCost = 10;
    return Math.round(Math.sqrt((2 * annualDemand * orderingCost) / holdingCost));
}

// حساب ROP
function calculateROP(product) {
    const dailyDemand = (product.sales || 10) / 30;
    const leadTime = 5;
    const safetyStock = product.minQuantity * 0.2;
    return Math.round(dailyDemand * leadTime + safetyStock);
}

// توليد باركود
function generateBarcode() {
    const barcode = Math.random().toString().substr(2, 12);
    document.getElementById('barcode').value = barcode;
}

// إضافة منتج
document.getElementById('addProductForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const newProduct = {
        id: products.length + 1,
        name: document.getElementById('productName').value,
        quantity: parseInt(document.getElementById('productQuantity').value),
        productionDate: document.getElementById('productionDate').value,
        expiryDate: document.getElementById('expiryDate').value,
        purchasePrice: parseFloat(document.getElementById('purchasePrice').value),
        sellingPrice: parseFloat(document.getElementById('sellingPrice').value),
        minQuantity: parseInt(document.getElementById('minQuantity').value),
        maxQuantity: parseInt(document.getElementById('maxQuantity').value),
        barcode: document.getElementById('barcode').value || Math.random().toString().substr(2, 12),
        sales: 0
    };
    
    products.push(newProduct);
    InventoryManager.saveData('products', products);
    loadProductsTable();
    loadProductSelect();
    InventoryManager.updateStats();
    InventoryManager.showNotification('تم إضافة المنتج بنجاح', 'success');
    
    this.reset();
});

// تحميل قائمة المنتجات للبيع
function loadProductSelect() {
    const select = document.getElementById('productSelect');
    if (!select) return;
    
    select.innerHTML = '<option value="">اختر منتج...</option>';
    products.forEach(product => {
        const option = document.createElement('option');
        option.value = product.id;
        option.textContent = `${product.name} (متوفر: ${product.quantity})`;
        select.appendChild(option);
    });
}

// تحميل تفاصيل المنتج للبيع
function loadProductDetails() {
    const productId = document.getElementById('productSelect').value;
    if (!productId) return;
    
    const product = products.find(p => p.id == productId);
    if (product) {
        document.getElementById('sellPrice').value = product.sellingPrice;
        document.getElementById('remainingQuantity').value = product.quantity;
    }
}

// حساب المتبقي بعد البيع
function calculateRemaining() {
    const productId = document.getElementById('productSelect').value;
    const quantity = parseInt(document.getElementById('sellQuantity').value) || 0;
    
    const product = products.find(p => p.id == productId);
    if (product) {
        const remaining = product.quantity - quantity;
        document.getElementById('remainingQuantity').value = remaining >= 0 ? remaining : 0;
    }
}

// بيع منتج
document.getElementById('sellForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const productId = document.getElementById('productSelect').value;
    const quantity = parseInt(document.getElementById('sellQuantity').value);
    
    if (!productId) {
        InventoryManager.showNotification('الرجاء اختيار منتج', 'error');
        return;
    }
    
    const product = products.find(p => p.id == productId);
    
    if (quantity > product.quantity) {
        InventoryManager.showNotification('الكمية المطلوبة غير متوفرة', 'error');
        return;
    }
    
    // تحديث الكمية
    product.quantity -= quantity;
    product.sales = (product.sales || 0) + quantity;
    
    // تسجيل المعاملة
    const transaction = {
        id: Date.now(),
        productId: product.id,
        productName: product.name,
        quantity: quantity,
        price: product.sellingPrice,
        total: quantity * product.sellingPrice,
        type: 'sale',
        date: new Date().toISOString()
    };
    
    transactions.push(transaction);
    
    // تسجيل الدين إذا كان هناك باقي
    if (document.getElementById('remainingAmount')) {
        const remaining = parseFloat(document.getElementById('remainingAmount').value) || 0;
        if (remaining > 0) {
            debts.push({
                id: Date.now(),
                transactionId: transaction.id,
                productName: product.name,
                quantity: quantity,
                total: transaction.total,
                paid: transaction.total - remaining,
                remaining: remaining,
                date: transaction.date
            });
        }
    }
    
    InventoryManager.saveData('products', products);
    InventoryManager.saveData('transactions', transactions);
    InventoryManager.saveData('debts', debts);
    
    loadProductsTable();
    loadProductSelect();
    InventoryManager.updateStats();
    InventoryManager.showNotification('تمت عملية البيع بنجاح', 'success');
    
    this.reset();
});

// تحميل التنبؤات
function loadForecast() {
    const tbody = document.getElementById('forecastTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    const lowStockProducts = products
        .filter(p => p.quantity <= p.minQuantity)
        .sort((a, b) => a.quantity / a.minQuantity - b.quantity / b.minQuantity);
    
    lowStockProducts.forEach(product => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.name}</td>
            <td><span class="status-critical">منخفض</span></td>
            <td>${product.quantity}</td>
            <td>${calculateDaysRemaining(product)}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="preparePurchase(${product.id})">
                    <i class="fas fa-shopping-cart"></i> شراء
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// حساب الأيام المتبقية
function calculateDaysRemaining(product) {
    if (!product.expiryDate) return 'غير محدد';
    
    const today = new Date();
    const expiry = new Date(product.expiryDate);
    const diffTime = expiry - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays > 0 ? `${diffDays} يوم` : 'منتهي الصلاحية';
}

// حساب الكمية الاقتصادية
function calculateEconomicOrder() {
    if (products.length === 0) return;
    
    const totalMin = products.reduce((sum, p) => sum + p.minQuantity, 0);
    const totalMax = products.reduce((sum, p) => sum + p.maxQuantity, 0);
    const avgROP = products.reduce((sum, p) => sum + calculateROP(p), 0) / products.length;
    
    document.getElementById('minLimitDisplay').textContent = totalMin;
    document.getElementById('maxLimitDisplay').textContent = totalMax;
    document.getElementById('ropDisplay').textContent = Math.round(avgROP);
    
    const tbody = document.getElementById('remainingDaysBody');
    if (tbody) {
        tbody.innerHTML = '';
        products.forEach(product => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${product.name}</td>
                <td>${calculateDaysRemaining(product)}</td>
            `;
            tbody.appendChild(row);
        });
    }
}

// تحميل المعاملات
function loadTransactions() {
    const tbody = document.getElementById('transactionsTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    transactions.slice().reverse().forEach(trans => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${new Date(trans.date).toLocale