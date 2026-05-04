-- SQL Server Database Setup Script for EAKSAHA Stock Import
-- Create Database
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'EAKSAHA_STOCK')
BEGIN
    CREATE DATABASE EAKSAHA_STOCK;
END
GO

USE EAKSAHA_STOCK;
GO

-- Create Stocks Table (This will also be created automatically by FastAPI)
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[stocks]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[stocks](
        [id] [int] IDENTITY(1,1) NOT NULL,
        [branch_code] [nvarchar](50) NULL,
        [product_code] [nvarchar](100) NULL,
        [replacement_code] [nvarchar](100) NULL,
        [product_name] [nvarchar](500) NULL,
        [product_group] [nvarchar](200) NULL,
        [storage_slot] [nvarchar](100) NULL,
        [brand] [nvarchar](100) NULL,
        [mc_group] [nvarchar](100) NULL,
        [unit] [nvarchar](50) NULL,
        [stock_quantity] [float] NULL,
        [average_cost] [float] NULL,
        [total_cost] [float] NULL,
        [selling_price] [float] NULL,
        [created_at] [datetime] DEFAULT GETDATE(),
        PRIMARY KEY CLUSTERED ([id] ASC)
    );
    
    CREATE INDEX [IX_stocks_product_code] ON [dbo].[stocks] ([product_code]);
END
GO
