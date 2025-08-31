MINIMAL FASHION - PythonAnywhere Deployment Guide

1. Upload all files to PythonAnywhere
2. Initialize MySQL database from "Databases" section
3. Run init_db.sql in MySQL console
4. Install dependencies: pip install -r requirements.txt
5. Configure web app to use wsgi.py
6. Set static files: URL=/static/, Directory=/path/to/your/files
7. Update database credentials in app.py if needed

Default MySQL credentials will be provided by PythonAnywhere
in the Databases section.

For support, check PythonAnywhere documentation.