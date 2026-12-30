import os
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

host = os.getenv("DB_HOST")
port = os.getenv("DB_PORT")
dbname = os.getenv("DB_NAME")
user = os.getenv("DB_USER")
password = os.getenv("DB_PASSWORD")

DB_CONFIG = {
    "host": host,
    "port": port,
    "dbname": dbname,
    "user": user,
    "password": password
}

def conectar():
    return psycopg2.connect(**DB_CONFIG)