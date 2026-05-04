from sqlalchemy import Column, Integer, Float, DateTime, String, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.mssql import NVARCHAR
from datetime import datetime
from database import Base

class Stock(Base):
    __tablename__ = "stock_balance"
    id = Column(Integer, primary_key=True, index=True)
    no = Column(NVARCHAR(50)) 
    branch = Column(NVARCHAR(100))
    product_code = Column(NVARCHAR(100), index=True)
    substitute_code = Column(NVARCHAR(100), nullable=True) 
    product_name = Column(NVARCHAR(500))
    product_group = Column(NVARCHAR(200))
    location = Column(NVARCHAR(100), nullable=True) 
    brand = Column(NVARCHAR(100))
    mc_group = Column(NVARCHAR(100), nullable=True)
    unit = Column(NVARCHAR(50))
    quantity = Column(Float)
    cost_per_unit = Column(Float)
    total_value = Column(Float)
    selling_price = Column(Float)
    type = Column(NVARCHAR(255), nullable=True) # คอลัมน์ที่เก็บประเภทสินค้าที่จัดแล้ว (รองรับภาษาไทย)
    report_date = Column(DateTime, nullable=True) # เพิ่มคอลัมน์วันที่
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Branch(Base):
    __tablename__ = "branches"
    id = Column(Integer, primary_key=True, index=True)
    number = Column(Integer, default=0) # ยอดสต็อก
    sales_number = Column(Integer, default=0) # ยอดยอดขายหน้าร้าน
    service_number = Column(Integer, default=0) # ยอดยอดขายศูนย์บริการ
    name = Column(NVARCHAR(200), unique=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class StorefrontSales(Base):
    __tablename__ = "storefront_sales"
    id = Column(Integer, primary_key=True, index=True)
    no = Column(NVARCHAR(50))
    dealer_code = Column(NVARCHAR(100))
    branch = Column(NVARCHAR(100)) # เก็บสาขาที่เลือกจากหน้าจอ
    branch_excel = Column(NVARCHAR(100)) # เก็บสาขาจาก Column C ใน Excel
    invoice_no = Column(NVARCHAR(100))
    invoice_date = Column(DateTime, nullable=True)
    sales_type = Column(NVARCHAR(50))
    requisition_no = Column(NVARCHAR(100))
    sales_date = Column(DateTime, nullable=True)
    customer_code = Column(NVARCHAR(100))
    customer_name = Column(NVARCHAR(500))
    product_code = Column(NVARCHAR(100))
    product_name = Column(NVARCHAR(500))
    product_group = Column(NVARCHAR(200))
    quantity = Column(Float)
    price_per_unit = Column(Float)
    total_amount = Column(Float)
    discount_percent = Column(Float)
    discount_baht = Column(Float)
    net_value = Column(Float)
    cost_per_unit = Column(Float)
    total_cost = Column(Float)
    profit = Column(Float)
    profit_percent = Column(Float)
    report_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class ServiceCenterSales(Base):
    __tablename__ = "service_center_sales"
    id = Column(Integer, primary_key=True, index=True)
    branch = Column(NVARCHAR(100))
    charge_type = Column(NVARCHAR(100))
    repair_order_no = Column(NVARCHAR(100))
    invoice_no = Column(NVARCHAR(100))
    invoice_date = Column(DateTime, nullable=True)
    customer_code = Column(NVARCHAR(100))
    customer_name = Column(NVARCHAR(500))
    repair_order_date = Column(DateTime, nullable=True)
    closed_date = Column(DateTime, nullable=True)
    delivery_date = Column(DateTime, nullable=True)
    job_type = Column(NVARCHAR(100))
    job_code = Column(NVARCHAR(100))
    part_group = Column(NVARCHAR(200))
    job_name = Column(NVARCHAR(500))
    quantity = Column(Float)
    price_per_unit = Column(Float)
    price = Column(Float)
    discount_percent = Column(Float)
    discount_baht = Column(Float)
    net_price = Column(Float)
    approved_amount = Column(Float)
    cost = Column(Float)
    profit = Column(Float)
    license_plate = Column(NVARCHAR(100))
    service_advisor = Column(NVARCHAR(200))
    tax_invoice_no = Column(NVARCHAR(100))
    tax_invoice_date = Column(DateTime, nullable=True)
    claim_approved_date = Column(DateTime, nullable=True)
    claim_prepared_date = Column(DateTime, nullable=True)
    internal_approve_status = Column(NVARCHAR(100))
    internal_approve_datetime = Column(DateTime, nullable=True)
    internal_approver_name = Column(NVARCHAR(200))
    charge_type_changed_date = Column(DateTime, nullable=True)
    changed_charge_type = Column(NVARCHAR(100))
    appointment_no = Column(NVARCHAR(100))
    appointment_date = Column(DateTime, nullable=True)
    af_booking_id = Column(NVARCHAR(100))
    af_booking_date = Column(DateTime, nullable=True)
    af_booking_time = Column(NVARCHAR(50))
    service_date = Column(DateTime, nullable=True)
    service_time = Column(NVARCHAR(50))
    appointment_type = Column(NVARCHAR(100))
    booking_source = Column(NVARCHAR(200))
    vin_no = Column(NVARCHAR(100))
    model_code = Column(NVARCHAR(100))
    model_name = Column(NVARCHAR(500))
    insurance_approve_no = Column(NVARCHAR(100))
    campaign = Column(NVARCHAR(500))
    user_code = Column(NVARCHAR(100))
    user_name = Column(NVARCHAR(500))
    special_discount = Column(Float)
    af_end_bill_discount = Column(Float)
    dealer_end_bill_discount = Column(Float)
    base_model = Column(NVARCHAR(100))
    requisition_no = Column(NVARCHAR(100))
    salesperson_code = Column(NVARCHAR(100))
    salesperson_name = Column(NVARCHAR(500))
    report_date = Column(DateTime, nullable=True) # เพิ่มคอลัมน์วันที่
    created_at = Column(DateTime, default=datetime.utcnow)

class TypeMaster(Base):
    __tablename__ = "Type_Master"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(NVARCHAR(200), unique=True, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # ความสัมพันธ์ไปยัง Mapping
    mappings = relationship("ProductMapping", back_populates="type_master")

class ProductMapping(Base):
    __tablename__ = "Product_Mapping"
    id = Column(Integer, primary_key=True, index=True)
    product_group = Column(NVARCHAR(200), unique=True, nullable=False)
    target_type_id = Column(Integer, ForeignKey("Type_Master.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # ความสัมพันธ์กลับไปยัง TypeMaster
    type_master = relationship("TypeMaster", back_populates="mappings")

# --- NEW: Storefront Sales Specific Tables ---
class SalesTypeMaster(Base):
    __tablename__ = "Sales_Type_Master"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(NVARCHAR(200), unique=True, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    mappings = relationship("SalesProductMapping", back_populates="type_master")

class SalesProductMapping(Base):
    __tablename__ = "Sales_Product_Mapping"
    id = Column(Integer, primary_key=True, index=True)
    product_group = Column(NVARCHAR(200), unique=True, nullable=False)
    target_type_id = Column(Integer, ForeignKey("Sales_Type_Master.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    type_master = relationship("SalesTypeMaster", back_populates="mappings")
