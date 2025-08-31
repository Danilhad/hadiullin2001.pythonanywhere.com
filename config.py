# config.py
import os
import hashlib

# Генерация безопасного пароля
def generate_password_hash(password):
    return hashlib.sha256(password.encode()).hexdigest()

# Настройки администратора
ADMIN_USERNAME = os.environ.get('ADMIN_USERNAME', 'admin')
ADMIN_PASSWORD_HASH = os.environ.get('ADMIN_PASSWORD_HASH',
    generate_password_hash('change-this-password'))