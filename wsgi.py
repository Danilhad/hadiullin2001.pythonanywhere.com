import sys
import os

path = '/home/yourusername/minimal-fashion'
if path not in sys.path:
    sys.path.append(path)

os.environ['FLASK_ENV'] = 'production'

from app import app as application

if __name__ == '__main__':
    application.run()