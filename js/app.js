class CatalogApp {
    constructor() {
        this.currentProduct = null;
        this.products = [];
        this.tg = window.Telegram?.WebApp;
        this.selectedSize = 'S';
        this.init();
    }

    async init() {
        await this.loadProducts();
        this.setupEventListeners();
        this.setupCategoryFilters();
        this.initTelegram();
        this.updateCartCount();
        this.updateActiveNavigation();
    }

    async loadProducts() {
        try {
            this.products = await ProductStorage.getProducts();
            this.renderProducts();
        } catch (error) {
            console.error('Error loading products:', error);
            this.products = [
                {
                    id: 1,
                    name: "Минималистичное платье",
                    price: 5490,
                    category: "Платья",
                    image: "https://placehold.co/400x500/f8f9fa/212529?text=Minimal+Dress",
                    description: "Идеальное платье для тех, кто ценит простоту и элегантность.",
                    inStock: true
                },
                {
                    id: 2,
                    name: "Укороченное пальто",
                    price: 8990,
                    category: "Верх",
                    image: "https://placehold.co/400x500/f8f9fa/212529?text=Cropped+Coat",
                    description: "Современное укороченное пальто прямого кроя.",
                    inStock: true
                }
            ];
            this.renderProducts();
        }
    }

    setupEventListeners() {
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.handleSearch(e.target.value);
        });

        document.getElementById('sortSelect').addEventListener('change', (e) => {
            this.handleSort(e.target.value);
        });

        document.querySelectorAll('input[name="sizeSelect"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.selectedSize = e.target.value;
            });
        });

        document.getElementById('modalAddToCart').addEventListener('click', () => {
            this.addToCartFromModal();
        });

        document.querySelectorAll('.bottom-nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleNavigation(item);
            });
        });
    }

    renderProducts(productsToRender = null) {
        const productsContainer = document.getElementById('products');

        productsContainer.innerHTML = `
            <div class="col-12 text-center py-5">
                <div class="spinner-border text-dark" role="status">
                    <span class="visually-hidden">Загрузка...</span>
                </div>
                <p class="mt-2">Загрузка товаров...</p>
            </div>
        `;

        setTimeout(() => {
            const products = productsToRender || this.products;

            if (products.length === 0) {
                productsContainer.innerHTML = this.getNoProductsHTML();
                return;
            }

            productsContainer.innerHTML = '';
            products.forEach(product => {
                const col = document.createElement('div');
                col.className = 'col-6 col-md-4';
                col.innerHTML = this.getProductHTML(product);
                productsContainer.appendChild(col);
            });

            this.setupProductEventListeners();
        }, 300);
    }

    getProductHTML(product) {
        return `
            <div class="card h-100">
                <img src="${product.image}" class="card-img-top" alt="${product.name}" onerror="this.src='https://placehold.co/400x500/f8f9fa/212529?text=No+Image'">
                <div class="card-body">
                    <span class="badge badge-category">${product.category}</span>
                    <h6 class="product-title mt-1">${product.name}</h6>
                    <p class="price mb-0">${product.price.toLocaleString()} ₽</p>
                </div>
                <div class="card-footer bg-transparent border-0 pt-0">
                    <div class="d-grid gap-1">
                        <button class="btn btn-sm btn-tg-outline view-details" data-id="${product.id}">
                            Подробнее
                        </button>
                        <button class="btn btn-sm btn-tg add-to-cart" data-id="${product.id}" ${product.inStock ? '' : 'disabled'}>
                            ${product.inStock ? 'В корзину' : 'Нет в наличии'}
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    setupProductEventListeners() {
        document.querySelectorAll('.view-details').forEach(button => {
            button.addEventListener('click', (e) => {
                const productId = parseInt(e.target.dataset.id);
                this.showProductDetails(productId);
            });
        });

        document.querySelectorAll('.add-to-cart').forEach(button => {
            button.addEventListener('click', (e) => {
                const productId = parseInt(e.target.closest('.add-to-cart').dataset.id);
                this.addToCart(productId);
            });
        });
    }

    showProductDetails(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        this.currentProduct = product;
        this.updateModalContent(product);

        const modal = new bootstrap.Modal(document.getElementById('productModal'));
        modal.show();
    }

    updateModalContent(product) {
    document.getElementById('productModalTitle').textContent = product.name;
    document.getElementById('productModalImage').src = product.image;
    document.getElementById('productModalDescription').textContent = product.description;
    document.getElementById('productModalPrice').textContent = `${product.price.toLocaleString()} ₽`;
    document.getElementById('productModalCategory').textContent = product.category;

    const stockBadge = document.getElementById('productModalStock');
    stockBadge.textContent = product.inStock ? 'В наличии' : 'Нет в наличии';
    stockBadge.style.color = product.inStock ? '' : '#dc3545';

    document.getElementById('modalAddToCart').disabled = !product.inStock;

    // Обновляем выбор размеров на основе доступности
    this.updateSizeSelector(product.available_sizes || []);
}

updateSizeSelector(availableSizes) {
    const sizeContainer = document.querySelector('.size-selector .btn-group');
    if (!sizeContainer) return;

    // Очищаем контейнер
    sizeContainer.innerHTML = '';

    // Создаем кнопки только для доступных размеров
    const sizes = availableSizes.filter(size => size.quantity > 0);

    if (sizes.length === 0) {
        // Если нет доступных размеров, показываем все
        const allSizes = ['XS', 'S', 'M', 'L', 'XL'];
        allSizes.forEach((size, index) => {
            const isChecked = index === 1; // S по умолчанию
            sizeContainer.innerHTML += `
                <input type="radio" class="btn-check" name="sizeSelect" id="size${size}" value="${size}"
                       ${isChecked ? 'checked' : ''} autocomplete="off">
                <label class="btn btn-outline-secondary" for="size${size}">${size}</label>
            `;
        });
    } else {
        // Показываем только доступные размеры
        sizes.forEach((sizeData, index) => {
            const isChecked = index === 0;
            sizeContainer.innerHTML += `
                <input type="radio" class="btn-check" name="sizeSelect" id="size${sizeData.size}"
                       value="${sizeData.size}" ${isChecked ? 'checked' : ''} autocomplete="off">
                <label class="btn btn-outline-secondary" for="size${sizeData.size}">
                    ${sizeData.size} (${sizeData.quantity})
                </label>
            `;
        });
    }

    // Обновляем обработчики событий
    this.setupSizeEventListeners();
}

setupSizeEventListeners() {
    document.querySelectorAll('input[name="sizeSelect"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            this.selectedSize = e.target.value;
        });
    });
}

    addToCart(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product || !product.inStock) return;
        this.showProductDetails(productId);
    }

    addToCartFromModal() {
        if (this.currentProduct && this.currentProduct.inStock) {
            this.addToCartWithSize(this.currentProduct.id, this.selectedSize);

            const modal = bootstrap.Modal.getInstance(document.getElementById('productModal'));
            modal.hide();
        }
    }

    addToCartWithSize(productId, size) {
    const product = this.products.find(p => p.id === productId);
    if (!product || !product.inStock) return;

    // Проверяем доступность размера
    const sizeInfo = product.available_sizes?.find(s => s.size === size);
    if (sizeInfo && sizeInfo.quantity <= 0) {
        this.showErrorNotification('Этот размер временно отсутствует');
        return;
    }

    const cartItem = {
        id: product.id,
        name: product.name,
        price: product.price,
        size: size,
        quantity: 1,
        image: product.image
    };

    CartStorage.addToCart(cartItem);
    this.updateCartCount();
    this.showCartNotification(product.name, size);
}

showErrorNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'alert alert-danger position-fixed';
    notification.style.cssText = `
        top: 20px;
        right: 20px;
        z-index: 1060;
        min-width: 300px;
    `;
    notification.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="bi bi-exclamation-triangle-fill text-danger me-2"></i>
            <div>${message}</div>
            <button type="button" class="btn-close ms-auto" onclick="this.parentElement.parentElement.remove()"></button>
        </div>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 3000);
}

    updateCartCount() {
        const count = CartStorage.getCartCount();
        document.getElementById('cartCount').textContent = count;

        const allCartCounters = document.querySelectorAll('.cart-badge');
        allCartCounters.forEach(counter => {
            counter.textContent = count;
        });
    }

    showCartNotification(productName, size) {
        const message = `${productName} (Размер: ${size}) добавлен в корзину`;

        if (this.tg?.showPopup) {
            this.tg.showPopup({
                title: "Добавлено в корзину",
                message: message,
                buttons: [{ type: 'ok' }]
            });
        } else {
            this.createBrowserNotification(message);
        }
    }

    createBrowserNotification(message) {
        const notification = document.createElement('div');
        notification.className = 'alert alert-success position-fixed';
        notification.style.cssText = `
            top: 20px;
            right: 20px;
            z-index: 1060;
            min-width: 300px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            border: none;
            border-radius: 8px;
        `;
        notification.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="bi bi-check-circle-fill text-success me-2"></i>
                <div>
                    <strong>Добавлено в корзину</strong>
                    <div class="small">${message}</div>
                </div>
                <button type="button" class="btn-close ms-auto" onclick="this.parentElement.parentElement.remove()"></button>
            </div>
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 3000);
    }

    handleSearch(query) {
        const searchTerm = query.toLowerCase();
        const filtered = this.products.filter(product =>
            product.name.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm)
        );
        this.renderProducts(filtered);
    }

    handleSort(sortBy) {
        let sorted = [...this.products];

        switch(sortBy) {
            case 'Цена: по возрастанию':
                sorted.sort((a, b) => a.price - b.price);
                break;
            case 'Цена: по убыванию':
                sorted.sort((a, b) => b.price - a.price);
                break;
            case 'Новинки':
                sorted.reverse();
                break;
        }

        this.renderProducts(sorted);
    }

    setupCategoryFilters() {
        const categoryButtons = document.querySelectorAll('.category-btn');

        categoryButtons.forEach(button => {
            button.addEventListener('click', () => {
                categoryButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');

                const category = button.textContent;
                if (category === 'Все') {
                    this.renderProducts();
                } else {
                    const filtered = this.products.filter(product => product.category === category);
                    this.renderProducts(filtered);
                }
            });
        });
    }

    updateActiveNavigation() {
        const currentPath = window.location.pathname;
        const navItems = document.querySelectorAll('.bottom-nav-item');

        navItems.forEach(item => {
            item.classList.remove('active');

            if (currentPath === '/' && item.getAttribute('href') === '/') {
                item.classList.add('active');
            } else if (currentPath === '/cart' && item.getAttribute('href') === '/cart') {
                item.classList.add('active');
            }
        });
    }

    handleNavigation(item) {
        document.querySelectorAll('.bottom-nav-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');

        const href = item.getAttribute('href');
        if (href && href !== '#') {
            window.location.href = href;
        }
    }

    initTelegram() {
        if (this.tg) {
            this.tg.expand();
            this.tg.enableClosingConfirmation();
            this.applyTelegramTheme();
        }
    }

    applyTelegramTheme() {
        if (this.tg?.themeParams) {
            document.documentElement.style.setProperty('--tg-theme-bg-color', this.tg.themeParams.bg_color || '#ffffff');
            document.documentElement.style.setProperty('--tg-theme-text-color', this.tg.themeParams.text_color || '#000000');
            document.documentElement.style.setProperty('--tg-theme-button-color', this.tg.themeParams.button_color || '#40a7e3');
            document.documentElement.style.setProperty('--tg-theme-button-text-color', this.tg.themeParams.button_text_color || '#ffffff');
        }
    }

    getNoProductsHTML() {
        return `
            <div class="col-12 text-center py-5">
                <p class="text-muted">Товары не найдены</p>
                <button class="btn btn-tg-outline mt-2" onclick="catalogApp.renderProducts()">
                    Показать все товары
                </button>
            </div>
        `;
    }
}

// Глобальные функции
function goBack() {
    if (window.Telegram?.WebApp?.close) {
        window.Telegram.WebApp.close();
    } else {
        window.history.back();
    }
}

// Инициализация
let catalogApp;
document.addEventListener('DOMContentLoaded', () => {
    catalogApp = new CatalogApp();
});

window.catalogApp = catalogApp;