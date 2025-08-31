class ProductStorage {
    static API_BASE_URL = window.location.origin;
    
    static async request(endpoint, options = {}) {
        try {
            const fullUrl = this.API_BASE_URL + endpoint;
            
            const response = await fetch(fullUrl, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('API request failed:', error);
            return this.localStorageFallback(endpoint, options);
        }
    }
    
    static localStorageFallback(endpoint, options) {
        const products = JSON.parse(localStorage.getItem('minimal_fashion_products') || '[]');
        
        if (endpoint === '/api/products' && (!options.method || options.method === 'GET')) {
            return Promise.resolve(products);
        }
        
        return Promise.reject('Local storage fallback not implemented for this endpoint');
    }

    static async getProducts() {
        return this.request('/api/products');
    }

    static async addProduct(product) {
        return this.request('/api/products', {
            method: 'POST',
            body: JSON.stringify(product)
        });
    }

    static async updateProduct(id, product) {
        return this.request(`/api/products/${id}`, {
            method: 'PUT',
            body: JSON.stringify(product)
        });
    }

    static async deleteProduct(id) {
        return this.request(`/api/products/${id}`, {
            method: 'DELETE'
        });
    }

    static async searchProducts(query, category = 'Все') {
        return this.request(`/api/search?q=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}`);
    }

    static generateId(products) {
        return products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
    }
}

// Корзина
class CartStorage {
    static CART_KEY = 'minimal_fashion_cart';
    
    static getCart() {
        try {
            const cart = localStorage.getItem(this.CART_KEY);
            return cart ? JSON.parse(cart) : [];
        } catch (error) {
            console.error('Error reading cart from localStorage:', error);
            return [];
        }
    }
    
    static saveCart(cart) {
        try {
            localStorage.setItem(this.CART_KEY, JSON.stringify(cart));
            return true;
        } catch (error) {
            console.error('Error saving cart to localStorage:', error);
            return false;
        }
    }
    
    static addToCart(item) {
        const cart = this.getCart();
        const existingItem = cart.find(cartItem => 
            cartItem.id === item.id && cartItem.size === item.size
        );
        
        if (existingItem) {
            existingItem.quantity += item.quantity || 1;
        } else {
            cart.push({
                id: item.id,
                name: item.name,
                price: item.price,
                size: item.size,
                quantity: item.quantity || 1,
                image: item.image
            });
        }
        
        return this.saveCart(cart);
    }
    
    static removeFromCart(itemId, size) {
        const cart = this.getCart();
        const filtered = cart.filter(item => 
            !(item.id === itemId && item.size === size)
        );
        return this.saveCart(filtered);
    }
    
    static updateQuantity(itemId, size, quantity) {
        const cart = this.getCart();
        const item = cart.find(item => 
            item.id === itemId && item.size === size
        );
        
        if (item) {
            if (quantity <= 0) {
                return this.removeFromCart(itemId, size);
            }
            item.quantity = quantity;
            return this.saveCart(cart);
        }
        return false;
    }
    
    static clearCart() {
        return this.saveCart([]);
    }
    
    static getCartCount() {
        const cart = this.getCart();
        return cart.reduce((total, item) => total + item.quantity, 0);
    }
    
    static getCartTotal() {
        const cart = this.getCart();
        return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    static migrateOldCartData() {
        try {
            const oldCart = JSON.parse(localStorage.getItem('minimal_fashion_cart') || '[]');
            if (oldCart.length > 0 && !oldCart[0].name) {
                localStorage.removeItem('minimal_fashion_cart');
                console.log('Старые данные корзины очищены');
            }
        } catch (error) {
            console.error('Error migrating cart data:', error);
        }
    }
}

// Миграция старых данных при загрузке
document.addEventListener('DOMContentLoaded', () => {
    CartStorage.migrateOldCartData();
});