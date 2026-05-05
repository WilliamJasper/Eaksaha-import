from fastapi import FastAPI, UploadFile, File, Depends, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import text, func, and_, or_, extract
import pandas as pd
import io
import os
import uvicorn
from contextlib import asynccontextmanager
from typing import List, Optional

import models
import database


def normalize_catalog_key(val):
    """
    ปรับรูปแบบรหัสสินค้า/กลุ่มให้เทียบกันได้ระหว่าง Excel, Product_Mapping.product_group และ stock_balance
    (ใช้ร่วมกับค่าจากเซลล์ที่ผ่าน pd.isna แล้ว)
    """
    if val is None:
        return None
    if isinstance(val, (int, float)):
        try:
            if isinstance(val, float) and val != val:  # NaN
                return None
        except Exception:
            pass
        try:
            s = str(int(float(val))).strip()
            return s or None
        except Exception:
            pass
    s = str(val).strip()
    if not s or s.lower() == "nan" or s.lower() == "none":
        return None
    if s.endswith(".0"):
        s = s[:-2]
    s = s.replace(",", "").strip()
    return s or None


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        models.Base.metadata.create_all(bind=database.engine)
    except Exception as e:
        print(f"DB Note: {e}")
    yield

app = FastAPI(title="EAKSAHA Stock Import System", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to EAKSAHA Stock Import API"}

# --- Branch API ---
@app.get("/branches")
def get_branches(db: Session = Depends(database.get_db)):
    # 1. นับจำนวนรายการจาก 3 แหล่ง
    # 1.1 สต็อกสินค้า
    stock_counts = db.query(models.Stock.branch, func.count(models.Stock.id)).group_by(models.Stock.branch).all()
    stock_map = {str(c[0]).strip(): c[1] for c in stock_counts if c[0]}
    
    # 1.2 ขายหน้าร้าน
    sales_counts = db.query(models.StorefrontSales.branch, func.count(models.StorefrontSales.id)).group_by(models.StorefrontSales.branch).all()
    sales_map = {str(c[0]).strip(): c[1] for c in sales_counts if c[0]}
    
    # 1.3 ขายศูนย์บริการ
    service_counts = db.query(models.ServiceCenterSales.branch, func.count(models.ServiceCenterSales.id)).group_by(models.ServiceCenterSales.branch).all()
    service_map = {str(c[0]).strip(): c[1] for c in service_counts if c[0]}
    
    # 2. ดึงข้อมูลสาขาทั้งหมดและอัปเดตยอด Sync
    branches = db.query(models.Branch).all()
    for b in branches:
        b_name = str(b.name).strip()
        b.number = stock_map.get(b_name, 0)
        b.sales_number = sales_map.get(b_name, 0)
        b.service_number = service_map.get(b_name, 0)
    
    db.commit()
    
    # 3. ส่งข้อมูลกลับ
    branches = sorted(branches, key=lambda x: x.name)
    return [
        {
            "id": b.id,
            "name": b.name,
            "number": b.number,
            "sales_number": b.sales_number,
            "service_number": b.service_number,
            "created_at": b.created_at
        } for b in branches
    ]

@app.get("/all-branches")
def get_all_unique_branches(
    year: Optional[int] = None,
    month: Optional[int] = None,
    db: Session = Depends(database.get_db),
):
    # ดึงรายชื่อสาขาใน stock_balance (ถ้าระบุ year+month จะกรองตาม report_date ของเดือนนั้น)
    if (year is None) != (month is None):
        raise HTTPException(status_code=400, detail="ส่ง year และ month คู่กัน หรือไม่ส่งทั้งคู่")
    if month is not None and (month < 1 or month > 12):
        raise HTTPException(status_code=400, detail="month must be 1-12")
    q = db.query(models.Stock.branch).distinct().filter(models.Stock.branch.isnot(None))
    if year is not None and month is not None:
        q = q.filter(
            models.Stock.report_date.isnot(None),
            extract("year", models.Stock.report_date) == year,
            extract("month", models.Stock.report_date) == month,
        )
    results = q.all()
    out = [str(r[0]).strip() for r in results if r[0]]
    return sorted(set(out), key=lambda x: x)


@app.get("/stock-balance-report-periods")
def get_stock_balance_report_periods(db: Session = Depends(database.get_db)):
    """ปี–เดือน (ค.ศ.) ที่มีใน stock_balance.report_date — ใช้สร้างตัวเลือกกรองแดชบอร์ด"""
    try:
        rows = (
            db.query(
                extract("year", models.Stock.report_date).label("y"),
                extract("month", models.Stock.report_date).label("m"),
            )
            .filter(models.Stock.report_date.isnot(None))
            .distinct()
            .order_by(
                extract("year", models.Stock.report_date).desc(),
                extract("month", models.Stock.report_date).desc(),
            )
            .all()
        )
        periods = []
        for r in rows:
            if r.y is None or r.m is None:
                continue
            periods.append({"year": int(r.y), "month": int(r.m)})
        return {"periods": periods}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/branches")
def create_branch(name: str = Form(...), number: Optional[str] = Form(None), db: Session = Depends(database.get_db)):
    existing = db.query(models.Branch).filter(models.Branch.name == name).first()
    if existing:
        raise HTTPException(status_code=400, detail="ชื่อสาขานี้มีอยู่แล้ว")
    new_branch = models.Branch(name=name, number=number)
    db.add(new_branch)
    db.commit()
    db.refresh(new_branch)
    return new_branch

# --- Stock Verify API ---
@app.post("/verify")
async def verify_excel(file: UploadFile = File(...)):
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Only Excel files are allowed")
    try:
        contents = await file.read()
        xl = pd.ExcelFile(io.BytesIO(contents))
        # นับทุกบรรทัดที่มีรหัสสินค้า (สอดคล้องกับ /upload — หนึ่งบรรทัด = หนึ่งแถว stock_balance)
        count = 0
        total_val = 0.0
        for sheet_name in xl.sheet_names:
            df = xl.parse(sheet_name, header=1)
            # พยายามหา Column "มูลค่าคงเหลือ"
            target_col = 12 # Default to M (Index 12) based on user screenshot
            for i, col in enumerate(df.columns):
                if "มูลค่าคงเหลือ" in str(col) or "Amount" in str(col):
                    target_col = i
                    break

            for _, row in df.iterrows():
                product_code = normalize_catalog_key(row.iloc[2])
                if not product_code or product_code.lower() == "nan" or len(product_code) <= 1:
                    continue
                count += 1
                val = row.iloc[target_col] if len(row) > target_col and not pd.isna(row.iloc[target_col]) else 0
                try:
                    total_val += float(str(val).replace(",", ""))
                except Exception:
                    pass
        return {"count": count, "total_value": total_val}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading file: {str(e)}")

# --- Stock Upload API ---
@app.post("/upload")
async def upload_excel(
    file: UploadFile = File(...), 
    selected_branch: str = Form(...), 
    report_date: Optional[str] = Form(None),
    db: Session = Depends(database.get_db)
):
    try:
        # Append เท่านั้น: ไม่ลบสต็อกสาขา ไม่แทนที่ด้วยไฟล์ล่าสุด — ทุกบรรทัดในไฟล์ = แถวใหม่
        # รหัสซ้ำกับของเดิมที่จัดประเภทแล้ว = บวกแถวเพิ่ม (ยังอยู่การ์ดประเภทเดิมผ่าน type / Product_Mapping)
        branch_name = str(selected_branch).strip()
        if not branch_name:
            raise HTTPException(status_code=400, detail="selected_branch is required")

        row_count_before = db.query(models.Stock).filter(models.Stock.branch == branch_name).count()

        active_type_names = {
            str(r[0]).strip()
            for r in db.query(models.TypeMaster.name)
            .filter(models.TypeMaster.is_active == True)
            .all()
            if r[0] is not None and str(r[0]).strip() != ""
        }

        # ถ้า mapping ไม่ครอบคลุมบางรหัส แต่แถวเดิมในสาขามี type แล้ว — ให้แถวใหม่ที่รหัสตรงกันได้ประเภทเดียวกัน
        # (ยกเว้นชื่อประเภทที่ถูกลบ/ปิดใช้งานแล้ว — ไม่สืบทอดชื่อเก่าเช่น "Test1")
        inherit_type_by_key = {}
        for _s in db.query(models.Stock).filter(models.Stock.branch == branch_name).all():
            if not _s.type:
                continue
            tnm = str(_s.type).strip()
            if not tnm or tnm not in active_type_names:
                continue
            for _k in (
                normalize_catalog_key(_s.product_code),
                normalize_catalog_key(_s.product_group),
            ):
                if _k and _k not in inherit_type_by_key:
                    inherit_type_by_key[_k] = tnm

        r_date = pd.to_datetime(report_date, errors='coerce') if report_date else None
        contents = await file.read()
        xl = pd.ExcelFile(io.BytesIO(contents))
        total_imported = 0

        def clean_code(val):
            """Normalize product_code/product_group keys for matching Product_Mapping."""
            if val is None or pd.isna(val):
                return None
            return normalize_catalog_key(val)
        
        # ดึงข้อมูล Mapping ทั้งหมดมาเก็บไว้ในหน่วยความจำเพื่อความรวดเร็ว (พร้อม Safety Check)
        # รองรับทั้งคีย์ที่ normalize แล้วและค่าดิบใน DB (ข้อมูลเก่า) เพื่อจับคู่รหัสเดิมหลังอัปโหลดใหม่
        mappings = {}
        for m in db.query(models.ProductMapping).options(joinedload(models.ProductMapping.type_master)).all():
            if not m.type_master or not m.type_master.is_active:
                continue
            name = m.type_master.name
            raw = m.product_group
            if raw is None:
                continue
            k = normalize_catalog_key(raw)
            if k:
                mappings[k] = name
            raw_s = str(raw).strip()
            if raw_s and raw_s != k:
                mappings[raw_s] = name

        for sheet_name in xl.sheet_names:
            df = xl.parse(sheet_name, header=1)
            
            # พยายามหา Column "มูลค่าคงเหลือ"
            target_col = 12 # Default to M (Index 12)
            for i, col in enumerate(df.columns):
                if "มูลค่าคงเหลือ" in str(col) or "Amount" in str(col):
                    target_col = i
                    break

            # ดึงค่าเงินแบบปลอดภัย
            def safe_float(val):
                try: return float(str(val).replace(',', ''))
                except: return 0.0

            for _, row in df.iterrows():
                try:
                    product_code = clean_code(row.iloc[2])
                    if not product_code or product_code.lower() == 'nan' or len(product_code) <= 1:
                        continue
                    
                    product_group = clean_code(row.iloc[5])
                    # Product_Mapping ก่อน แล้วค่า type จากแถวเดิมในสาขา (รหัส/กลุ่มตรงกับที่จัดแล้ว)
                    assigned_type = mappings.get(product_code) or (
                        mappings.get(product_group) if product_group else None
                    )
                    if not assigned_type:
                        assigned_type = inherit_type_by_key.get(product_code) or (
                            inherit_type_by_key.get(product_group) if product_group else None
                        )

                    no_val = row.iloc[0]
                    try:
                        no_str = str(int(float(no_val))) if not pd.isna(no_val) else ""
                    except Exception:
                        no_str = str(no_val) if not pd.isna(no_val) else ""

                    nq = safe_float(row.iloc[10])
                    nc = safe_float(row.iloc[11])
                    ntv = safe_float(row.iloc[target_col])
                    nsp = safe_float(row.iloc[13])

                    stock_item = models.Stock(
                        no=no_str,
                        branch=branch_name,
                        product_code=product_code,
                        substitute_code=str(row.iloc[3]) if not pd.isna(row.iloc[3]) else None,
                        product_name=str(row.iloc[4]) if not pd.isna(row.iloc[4]) else "",
                        product_group=product_group,
                        location=str(row.iloc[6]) if not pd.isna(row.iloc[6]) else None,
                        brand=str(row.iloc[7]) if not pd.isna(row.iloc[7]) else "",
                        mc_group=str(row.iloc[8]) if not pd.isna(row.iloc[8]) else None,
                        unit=str(row.iloc[9]) if not pd.isna(row.iloc[9]) else "",
                        quantity=nq,
                        cost_per_unit=nc,
                        total_value=ntv,
                        selling_price=nsp,
                        type=assigned_type,
                        report_date=r_date,
                    )
                    db.add(stock_item)
                    total_imported += 1
                except Exception as row_err:
                    print(f"Row Error: {row_err}")
                    continue
            db.commit()

        # ซิงก์คอลัมน์ type จาก Product_Mapping อีกครั้งทั้งสาขา — รายการที่เคยจัดหมวดแล้วจะได้ชื่อประเภทตรงกับ DB
        # รายการที่ไม่มี mapping ยังคง type เป็น NULL และยังแสดงฝั่งซ้าย (unmapped) ตาม query เดิม
        sync_types_sql = text("""
            UPDATE s
            SET s.type = tm.name
            FROM stock_balance AS s
            INNER JOIN Product_Mapping AS pm
                ON (s.product_code = pm.product_group OR s.product_group = pm.product_group)
            INNER JOIN Type_Master AS tm ON pm.target_type_id = tm.id AND ISNULL(tm.is_active, 1) = 1
            WHERE s.branch = :branch
        """)
        db.execute(sync_types_sql, {"branch": branch_name})
        db.commit()

        row_count_after = db.query(models.Stock).filter(models.Stock.branch == branch_name).count()
        return {
            "status": "success",
            "message": (
                f"เรียบร้อย! สาขา {branch_name}: เพิ่ม {total_imported} แถวจากไฟล์ "
                f"(ไม่ลบ/ไม่แทนที่ของเดิม — รหัสซ้ำเป็นแถวแยก) "
                f"แถวในฐานข้อมูลก่อน {row_count_before} → หลัง {row_count_after} — "
                f"ซิงก์ประเภทจาก Product_Mapping แล้ว"
            ),
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        print(f"CRITICAL UPLOAD ERROR: {str(e)}") # พิมพ์ Error ออกมาดู
        raise HTTPException(status_code=500, detail=str(e))

# --- Inventory Summary API ---
@app.get("/inventory-summary-by-branch")
def get_inventory_summary(
    year: Optional[int] = None,
    month: Optional[int] = None,
    db: Session = Depends(database.get_db),
):
    if (year is None) != (month is None):
        raise HTTPException(status_code=400, detail="ส่ง year และ month คู่กัน หรือไม่ส่งทั้งคู่")
    if month is not None and (month < 1 or month > 12):
        raise HTTPException(status_code=400, detail="month must be 1-12")
    try:
        # ดึงข้อมูลสรุปสต็อกแยกตามสาขา (ถ้าระบุ year+month จะกรองตาม report_date ของเดือนนั้น)
        q = db.query(
            models.Stock.branch,
            func.count(models.Stock.id).label('item_count'),
            func.sum(models.Stock.quantity).label('total_qty'),
            func.sum(models.Stock.total_value).label('total_value'),
        )
        if year is not None and month is not None:
            q = q.filter(
                models.Stock.report_date.isnot(None),
                extract("year", models.Stock.report_date) == year,
                extract("month", models.Stock.report_date) == month,
            )
        summary = q.group_by(models.Stock.branch).all()

        results = []
        for s in summary:
            b_name = str(s.branch).strip()
            results.append({
                "branch": b_name or "ไม่ระบุสาขา",
                "item_count": s.item_count,
                "total_qty": s.total_qty or 0,
                "total_value": s.total_value or 0,
                "ford_value": s.total_value or 0  # ตามที่ผู้ใช้แจ้ง ยอด FORD คือยอดรวมสต็อกของสาขา
            })
        return results
    except Exception as e:
        print(f"Inventory Summary Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# --- Verify Sales API ---
@app.post("/verify-sales")
async def verify_sales_excel(file: UploadFile = File(...)):
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Only Excel files are allowed")
    try:
        contents = await file.read()
        df = pd.read_excel(io.BytesIO(contents), header=1)
        df_clean = df.dropna(subset=[df.columns[3]]) # เลขที่ใบเบิก (D)
        count = len(df_clean)
        
        total_amount = 0
        total_cost = 0
        try:
            total_amount = pd.to_numeric(df_clean.iloc[:, 18], errors='coerce').sum() # มูลค่าสินค้า (S)
            total_cost = pd.to_numeric(df_clean.iloc[:, 20], errors='coerce').sum()   # รวมต้นทุน (U)
        except:
            pass

        return {
            "count": count, 
            "total_amount": float(total_amount),
            "total_cost": float(total_cost)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading sales file: {str(e)}")

# --- Upload Sales API ---
@app.post("/upload-sales")
async def upload_sales_excel(
    file: UploadFile = File(...), 
    selected_branch: Optional[str] = Form(None),
    report_date: Optional[str] = Form(None),
    db: Session = Depends(database.get_db)
):
    try:
        # ป้องกันกรณี selected_branch เป็น None
        branch_name = selected_branch if selected_branch else "ไม่ระบุสาขา"
        
        # ปรับการจัดการวันที่ให้ยืดหยุ่นขึ้น
        r_date = None
        if report_date and report_date.strip() != "":
            try:
                r_date = pd.to_datetime(report_date, errors='coerce')
            except:
                r_date = None
        contents = await file.read()
        df = pd.read_excel(io.BytesIO(contents), header=1)
        
        total_imported = 0
        for _, row in df.iterrows():
            try:
                product_code = str(row.iloc[10]).strip() if not pd.isna(row.iloc[10]) else None
                if not product_code or product_code.lower() == 'nan':
                    continue
                
                inv_date = pd.to_datetime(row.iloc[4], errors='coerce') if not pd.isna(row.iloc[4]) else None
                sale_date = pd.to_datetime(row.iloc[7], errors='coerce') if not pd.isna(row.iloc[7]) else None

                # ฟังก์ชันช่วยแปลงค่าลบ .0 ออก
                def clean_str(val):
                    if pd.isna(val): return ""
                    try:
                        # ถ้าเป็นตัวเลข (เช่น 608.0) ให้แปลงเป็น int ก่อนเป็น str
                        if isinstance(val, (int, float)):
                            return str(int(float(val)))
                        return str(val).strip()
                    except:
                        return str(val).strip()

                sales_item = models.StorefrontSales(
                    no=clean_str(row.iloc[0]),
                    dealer_code=clean_str(row.iloc[1]),
                    branch=branch_name, 
                    branch_excel=str(row.iloc[2]) if not pd.isna(row.iloc[2]) else "",
                    invoice_no=clean_str(row.iloc[3]),
                    invoice_date=inv_date,
                    sales_type=str(row.iloc[5]) if not pd.isna(row.iloc[5]) else "",
                    requisition_no=clean_str(row.iloc[6]),
                    sales_date=sale_date,
                    customer_code=clean_str(row.iloc[8]),
                    customer_name=str(row.iloc[9]) if not pd.isna(row.iloc[9]) else "",
                    product_code=product_code,
                    product_name=str(row.iloc[11]) if not pd.isna(row.iloc[11]) else "",
                    product_group=str(row.iloc[12]) if not pd.isna(row.iloc[12]) else "",
                    quantity=float(row.iloc[13]) if not pd.isna(row.iloc[13]) else 0.0,
                    price_per_unit=float(row.iloc[14]) if not pd.isna(row.iloc[14]) else 0.0,
                    total_amount=float(row.iloc[15]) if not pd.isna(row.iloc[15]) else 0.0,
                    discount_percent=float(row.iloc[16]) if not pd.isna(row.iloc[16]) else 0.0,
                    discount_baht=float(row.iloc[17]) if not pd.isna(row.iloc[17]) else 0.0,
                    net_value=float(row.iloc[18]) if not pd.isna(row.iloc[18]) else 0.0,
                    cost_per_unit=float(row.iloc[19]) if not pd.isna(row.iloc[19]) else 0.0,
                    total_cost=float(row.iloc[20]) if not pd.isna(row.iloc[20]) else 0.0,
                    profit=float(row.iloc[21]) if not pd.isna(row.iloc[21]) else 0.0,
                    profit_percent=float(row.iloc[22]) if not pd.isna(row.iloc[22]) else 0.0,
                    report_date=r_date
                )
                db.add(sales_item)
                total_imported += 1
            except Exception as e:
                print(f"Row error: {e}")
                continue
        
        db.commit()
        return {"status": "success", "message": f"เรียบร้อย! ได้บันทึกยอดขายหน้าร้าน {total_imported} รายการลงฐานข้อมูลแล้ว"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# --- Storefront Sales Data API ---
@app.get("/storefront-sales-data")
def get_storefront_sales_data(
    skip: int = 0,
    limit: int = 3000,
    db: Session = Depends(database.get_db),
):
    try:
        # ป้องกันโหลดหนักเกินไปจน backend ช้า/ค้าง: จำกัดผลลัพธ์และดึงเฉพาะคอลัมน์ที่หน้า UI ใช้
        if skip < 0:
            skip = 0
        if limit < 1:
            limit = 1
        if limit > 10000:
            limit = 10000

        results = (
            db.query(
                models.StorefrontSales.id,
                models.StorefrontSales.no,
                models.StorefrontSales.branch,
                models.StorefrontSales.product_name,
                models.StorefrontSales.product_group,
                models.StorefrontSales.quantity,
                models.StorefrontSales.net_value,
                models.StorefrontSales.total_cost,
            )
            .order_by(models.StorefrontSales.id.asc())
            .offset(skip)
            .limit(limit)
            .all()
        )
        return [
            {
                "id": r[0],
                "no": r[1],
                "branch": r[2],
                "product_name": r[3],
                "product_group": r[4],
                "quantity": r[5],
                "net_value": r[6],
                "total_cost": r[7]
            } for r in results
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def _storefront_service_report_month(model, year: int, month: int):
    """กรอง storefront_sales / service_center_sales ตาม report_date รายเดือน"""
    return and_(
        model.report_date.isnot(None),
        extract("year", model.report_date) == year,
        extract("month", model.report_date) == month,
    )


# --- Service Center Sales Data API ---
@app.get("/sales-summary-by-branch")
def get_sales_summary(
    year: Optional[int] = None,
    month: Optional[int] = None,
    db: Session = Depends(database.get_db),
):
    try:
        from sqlalchemy import or_, and_

        if (year is None) != (month is None):
            raise HTTPException(status_code=400, detail="ส่ง year และ month คู่กัน หรือไม่ส่งทั้งคู่")
        if month is not None and (month < 1 or month > 12):
            raise HTTPException(status_code=400, detail="month must be 1-12")
        use_m = year is not None and month is not None

        # 1. ดึงข้อมูลจากหน้าร้าน (หักส่วนลดแล้วใช้ net_value, ทุนใช้ total_cost)
        sf_q = db.query(
            models.StorefrontSales.branch,
            func.sum(models.StorefrontSales.net_value).label("sales"),
            func.sum(models.StorefrontSales.total_cost).label("cost"),
        )
        if use_m:
            sf_q = sf_q.filter(_storefront_service_report_month(models.StorefrontSales, year, month))
        storefront_data = sf_q.group_by(models.StorefrontSales.branch).all()

        # 2. ดึงข้อมูลจากศูนย์บริการ
        sv_q = (
            db.query(
                models.ServiceCenterSales.branch,
                func.sum(models.ServiceCenterSales.net_price).label("sales"),
                func.sum(models.ServiceCenterSales.approved_amount).label("cost"),
            )
            .filter(
                or_(
                    and_(
                        models.ServiceCenterSales.branch != "PDIนอก",
                        or_(
                            models.ServiceCenterSales.job_type.ilike("spare part"),
                            models.ServiceCenterSales.job_type.ilike("oil"),
                        ),
                    ),
                    and_(
                        models.ServiceCenterSales.branch == "PDIนอก",
                        or_(
                            models.ServiceCenterSales.job_type.ilike("sublet"),
                            models.ServiceCenterSales.job_type.ilike("miscellaneous"),
                        ),
                    ),
                )
            )
        )
        if use_m:
            sv_q = sv_q.filter(_storefront_service_report_month(models.ServiceCenterSales, year, month))
        service_data = sv_q.group_by(models.ServiceCenterSales.branch).all()

        # 3. รวมข้อมูล (Merge)
        summary = {}
        
        for r in storefront_data:
            b = r.branch or "ไม่ระบุ"
            if b not in summary: summary[b] = {"sales": 0, "cost": 0}
            summary[b]["sales"] += (r.sales or 0)
            summary[b]["cost"] += (r.cost or 0)

        for r in service_data:
            b = r.branch or "ไม่ระบุ"
            if b not in summary: summary[b] = {"sales": 0, "cost": 0}
            summary[b]["sales"] += (r.sales or 0)
            summary[b]["cost"] += (r.cost or 0)

        # 4. คำนวณกำไรและจัดรูปแบบผลลัพธ์
        results = []
        for b, data in summary.items():
            profit = data["sales"] - data["cost"]
            margin = (profit / data["sales"] * 100) if data["sales"] > 0 else 0
            results.append({
                "branch": b,
                "total_sales": data["sales"],
                "total_cost": data["cost"],
                "profit": profit,
                "profit_percent": margin
            })

        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/sales-source-summary")
def get_sales_source_summary(
    year: Optional[int] = None,
    month: Optional[int] = None,
    db: Session = Depends(database.get_db),
):
    try:
        from sqlalchemy import or_, and_

        if (year is None) != (month is None):
            raise HTTPException(status_code=400, detail="ส่ง year และ month คู่กัน หรือไม่ส่งทั้งคู่")
        if month is not None and (month < 1 or month > 12):
            raise HTTPException(status_code=400, detail="month must be 1-12")
        use_m = year is not None and month is not None

        # 1. ดึงยอดขายหน้าร้านแยกตามสาขา
        sf_q = db.query(
            models.StorefrontSales.branch,
            func.sum(models.StorefrontSales.net_value).label("sales"),
        )
        if use_m:
            sf_q = sf_q.filter(_storefront_service_report_month(models.StorefrontSales, year, month))
        storefront_data = sf_q.group_by(models.StorefrontSales.branch).all()

        # 2. ดึงยอดขายศูนย์บริการแยกตามสาขา
        sv_q = (
            db.query(
                models.ServiceCenterSales.branch,
                func.sum(models.ServiceCenterSales.net_price).label("sales"),
            )
            .filter(
                or_(
                    and_(
                        models.ServiceCenterSales.branch != "PDIนอก",
                        or_(
                            models.ServiceCenterSales.job_type.ilike("spare part"),
                            models.ServiceCenterSales.job_type.ilike("oil"),
                        ),
                    ),
                    and_(
                        models.ServiceCenterSales.branch == "PDIนอก",
                        or_(
                            models.ServiceCenterSales.job_type.ilike("sublet"),
                            models.ServiceCenterSales.job_type.ilike("miscellaneous"),
                        ),
                    ),
                )
            )
        )
        if use_m:
            sv_q = sv_q.filter(_storefront_service_report_month(models.ServiceCenterSales, year, month))
        service_data = sv_q.group_by(models.ServiceCenterSales.branch).all()

        # 3. รวมข้อมูลแยกตามสาขา
        summary = {}
        
        # ใส่ข้อมูลหน้าร้าน
        for r in storefront_data:
            b = r.branch or "ไม่ระบุ"
            if b not in summary: summary[b] = {"storefront": 0, "service": 0}
            summary[b]["storefront"] = float(r.sales or 0)

        # ใส่ข้อมูลศูนย์บริการ
        for r in service_data:
            b = r.branch or "ไม่ระบุ"
            if b not in summary: summary[b] = {"storefront": 0, "service": 0}
            summary[b]["service"] = float(r.sales or 0)

        # 4. จัดรูปแบบผลลัพธ์
        results = []
        for b, data in summary.items():
            results.append({
                "branch": b,
                "storefront": data["storefront"],
                "service": data["service"],
                "total": data["storefront"] + data["service"]
            })

        # เรียงตามสาขา (FK, FR นำหน้า)
        def branch_sort_key(x):
            b = x["branch"]
            if b == 'FK': return (0, b)
            if b == 'FR': return (1, b)
            return (2, b)
            
        results.sort(key=branch_sort_key)
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/service-sales-data")
def get_service_sales_data(
    skip: int = 0,
    limit: int = 3000,
    db: Session = Depends(database.get_db),
):
    try:
        if skip < 0:
            skip = 0
        if limit < 1:
            limit = 1
        if limit > 10000:
            limit = 10000

        # ดึงเฉพาะคอลัมน์ที่ใช้บนหน้า Service เพื่อลด payload และลดโอกาสค้าง
        results = (
            db.query(
                models.ServiceCenterSales.id,
                models.ServiceCenterSales.branch,
                models.ServiceCenterSales.job_type,
                models.ServiceCenterSales.part_group,
                models.ServiceCenterSales.job_name,
                models.ServiceCenterSales.quantity,
                models.ServiceCenterSales.net_price,
                models.ServiceCenterSales.approved_amount,
            )
            .order_by(models.ServiceCenterSales.id.asc())
            .offset(skip)
            .limit(limit)
            .all()
        )
        return [
            {
                "id": r[0],
                "branch": r[1],
                "job_type": r[2],
                "spare_part_group": r[3],
                "job_name": r[4],
                "quantity": r[5],
                "net_value": r[6],
                "total_cost": r[7]
            } for r in results
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
@app.post("/verify-service-sales")
async def verify_service_excel(file: UploadFile = File(...)):
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Only Excel files are allowed")
    try:
        contents = await file.read()
        df = pd.read_excel(io.BytesIO(contents), header=1)
        # กรองจากเลขที่ใบแจ้งซ่อม (index 1) เพื่อหาจำนวนทั้งหมด
        df_clean = df.dropna(subset=[df.columns[1]])
        count = len(df_clean)
        
        is_pdi_nok = 'PDIนอก' in file.filename
        
        # กรองรายการสำหรับคำนวณยอดเงินตามประเภทไฟล์
        def is_target_job(row):
            cat = str(row.iloc[9]).strip().lower()
            if is_pdi_nok:
                return cat in ['sublet', 'miscellaneous']
            else:
                return cat in ['spare part', 'oil']

        df_parts = df_clean[df_clean.apply(is_target_job, axis=1)]
        
        total_amount = 0
        total_cost = 0
        try:
            # คอลัมน์ 18 (ราคาสุทธิ)
            total_amount = pd.to_numeric(df_parts.iloc[:, 18], errors='coerce').sum()
            # คอลัมน์ 20 (ราคาทุน/Approved Amount)
            total_cost = pd.to_numeric(df_parts.iloc[:, 20], errors='coerce').sum()
        except:
            pass

        return {
            "count": count, 
            "total_amount": float(total_amount),
            "total_cost": float(total_cost)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading service file: {str(e)}")

@app.post("/upload-service-sales")
async def upload_service_excel(
    file: UploadFile = File(...), 
    selected_branch: str = Form(...),
    report_date: Optional[str] = Form(None),
    db: Session = Depends(database.get_db)
):
    try:
        r_date = pd.to_datetime(report_date, errors='coerce') if report_date else None
        contents = await file.read()
        df = pd.read_excel(io.BytesIO(contents), header=1)
        
        def clean_s(val):
            if pd.isna(val): return ""
            try:
                if isinstance(val, (int, float)): return str(int(float(val)))
                return str(val).strip()
            except: return str(val).strip()

        def clean_f(val):
            try: return float(val) if not pd.isna(val) else 0.0
            except: return 0.0

        def clean_d(val):
            if pd.isna(val): return None
            return pd.to_datetime(val, errors='coerce')

        total_imported = 0
        for _, row in df.iterrows():
            try:
                # เลขที่ใบแจ้งซ่อม (index 1)
                ro_no = clean_s(row.iloc[1])
                if not ro_no or ro_no.lower() == 'nan':
                    continue

                # บันทึกทุกรายการ (เพื่อให้ได้ 3,968 รายการ)
                service_item = models.ServiceCenterSales(
                    branch=selected_branch,
                    charge_type=clean_s(row.iloc[0]),
                    repair_order_no=ro_no,
                    invoice_no=clean_s(row.iloc[2]),
                    invoice_date=clean_d(row.iloc[3]),
                    customer_code=clean_s(row.iloc[4]),
                    customer_name=clean_s(row.iloc[5]),
                    repair_order_date=clean_d(row.iloc[6]),
                    closed_date=clean_d(row.iloc[7]),
                    delivery_date=clean_d(row.iloc[8]),
                    job_type=clean_s(row.iloc[9]),
                    job_code=clean_s(row.iloc[10]),
                    part_group=clean_s(row.iloc[11]),
                    job_name=clean_s(row.iloc[12]),
                    quantity=clean_f(row.iloc[13]),
                    price_per_unit=clean_f(row.iloc[14]),
                    price=clean_f(row.iloc[15]),
                    discount_percent=clean_f(row.iloc[16]),
                    discount_baht=clean_f(row.iloc[17]),
                    net_price=clean_f(row.iloc[18]),
                    approved_amount=clean_f(row.iloc[20]),
                    cost=clean_f(row.iloc[19]),
                    profit=clean_f(row.iloc[21]),
                    license_plate=clean_s(row.iloc[22]),
                    service_advisor=clean_s(row.iloc[23]),
                    tax_invoice_no=clean_s(row.iloc[24]),
                    tax_invoice_date=clean_d(row.iloc[25]),
                    claim_approved_date=clean_d(row.iloc[26]),
                    claim_prepared_date=clean_d(row.iloc[27]),
                    internal_approve_status=clean_s(row.iloc[28]),
                    internal_approve_datetime=clean_d(row.iloc[29]),
                    internal_approver_name=clean_s(row.iloc[30]),
                    charge_type_changed_date=clean_d(row.iloc[31]),
                    changed_charge_type=clean_s(row.iloc[32]),
                    appointment_no=clean_s(row.iloc[33]),
                    appointment_date=clean_d(row.iloc[34]),
                    af_booking_id=clean_s(row.iloc[35]),
                    af_booking_date=clean_d(row.iloc[36]),
                    af_booking_time=clean_s(row.iloc[37]),
                    service_date=clean_d(row.iloc[38]),
                    service_time=clean_s(row.iloc[39]),
                    appointment_type=clean_s(row.iloc[40]),
                    booking_source=clean_s(row.iloc[41]),
                    vin_no=clean_s(row.iloc[42]),
                    model_code=clean_s(row.iloc[43]),
                    model_name=clean_s(row.iloc[44]),
                    insurance_approve_no=clean_s(row.iloc[45]),
                    campaign=clean_s(row.iloc[46]),
                    user_code=clean_s(row.iloc[47]),
                    user_name=clean_s(row.iloc[48]),
                    special_discount=clean_f(row.iloc[49]),
                    af_end_bill_discount=clean_f(row.iloc[50]),
                    dealer_end_bill_discount=clean_f(row.iloc[51]),
                    base_model=clean_s(row.iloc[52]),
                    requisition_no=clean_s(row.iloc[53]),
                    salesperson_code=clean_s(row.iloc[54]),
                    salesperson_name=clean_s(row.iloc[55]),
                    report_date=r_date
                )
                db.add(service_item)
                total_imported += 1
            except Exception as e:
                print(f"Service row error: {e}")
                continue
        
        db.commit()
        return {"status": "success", "message": f"เรียบร้อย! ได้บันทึกยอดขายศูนย์บริการ {total_imported} รายการลงฐานข้อมูลแล้ว"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# --- Summary API for Category Management ---
@app.get("/stock-summary")
def get_stock_summary(db: Session = Depends(database.get_db)):
    try:
        from sqlalchemy import text
        # ยุบรวมกลุ่มสินค้าเดียวกันเข้าด้วยกัน (Aggregated View)
        # เฉพาะกลุ่มที่ยังไม่ได้จัดหมวดหมู่ (target_type_id IS NULL)
        query = text("""
            SELECT 
                MIN(s.id) as id, 
                s.product_group, 
                SUM(s.total_value) as total_value,
                COUNT(s.id) as record_count
            FROM stock_balance s
            LEFT JOIN Product_Mapping m ON (s.product_group = m.product_group OR s.product_code = m.product_group)
            WHERE m.target_type_id IS NULL
            GROUP BY s.product_group
            ORDER BY s.product_group ASC
        """)
        result = db.execute(query).fetchall()
        return [
            {
                "id": r[0], 
                "product_group": r[1] or "ไม่ระบุกลุ่ม", 
                "total_value": float(r[2]),
                "record_count": r[3]
            } for r in result
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/stock-items/{product_group}")
def get_stock_items(product_group: str, db: Session = Depends(database.get_db)):
    try:
        from sqlalchemy import text
        query = text("""
            SELECT 
                s.product_code, 
                MAX(s.product_name) as product_name, 
                SUM(s.total_value) as total_value,
                SUM(s.quantity) as quantity
            FROM stock_balance s
            LEFT JOIN Product_Mapping m ON (s.product_group = m.product_group OR s.product_code = m.product_group)
            WHERE s.product_group = :group AND m.target_type_id IS NULL
            GROUP BY s.product_code
            ORDER BY s.product_code ASC
        """)
        # For groups with no name, map it back to what we expect
        q_group = None if product_group == "ไม่ระบุกลุ่ม" else product_group
        result = db.execute(query, {"group": q_group}).fetchall()
        return [
            {
                "product_code": r[0],
                "product_name": r[1],
                "total_value": float(r[2]) if r[2] else 0,
                "quantity": float(r[3]) if r[3] else 0
            } for r in result
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/inventory-stock-groups")
def get_inventory_stock_groups(unmapped_only: bool = False, db: Session = Depends(database.get_db)):
    """
    ยุบรวมตาม product_group จาก stock_balance (eaksaha_inventory)
    - สาขา: รายชื่อสาขาที่ไม่ซ้ำ (คั่นด้วย comma)
    - รายการ: จำนวนแถวในตาราง stock_balance ของกลุ่มนั้น
    - มูลค่าคงเหลือ: SUM(quantity * cost_per_unit)
    - unmapped_only=true: เฉพาะแถวที่ยังไม่มี Product_Mapping (เหมือน /stock-summary แต่คงรูปแบบ branch)
    """
    try:
        only = 1 if unmapped_only else 0
        query = text("""
            WITH base AS (
                SELECT s.*
                FROM stock_balance s
                LEFT JOIN Product_Mapping m ON (
                    s.product_group = m.product_group OR s.product_code = m.product_group
                )
                WHERE (:only_unmapped = 0 OR m.target_type_id IS NULL)
            ),
            grp AS (
                SELECT
                    CASE
                        WHEN s.product_group IS NULL OR LTRIM(RTRIM(CAST(s.product_group AS NVARCHAR(200)))) = N''
                        THEN N'ไม่ระบุกลุ่ม'
                        ELSE s.product_group
                    END AS product_group,
                    COUNT(*) AS item_count,
                    SUM(ISNULL(s.quantity, 0) * ISNULL(s.cost_per_unit, 0)) AS total_value
                FROM base s
                GROUP BY
                    CASE
                        WHEN s.product_group IS NULL OR LTRIM(RTRIM(CAST(s.product_group AS NVARCHAR(200)))) = N''
                        THEN N'ไม่ระบุกลุ่ม'
                        ELSE s.product_group
                    END
            ),
            br AS (
                SELECT
                    d.product_group,
                    STRING_AGG(CAST(d.branch AS NVARCHAR(MAX)), N', ')
                        WITHIN GROUP (ORDER BY d.branch) AS branch_list
                FROM (
                    SELECT DISTINCT
                        CASE
                            WHEN s.product_group IS NULL OR LTRIM(RTRIM(CAST(s.product_group AS NVARCHAR(200)))) = N''
                            THEN N'ไม่ระบุกลุ่ม'
                            ELSE s.product_group
                        END AS product_group,
                        LTRIM(RTRIM(CAST(s.branch AS NVARCHAR(200)))) AS branch
                    FROM base s
                    WHERE s.branch IS NOT NULL
                      AND LTRIM(RTRIM(CAST(s.branch AS NVARCHAR(200)))) <> N''
                ) d
                GROUP BY d.product_group
            )
            SELECT g.product_group, b.branch_list, g.item_count, g.total_value
            FROM grp g
            LEFT JOIN br b ON g.product_group = b.product_group
            ORDER BY g.product_group ASC
        """)
        rows = db.execute(query, {"only_unmapped": only}).fetchall()
        out = []
        for r in rows:
            pg = r[0] or "ไม่ระบุกลุ่ม"
            br = (r[1] or "").strip()
            out.append(
                {
                    "product_group": pg,
                    "branch": br if br else "-",
                    "item_count": int(r[2] or 0),
                    "total_value": float(r[3] or 0),
                }
            )
        return out
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/inventory-stock-group-items")
def get_inventory_stock_group_items(product_group: str, unmapped_only: bool = False, db: Session = Depends(database.get_db)):
    """รายการสินค้าในกลุ่ม — หนึ่งแถวต่อหนึ่งแถวใน stock_balance (ไม่ DISTINCT ตาม code/name เพราะจะไม่ตรงกับ item_count ที่นับทุกแถว)"""
    try:
        only = 1 if unmapped_only else 0
        query = text("""
            SELECT
                s.id,
                LTRIM(RTRIM(CAST(s.branch AS NVARCHAR(200)))) AS branch,
                LTRIM(RTRIM(CAST(s.product_code AS NVARCHAR(200)))) AS product_code,
                COALESCE(
                    NULLIF(LTRIM(RTRIM(CAST(s.product_name AS NVARCHAR(500)))), N''),
                    N'(ไม่ระบุชื่อสินค้า)'
                ) AS product_name,
                CAST(ISNULL(s.total_value, ISNULL(s.quantity, 0) * ISNULL(s.cost_per_unit, 0)) AS FLOAT) AS line_value,
                s.report_date
            FROM stock_balance s
            LEFT JOIN Product_Mapping m ON (
                s.product_group = m.product_group OR s.product_code = m.product_group
            )
            WHERE
                CASE
                    WHEN s.product_group IS NULL OR LTRIM(RTRIM(CAST(s.product_group AS NVARCHAR(200)))) = N''
                    THEN N'ไม่ระบุกลุ่ม'
                    ELSE s.product_group
                END = CAST(:pg AS NVARCHAR(4000))
                AND (:only_unmapped = 0 OR m.target_type_id IS NULL)
            ORDER BY s.branch ASC, s.product_name ASC, s.id ASC
        """)
        rows = db.execute(query, {"pg": product_group, "only_unmapped": only}).fetchall()
        out = []
        for r in rows:
            sid = int(r[0]) if r[0] is not None else None
            br = (r[1] or "").strip() if r[1] is not None else ""
            code = (r[2] or "").strip() if r[2] is not None else ""
            name = (r[3] or "").strip() or "(ไม่ระบุชื่อสินค้า)"
            lv = float(r[4]) if r[4] is not None else 0.0
            rd = r[5]
            out.append(
                {
                    "stock_id": sid,
                    "branch": br or None,
                    "product_code": code or None,
                    "product_name": name,
                    "line_value": lv,
                    "report_date": rd.isoformat() if rd else None,
                }
            )
        return out
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


from sqlalchemy import func

# --- Type Master API ---
@app.get("/types")
def get_types(
    year: Optional[int] = None,
    month: Optional[int] = None,
    db: Session = Depends(database.get_db),
):
    from sqlalchemy import or_

    if (year is None) != (month is None):
        raise HTTPException(status_code=400, detail="ส่ง year และ month คู่กัน หรือไม่ส่งทั้งคู่")
    if month is not None and (month < 1 or month > 12):
        raise HTTPException(status_code=400, detail="month must be 1-12")

    use_report_month = year is not None and month is not None

    def stock_join_on_mapping():
        on = or_(
            models.Stock.product_group == models.ProductMapping.product_group,
            models.Stock.product_code == models.ProductMapping.product_group,
        )
        if use_report_month:
            return and_(
                on,
                models.Stock.report_date.isnot(None),
                extract("year", models.Stock.report_date) == year,
                extract("month", models.Stock.report_date) == month,
            )
        return on

    # 1. ดึงข้อมูล Master และสรุปยอดรวม (จาก stock_balance ผ่าน Product_Mapping)
    types = (
        db.query(
            models.TypeMaster,
            func.count(models.Stock.id).label("item_count"),
            func.sum(models.Stock.total_value).label("total_sum"),
        )
        .outerjoin(
            models.ProductMapping,
            models.ProductMapping.target_type_id == models.TypeMaster.id,
        )
        .outerjoin(models.Stock, stock_join_on_mapping())
        .filter(models.TypeMaster.is_active == True)
        .group_by(
            models.TypeMaster.id,
            models.TypeMaster.name,
            models.TypeMaster.is_active,
            models.TypeMaster.created_at,
        )
        .order_by(models.TypeMaster.name)
        .all()
    )

    # 2. ดึงข้อมูลแยกรายสาขาของแต่ละหมวดหมู่ (ดึงทั้งยอดเงิน และ จำนวนรายการ)
    branch_summary = (
        db.query(
            models.ProductMapping.target_type_id,
            models.Stock.branch,
            func.sum(models.Stock.total_value),
            func.count(models.Stock.id),
        )
        .join(models.Stock, stock_join_on_mapping())
        .group_by(models.ProductMapping.target_type_id, models.Stock.branch)
        .all()
    )

    # จัดกลุ่มข้อมูลรายสาขาให้เข้าง่าย (ชื่อสาขา trim ให้ตรงกับ /all-branches)
    branch_map = {}
    for tid, bname, bsum, bcount in branch_summary:
        if tid not in branch_map:
            branch_map[tid] = {}
        k = str(bname).strip() if bname is not None else "ไม่ระบุสาขา"
        branch_map[tid][k] = {
            "sum": float(bsum) if bsum else 0,
            "count": bcount if bcount else 0
        }

    return [
        {
            "id": r[0].id,
            "name": r[0].name,
            "item_count": r[1],
            "total_sum": float(r[2]) if r[2] else 0,
            "branches": branch_map.get(r[0].id, {}) 
        } for r in types
    ]

@app.get("/master-types")
def get_master_types(include_inactive: bool = False, db: Session = Depends(database.get_db)):
    """ดึง Type_Master — ค่าเริ่มต้นเฉพาะที่ใช้งานอยู่ (ไม่ให้การ์ด/Dropdown โผล่ประเภทที่ลบแล้ว)"""
    q = db.query(models.TypeMaster)
    if not include_inactive:
        q = q.filter(models.TypeMaster.is_active == True)
    return q.order_by(models.TypeMaster.name).all()

@app.post("/mappings")
def create_mapping(product_group: str = Form(...), target_type_id: int = Form(...), db: Session = Depends(database.get_db)):
    product_group = normalize_catalog_key(product_group)
    if not product_group:
        raise HTTPException(status_code=400, detail="ไม่พบคีย์สำหรับจัดประเภท (รหัส/กลุ่มสินค้า)")

    type_master = db.query(models.TypeMaster).filter(models.TypeMaster.id == target_type_id).first()
    if not type_master or not type_master.is_active:
        raise HTTPException(status_code=400, detail="ไม่พบประเภทสินค้าหรือประเภทถูกปิดใช้งานแล้ว")
    type_name = type_master.name

    # ลบ mapping เก่าที่คีย์เดียวกัน (รวมข้อมูลเก่าที่ยังไม่ normalize)
    for m in list(db.query(models.ProductMapping).all()):
        if normalize_catalog_key(m.product_group) == product_group:
            db.delete(m)

    new_mapping = models.ProductMapping(product_group=product_group, target_type_id=target_type_id)
    db.add(new_mapping)
    
    # Sync ไปยังตาราง stock_balance
    from sqlalchemy import or_
    db.query(models.Stock).filter(
        or_(
            models.Stock.product_group == product_group,
            models.Stock.product_code == product_group,
        )
    ).update({"type": type_name})
    
    db.commit()
    return {"status": "success"}

@app.post("/types")
def create_type(name: str = Form(...), db: Session = Depends(database.get_db)):
    # เช็คว่าเคยมีชื่อนี้แต่โดนซ่อนอยู่ไหม
    existing = db.query(models.TypeMaster).filter(models.TypeMaster.name == name).first()
    if existing:
        if not existing.is_active:
            existing.is_active = True # กู้คืนกลับมาถ้าเคยโดนซ่อน
            db.commit()
            return existing
        raise HTTPException(status_code=400, detail="ชื่อหมวดหมู่นี้มีอยู่แล้ว")
    new_type = models.TypeMaster(name=name)
    db.add(new_type)
    db.commit()
    db.refresh(new_type)
    return new_type

@app.get("/types/{type_id}/mappings")
def get_type_mappings(type_id: int, db: Session = Depends(database.get_db)):
    from sqlalchemy import or_
    # ดึงรายละเอียดสินค้าที่ถูก Map ไว้ในหมวดนี้ โดย Join เข้ากับตาราง Stock เพื่อเอา สาขา และ มูลค่ามาโชว์ในตาราง
    results = db.query(
        models.ProductMapping.id.label("mapping_id"),
        models.Stock.id,
        models.Stock.branch,
        models.Stock.product_group,
        models.Stock.product_name,
        models.Stock.product_code,
        models.Stock.total_value,
        models.Stock.report_date,
    ).join(
        models.Stock, 
        or_(
            models.Stock.product_group == models.ProductMapping.product_group,
            models.Stock.product_code == models.ProductMapping.product_group
        )
    ).filter(
        models.ProductMapping.target_type_id == type_id
    ).order_by(models.ProductMapping.created_at.desc(), models.Stock.id.asc()).all()

    return [
        {
            "mapping_id": r[0],
            "id": r[1],
            "branch": r[2],
            "product_group": r[3],
            "product_name": r[4],
            "product_code": r[5],
            "total_value": float(r[6]),
            "report_date": r[7].isoformat() if r[7] else None,
        } for r in results
    ]

@app.delete("/mappings/{mapping_id}")
def delete_mapping(mapping_id: int, db: Session = Depends(database.get_db)):
    from sqlalchemy import or_
    mapping = db.query(models.ProductMapping).filter(models.ProductMapping.id == mapping_id).first()
    if mapping:
        group_name = mapping.product_group
        db.delete(mapping)
        # ล้างค่าใน stock_balance
        db.query(models.Stock).filter(
            or_(
                models.Stock.product_group == group_name,
                models.Stock.product_code == group_name
            )
        ).update({"type": None})
        db.commit()
    return {"status": "success"}

@app.delete("/types/{type_id}/mappings")
def clear_type_mappings(type_id: int, db: Session = Depends(database.get_db)):
    """ลบ mapping ทั้งหมดของประเภทนี้ และล้าง type ใน stock ที่จับคู่ด้วย product_group หรือ product_code (คีย์ใน Product_Mapping อาจเป็นรหัสหรือชื่อกลุ่ม)"""
    from sqlalchemy import or_
    mappings = db.query(models.ProductMapping).filter(models.ProductMapping.target_type_id == type_id).all()
    keys = list(dict.fromkeys([m.product_group for m in mappings if m.product_group is not None and str(m.product_group).strip() != ""]))

    db.query(models.ProductMapping).filter(models.ProductMapping.target_type_id == type_id).delete()

    if keys:
        stock_cond = or_(
            *[
                or_(
                    models.Stock.product_group == k,
                    models.Stock.product_code == k,
                )
                for k in keys
            ]
        )
        db.query(models.Stock).filter(stock_cond).update({"type": None}, synchronize_session=False)

    db.commit()
    return {"status": "success"}

@app.delete("/types/{type_id}")
def delete_type(type_id: int, db: Session = Depends(database.get_db)):
    item = db.query(models.TypeMaster).filter(models.TypeMaster.id == type_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="ไม่พบข้อมูล")

    type_name = item.name

    # 1. ล้างข้อมูล Mapping ที่เคยเชื่อมกับ ID นี้ทิ้ง (เพื่อให้ข้อมูลกลับไปโผล่ฝั่งซ้าย)
    db.query(models.ProductMapping).filter(models.ProductMapping.target_type_id == type_id).delete()

    # 2. ล้างคอลัมน์ type ในสต็อกที่ยังถือชื่อประเภทนี้อยู่ (ไม่ให้สืบทอด/แสดงซ้ำหลังลบประเภท)
    db.query(models.Stock).filter(models.Stock.type == type_name).update({"type": None}, synchronize_session=False)

    # 3. ปิดการใช้งานหมวดหมู่ (Soft Delete)
    item.is_active = False

    db.commit()
    return {"message": "ลบหมวดหมู่และคืนค่ารายการสินค้าเรียบร้อยแล้ว"}


@app.post("/types/reconcile-stale-stock-type")
def reconcile_stale_stock_type(db: Session = Depends(database.get_db)):
    """
    ล้าง stock_balance.type ที่ชี้ไปชื่อประเภทที่ปิดใช้งาน/ไม่มีใน Type_Master ที่ active
    (ใช้ครั้งเดียวหลังแก้บัคลบประเภทเก่า หรือเมื่อข้อมูลค้างจากรุ่นโค้ดเดิม)
    """
    try:
        sql = text("""
            UPDATE s
            SET s.type = NULL
            FROM stock_balance AS s
            WHERE s.type IS NOT NULL
              AND NOT EXISTS (
                  SELECT 1
                  FROM Type_Master AS tm
                  WHERE tm.name = s.type AND ISNULL(tm.is_active, 1) = 1
              )
        """)
        result = db.execute(sql)
        db.commit()
        n = getattr(result, "rowcount", None)
        return {"status": "success", "rows_updated": int(n) if n is not None else 0}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# --- Sales Type & Mapping API ---
@app.get("/sales-types")
def get_sales_types(db: Session = Depends(database.get_db)):
    # ดึงยอดสรุปแยกตามสาขาสำหรับ Sales
    from sqlalchemy import func
    
    types = db.query(models.SalesTypeMaster).filter(models.SalesTypeMaster.is_active == True).all()
    
    # ดึงข้อมูลจาก storefront_sales มาสรุปยอด
    sales_data = db.query(
        models.SalesTypeMaster.id,
        models.StorefrontSales.branch,
        func.count(models.StorefrontSales.id).label("count"),
        func.sum(models.StorefrontSales.net_value).label("sum")
    ).join(
        models.SalesProductMapping, models.SalesProductMapping.target_type_id == models.SalesTypeMaster.id
    ).join(
        models.StorefrontSales, models.StorefrontSales.product_group == models.SalesProductMapping.product_group
    ).group_by(models.SalesTypeMaster.id, models.StorefrontSales.branch).all()

    # สร้าง Map สรุปยอดแยกตาม Type และ Branch
    stats_map = {}
    for tid, branch, count, total_sum in sales_data:
        if tid not in stats_map:
            stats_map[tid] = {"branches": {}, "total_sum": 0, "item_count": 0}
        stats_map[tid]["branches"][branch] = {"count": count, "sum": total_sum or 0}
        stats_map[tid]["total_sum"] += (total_sum or 0)
        stats_map[tid]["item_count"] += count

    result = []
    for t in types:
        stats = stats_map.get(t.id, {"branches": {}, "total_sum": 0, "item_count": 0})
        result.append({
            "id": t.id,
            "name": t.name,
            "total_sum": stats["total_sum"],
            "item_count": stats["item_count"],
            "branches": stats["branches"]
        })
    
    return result

@app.post("/sales-types")
def create_sales_type(name: str = Form(...), db: Session = Depends(database.get_db)):
    db_type = db.query(models.SalesTypeMaster).filter(models.SalesTypeMaster.name == name).first()
    if db_type:
        db_type.is_active = True
        db.commit()
        return db_type
    
    new_type = models.SalesTypeMaster(name=name)
    db.add(new_type)
    db.commit()
    db.refresh(new_type)
    return new_type

@app.delete("/sales-types/{type_id}")
def delete_sales_type(type_id: int, db: Session = Depends(database.get_db)):
    db_type = db.query(models.SalesTypeMaster).filter(models.SalesTypeMaster.id == type_id).first()
    if db_type:
        db_type.is_active = False # Soft delete
        db.commit()
    return {"status": "success"}

@app.get("/sales-types/{type_id}/mappings")
def get_sales_mappings(type_id: int, db: Session = Depends(database.get_db)):
    # ดึงรายการ product_group ที่ถูก Map ไว้กับ Type นี้
    mappings = db.query(models.SalesProductMapping).filter(models.SalesProductMapping.target_type_id == type_id).all()
    
    # ดึงยอดรวมจาก storefront_sales ของแต่ละ product_group
    from sqlalchemy import func
    result = []
    for m in mappings:
        stats = db.query(
            func.count(models.StorefrontSales.id).label("count"),
            func.sum(models.StorefrontSales.net_value).label("sum")
        ).filter(models.StorefrontSales.product_group == m.product_group).first()
        
        result.append({
            "mapping_id": m.id,
            "product_group": m.product_group,
            "item_count": stats.count or 0,
            "total_value": stats.sum or 0
        })
    return result

@app.post("/sales-mappings")
def create_sales_mapping(
    product_group: str = Form(...), 
    target_type_id: int = Form(...), 
    db: Session = Depends(database.get_db)
):
    # ลบ mapping เก่าออกก่อนถ้ามี (1 product group อยู่ได้ 1 type)
    db.query(models.SalesProductMapping).filter(models.SalesProductMapping.product_group == product_group).delete()
    
    new_mapping = models.SalesProductMapping(
        product_group=product_group,
        target_type_id=target_type_id
    )
    db.add(new_mapping)
    db.commit()
    return {"status": "success"}

@app.delete("/sales-mappings/{mapping_id}")
def delete_sales_mapping(mapping_id: int, db: Session = Depends(database.get_db)):
    db.query(models.SalesProductMapping).filter(models.SalesProductMapping.id == mapping_id).delete()
    db.commit()
    return {"status": "success"}


def _service_spare_oil_job_filter():
    """ตัวกรอง job_type/สาขาเดียวกับ sales-summary-by-branch (ศูนย์บริการ)"""
    return or_(
        and_(
            models.ServiceCenterSales.branch != "PDIนอก",
            or_(
                models.ServiceCenterSales.job_type.ilike("spare part"),
                models.ServiceCenterSales.job_type.ilike("oil"),
            ),
        ),
        and_(
            models.ServiceCenterSales.branch == "PDIนอก",
            or_(
                models.ServiceCenterSales.job_type.ilike("sublet"),
                models.ServiceCenterSales.job_type.ilike("miscellaneous"),
            ),
        ),
    )


def _report_month_clause(model, year: int, month: int):
    return and_(
        model.report_date.isnot(None),
        extract("year", model.report_date) == year,
        extract("month", model.report_date) == month,
    )


@app.get("/dashboard-period-summary")
def get_dashboard_period_summary(
    year: int,
    month: int,
    db: Session = Depends(database.get_db),
):
    """
    สรุปแดชบอร์ดตามเดือนรายงาน (report_date) ของสต็อก / ขายหน้าร้าน / ขายศูนย์บริการ
    ใช้ร่วมกับหน้า Dashboard ที่เลือกปี-เดือน
    """
    if month < 1 or month > 12:
        raise HTTPException(status_code=400, detail="month must be 1-12")

    try:
        # --- types (สต็อกคงเหลือแยกกลุ่ม) ตามเดือน report_date ของ stock_balance ---
        types_rows = (
            db.query(
                models.TypeMaster,
                func.count(models.Stock.id).label("item_count"),
                func.sum(models.Stock.total_value).label("total_sum"),
            )
            .outerjoin(
                models.ProductMapping,
                models.ProductMapping.target_type_id == models.TypeMaster.id,
            )
            .outerjoin(
                models.Stock,
                and_(
                    or_(
                        models.Stock.product_group == models.ProductMapping.product_group,
                        models.Stock.product_code == models.ProductMapping.product_group,
                    ),
                    _report_month_clause(models.Stock, year, month),
                ),
            )
            .filter(models.TypeMaster.is_active == True)
            .group_by(
                models.TypeMaster.id,
                models.TypeMaster.name,
                models.TypeMaster.is_active,
                models.TypeMaster.created_at,
            )
            .order_by(models.TypeMaster.name)
            .all()
        )

        branch_summary = (
            db.query(
                models.ProductMapping.target_type_id,
                models.Stock.branch,
                func.sum(models.Stock.total_value),
                func.count(models.Stock.id),
            )
            .join(
                models.Stock,
                and_(
                    or_(
                        models.Stock.product_group == models.ProductMapping.product_group,
                        models.Stock.product_code == models.ProductMapping.product_group,
                    ),
                    _report_month_clause(models.Stock, year, month),
                ),
            )
            .group_by(models.ProductMapping.target_type_id, models.Stock.branch)
            .all()
        )

        branch_map = {}
        for tid, bname, bsum, bcount in branch_summary:
            if tid not in branch_map:
                branch_map[tid] = {}
            k = str(bname).strip() if bname else "ไม่ระบุสาขา"
            branch_map[tid][k] = {
                "sum": float(bsum) if bsum else 0,
                "count": int(bcount) if bcount else 0,
            }

        types_out = [
            {
                "id": r[0].id,
                "name": r[0].name,
                "item_count": r[1] or 0,
                "total_sum": float(r[2]) if r[2] else 0,
                "branches": branch_map.get(r[0].id, {}),
            }
            for r in types_rows
        ]

        # --- inventory by branch (เดือนเดียวกัน) ---
        inv_rows = (
            db.query(
                models.Stock.branch,
                func.count(models.Stock.id).label("item_count"),
                func.sum(models.Stock.quantity).label("total_qty"),
                func.sum(models.Stock.total_value).label("total_value"),
            )
            .filter(_report_month_clause(models.Stock, year, month))
            .group_by(models.Stock.branch)
            .all()
        )
        inventory_out = []
        for s in inv_rows:
            b_name = str(s.branch).strip() if s.branch else "ไม่ระบุสาขา"
            inventory_out.append(
                {
                    "branch": b_name or "ไม่ระบุสาขา",
                    "item_count": s.item_count,
                    "total_qty": float(s.total_qty or 0),
                    "total_value": float(s.total_value or 0),
                    "ford_value": float(s.total_value or 0),
                }
            )

        # --- sales summary by branch (หน้าร้าน + ศูนย์ ตาม job filter) ---
        storefront_data = (
            db.query(
                models.StorefrontSales.branch,
                func.sum(models.StorefrontSales.net_value).label("sales"),
                func.sum(models.StorefrontSales.total_cost).label("cost"),
            )
            .filter(_report_month_clause(models.StorefrontSales, year, month))
            .group_by(models.StorefrontSales.branch)
            .all()
        )
        service_data = (
            db.query(
                models.ServiceCenterSales.branch,
                func.sum(models.ServiceCenterSales.net_price).label("sales"),
                func.sum(models.ServiceCenterSales.approved_amount).label("cost"),
            )
            .filter(_service_spare_oil_job_filter())
            .filter(_report_month_clause(models.ServiceCenterSales, year, month))
            .group_by(models.ServiceCenterSales.branch)
            .all()
        )

        summary = {}
        for r in storefront_data:
            b = (r.branch or "ไม่ระบุ").strip() or "ไม่ระบุ"
            if b not in summary:
                summary[b] = {"sales": 0.0, "cost": 0.0}
            summary[b]["sales"] += float(r.sales or 0)
            summary[b]["cost"] += float(r.cost or 0)
        for r in service_data:
            b = (r.branch or "ไม่ระบุ").strip() or "ไม่ระบุ"
            if b not in summary:
                summary[b] = {"sales": 0.0, "cost": 0.0}
            summary[b]["sales"] += float(r.sales or 0)
            summary[b]["cost"] += float(r.cost or 0)

        sales_by_branch = []
        for b, data in summary.items():
            profit = data["sales"] - data["cost"]
            margin = (profit / data["sales"] * 100) if data["sales"] > 0 else 0
            sales_by_branch.append(
                {
                    "branch": b,
                    "total_sales": data["sales"],
                    "total_cost": data["cost"],
                    "profit": profit,
                    "profit_percent": margin,
                }
            )

        # --- sales by source (หน้าร้าน vs ศูนย์) ---
        sf_src = (
            db.query(
                models.StorefrontSales.branch,
                func.sum(models.StorefrontSales.net_value).label("sales"),
            )
            .filter(_report_month_clause(models.StorefrontSales, year, month))
            .group_by(models.StorefrontSales.branch)
            .all()
        )
        sv_src = (
            db.query(
                models.ServiceCenterSales.branch,
                func.sum(models.ServiceCenterSales.net_price).label("sales"),
            )
            .filter(_service_spare_oil_job_filter())
            .filter(_report_month_clause(models.ServiceCenterSales, year, month))
            .group_by(models.ServiceCenterSales.branch)
            .all()
        )
        src_map = {}
        for r in sf_src:
            b = (r.branch or "ไม่ระบุ").strip() or "ไม่ระบุ"
            if b not in src_map:
                src_map[b] = {"storefront": 0.0, "service": 0.0}
            src_map[b]["storefront"] = float(r.sales or 0)
        for r in sv_src:
            b = (r.branch or "ไม่ระบุ").strip() or "ไม่ระบุ"
            if b not in src_map:
                src_map[b] = {"storefront": 0.0, "service": 0.0}
            src_map[b]["service"] = float(r.sales or 0)
        sales_source_out = [
            {
                "branch": b,
                "storefront": v["storefront"],
                "service": v["service"],
                "total": v["storefront"] + v["service"],
            }
            for b, v in src_map.items()
        ]

        def _branch_sort_key(x):
            b = x["branch"]
            order = {
                "FK": 0,
                "FR": 1,
                "FP": 2,
                "FPI": 3,
                "PDIนอก": 4,
                "PDI": 5,
                "BP": 6,
            }
            return (order.get(b, 50), b)

        sales_by_branch.sort(key=_branch_sort_key)
        sales_source_out.sort(key=_branch_sort_key)

        # --- สาขาคอลัมน์รวม (types) ---
        branch_keys = set()
        for t in types_out:
            branch_keys.update(t.get("branches") or {})
        for inv in inventory_out:
            branch_keys.add(inv["branch"])
        for s in sales_by_branch:
            branch_keys.add(s["branch"])

        def _col_sort(b):
            order = {
                "FK": 0,
                "FR": 1,
                "FP": 2,
                "FPI": 3,
                "PDI": 4,
                "PDIนอก": 5,
                "BP": 6,
            }
            return (order.get(b, 99), b)

        branches_ordered = sorted(branch_keys, key=_col_sort)

        # --- ตารางเปรียบเทียบรายเดือน สองปี (ปีก่อน vs ปีที่เลือก) ---
        y_left = year - 1
        y_right = year
        thai_m = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]

        def _one_month_block(db_sess, y: int, m: int):
            sf_cost = (
                db_sess.query(func.coalesce(func.sum(models.StorefrontSales.total_cost), 0))
                .filter(_report_month_clause(models.StorefrontSales, y, m))
                .scalar()
            )
            sv_cost = (
                db_sess.query(func.coalesce(func.sum(models.ServiceCenterSales.approved_amount), 0))
                .filter(_service_spare_oil_job_filter())
                .filter(_report_month_clause(models.ServiceCenterSales, y, m))
                .scalar()
            )
            cost = float(sf_cost or 0) + float(sv_cost or 0)
            st_val = (
                db_sess.query(func.coalesce(func.sum(models.Stock.total_value), 0))
                .filter(_report_month_clause(models.Stock, y, m))
                .scalar()
            )
            stock = float(st_val or 0)
            ratio = (stock / cost) if cost > 0 else 0.0
            return {"cost": cost, "stock": stock, "stock_month_ratio": ratio}

        monthly_rows = []
        tot_l = {"cost": 0.0, "stock": 0.0}
        tot_r = {"cost": 0.0, "stock": 0.0}
        for m in range(1, 13):
            left = _one_month_block(db, y_left, m)
            right = _one_month_block(db, y_right, m)
            tot_l["cost"] += left["cost"]
            tot_l["stock"] += left["stock"]
            tot_r["cost"] += right["cost"]
            tot_r["stock"] += right["stock"]
            monthly_rows.append(
                {
                    "month": m,
                    "month_label": thai_m[m - 1],
                    "left": left,
                    "right": right,
                }
            )

        tot_l["stock_month_ratio"] = (tot_l["stock"] / tot_l["cost"]) if tot_l["cost"] > 0 else 0.0
        tot_r["stock_month_ratio"] = (tot_r["stock"] / tot_r["cost"]) if tot_r["cost"] > 0 else 0.0

        return {
            "period": {"year": year, "month": month},
            "compare_years": {"left": y_left, "right": y_right},
            "branches_ordered": branches_ordered,
            "types": types_out,
            "inventory_by_branch": inventory_out,
            "sales_by_branch": sales_by_branch,
            "sales_source_by_branch": sales_source_out,
            "monthly_compare": {
                "rows": monthly_rows,
                "totals": {"left": tot_l, "right": tot_r},
            },
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"dashboard-period-summary error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
