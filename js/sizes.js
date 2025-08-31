class SizeManager {
    static async getProductSizes(productId) {
        try {
            const response = await fetch(`/api/products/${productId}/sizes`);
            return await response.json();
        } catch (error) {
            console.error('Error fetching sizes:', error);
            return [];
        }
    }

    static async updateProductSizes(productId, sizes) {
        try {
            const response = await fetch(`/api/products/${productId}/sizes`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ sizes })
            });
            
            return await response.json();
        } catch (error) {
            console.error('Error updating sizes:', error);
            return { error: 'Failed to update sizes' };
        }
    }

    static renderSizeEditor(sizes = []) {
        const defaultSizes = [
            { size: 'XS', quantity: 0 },
            { size: 'S', quantity: 0 },
            { size: 'M', quantity: 0 },
            { size: 'L', quantity: 0 },
            { size: 'XL', quantity: 0 }
        ];

        const mergedSizes = defaultSizes.map(defaultSize => {
            const existingSize = sizes.find(s => s.size === defaultSize.size);
            return existingSize || defaultSize;
        });

        return `
            <div class="size-editor">
                <h6 class="mb-3">Наличие по размерам:</h6>
                <div class="row g-2">
                    ${mergedSizes.map(size => `
                        <div class="col-4">
                            <div class="size-input-group">
                                <label class="form-label small mb-1">${size.size}</label>
                                <input type="number" 
                                       class="form-control form-control-sm" 
                                       value="${size.quantity}" 
                                       min="0"
                                       data-size="${size.size}"
                                       placeholder="0">
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    static collectSizesFromForm() {
        const sizes = [];
        document.querySelectorAll('.size-input-group input').forEach(input => {
            const quantity = parseInt(input.value) || 0;
            sizes.push({
                size: input.dataset.size,
                quantity: quantity
            });
        });
        return sizes;
    }
}