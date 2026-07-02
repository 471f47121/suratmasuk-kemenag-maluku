from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
import bcrypt
import jwt as pyjwt
import requests
from datetime import datetime, timezone, timedelta
from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, UploadFile, File, Form, Header, Query
from fastapi.responses import Response as FastAPIResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

# ---------- Env ----------
MONGO_URL = os.environ['MONGO_URL']
DB_NAME = os.environ['DB_NAME']
JWT_SECRET = os.environ['JWT_SECRET']
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@kemenag.go.id')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'admin123')
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
APP_NAME = os.environ.get('APP_NAME', 'surat-masuk-kemenag')
JWT_ALGORITHM = 'HS256'

STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"

# ---------- App ----------
app = FastAPI(title="Manajemen Surat Dinas")
api = APIRouter(prefix="/api")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mongo
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ---------- Password + JWT helpers ----------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_access_token(user_id: str, role: str) -> str:
    payload = {"sub": user_id, "role": role, "type": "access",
               "exp": datetime.now(timezone.utc) + timedelta(hours=12)}
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user

def require_role(*roles):
    async def _dep(user: dict = Depends(get_current_user)):
        if user["role"] not in roles:
            raise HTTPException(403, "Forbidden")
        return user
    return _dep

# ---------- Storage helpers ----------
storage_key = None
def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    try:
        r = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_LLM_KEY}, timeout=30)
        r.raise_for_status()
        storage_key = r.json()["storage_key"]
        return storage_key
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
        return None

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    if not key:
        raise HTTPException(500, "Storage not available")
    r = requests.put(f"{STORAGE_URL}/objects/{path}",
                     headers={"X-Storage-Key": key, "Content-Type": content_type},
                     data=data, timeout=120)
    r.raise_for_status()
    return r.json()

def get_object(path: str):
    key = init_storage()
    if not key:
        raise HTTPException(500, "Storage not available")
    r = requests.get(f"{STORAGE_URL}/objects/{path}",
                     headers={"X-Storage-Key": key}, timeout=60)
    r.raise_for_status()
    return r.content, r.headers.get("Content-Type", "application/octet-stream")

# ---------- Models ----------
class LoginIn(BaseModel):
    email: str
    password: str

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str  # admin | pimpinan | staff
    bidang_id: Optional[str] = None

class UserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    bidang_id: Optional[str] = None
    password: Optional[str] = None

class BidangCreate(BaseModel):
    nama: str
    kode: Optional[str] = None
    tipe: str = "bidang"  # bidang | tim

class SuratMasukIn(BaseModel):
    nomor_surat: str
    tanggal_surat: str  # ISO date
    asal_surat: str
    perihal: str
    isi_ringkas: Optional[str] = ""
    kode_klasifikasi: Optional[str] = ""
    indeks_berkas: Optional[str] = ""
    sifat: Optional[str] = "Biasa"
    file_id: Optional[str] = None

class SuratKeluarIn(BaseModel):
    nomor_surat: str
    tanggal_surat: str
    tujuan: str
    perihal: str
    isi_ringkas: Optional[str] = ""
    sifat: Optional[str] = "Biasa"
    file_id: Optional[str] = None

class DisposisiIn(BaseModel):
    surat_masuk_id: str
    isi_disposisi: str
    tanggal_penyelesaian: Optional[str] = ""
    bidang_ids: List[str] = []
    catatan: Optional[str] = ""

# ---------- Utility ----------
def now_iso():
    return datetime.now(timezone.utc).isoformat()

def clean_doc(d: dict) -> dict:
    d.pop("_id", None)
    d.pop("password_hash", None)
    return d

# ---------- Startup: seed ----------
DEFAULT_BIDANG = [
    ("Kabag TU", "KABAG_TU", "bidang"),
    ("Kabid Pend. Madrasah", "KABID_MADRASAH", "bidang"),
    ("Kabid Pakis", "KABID_PAKIS", "bidang"),
    ("Kabid Bimas Islam", "KABID_BIMAS_ISLAM", "bidang"),
    ("Kabid Bimas Kristen", "KABID_BIMAS_KRISTEN", "bidang"),
    ("Pembimas Katolik", "PEMBIMAS_KATOLIK", "bidang"),
    ("Pembimas Hindu", "PEMBIMAS_HINDU", "bidang"),
    ("Pembimas Buddha", "PEMBIMAS_BUDDHA", "bidang"),
    ("Sekretariat", "SEKRETARIAT", "bidang"),
    ("Sekretaris Pimpinan", "SEK_PIMPINAN", "tim"),
    ("Tim Kerja Perencanaan & SAKIP", "TK_PERENCANAAN", "tim"),
    ("Tim Kerja Keuangan & BMN", "TK_KEUANGAN", "tim"),
    ("Tim Kerja SDM", "TK_SDM", "tim"),
    ("Tim Kerja Hukum & Advokasi", "TK_HUKUM", "tim"),
    ("Tim Kerja Humas Data dan Informasi", "TK_HUMAS", "tim"),
    ("Tim Kerja Umum & Kerumahtanggaan", "TK_UMUM", "tim"),
    ("Tim Kerja Ortala", "TK_ORTALA", "tim"),
    ("Tim Kerja KUB", "TK_KUB", "tim"),
]

