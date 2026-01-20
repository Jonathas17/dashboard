from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager, create_access_token,
    jwt_required
)
import sqlite3

app = Flask(__name__)
CORS(app)

# 🔑 Chave do JWT (em produção vai para .env)
app.config["JWT_SECRET_KEY"] = "super-secret-key"

jwt = JWTManager(app)

def get_db():
    conn = sqlite3.connect("database.db")
    conn.row_factory = sqlite3.Row
    return conn

# ===============================
# LOGIN
# ===============================
@app.route("/api/login", methods=["POST"])
def login():
    data = request.json

    # usuário fixo (didático)
    if data["username"] == "admin" and data["password"] == "123456":
        token = create_access_token(identity=data["username"])
        return jsonify(access_token=token)

    return jsonify({"error": "Credenciais inválidas"}), 401

# ===============================
# ROTAS PROTEGIDAS
# ===============================
@app.route("/api/summary")
@jwt_required()
def summary():
    db = get_db()
    data = db.execute("""
        SELECT
          SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS income,
          SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expense
        FROM transactions
    """).fetchone()

    income = data["income"] or 0
    expense = data["expense"] or 0

    return jsonify({
        "income": income,
        "expense": expense,
        "balance": income - expense
    })

@app.route("/api/chart")
@jwt_required()
def chart():
    db = get_db()
    rows = db.execute("""
        SELECT month, SUM(amount) total
        FROM transactions
        WHERE type='income'
        GROUP BY month
    """).fetchall()

    return jsonify({
        "labels": [r["month"] for r in rows],
        "values": [r["total"] for r in rows]
    })



@app.route("/api/transactions", methods=["GET"])
@jwt_required()
def get_transactions():
    db = get_db()
    rows = db.execute("SELECT * FROM transactions").fetchall()
    return jsonify([dict(row) for row in rows])

@app.route("/api/transactions", methods=["POST"])
@jwt_required()
def create_transaction():
    data = request.json
    db = get_db()
    db.execute("""
        INSERT INTO transactions (type, amount, month)
        VALUES (?, ?, ?)
    """, (data["type"], data["amount"], data.get("month")))
    db.commit()
    return jsonify({"message": "Criado"}), 201

@app.route("/api/transactions/<int:id>", methods=["DELETE"])
@jwt_required()
def delete_transaction(id):
    db = get_db()
    db.execute("DELETE FROM transactions WHERE id = ?", (id,))
    db.commit()
    return jsonify({"message": "Deletado"})

app.run(debug=True)
