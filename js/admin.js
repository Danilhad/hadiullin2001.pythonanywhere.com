class AdminApp {
    constructor() {
        this.currentEditProduct = null;
        this.init();
    }

    async init() {
        await this.renderProducts();
        this.setupEventListeners();
        console.log("AdminApp initialized with size management");
    }

    async setupEventListeners() {
        // Форма добавления товара
        document.getElementById('addProductForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAddProduct();
        });

        // Поиск
        document.getElementById('searchProducts').addEventListener('input', () => {
            this.renderProducts();
        });

        // Сохранение изменений товара
        document.getElementById('saveEditProduct').addEventListener('click', () => {
            this.handleSaveEdit();
        });

        // Превью изображения
        document.getElementById('previewImage').addEventListener('click', () => {
            this.showImagePreview();
        });

        // Сохранение размеров
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('save-sizes')) {
                this.handleSaveSizes();
            }
        });
    }

    async renderProducts() {
        const productsList = document.getElementById('productsList');
        const productsCount = document.getElementById('productsCount');
        const searchTerm = document.getElementById('searchProducts').value.toLowerCase();
        
        productsList.innerHTML = `
            <div class="col-12 text-center py-5">
                <div class="spinner-border text-dark" role="status">
                    <span class="visually-hidden">Загрузка...</span>
                </div>
                <p class="mt-2">Загрузка товаров...</p>
            </div>
        `;

        try {
            const products = await ProductStorage.getProducts();
            
            const filteredProducts = products.filter(product => 
                product.name.toLowerCase().includes(searchTerm) || 
                product.category.toLowerCase().includes(searchTerm) ||
                product.description.toLowerCase().includes(searchTerm)
            );
            
            productsCount.textContent = `${filteredProducts.length} товаров`;
            
            if (filteredProducts.length === 0) {
                productsList.innerHTML = this.getNoProductsHTML();
                return;
            }
            
            productsList.innerHTML = '';
            filteredProducts.forEach(product => {
                const productCard = document.createElement('div');
                productCard.className = 'product-card';
                productCard.innerHTML = this.getProductCardHTML(product);
                productsList.appendChild(productCard);
            });
            
            this.setupProductActions();
            
        } catch (error) {
            console.error('Error loading products:', error);
            productsList.innerHTML = this.getErrorHTML();
        }
    }

    getProductCardHTML(product) {
        const availableSizes = product.available_sizes || [];
        const totalQuantity = availableSizes.reduce((sum, size) => sum + size.quantity, 0);
        
        const sizesInfo = availableSizes.length > 0 ? 
            `Размеры: ${availableSizes.map(s => `${s.size} (${s.quantity})`).join(', ')}` : 
            'Нет в наличии';
        
        return `
            <img src="${product.image}" class="product-image" alt="${product.name}" onerror="this.src='https://placehold.co/200x200/f8f9fa/212529?text=No+Image'">
            <div class="product-info">
                <h3 class="product-title">${product.name}</h3>
                <div class="product-category">${product.category}</div>
                <div class="product-price">${product.price.toLocaleString()} руб.</div>
                <div class="product-sizes small text-muted">${sizesInfo}</div>
                <div class="product-stock">Общее количество: ${totalQuantity}</div>
                <div class="product-actions">
                    <button class="btn btn-action btn-edit" data-id="${product.id}">
                        <i class="bi bi-pencil"></i> Изменить
                    </button>
                    <button class="btn btn-action btn-delete" data-id="${product.id}">
                        <i class="bi bi-trash"></i> Удалить
                    </button>
                </div>
            </div>
        `;
    }

    setupProductActions() {
        document.querySelectorAll('.btn-edit').forEach(button => {
            button.addEventListener('click', (e) => {
                const productId = parseInt(e.currentTarget.dataset.id);
                this.openEditModal(productId);
            });
        });
        
        document.querySelectorAll('.btn-delete').forEach(button => {
            button.addEventListener('click', (e) => {
                const productId = parseInt(e.currentTarget.dataset.id);
                this.deleteProduct(productId);
            });
        });
    }

    async openEditModal(productId) {
        try {
            const products = await ProductStorage.getProducts();
            const product = products.find(p => p.id === productId);
            
            if (product) {
                this.currentEditProduct = product;
                
                // Загружаем размеры товара
                const sizes = await SizeManager.getProductSizes(productId);
                this.fillEditForm(product, sizes);
                
                const modal = new bootstrap.Modal(document.getElementById('editProductModal'));
                modal.show();
            }
        } catch (error) {
            console.error('Error opening edit modal:', error);
            alert('Ошибка при загрузке данных товара');
        }
    }

    fillEditForm(product, sizes) {
        // Заполняем основные поля
        document.getElementById('editProductId').value = product.id;
        document.getElementById('editProductName').value = product.name;
        document.getElementById('editProductPrice').value = product.price;
        document.getElementById('editProductCategory').value = product.category;
        document.getElementById('editProductImage').value = product.image;
        document.getElementById('editProductStatus').value = product.inStock ? 'true' : 'false';
        document.getElementById('editProductDescription').value = product.description;

        // Добавляем редактор размеров
        const sizesContainer = document.getElementById('sizesContainer');
        if (sizesContainer) {
            sizesContainer.innerHTML = SizeManager.renderSizeEditor(sizes);
        } else {
            console.error('Size container not found!');
        }
    }

    async handleSaveSizes() {
        if (!this.currentEditProduct) {
            alert('Сначала выберите товар');
            return;
        }

        try {
            const sizes = SizeManager.collectSizesFromForm();
            const result = await SizeManager.updateProductSizes(this.currentEditProduct.id, sizes);
            
            if (result.error) {
                throw new Error(result.error);
            }
            
            this.showNotification('Размеры обновлены успешно!');
            
            // Обновляем список товаров
            await this.renderProducts();
            
        } catch (error) {
            console.error('Error saving sizes:', error);
            alert('Ошибка при сохранении размеров: ' + error.message);
        }
    }

    async handleAddProduct() {
        try {
            const newProduct = {
                name: document.getElementById('productName').value,
                price: parseInt(document.getElementById('productPrice').value),
                category: document.getElementById('productCategory').value,
                image: document.getElementById('productImage').value,
                inStock: document.getElementById('productStatus').value === 'true',
                description: document.getElementById('productDescription').value
            };
            
            const result = await ProductStorage.addProduct(newProduct);
            
            if (result && result.id) {
                this.showNotification('Товар успешно добавлен!');
                this.resetAddForm();
                await this.renderProducts();
            } else {
                throw new Error('Failed to add product');
            }
            
        } catch (error) {
            console.error('Error adding product:', error);
            alert('Ошибка при добавлении товара');
        }
    }

    async handleSaveEdit() {
        try {
            const updatedProduct = {
                id: parseInt(document.getElementById('editProductId').value),
                name: document.getElementById('editProductName').value,
                price: parseInt(document.getElementById('editProductPrice').value),
                category: document.getElementById('editProductCategory').value,
                image: document.getElementById('editProductImage').value,
                inStock: document.getElementById('editProductStatus').value === 'true',
                description: document.getElementById('editProductDescription').value
            };
            
            const success = await ProductStorage.updateProduct(updatedProduct.id, updatedProduct);
            
            if (success) {
                this.showNotification('Товар успешно обновлен!');
                await this.renderProducts();
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('editProductModal'));
                modal.hide();
            } else {
                throw new Error('Failed to update product');
            }
            
        } catch (error) {
            console.error('Error updating product:', error);
            alert('Ошибка при обновлении товара');
        }
    }

    async deleteProduct(productId) {
        if (confirm('Вы уверены, что хотите удалить этот товар?')) {
            try {
                const success = await ProductStorage.deleteProduct(productId);
                
                if (success) {
                    this.showNotification('Товар удален!');
                    await this.renderProducts();
                } else {
                    throw new Error('Failed to delete product');
                }
                
            } catch (error) {
                console.error('Error deleting product:', error);
                alert('Ошибка при удалении товара');
            }
        }
    }

    showImagePreview() {
        const imageUrl = document.getElementById('productImage').value;
        if (imageUrl) {
            const preview = document.getElementById('imagePreview');
            preview.src = imageUrl;
            preview.style.display = 'block';
            preview.onerror = function() {
                this.style.display = 'none';
                alert('Не удалось загрузить изображение');
            };
        }
    }

    resetAddForm() {
        document.getElementById('addProductForm').reset();
        document.getElementById('imagePreview').style.display = 'none';
    }

    showNotification(message) {
        // Создаем уведомление если его нет
        let notification = document.getElementById('notification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'notification';
            notification.className = 'notification';
            document.body.appendChild(notification);
        }
        
        notification.textContent = message;
        notification.classList.add('show');
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }

    getNoProductsHTML() {
        return `
            <div class="col-12 text-center py-5">
                <p class="text-muted">Товары не найдены</p>
            </div>
        `;
    }

    getErrorHTML() {
        return `
            <div class="col-12 text-center py-5">
                <p class="text-danger">Ошибка загрузки товаров</p>
                <button class="btn btn-admin-outline mt-2" onclick="location.reload()">
                    Попробовать снова
                </button>
            </div>
        `;
    }
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
    new AdminApp();
});