@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.bidang.create_index("id", unique=True)
    await db.surat_masuk.create_index("id", unique=True)
    await db.surat_keluar.create_index("id", unique=True)
    await db.disposisi.create_index("id", unique=True)
    await db.files.create_index("id", unique=True)

    # seed admin
    existing = await db.users.find_one({"email": ADMIN_EMAIL})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": ADMIN_EMAIL,
            "password_hash": hash_password(ADMIN_PASSWORD),
            "name": "Administrator",
            "role": "admin",
            "bidang_id": None,
            "created_at": now_iso(),
        })
    elif not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
        await db.users.update_one({"email": ADMIN_EMAIL},
                                  {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}})

    # seed pimpinan + staff test accounts
    for email, name, role, pw in [
        ("pimpinan@kemenag.go.id", "Kepala Kanwil", "pimpinan", "pimpinan123"),
        ("staff@kemenag.go.id", "Staff TU", "staff", "staff123"),
    ]:
        if not await db.users.find_one({"email": email}):
            await db.users.insert_one({
                "id": str(uuid.uuid4()),
                "email": email,
                "password_hash": hash_password(pw),
                "name": name,
                "role": role,
                "bidang_id": None,
                "created_at": now_iso(),
            })

    # seed bidang & tim
    count = await db.bidang.count_documents({})
    if count == 0:
        for nama, kode, tipe in DEFAULT_BIDANG:
            await db.bidang.insert_one({
                "id": str(uuid.uuid4()),
                "nama": nama, "kode": kode, "tipe": tipe,
                "created_at": now_iso(),
            })

    init_storage()

# ---------- Auth Endpoints ----------
@api.post("/auth/login")
async def login(payload: LoginIn, response: Response):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(401, "Email atau password salah")
    token = create_access_token(user["id"], user["role"])
    response.set_cookie("access_token", token, httponly=True, secure=False,
                        samesite="lax", max_age=43200, path="/")
    return {"token": token, "user": {"id": user["id"], "email": user["email"],
                                     "name": user["name"], "role": user["role"],
                                     "bidang_id": user.get("bidang_id")}}

@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

# ---------- Users ----------
@api.get("/users")
async def list_users(user: dict = Depends(require_role("admin"))):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(500)
    return users

@api.post("/users")
async def create_user(body: UserCreate, user: dict = Depends(require_role("admin"))):
    if body.role not in ("admin", "pimpinan", "staff"):
        raise HTTPException(400, "Role tidak valid")
    if await db.users.find_one({"email": body.email.lower()}):
        raise HTTPException(400, "Email sudah terdaftar")
    doc = {
        "id": str(uuid.uuid4()),
        "email": body.email.lower(),
        "password_hash": hash_password(body.password),
        "name": body.name,
        "role": body.role,
        "bidang_id": body.bidang_id,
        "created_at": now_iso(),
    }
    await db.users.insert_one(doc)
    return clean_doc(doc)

@api.put("/users/{user_id}")
async def update_user(user_id: str, body: UserUpdate, user: dict = Depends(require_role("admin"))):
    update = {k: v for k, v in body.model_dump().items() if v is not None and k != "password"}
    if body.password:
        update["password_hash"] = hash_password(body.password)
    if not update:
        return {"ok": True}
    await db.users.update_one({"id": user_id}, {"$set": update})
    return {"ok": True}

@api.delete("/users/{user_id}")
async def delete_user(user_id: str, user: dict = Depends(require_role("admin"))):
    if user_id == user["id"]:
        raise HTTPException(400, "Tidak bisa menghapus akun sendiri")
    await db.users.delete_one({"id": user_id})
    return {"ok": True}

# ---------- Bidang / Tim ----------
@api.get("/bidang")
async def list_bidang(user: dict = Depends(get_current_user)):
    items = await db.bidang.find({}, {"_id": 0}).to_list(500)
    return items

@api.post("/bidang")
async def create_bidang(body: BidangCreate, user: dict = Depends(require_role("admin"))):
    doc = {"id": str(uuid.uuid4()), "nama": body.nama, "kode": body.kode or "",
           "tipe": body.tipe, "created_at": now_iso()}
    await db.bidang.insert_one(doc)
    return clean_doc(doc)

