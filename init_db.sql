CREATE DATABASE IF NOT EXISTS hadiullin2001$default;

USE hadiullin2001$default;

CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    category VARCHAR(100) NOT NULL,
    image TEXT NOT NULL,
    description TEXT,
    in_stock BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO products (name, price, category, image, description, in_stock) VALUES
('Минималистичное платье', 5490.00, 'Платья', 'https://placehold.co/400x500/f8f9fa/212529?text=Minimal+Dress', 'Идеальное платье для тех, кто ценит простоту и элегантность. Чистые линии, качественный крой и универсальный дизайн.', TRUE),
('Укороченное пальто', 8990.00, 'Верх', 'https://placehold.co/400x500/f8f9fa/212529?text=Cropped+Coat', 'Современное укороченное пальто прямого кроя. Идеально сочетается с брюками и юбками любого фасона.', TRUE),
('Широкие брюки', 3490.00, 'Низ', 'https://placehold.co/400x500/f8f9fa/212529?text=Wide+Pants', 'Комфортные брюки свободного кроя из качественного материала. Подчеркивают индивидуальность и создают стильный образ.', TRUE),
('Юбка миди', 2990.00, 'Низ', 'https://placehold.co/400x500/f8f9fa/212529?text=Midi+Skirt', 'Элегантная юбка миди-длины. Универсальный предмет гардероба, который можно сочетать с различными вариантами верха.', FALSE),
('Кожаный ремень', 1490.00, 'Аксессуары', 'https://placehold.co/400x500/f8f9fa/212529?text=Leather+Belt', 'Минималистичный кожаный ремень, который дополнит любой образ. Качественная фурнитура и натуральная кожа.', TRUE),
('Базовый свитер', 4290.00, 'Верх', 'https://placehold.co/400x500/f8f9fa/212529?text=Basic+Sweater', 'Универсальный свитер из мягкой шерсти. Идеальная основа для любого образа в холодное время года.', TRUE);