class CheckoutApp {
    constructor() {
        this.orderData = null;
        this.init();
    }

    async init() {
        await this.loadOrderData();
        this.renderOrderSummary();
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
                        product_name: product.name || 'Неизвестный товар',
                        product_image: product.image
                    };
                }),
                total: CartStorage.getCartTotal()
            };
        } catch (error) {
            console.error('Error loading order data:', error);
            this.orderData = { items: [], total: 0 };
        }
    }

    renderOrderSummary() {
        const orderItems = document.getElementById('orderItems');
        const orderTotal = document.getElementById('orderTotal');
        const confirmBtn = document.getElementById('confirmOrderBtn');
        
        if (!this.orderData || this.orderData.items.length === 0) {
            orderItems.innerHTML = '<p class="text-muted">Корзина пуста</p>';
            orderTotal.textContent = '0 ₽';
            if (confirmBtn) confirmBtn.disabled = true;
            return;
        }
        
        orderItems.innerHTML = this.orderData.items.map(item => `
            <div class="order-item">
                <div class="d-flex align-items-center">
                    <img src="${item.product_image}" width="50" height="50" 
                         style="object-fit: cover; border-radius: 5px; margin-right: 10px;"
                         onerror="this.src='https://placehold.co/50x50/f8f9fa/212529?text=?'">
                    <div class="flex-grow-1">
                        <div class="fw-medium">${item.product_name}</div>
                        <small class="text-muted">Размер: ${item.size} × ${item.quantity}</small>
                    </div>
                    <div class="text-end">
                        <div>${(item.price * item.quantity).toLocaleString()} ₽</div>
                    </div>
                </div>
            </div>
        `).join('');
        
        orderTotal.textContent = this.orderData.total.toLocaleString() + ' ₽';
        if (confirmBtn) confirmBtn.disabled = false;
    }

    setupEventListeners() {
        const confirmBtn = document.getElementById('confirmOrderBtn');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => {
                this.handleOrderConfirmation();
            });
        }
    }

    async handleOrderConfirmation() {
        console.log('Starting order confirmation...');
        
        const form = document.getElementById('checkoutForm');
        if (!form) {
            alert('Форма не найдена');
            return;
        }

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const formData = new FormData(form);
        const orderData = {
            customer_name: formData.get('customer_name'),
            customer_phone: formData.get('customer_phone'),
            customer_email: formData.get('customer_email') || '',
            customer_address: formData.get('customer_address'),
            customer_comment: formData.get('customer_comment') || '',
            items: this.orderData.items,
            total_amount: this.orderData.total
        };

        console.log('Order data prepared:', orderData);

        try {
            const response = await fetch('/api/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(orderData)
            });

            console.log('Response status:', response.status);
            console.log('Response headers:', response.headers);

            if (response.ok) {
                const result = await response.json();
                console.log('Order created successfully:', result);
                this.showSuccessModal(result.order_number);
                CartStorage.clearCart();
            } else {
                const errorText = await response.text();
                console.error('Server error:', errorText);
                throw new Error(`Ошибка сервера: ${response.status} ${errorText}`);
            }
        } catch (error) {
            console.error('Order error details:', error);
            alert('Произошла ошибка при оформлении заказа. Попробуйте еще раз.\n' + error.message);
        }
    }

    showSuccessModal(orderNumber) {
        const orderNumberElement = document.getElementById('orderNumber');
        if (orderNumberElement) {
            orderNumberElement.textContent = orderNumber;
        }
        
        const modalElement = document.getElementById('successModal');
        if (modalElement) {
            const modal = new bootstrap.Modal(modalElement);
            modal.show();
        } else {
            // Fallback если модальное окно не найдено
            alert(`Заказ оформлен успешно! Номер заказа: ${orderNumber}`);
            window.location.href = '/';
        }
    }
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
    new CheckoutApp();
});