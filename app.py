from flask import Flask, request, jsonify, send_from_directory, session, redirect, url_for
from flask_cors import CORS
import sqlite3
import os
from datetime import datetime
from functools import wraps
import hashlib
import requests
import time
import threading

app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)
# Настройки сессии и авторизации
app.secret_key = 'Vt651200'  # Замените в продакшене!
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SECURE'] = True  # True если используете HTTPS

# Конфигурация администратора (замените в продакшене!)
ADMIN_USERNAME = 'admin'
ADMIN_PASSWORD_HASH = hashlib.sha256('Vt651200'.encode()).hexdigest()

import os

TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '8337075109:AAFN5ypzUcZKnKKuGra1gtScighsbutqGYE')
TELEGRAM_CHAT_ID = os.environ.get('TELEGRAM_CHAT_ID', '8337075109')

# Конфигурация Telegram бота
TELEGRAM_BOT_TOKEN = '8337075109:AAFN5ypzUcZKnKKuGra1gtScighsbutqGYE'  # Замените на реальный токен
TELEGRAM_CHAT_ID = '1267434095'      # Замените на реальный Chat ID
TELEGRAM_API_URL = f'https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}'

# Декоратор для проверки авторизации
def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not session.get('logged_in'):
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    return decorated_function

# Страница входа в админ-панель
@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        
        password_hash = hashlib.sha256(password.encode()).hexdigest() if password else ''
        
        if username == ADMIN_USERNAME and password_hash == ADMIN_PASSWORD_HASH:
            session['logged_in'] = True
            session.permanent = True
            return redirect(url_for('serve_admin_protected'))
        else:
            return '''
            <!DOCTYPE html>
            <html>
            <head>
                <title>Вход в админ-панель - Minimal Fashion</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
                <style>
                    body { background: #f8f9fa; }
                    .login-container { max-width: 400px; margin: 100px auto; padding: 20px; }
                    .login-card { background: white; padding: 2rem; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
                </style>
            </head>
            <body>
                <div class="login-container">
                    <div class="login-card">
                        <h2 class="text-center mb-4">Вход в админ-панель</h2>
                        <div class="alert alert-danger">Неверные учетные данные</div>
                        <form method="post">
                            <div class="mb-3">
                                <label class="form-label">Логин</label>
                                <input type="text" class="form-control" name="username" required>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Пароль</label>
                                <input type="password" class="form-control" name="password" required>
                            </div>
                            <button type="submit" class="btn btn-dark w-100">Войти</button>
                        </form>
                    </div>
                </div>
            </body>
            </html>
            '''
    
    return '''
    <!DOCTYPE html>
    <html>
    <head>
        <title>Вход в админ-панель - Minimal Fashion</title>
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
        <style>
            body { background: #f8f9fa; }
            .login-container { max-width: 400px; margin: 100px auto; padding: 20px; }
            .login-card { background: white; padding: 2rem; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        </style>
    </head>
    <body>
        <div class="login-container">
            <div class="login-card">
                <h2 class="text-center mb-4">Вход в админ-панель</h2>
                <form method="post">
                    <div class="mb-3">
                        <label class="form-label">Логин</label>
                        <input type="text" class="form-control" name="username" required>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Пароль</label>
                        <input type="password" class="form-control" name="password" required>
                    </div>
                    <button type="submit" class="btn btn-dark w-100">Войти</button>
                </form>
            </div>
        </div>
    </body>
    </html>
    '''

# Выход из админ-панели
@app.route('/admin/logout')
def admin_logout():
    session.pop('logged_in', None)
    return redirect(url_for('admin_login'))

# Защищенная админ-панель
@app.route('/admin')
@login_required
def serve_admin_protected():
    return send_from_directory('.', 'admin.html')

# Конфигурация SQLite
DATABASE_PATH = '/home/hadiullin2001/minimal-fashion-pythonanywhere/products.db'

