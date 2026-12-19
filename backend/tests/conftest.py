"""Test configuration.

Sets test-only environment variables BEFORE the application modules are imported,
so tests never depend on real secrets or a developer's local backend/.env values.
"""
import os

os.environ["APP_ENV"] = "test"
os.environ["JWT_SECRET_KEY"] = "test-only-jwt-signing-secret-not-used-anywhere-else"
os.environ["DEFAULT_ADMIN_EMAIL"] = "admin@readinglife.local"
os.environ["DEFAULT_ADMIN_USERNAME"] = "admin"
os.environ["DEFAULT_ADMIN_PASSWORD"] = "test-only-admin-password"
os.environ["DATABASE_URL"] = "sqlite://"