@api.put("/bidang/{bid}")
async def update_bidang(bid: str, body: BidangCreate, user: dict = Depends(require_role("admin"))):
    await db.bidang.update_one({"id": bid}, {"$set": {"nama": body.nama,
                                                      "kode": body.kode or "",
                                                      "tipe": body.tipe}})
    return {"ok": True}

@api.delete("/bidang/{bid}")
async def delete_bidang(bid: str, user: dict = Depends(require_role("admin"))):
    await db.bidang.delete_one({"id": bid})
    return {"ok": True}

# ---------- Files ----------
@api.post("/files/upload")
async def upload_file(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "bin"
    fid = str(uuid.uuid4())
    path = f"{APP_NAME}/uploads/{user['id']}/{fid}.{ext}"
    data = await file.read()
    result = put_object(path, data, file.content_type or "application/octet-stream")
    doc = {
        "id": fid,
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": file.content_type or "application/octet-stream",
        "size": result.get("size", len(data)),
        "uploaded_by": user["id"],
        "is_deleted": False,
        "created_at": now_iso(),
    }
    await db.files.insert_one(doc)
    return clean_doc(doc)

@api.get("/files")
async def list_files(user: dict = Depends(get_current_user)):
    items = await db.files.find({"is_deleted": False}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items

@api.get("/files/{fid}/download")
async def download_file(fid: str, request: Request, auth: Optional[str] = Query(None)):
    # allow auth via query for direct <a> download in browser
    token = auth or request.cookies.get("access_token")
    if not token:
        auth_h = request.headers.get("Authorization", "")
        if auth_h.startswith("Bearer "):
            token = auth_h[7:]
    if not token:
        raise HTTPException(401, "Not authenticated")
    try:
        pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except Exception:
        raise HTTPException(401, "Invalid token")
    rec = await db.files.find_one({"id": fid, "is_deleted": False})
    if not rec:
        raise HTTPException(404, "File tidak ditemukan")
    data, ctype = get_object(rec["storage_path"])
    return FastAPIResponse(content=data, media_type=rec.get("content_type", ctype),
                           headers={"Content-Disposition": f'inline; filename="{rec["original_filename"]}"'})

# ---------- Surat Masuk ----------
async def next_agenda_no():
    year = datetime.now(timezone.utc).year
    count = await db.surat_masuk.count_documents({"agenda_year": year})
    return f"{count+1:04d}-{datetime.now(timezone.utc).strftime('%d%m%Y')}"

@api.get("/surat-masuk")
async def list_surat_masuk(user: dict = Depends(get_current_user)):
    items = await db.surat_masuk.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return items

@api.post("/surat-masuk")
async def create_surat_masuk(body: SuratMasukIn, user: dict = Depends(get_current_user)):
    doc = body.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["no_agenda"] = await next_agenda_no()
    doc["agenda_year"] = datetime.now(timezone.utc).year
    doc["tanggal_diterima"] = now_iso()
    doc["status"] = "Belum Didisposisi"
    doc["created_by"] = user["id"]
    doc["created_at"] = now_iso()
    await db.surat_masuk.insert_one(doc)
    return clean_doc(doc)

@api.get("/surat-masuk/{sid}")
async def get_surat_masuk(sid: str, user: dict = Depends(get_current_user)):
    item = await db.surat_masuk.find_one({"id": sid}, {"_id": 0})
    if not item:
        raise HTTPException(404, "Surat tidak ditemukan")
    return item

@api.put("/surat-masuk/{sid}")
async def update_surat_masuk(sid: str, body: SuratMasukIn, user: dict = Depends(get_current_user)):
    await db.surat_masuk.update_one({"id": sid}, {"$set": body.model_dump()})
    return {"ok": True}

@api.delete("/surat-masuk/{sid}")
async def delete_surat_masuk(sid: str, user: dict = Depends(require_role("admin"))):
    await db.surat_masuk.delete_one({"id": sid})
    await db.disposisi.delete_many({"surat_masuk_id": sid})
    return {"ok": True}

# ---------- Surat Keluar ----------
@api.get("/surat-keluar")
async def list_surat_keluar(user: dict = Depends(get_current_user)):
    items = await db.surat_keluar.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return items

@api.post("/surat-keluar")
async def create_surat_keluar(body: SuratKeluarIn, user: dict = Depends(get_current_user)):
    doc = body.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_by"] = user["id"]
    doc["created_at"] = now_iso()
    await db.surat_keluar.insert_one(doc)
    return clean_doc(doc)

@api.put("/surat-keluar/{sid}")
async def update_surat_keluar(sid: str, body: SuratKeluarIn, user: dict = Depends(get_current_user)):
    await db.surat_keluar.update_one({"id": sid}, {"$set": body.model_dump()})
    return {"ok": True}

@api.delete("/surat-keluar/{sid}")
async def delete_surat_keluar(sid: str, user: dict = Depends(require_role("admin"))):
    await db.surat_keluar.delete_one({"id": sid})
    return {"ok": True}

# ---------- Disposisi ----------
@api.get("/disposisi")
async def list_disposisi(user: dict = Depends(get_current_user)):
    items = await db.disposisi.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return items

@api.post("/disposisi")
async def create_disposisi(body: DisposisiIn, user: dict = Depends(require_role("admin", "pimpinan"))):
    surat = await db.surat_masuk.find_one({"id": body.surat_masuk_id})
    if not surat:
        raise HTTPException(404, "Surat masuk tidak ditemukan")
    doc = body.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_by"] = user["id"]
    doc["created_by_name"] = user["name"]
    doc["created_at"] = now_iso()
    await db.disposisi.insert_one(doc)
    await db.surat_masuk.update_one({"id": body.surat_masuk_id},
                                    {"$set": {"status": "Sudah Didisposisi"}})
    return clean_doc(doc)

@api.get("/disposisi/{did}/full")
async def get_disposisi_full(did: str, user: dict = Depends(get_current_user)):
    d = await db.disposisi.find_one({"id": did}, {"_id": 0})
    if not d:
        raise HTTPException(404, "Disposisi tidak ditemukan")
    surat = await db.surat_masuk.find_one({"id": d["surat_masuk_id"]}, {"_id": 0})
    bidang_all = await db.bidang.find({}, {"_id": 0}).to_list(500)
    return {"disposisi": d, "surat": surat, "bidang": bidang_all}

@api.delete("/disposisi/{did}")
async def delete_disposisi(did: str, user: dict = Depends(require_role("admin"))):
    await db.disposisi.delete_one({"id": did})
    return {"ok": True}

# ---------- Dashboard stats ----------
@api.get("/stats/summary")
async def stats_summary(user: dict = Depends(get_current_user)):
    sm = await db.surat_masuk.count_documents({})
    sk = await db.surat_keluar.count_documents({})
    disp = await db.disposisi.count_documents({})
    users = await db.users.count_documents({})
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_sm = await db.surat_masuk.count_documents({"created_at": {"$regex": f"^{today}"}})
    today_sk = await db.surat_keluar.count_documents({"created_at": {"$regex": f"^{today}"}})
    today_disp = await db.disposisi.count_documents({"created_at": {"$regex": f"^{today}"}})
    return {
        "surat_masuk": sm, "surat_keluar": sk, "disposisi": disp, "pengguna": users,
        "today": {"surat_masuk": today_sm, "surat_keluar": today_sk, "disposisi": today_disp}
    }

@api.get("/stats/triwulan")
async def stats_triwulan(user: dict = Depends(get_current_user)):
    year = datetime.now(timezone.utc).year
    result = [0, 0, 0, 0]
    async for s in db.surat_masuk.find({}, {"_id": 0, "tanggal_surat": 1, "created_at": 1}):
        d = s.get("tanggal_surat") or s.get("created_at", "")
        try:
            dt = datetime.fromisoformat(d.replace("Z", "+00:00")) if "T" in d else datetime.strptime(d[:10], "%Y-%m-%d")
            if dt.year == year:
                q = (dt.month - 1) // 3
                result[q] += 1
        except Exception:
            pass
    return [{"triwulan": f"TW {['I','II','III','IV'][i]}", "jumlah": result[i]} for i in range(4)]

@api.get("/stats/tahunan")
async def stats_tahunan(user: dict = Depends(get_current_user)):
    counts = {}
    async for s in db.surat_masuk.find({}, {"_id": 0, "tanggal_surat": 1, "created_at": 1}):
        d = s.get("tanggal_surat") or s.get("created_at", "")
        try:
            dt = datetime.fromisoformat(d.replace("Z", "+00:00")) if "T" in d else datetime.strptime(d[:10], "%Y-%m-%d")
            counts[dt.year] = counts.get(dt.year, 0) + 1
        except Exception:
            pass
    now_year = datetime.now(timezone.utc).year
    years = list(range(now_year - 5, now_year + 1))
    return [{"tahun": y, "jumlah": counts.get(y, 0)} for y in years]

@api.get("/stats/recent")
async def stats_recent(user: dict = Depends(get_current_user)):
    recent_sm = await db.surat_masuk.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    return recent_sm

# Include router
app.include_router(api)

@app.on_event("shutdown")
async def shutdown():
    client.close()