def get_db_connection():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    try:
        conn = get_db_connection()
        
        # Таблица товаров
        conn.execute('''
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                price REAL NOT NULL,
                category TEXT NOT NULL,
                image TEXT NOT NULL,
                description TEXT,
                in_stock BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Таблица размеров и количества
        conn.execute('''
            CREATE TABLE IF NOT EXISTS product_sizes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id INTEGER NOT NULL,
                size TEXT NOT NULL,
                quantity INTEGER DEFAULT 0,
                FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
                UNIQUE(product_id, size)
            )
        ''')
        
        # Таблица заказов
        conn.execute('''
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_number TEXT UNIQUE NOT NULL,
                customer_name TEXT,
                customer_phone TEXT,
                customer_email TEXT,
                customer_address TEXT,
                customer_comment TEXT,
                total_amount REAL NOT NULL,
                status TEXT DEFAULT 'new',
                items TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Проверяем, есть ли уже данные
        cursor = conn.execute('SELECT COUNT(*) as count FROM products')
        count = cursor.fetchone()['count']
        
        if count == 0:
            # Добавляем тестовые данные
            conn.execute('''
                INSERT INTO products (name, price, category, image, description, in_stock)
                VALUES 
                ('Минималистичное платье', 5490.00, 'Платья', 'https://placehold.co/400x500/f8f9fa/212529?text=Minimal+Dress', 'Идеальное платье для тех, кто ценит простоту и элегантность.', 1),
                ('Укороченное пальто', 8990.00, 'Верх', 'https://placehold.co/400x500/f8f9fa/212529?text=Cropped+Coat', 'Современное укороченное пальто прямого кроя.', 1),
                ('Широкие брюки', 3490.00, 'Низ', 'https://placehold.co/400x500/f8f9fa/212529?text=Wide+Pants', 'Комфортные брюки свободного кроя.', 1)
            ''')
            
            # Добавляем тестовые размеры
            product_ids = [1, 2, 3]
            sizes = ['XS', 'S', 'M', 'L', 'XL']
            
            for product_id in product_ids:
                for size in sizes:
                    conn.execute('''
                        INSERT INTO product_sizes (product_id, size, quantity)
                        VALUES (?, ?, ?)
                    ''', (product_id, size, 10))  # По 10 каждого размера
        
        conn.commit()
        conn.close()
        print("Database initialized successfully")
    except Exception as e:
        print(f"Error initializing database: {e}")

# Инициализируем базу данных при запуске
with app.app_context():
    init_db()

# API для управления размерами
@app.route('/api/products/<int:product_id>/sizes', methods=['GET'])
def get_product_sizes(product_id):
    try:
        conn = get_db_connection()
        sizes = conn.execute('''
            SELECT size, quantity FROM product_sizes 
            WHERE product_id = ? ORDER BY size
        ''', (product_id,)).fetchall()
        
        sizes_list = [dict(size) for size in sizes]
        conn.close()
        
        return jsonify(sizes_list)
        
    except Exception as e:
        print(f"Error: {e}")
        return jsonify({'error': 'Database error'}), 500

@app.route('/api/products/<int:product_id>/sizes', methods=['POST'])
@login_required
def update_product_sizes(product_id):
    try:
        data = request.get_json()
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Удаляем старые размеры
        cursor.execute('DELETE FROM product_sizes WHERE product_id = ?', (product_id,))
        
        # Добавляем новые размеры
        for size_data in data.get('sizes', []):
            cursor.execute('''
                INSERT INTO product_sizes (product_id, size, quantity)
                VALUES (?, ?, ?)
            ''', (product_id, size_data['size'], size_data['quantity']))
        
        conn.commit()
        conn.close()
        
        return jsonify({'message': 'Sizes updated successfully'})
        
    except Exception as e:
        print(f"Error: {e}")
        return jsonify({'error': 'Database error'}), 500

# API Routes
@app.route('/api/products', methods=['GET'])
def get_products():
    try:
        conn = get_db_connection()
        products = conn.execute('''
            SELECT id, name, price, category, image, description, in_stock as inStock, created_at
            FROM products ORDER BY created_at DESC
        ''').fetchall()
        
        products_list = []
        for product in products:
            product_dict = dict(product)
            
            # Получаем размеры для каждого товара
            sizes = conn.execute('''
                SELECT size, quantity FROM product_sizes 
                WHERE product_id = ? AND quantity > 0
                ORDER BY size
            ''', (product_dict['id'],)).fetchall()
            
            product_dict['available_sizes'] = [dict(size) for size in sizes]
            products_list.append(product_dict)
        
        conn.close()
        
        return jsonify(products_list)
        
    except Exception as e:
        print(f"Error: {e}")
        return jsonify({'error': 'Database error'}), 500

