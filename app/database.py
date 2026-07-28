import sqlite3
import os
import json

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "trips.db")

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS trips (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                destination TEXT NOT NULL,
                days INTEGER NOT NULL,
                interests TEXT,
                plan TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.commit()
    finally:
        conn.close()

def save_trip(destination: str, days: int, interests: str, plan: dict) -> int:
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO trips (destination, days, interests, plan) VALUES (?, ?, ?, ?)",
            (destination, days, interests, json.dumps(plan))
        )
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()

def get_all_trips():
    conn = get_db_connection()
    try:
        rows = conn.execute("SELECT * FROM trips ORDER BY created_at DESC").fetchall()
        trips = []
        for row in rows:
            try:
                plan_data = json.loads(row["plan"])
            except Exception:
                plan_data = row["plan"]
            trips.append({
                "id": row["id"],
                "destination": row["destination"],
                "days": row["days"],
                "interests": row["interests"],
                "plan": plan_data,
                "created_at": row["created_at"]
            })
        return trips
    finally:
        conn.close()

def delete_trip(trip_id: int) -> bool:
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM trips WHERE id = ?", (trip_id,))
        conn.commit()
        return cursor.rowcount > 0
    finally:
        conn.close()
