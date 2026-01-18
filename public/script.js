// =============================================
// CARA E-commerce Frontend JavaScript
// =============================================

// API Base URL
const API_URL = '';

// =============================================
// AUTH MANAGEMENT
// =============================================

class AuthManager {
    constructor() {
        this.user = null;
        this.token = null;
        this.init();
    }

    init() {
        this.token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');
        if (userData) {
            try {
                this.user = JSON.parse(userData);
            } catch (e) {
                this.user = null;
            }
        }
        this.updateNavbar();
    }

    isLoggedIn() {
        return !!this.token && !!this.user;
    }

    getUser() {
        return this.user;
    }

    getToken() {
        return this.token;
    }

    async login(email, password) {
        const response = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();

        if (data.success) {
            this.token = data.token;
            this.user = data.user;
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            this.updateNavbar();
        }
        return data;
    }

    async register(name, email, password, phone) {
        const response = await fetch(`${API_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, phone })
        });
        const data = await response.json();

        if (data.success) {
            this.token = data.token;
            this.user = data.user;
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            this.updateNavbar();
        }
        return data;
    }

    async logout() {
        try {
            await fetch(`${API_URL}/api/auth/logout`, { method: 'POST' });
        } catch (e) {
            // Ignore errors
        }
        this.token = null;
        this.user = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('cara_cart');
        this.updateNavbar();
        window.location.href = 'index.html';
    }

    updateNavbar() {
        const navbar = document.getElementById('navbar');
        if (!navbar) return;

        // Find signin/signup link (the main auth link in navbar)
        const signinLink = navbar.querySelector('a[href="login.html"]');
        const loginLink = navbar.querySelector('a[href="login.html"]');

        if (this.isLoggedIn()) {
            // Replace the signin/login link with user dropdown
            const authLink = signinLink || loginLink;
            if (authLink) {
                const li = authLink.parentElement;
                li.innerHTML = `
                    <a href="#" class="user-dropdown-toggle" onclick="toggleUserMenu(event)">
                        <i class="fas fa-user-circle"></i> ${this.user.name.split(' ')[0]}
                    </a>
                    <div class="user-dropdown" id="user-dropdown">
                        <a href="profile.html"><i class="fas fa-user"></i> My Profile</a>
                        <a href="orders.html"><i class="fas fa-box"></i> My Orders</a>
                        <a href="#" onclick="auth.logout(); return false;"><i class="fas fa-sign-out-alt"></i> Logout</a>
                    </div>
                `;
            }
        } else {
            // If not logged in, ensure signin link shows
            const userDropdown = navbar.querySelector('.user-dropdown-toggle');
            if (userDropdown) {
                const li = userDropdown.parentElement;
                li.innerHTML = '<a href="login.html">Login</a>';
            }
        }
    }

    // Redirect to login with a pending action
    redirectToLogin(pendingAction) {
        if (pendingAction) {
            localStorage.setItem('pendingAction', JSON.stringify(pendingAction));
        }
        window.location.href = 'login.html';
    }

    // Check and execute pending action after login
    async executePendingAction() {
        if (!this.isLoggedIn()) return;
        const pending = localStorage.getItem('pendingAction');
        if (pending) {
            localStorage.removeItem('pendingAction');
            try {
                const action = JSON.parse(pending);
                if (action.type === 'addToCart') {
                    // Wait a bit for cart to initialize
                    setTimeout(async () => {
                        await cart.addToCart(action.productId, action.quantity, action.size, action.productData);
                    }, 500);
                }
            } catch (e) {
                console.log('Could not execute pending action');
            }
        }
    }
}

// Toggle user dropdown menu
function toggleUserMenu(event) {
    event.preventDefault();
    const dropdown = document.getElementById('user-dropdown');
    if (dropdown) {
        dropdown.classList.toggle('show');
    }
}

// Close dropdown when clicking outside
document.addEventListener('click', function (e) {
    const dropdown = document.getElementById('user-dropdown');
    const toggle = document.querySelector('.user-dropdown-toggle');
    if (dropdown && toggle && !toggle.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.classList.remove('show');
    }
});

// Initialize auth manager
const auth = new AuthManager();

// =============================================
// CART MANAGEMENT (Requires Login)
// =============================================

class CartManager {
    constructor() {
        this.cart = { items: [], totalAmount: 0, totalItems: 0 };
        this.init();
    }

    async init() {
        if (auth.isLoggedIn()) {
            await this.fetchCart();
        }
        this.updateCartUI();
        // Execute any pending actions after login
        auth.executePendingAction();
    }

    async fetchCart() {
        if (!auth.isLoggedIn()) {
            this.cart = { items: [], totalAmount: 0, totalItems: 0 };
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/cart`, {
                headers: {
                    'Authorization': `Bearer ${auth.getToken()}`
                }
            });

            // Handle invalid/expired token
            if (response.status === 401) {
                this.handleAuthError();
                return;
            }

            const data = await response.json();
            if (data.success) {
                this.cart = data.data;
            }
        } catch (error) {
            console.log('Error fetching cart:', error);
            this.cart = { items: [], totalAmount: 0, totalItems: 0 };
        }
    }

    // Handle auth errors (expired/invalid token)
    handleAuthError() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        auth.token = null;
        auth.user = null;
        auth.updateNavbar();
        this.cart = { items: [], totalAmount: 0, totalItems: 0 };
        this.showNotification('Session expired. Please login again.', 'info');
    }

    async addToCart(productId, quantity = 1, size = 'M', productData = null) {
        // Check if user is logged in
        if (!auth.isLoggedIn()) {
            // Store pending action and redirect to login
            auth.redirectToLogin({
                type: 'addToCart',
                productId,
                quantity,
                size,
                productData
            });
            return false;
        }

        try {
            const response = await fetch(`${API_URL}/api/cart/add`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${auth.getToken()}`
                },
                body: JSON.stringify({ productId, quantity, size })
            });

            // Handle invalid/expired token
            if (response.status === 401) {
                this.handleAuthError();
                return false;
            }

            const data = await response.json();

            if (data.success) {
                this.cart = data.data;
                this.updateCartUI();
                this.showNotification('✓ Added to cart!', 'success');
                return true;
            } else {
                this.showNotification(data.message || 'Failed to add to cart', 'error');
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            this.showNotification('Error adding to cart', 'error');
        }
        return false;
    }

    async updateQuantity(productId, quantity, size = 'M') {
        if (!auth.isLoggedIn()) {
            this.showNotification('Please login to update cart', 'error');
            return false;
        }

        try {
            const response = await fetch(`${API_URL}/api/cart/update`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${auth.getToken()}`
                },
                body: JSON.stringify({ productId, quantity, size })
            });
            const data = await response.json();

            if (data.success) {
                this.cart = data.data;
                this.updateCartUI();
                return true;
            }
        } catch (error) {
            console.error('Error updating cart:', error);
        }
        return false;
    }

    async removeFromCart(productId, size = 'M') {
        if (!auth.isLoggedIn()) {
            this.showNotification('Please login to update cart', 'error');
            return false;
        }

        try {
            const response = await fetch(`${API_URL}/api/cart/remove/${productId}?size=${size}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${auth.getToken()}`
                }
            });
            const data = await response.json();

            if (data.success) {
                this.cart = data.data;
                this.updateCartUI();
                this.showNotification('Item removed', 'info');
                return true;
            }
        } catch (error) {
            console.error('Error removing from cart:', error);
        }
        return false;
    }

    async clearCart() {
        if (!auth.isLoggedIn()) return;

        try {
            const response = await fetch(`${API_URL}/api/cart/clear`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${auth.getToken()}`
                }
            });
            const data = await response.json();

            if (data.success) {
                this.cart = { items: [], totalAmount: 0, totalItems: 0 };
                this.updateCartUI();
            }
        } catch (error) {
            console.error('Error clearing cart:', error);
        }
    }

    updateCartUI() {
        // Update cart count in navbar (both desktop and mobile)
        const cartCountElements = document.querySelectorAll('.cart-count');
        const count = this.cart.totalItems || 0;

        cartCountElements.forEach(el => {
            el.textContent = count;
            // Always show count badge if it exists, CSS handles positioning
            el.style.display = count > 0 ? 'flex' : 'none';
        });

        // Update cart page if on cart page
        if (document.getElementById('cart-items')) {
            this.renderCartPage();
        }
    }

    renderCartPage() {
        const cartItemsContainer = document.getElementById('cart-items');
        const cartTotalElement = document.getElementById('cart-total');
        const emptyCartMessage = document.getElementById('empty-cart');
        const cartContent = document.getElementById('cart-content');

        if (!cartItemsContainer) return;

        // Check if logged in
        if (!auth.isLoggedIn()) {
            if (cartContent) cartContent.style.display = 'none';
            if (emptyCartMessage) {
                emptyCartMessage.style.display = 'block';
                emptyCartMessage.innerHTML = `
                    <i class="fas fa-user-lock" style="font-size: 4rem; color: #ddd; margin-bottom: 20px;"></i>
                    <h3>Please Login</h3>
                    <p>You need to login to view your cart</p>
                    <a href="login.html" class="checkout-btn" style="display: inline-block; margin-top: 20px;">Login Now</a>
                `;
            }
            return;
        }

        if (this.cart.items.length === 0) {
            cartItemsContainer.innerHTML = '';
            if (emptyCartMessage) {
                emptyCartMessage.style.display = 'block';
                emptyCartMessage.innerHTML = `
                    <i class="fas fa-shopping-bag" style="font-size: 4rem; color: #ddd; margin-bottom: 20px;"></i>
                    <h3>Your cart is empty</h3>
                    <p>Looks like you haven't added anything to your cart yet</p>
                    <a href="Shop.html" class="checkout-btn" style="display: inline-block; margin-top: 20px;">Continue Shopping</a>
                `;
            }
            if (cartTotalElement) cartTotalElement.textContent = '$0.00';
            return;
        }

        if (emptyCartMessage) emptyCartMessage.style.display = 'none';
        if (cartContent) cartContent.style.display = 'block';

        cartItemsContainer.innerHTML = this.cart.items.map(item => `
            <div class="cart-item" data-id="${item.productId}" data-size="${item.size}">
                <img src="${item.image}" alt="${item.name}">
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <p class="brand">${item.brand}</p>
                    <p class="size">Size: ${item.size}</p>
                    <p class="price">$${item.price.toFixed(2)}</p>
                </div>
                <div class="cart-item-actions">
                    <div class="quantity-control">
                        <button class="qty-btn minus" onclick="cart.updateQuantity('${item.productId}', ${item.quantity - 1}, '${item.size}')">-</button>
                        <span class="qty-value">${item.quantity}</span>
                        <button class="qty-btn plus" onclick="cart.updateQuantity('${item.productId}', ${item.quantity + 1}, '${item.size}')">+</button>
                    </div>
                    <p class="item-total">$${(item.price * item.quantity).toFixed(2)}</p>
                    <button class="remove-btn" onclick="cart.removeFromCart('${item.productId}', '${item.size}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');

        if (cartTotalElement) {
            cartTotalElement.textContent = `$${this.cart.totalAmount.toFixed(2)}`;
        }
    }

    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
            <span>${message}</span>
        `;
        document.body.appendChild(notification);

        setTimeout(() => notification.classList.add('show'), 10);
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 2500);
    }
}

// Initialize cart
const cart = new CartManager();

// =============================================
// PRODUCT LOADING
// =============================================

class ProductManager {
    constructor() {
        this.products = [];
    }

    async fetchProducts(query = '') {
        try {
            const response = await fetch(`${API_URL}/api/products${query}`);
            const data = await response.json();
            if (data.success) {
                this.products = data.data;
                return data.data;
            }
        } catch (error) {
            console.error('Error fetching products:', error);
        }
        return [];
    }

    async fetchFeaturedProducts() {
        return await this.fetchProducts('?featured=true&limit=8');
    }

    async fetchNewArrivals() {
        return await this.fetchProducts('?newArrival=true&limit=8');
    }

    async fetchProductById(id) {
        try {
            const response = await fetch(`${API_URL}/api/products/${id}`);
            const data = await response.json();
            if (data.success) {
                return data.data;
            }
        } catch (error) {
            console.error('Error fetching product:', error);
        }
        return null;
    }

    renderProductCard(product) {
        return `
            <div class="pro" onclick="window.location.href='sproduct.html?id=${product._id}'">
                <img src="${product.images[0]}" alt="${product.name}">
                <div class="des">
                    <span>${product.brand}</span>
                    <h5>${product.name}</h5>
                    <div class="star">
                        ${this.renderStars(product.rating)}
                    </div>
                    <h4>$${product.price}</h4>
                </div>
                <a href="#" class="cart-icon" onclick="event.stopPropagation(); addToCartQuick('${product._id}')">
                    <i class="fa-solid fa-cart-shopping cart" style="color: #088178;"></i>
                </a>
            </div>
        `;
    }

    renderStars(rating) {
        let stars = '';
        for (let i = 0; i < 5; i++) {
            stars += `<i class="fas fa-star${i < rating ? '' : '-o'}"></i>`;
        }
        return stars;
    }
}

const productManager = new ProductManager();

// Quick add to cart from product cards
async function addToCartQuick(productId) {
    let product = productManager.products.find(p => p._id === productId);

    if (!product) {
        product = await productManager.fetchProductById(productId);
    }

    if (product) {
        // Use first available size or default to 'M'
        const size = product.sizes?.[0] || 'M';
        await cart.addToCart(productId, 1, size, product);
    } else {
        cart.showNotification('Product not found', 'error');
    }
}

// =============================================
// PAGE INITIALIZATION
// =============================================

document.addEventListener('DOMContentLoaded', async () => {
    // Load products on homepage
    const featuredContainer = document.getElementById('featured-products');
    const newArrivalsContainer = document.getElementById('new-arrivals');

    if (featuredContainer) {
        const featured = await productManager.fetchFeaturedProducts();
        featuredContainer.innerHTML = featured.map(p => productManager.renderProductCard(p)).join('');
    }

    if (newArrivalsContainer) {
        const newArrivals = await productManager.fetchNewArrivals();
        newArrivalsContainer.innerHTML = newArrivals.map(p => productManager.renderProductCard(p)).join('');
    }

    // Load all products on shop page
    const shopProductsContainer = document.getElementById('shop-products');
    if (shopProductsContainer) {
        const allProducts = await productManager.fetchProducts();
        shopProductsContainer.innerHTML = allProducts.map(p => productManager.renderProductCard(p)).join('');
    }

    // Load single product
    const productDetailsContainer = document.getElementById('product-details');
    if (productDetailsContainer) {
        const urlParams = new URLSearchParams(window.location.search);
        const productId = urlParams.get('id');
        const shouldAddToCart = urlParams.get('addToCart') === 'true';

        if (productId) {
            const product = await productManager.fetchProductById(productId);
            if (product) {
                renderProductDetails(product);

                // Check if we should auto-add to cart (after login redirect)
                if (shouldAddToCart && auth.isLoggedIn()) {
                    const pending = localStorage.getItem('pendingAction');
                    if (pending) {
                        try {
                            const action = JSON.parse(pending);
                            if (action.type === 'addToCart' && action.productId === productId) {
                                localStorage.removeItem('pendingAction');
                                // Small delay to ensure cart is initialized
                                setTimeout(async () => {
                                    const size = action.size || product.sizes?.[0] || 'M';
                                    const quantity = action.quantity || 1;
                                    await cart.addToCart(productId, quantity, size, product);
                                    // Clean URL
                                    window.history.replaceState({}, '', `sproduct.html?id=${productId}`);
                                }, 500);
                            }
                        } catch (e) {
                            console.log('Error executing pending action:', e);
                        }
                    }
                }
            }
        }
    }

    // Mobile menu toggle
    const bar = document.getElementById('bar');
    const close = document.getElementById('close');
    const nav = document.getElementById('navbar');

    if (bar) {
        bar.addEventListener('click', () => {
            nav.classList.add('active');
        });
    }

    if (close) {
        close.addEventListener('click', (e) => {
            e.preventDefault();
            nav.classList.remove('active');
        });
    }

    // Initialize single product image gallery
    initImageGallery();
});

// Render full product details
function renderProductDetails(product) {
    const mainImg = document.getElementById('MainImg');
    const productName = document.getElementById('product-name');
    const productPrice = document.getElementById('product-price');
    const productDescription = document.getElementById('product-description');
    const productBrand = document.getElementById('product-brand');
    const sizeSelect = document.getElementById('size-select');
    const addToCartBtn = document.getElementById('add-to-cart-btn');

    if (mainImg) mainImg.src = product.images[0];
    if (productName) productName.textContent = product.name;
    if (productPrice) productPrice.textContent = `$${product.price.toFixed(2)}`;
    if (productDescription) productDescription.textContent = product.description;
    if (productBrand) productBrand.textContent = `Home / ${product.category}`;

    // Populate sizes - generate buttons instead of options
    const sizeWrapper = document.getElementById('size-wrapper');
    if (sizeWrapper && product.sizes && product.sizes.length > 0) {
        sizeWrapper.innerHTML = product.sizes.map((size, index) =>
            `<button class="size-btn ${index === 0 ? 'active' : ''}" onclick="selectSize(this)">${size}</button>`
        ).join('');
    }

    // Setup add to cart button
    if (addToCartBtn) {
        addToCartBtn.onclick = () => {
            const quantityInput = document.getElementById('quantity-input');
            const quantity = parseInt(quantityInput?.value || 1);

            // Get selected size from active button
            const activeSizeBtn = document.querySelector('.size-btn.active');
            const size = activeSizeBtn ? activeSizeBtn.innerText : (product.sizes?.[0] || 'M');

            cart.addToCart(product._id, quantity, size, product);
        };
    }

    // Render small images
    const smallImgGroup = document.querySelector('.small-img-group');
    if (smallImgGroup && product.images.length > 0) {
        smallImgGroup.innerHTML = product.images.slice(0, 4).map((img, i) => `
            <div class="small-img-col">
                <img src="${img}" width="100%" class="small-img" data-index="${i}">
            </div>
        `).join('');
        initImageGallery();
    }
}

// Helper functions for Product Details interactions
function selectSize(btn) {
    // Remove active class from all buttons
    document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
    // Add active class to clicked button
    btn.classList.add('active');
}

function updateQuantity(change) {
    const input = document.getElementById('quantity-input');
    if (input) {
        let val = parseInt(input.value);
        val += change;
        if (val < 1) val = 1;
        if (val > 10) val = 10;
        input.value = val;
    }
}

// Global exposure for inline onclick handlers
window.selectSize = selectSize;
window.updateQuantity = updateQuantity;

// Image gallery for single product page
function initImageGallery() {
    const mainImg = document.getElementById('MainImg');
    const smallImgs = document.querySelectorAll('.small-img');

    smallImgs.forEach(img => {
        img.addEventListener('click', function () {
            if (mainImg) {
                mainImg.src = this.src;
            }
        });
    });
}

// =============================================
// UTILITY FUNCTIONS
// =============================================

// Smooth scroll
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (href !== '#') {
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        }
    });
});

// =============================================
// GLOBAL CUSTOM MODAL
// =============================================

function showCustomModal({ type = 'info', title, message, confirmText = 'OK', cancelText = 'Cancel', onConfirm }) {
    // Remove existing modal if any
    const existing = document.querySelector('.custom-modal-overlay');
    if (existing) existing.remove();

    const iconClass = type === 'warning' ? 'fa-exclamation-triangle warning' :
        type === 'success' ? 'fa-check-circle success' :
            'fa-info-circle info';

    // Auto-detect google/facebook for icon override
    let finalIconClass = iconClass;
    if (title.toLowerCase().includes('google')) finalIconClass = 'fab fa-google warning';
    if (title.toLowerCase().includes('facebook')) finalIconClass = 'fab fa-facebook-f info';

    const showCancel = !!onConfirm;

    const modalHtml = `
        <div class="custom-modal-overlay">
            <div class="custom-modal">
                <i class="${finalIconClass} custom-modal-icon ${type}"></i>
                <h3>${title}</h3>
                <p>${message}</p>
                <div class="custom-modal-actions">
                    ${showCancel ? `<button class="modal-btn secondary" onclick="closeCustomModal()">${cancelText}</button>` : ''}
                    <button class="modal-btn ${type === 'warning' ? 'danger' : 'primary'}" id="modal-confirm-btn">${confirmText}</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Trigger animation
    setTimeout(() => {
        document.querySelector('.custom-modal-overlay').classList.add('active');
    }, 10);

    document.getElementById('modal-confirm-btn').onclick = () => {
        closeCustomModal();
        if (onConfirm) onConfirm();
    };
}

function closeCustomModal() {
    const overlay = document.querySelector('.custom-modal-overlay');
    if (overlay) {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
    }
}

window.showCustomModal = showCustomModal;
window.closeCustomModal = closeCustomModal;

// Product Image Zoom Effect (Desktop Only)
document.addEventListener('DOMContentLoaded', () => {
    const mainImg = document.getElementById('MainImg');
    const container = document.querySelector('.single-pro-image');

    if (mainImg && container && window.matchMedia("(min-width: 900px)").matches) {
        container.addEventListener('mousemove', function (e) {
            const rect = container.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const xPercent = (x / rect.width) * 100;
            const yPercent = (y / rect.height) * 100;

            mainImg.style.transformOrigin = `${xPercent}% ${yPercent}%`;
            mainImg.style.transform = "scale(2)";
        });

        container.addEventListener('mouseleave', function () {
            mainImg.style.transformOrigin = "center center";
            mainImg.style.transform = "scale(1)";
        });
    }
});