@app.route('/api/products', methods=['POST'])
@login_required
def add_product():
    try:
        data = request.get_json()
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO products (name, price, category, image, description, in_stock)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (
            data['name'],
            data['price'],
            data['category'],
            data['image'],
            data['description'],
            data.get('inStock', True)
        ))
        
        conn.commit()
        product_id = cursor.lastrowid
        
        # Добавляем размеры по умолчанию
        sizes = ['XS', 'S', 'M', 'L', 'XL']
        for size in sizes:
            cursor.execute('''
                INSERT INTO product_sizes (product_id, size, quantity)
                VALUES (?, ?, ?)
            ''', (product_id, size, 0))
        
        conn.commit()
        conn.close()
        
        return jsonify({'id': product_id, 'message': 'Product added successfully'})
        
    except Exception as e:
        print(f"Error: {e}")
        return jsonify({'error': 'Database error'}), 500

@app.route('/api/products/<int:product_id>', methods=['PUT'])
@login_required
def update_product(product_id):
    try:
        data = request.get_json()
        
        conn = get_db_connection()
        conn.execute('''
            UPDATE products 
            SET name = ?, price = ?, category = ?, image = ?, description = ?, in_stock = ?
            WHERE id = ?
        ''', (
            data['name'],
            data['price'],
            data['category'],
            data['image'],
            data['description'],
            data.get('inStock', True),
            product_id
        ))
        
        conn.commit()
        conn.close()
        
        return jsonify({'message': 'Product updated successfully'})
        
    except Exception as e:
        print(f"Error: {e}")
        return jsonify({'error': 'Database error'}), 500

@app.route('/api/products/<int:product_id>', methods=['DELETE'])
@login_required
def delete_product(product_id):
    try:
        conn = get_db_connection()
        conn.execute('DELETE FROM products WHERE id = ?', (product_id,))
        conn.execute('DELETE FROM product_sizes WHERE product_id = ?', (product_id,))
        conn.commit()
        conn.close()
        
        return jsonify({'message': 'Product deleted successfully'})
        
    except Exception as e:
        print(f"Error: {e}")
        return jsonify({'error': 'Database error'}), 500

@app.route('/api/orders', methods=['POST'])
def create_order():
    try:
        data = request.get_json()
        
        if not data or not data.get('items') or not data.get('customer_name') or not data.get('customer_phone'):
            return jsonify({'error': 'Missing required fields'}), 400
        
        order_number = generate_order_number()
        
        import json
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO orders (order_number, customer_name, customer_phone, customer_email, 
                              customer_address, customer_comment, total_amount, items)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            order_number,
            data['customer_name'],
            data['customer_phone'],
            data.get('customer_email', ''),
            data.get('customer_address', ''),
            data.get('customer_comment', ''),
            data['total_amount'],
            json.dumps(data['items'])
        ))
        
        conn.commit()
        order_id = cursor.lastrowid
        conn.close()
        
        # Отправляем уведомление администратору в отдельном потоке
        thread = threading.Thread(target=send_admin_notification, args=(order_number, data))
        thread.start()
        
        return jsonify({
            'order_id': order_id,
            'order_number': order_number,
            'message': 'Order created successfully'
        })
        
    except Exception as e:
        print(f"Error creating order: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Database error', 'details': str(e)}), 500

# ... остальные API endpoints ...

# CORS headers
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization,Accept')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    response.headers.add('Access-Control-Allow-Credentials', 'true')
    return response

# Static file serving
@app.route('/')
def serve_index():
    return send_from_directory('.', 'index.html')

@app.route('/cart')
def serve_cart():
    return send_from_directory('.', 'cart.html')

@app.route('/checkout')
def serve_checkout():
    return send_from_directory('.', 'checkout.html')

# Статические файлы
@app.route('/css/<path:filename>')
def serve_css(filename):
    return send_from_directory('css', filename)

@app.route('/js/<path:filename>')  
def serve_js(filename):
    return send_from_directory('js', filename)

@app.route('/static/<path:filename>')
def serve_static_files(filename):
    return send_from_directory('.', filename)

@app.route('/<path:filename>')
def serve_static(filename):
    if filename.startswith('css/') or filename.startswith('js/') or filename.startswith('static/'):
        return abort(404)
    return send_from_directory('.', filename)

# Вспомогательные функции
def generate_order_number():
    import random
    import string
    timestamp = datetime.now().strftime('%Y%m%d')
    random_str = ''.join(random.choices(string.digits, k=6))
    return f'ORDER-{timestamp}-{random_str}'

def send_telegram_notification(order_number, order_data):
    # ... существующая реализация ...
    pass

def send_admin_notification(order_number, order_data):
    # ... существующая реализация ...
    pass

if __name__ == '__main__':
    app.run(debug=True)