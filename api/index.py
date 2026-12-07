import os
import re
from datetime import timedelta
from functools import wraps

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, get_jwt_identity, jwt_required
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import func
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
database_url = os.getenv("DATABASE_URL", "sqlite:///uucc_dev.db")
if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql+psycopg://", 1)
elif database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+psycopg://", 1)
app.config["SQLALCHEMY_DATABASE_URI"] = database_url
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "dev-only-change-me")
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=8)
app.config["JSON_SORT_KEYS"] = False

allowed = [x.strip() for x in os.getenv("ALLOWED_ORIGINS", "").split(",") if x.strip()]
CORS(app, resources={r"/api/*": {"origins": allowed or ["http://localhost:5173"]}}, supports_credentials=False)
db = SQLAlchemy(app)
jwt = JWTManager(app)

class Shop(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    shop_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(254), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now(), nullable=False)

class RepairJob(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    job_code = db.Column(db.String(24), unique=True, nullable=False, index=True)
    shop_id = db.Column(db.Integer, db.ForeignKey("shop.id"), nullable=False, index=True)
    customer_name = db.Column(db.String(120), nullable=False)
    customer_phone = db.Column(db.String(32))
    device_model = db.Column(db.String(120), nullable=False)
    issue_type = db.Column(db.String(120), nullable=False)
    status = db.Column(db.String(32), nullable=False, default="New")
    ownership_confirmed = db.Column(db.Boolean, nullable=False, default=False)
    consent_confirmed = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now(), nullable=False)

    def public(self):
        return {"id": self.id, "job_code": self.job_code, "customer_name": self.customer_name,
                "customer_phone": self.customer_phone, "device_model": self.device_model,
                "issue_type": self.issue_type, "status": self.status,
                "created_at": self.created_at.isoformat() if self.created_at else None}

@app.get("/api/health")
def health():
    return jsonify({"ok": True, "service": "UUCC Mobile Recovery Suite API", "version": "1.0.0"})

@app.post("/api/auth/register")
def register():
    data = request.get_json(silent=True) or {}
    shop_name, email, password = [str(data.get(k, "")).strip() for k in ("shop_name", "email", "password")]
    if not shop_name or len(shop_name) > 120 or not re.fullmatch(r"[^@\\s]+@[^@\\s]+\\.[^@\\s]+", email):
        return jsonify(error="Valid shop name and email are required"), 400
    if len(password) < 12:
        return jsonify(error="Password must contain at least 12 characters"), 400
    if Shop.query.filter_by(email=email.lower()).first():
        return jsonify(error="An account with this email already exists"), 409
    shop = Shop(shop_name=shop_name, email=email.lower(), password_hash=generate_password_hash(password))
    db.session.add(shop)
    db.session.commit()
    token = create_access_token(identity=str(shop.id))
    return jsonify(access_token=token, shop={"id": shop.id, "shop_name": shop.shop_name, "email": shop.email}), 201

@app.post("/api/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email, password = str(data.get("email", "")).lower().strip(), str(data.get("password", ""))
    shop = Shop.query.filter_by(email=email).first()
    if not shop or not check_password_hash(shop.password_hash, password):
        return jsonify(error="Invalid email or password"), 401
    token = create_access_token(identity=str(shop.id))
    return jsonify(access_token=token, shop={"id": shop.id, "shop_name": shop.shop_name, "email": shop.email})

@app.get("/api/jobs")
@jwt_required()
def list_jobs():
    shop_id = int(get_jwt_identity())
    jobs = RepairJob.query.filter_by(shop_id=shop_id).order_by(RepairJob.created_at.desc()).limit(200).all()
    return jsonify([j.public() for j in jobs])

@app.post("/api/jobs")
@jwt_required()
def create_job():
    data = request.get_json(silent=True) or {}
    required = ("customer_name", "device_model", "issue_type")
    if any(not str(data.get(k, "")).strip() for k in required):
        return jsonify(error="Customer name, device model and issue are required"), 400
    if not data.get("ownership_confirmed") or not data.get("consent_confirmed"):
        return jsonify(error="Ownership/authorization and customer consent must be confirmed"), 400
    shop_id = int(get_jwt_identity())
    job = RepairJob(job_code="UU-" + os.urandom(4).hex().upper(), shop_id=shop_id,
        customer_name=str(data["customer_name"]).strip()[:120],
        customer_phone=str(data.get("customer_phone", "")).strip()[:32] or None,
        device_model=str(data["device_model"]).strip()[:120],
        issue_type=str(data["issue_type"]).strip()[:120],
        ownership_confirmed=True, consent_confirmed=True)
    db.session.add(job)
    db.session.commit()
    return jsonify(job.public()), 201

@app.errorhandler(404)
def not_found(_):
    return jsonify(error="Not found"), 404

@app.errorhandler(500)
def server_error(_):
    db.session.rollback()
    return jsonify(error="Internal server error"), 500

# For local development only. On Vercel, provision the database and run migrations
# as a controlled deployment step rather than creating tables during requests.
if os.getenv("APP_ENV") != "production":
    with app.app_context():
        db.create_all()
