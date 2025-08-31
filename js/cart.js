class CartApp {
    constructor() {
        this.orderData = null;
        this.init();
    }

    async init() {
        await this.loadOrderData();
        this.renderCart();
        this.setupEventListeners();
    }

    async loadOrderData() {
        try {
            const cart = CartStorage.getCart();
            const products = await ProductStorage.getProducts();
            
            this.orderData = {
                items: cart.map(cartItem => {
                    const product = products.find(p => p.id === cartItem.id) || {};
                    return {
                        ...cartItem,
                        product_name: cartItem.name || product.name || 'Неизвестный товар',
                        product_image: cartItem.image || product.image || 'https://placehold.co/100x100/f8f9fa/212529?text=?'
                    };
                }),
                total: CartStorage.getCartTotal()
            };
        } catch (error) {
            console.error('Error loading order data:', error);
            this.orderData = { items: [], total: 0 };
        }
    }

    setupEventListeners() {
        const confirmBtn = document.getElementById('checkout-btn');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => {
                this.handleCheckout();
            });
        }

        const cartContent = document.getElementById('cart-content');
        if (cartContent) {
            cartContent.addEventListener('click', (e) => {
                if (e.target.classList.contains('remove-item')) {
                    const itemId = parseInt(e.target.dataset.id);
                    const size = e.target.dataset.size;
                    this.removeFromCart(itemId, size);
                }
                
                if (e.target.classList.contains('quantity-decrease')) {
                    const itemId = parseInt(e.target.dataset.id);
                    const size = e.target.dataset.size;
                    this.updateQuantity(itemId, size, -1);
                }
                
                if (e.target.classList.contains('quantity-increase')) {
                    const itemId = parseInt(e.target.dataset.id);
                    const size = e.target.dataset.size;
                    this.updateQuantity(itemId, size, 1);
                }
            });
        }
    }

    async renderCart() {
        const cartContent = document.getElementById('cart-content');
        const cartSummary = document.getElementById('cart-summary');
        const emptyCart = document.getElementById('empty-cart');
        
        if (!cartContent) return;
        
        try {
            if (!this.orderData || this.orderData.items.length === 0) {
                cartContent.style.display = 'none';
                if (cartSummary) cartSummary.style.display = 'none';
                if (emptyCart) emptyCart.style.display = 'block';
                return;
            }
            
            cartContent.innerHTML = this.getCartHTML(this.orderData.items);
            if (cartSummary) cartSummary.style.display = 'block';
            if (emptyCart) emptyCart.style.display = 'none';
            
            this.updateCartTotal();
            
        } catch (error) {
            console.error('Error rendering cart:', error);
            cartContent.innerHTML = this.getErrorHTML();
        }
    }

    getCartHTML(cartItems) {
        return `
            <div class="cart-items">
                ${cartItems.map(item => this.getCartItemHTML(item)).join('')}
            </div>
        `;
    }

    getCartItemHTML(item) {
        const productName = item.product_name || item.name || 'Неизвестный товар';
        const productImage = item.product_image || item.image || 'https://placehold.co/100x100/f8f9fa/212529?text=?';
        const itemSize = item.size || 'M';
        const itemPrice = item.price || 0;
        const itemQuantity = item.quantity || 1;

        return `
            <div class="cart-item">
                <div class="row align-items-center">
                    <div class="col-3">
                        <img src="${productImage}" class="cart-item-image" alt="${productName}" onerror="this.src='https://placehold.co/100x100/f8f9fa/212529?text=?'">
                    </div>
                    <div class="col-6">
                        <h6 class="mb-1">${productName}</h6>
                        <p class="text-muted mb-1">Размер: ${itemSize}</p>
                        <p class="price mb-0">${itemPrice.toLocaleString()} ₽ × ${itemQuantity}</p>
                    </div>
                    <div class="col-3 text-end">
                        <button class="btn btn-sm btn-link text-danger remove-item" data-id="${item.id}" data-size="${itemSize}">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="row mt-2">
                    <div class="col-12">
                        <div class="d-flex align-items-center justify-content-between">
                            <span>Количество:</span>
                            <div class="d-flex align-items-center">
                                <button class="quantity-btn quantity-decrease" data-id="${item.id}" data-size="${itemSize}">-</button>
                                <input type="number" class="quantity-input" value="${itemQuantity}" min="1" readonly>
                                <button class="quantity-btn quantity-increase" data-id="${item.id}" data-size="${itemSize}">+</button>
                            </div>
                            <strong>${(itemPrice * itemQuantity).toLocaleString()} ₽</strong>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    removeFromCart(itemId, size) {
        if (confirm('Удалить товар из корзины?')) {
            CartStorage.removeFromCart(itemId, size);
            this.loadOrderData().then(() => {
                this.renderCart();
                this.updateCartCount();
                this.showNotification('Товар удален из корзины');
            });
        }
    }

    updateQuantity(itemId, size, change) {
        const cart = CartStorage.getCart();
        const item = cart.find(item => item.id === itemId && item.size === size);
        
        if (item) {
            const newQuantity = item.quantity + change;
            if (newQuantity > 0) {
                CartStorage.updateQuantity(itemId, size, newQuantity);
                this.loadOrderData().then(() => {
                    this.renderCart();
                    this.updateCartCount();
                });
            } else {
                this.removeFromCart(itemId, size);
            }
        }
    }

    updateCartTotal() {
        const totalElement = document.getElementById('cart-total');
        if (totalElement && this.orderData) {
            totalElement.textContent = this.orderData.total.toLocaleString() + ' ₽';
        }
    }

    updateCartCount() {
        const count = CartStorage.getCartCount();
        const cartCountElement = document.getElementById('cartCount');
        if (cartCountElement) {
            cartCountElement.textContent = count;
        }
    }

    async handleCheckout() {
        const cart = CartStorage.getCart();
        
        if (cart.length === 0) {
            alert('Корзина пуста!');
            return;
        }

        window.location.href = '/checkout';
    }

    showNotification(message) {
        const notification = document.createElement('div');
        notification.className = 'alert alert-success position-fixed';
        notification.style.cssText = 'top: 20px; right: 20px; z-index: 10000;';
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    getErrorHTML() {
        return `
            <div class="text-center py-5">
                <p class="text-danger">Ошибка загрузки корзины</p>
                <button class="btn btn-tg-outline mt-2" onclick="location.reload()">
                    Попробовать снова
                </button>
            </div>
        `;
    }
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    new CartApp();
});

function goBack() {
    window.history.back();
}