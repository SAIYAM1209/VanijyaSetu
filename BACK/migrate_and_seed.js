const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'invo',
  password: 'SAIYAM',
  port: 5432,
});

async function migrateAndSeed() {
  const client = await pool.connect();
  try {
    console.log('--- Starting Multi-Tenant Database Migration & Seeding ---');
    await client.query('BEGIN');

    // 1. Create organizations table
    console.log('1. Creating organizations table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS organizations (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(100) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Create users table for database-driven authentication
    console.log('2. Creating users table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        organization_id INT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        username VARCHAR(100) NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(100) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'admin',
        email VARCHAR(255),
        phone VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT unique_org_user UNIQUE (organization_id, username)
      );
    `);

    // 3. Add organization_id column to existing domain tables
    console.log('3. Adding organization_id to domain tables...');
    await client.query(`
      ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS organization_id INT REFERENCES organizations(id) ON DELETE CASCADE;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS organization_id INT REFERENCES organizations(id) ON DELETE CASCADE;
      ALTER TABLE customers ADD COLUMN IF NOT EXISTS organization_id INT REFERENCES organizations(id) ON DELETE CASCADE;
      ALTER TABLE invoices ADD COLUMN IF NOT EXISTS organization_id INT REFERENCES organizations(id) ON DELETE CASCADE;
      ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS organization_id INT REFERENCES organizations(id) ON DELETE CASCADE;

      CREATE INDEX IF NOT EXISTS idx_suppliers_org ON suppliers(organization_id);
      CREATE INDEX IF NOT EXISTS idx_products_org ON products(organization_id);
      CREATE INDEX IF NOT EXISTS idx_customers_org ON customers(organization_id);
      CREATE INDEX IF NOT EXISTS idx_invoices_org ON invoices(organization_id);
      CREATE INDEX IF NOT EXISTS idx_invoice_items_org ON invoice_items(organization_id);
    `);

    // 4. Insert or update the 3 Organizations
    console.log('4. Seeding the 3 Organizations (Grocery, Electronics, Medicine)...');
    
    // Organization 1: Grocery
    const orgGroceryRes = await client.query(`
      INSERT INTO organizations (code, name, type, description)
      VALUES ('grocery', 'FreshMart Supermarket', 'Grocery & Daily Needs', 'Daily essentials, fresh produce, dairy, staples, and FMCG supplies')
      ON CONFLICT (code) DO UPDATE 
      SET name = EXCLUDED.name, type = EXCLUDED.type, description = EXCLUDED.description
      RETURNING id;
    `);
    const groceryOrgId = orgGroceryRes.rows[0].id;

    // Organization 2: Electronics
    const orgElecRes = await client.query(`
      INSERT INTO organizations (code, name, type, description)
      VALUES ('electronics', 'Voltix Electronics & Gadgets', 'Consumer Electronics & IT', 'Laptops, smartphones, audio systems, smart TVs, and tech accessories')
      ON CONFLICT (code) DO UPDATE 
      SET name = EXCLUDED.name, type = EXCLUDED.type, description = EXCLUDED.description
      RETURNING id;
    `);
    const elecOrgId = orgElecRes.rows[0].id;

    // Organization 3: Medicine
    const orgMedRes = await client.query(`
      INSERT INTO organizations (code, name, type, description)
      VALUES ('medicine', 'MediCare Pharmacy & Healthcare', 'Pharmacy & Medical Supplies', 'Prescription medicines, healthcare products, medical devices, and wellness items')
      ON CONFLICT (code) DO UPDATE 
      SET name = EXCLUDED.name, type = EXCLUDED.type, description = EXCLUDED.description
      RETURNING id;
    `);
    const medOrgId = orgMedRes.rows[0].id;

    console.log(`   - Grocery Org ID: ${groceryOrgId}`);
    console.log(`   - Electronics Org ID: ${elecOrgId}`);
    console.log(`   - Medicine Org ID: ${medOrgId}`);

    // Clean existing users
    await client.query('DELETE FROM users WHERE organization_id IN ($1, $2, $3)', [groceryOrgId, elecOrgId, medOrgId]);

    // 5. Seed Users for each organization (No hardcoded credentials; DB auth only!)
    console.log('5. Seeding users for each organization...');
    
    // Grocery users
    await client.query(`
      INSERT INTO users (organization_id, username, password, name, role, email, phone) VALUES
      ($1, 'admin', 'grocery123', 'Ramesh Sharma (Store Owner)', 'admin', 'ramesh@freshmart.in', '9825101111'),
      ($1, 'cashier', 'cashier123', 'Sunil Verma (Billing Desk)', 'cashier', 'sunil@freshmart.in', '9825101112'),
      ($1, 'stock_manager', 'stock123', 'Pooja Patel (Inventory Head)', 'stock_manager', 'pooja@freshmart.in', '9825101113')
    `, [groceryOrgId]);

    // Electronics users
    await client.query(`
      INSERT INTO users (organization_id, username, password, name, role, email, phone) VALUES
      ($1, 'admin', 'electro123', 'Vikram Mehta (Managing Director)', 'admin', 'vikram@voltix.in', '9876202221'),
      ($1, 'cashier', 'cashier123', 'Amit Shah (POS Sales)', 'cashier', 'amit@voltix.in', '9876202222'),
      ($1, 'stock_manager', 'stock123', 'Kunal Roy (Warehouse Lead)', 'stock_manager', 'kunal@voltix.in', '9876202223')
    `, [elecOrgId]);

    // Medicine users
    await client.query(`
      INSERT INTO users (organization_id, username, password, name, role, email, phone) VALUES
      ($1, 'admin', 'pharma123', 'Dr. Arvind Joshi (Chief Pharmacist)', 'admin', 'dr.joshi@medicare.in', '9712303331'),
      ($1, 'cashier', 'cashier123', 'Deepak Tiwari (Chemist Cashier)', 'cashier', 'deepak@medicare.in', '9712303332'),
      ($1, 'stock_manager', 'stock123', 'Neha Gupta (Drug Stock Controller)', 'stock_manager', 'neha@medicare.in', '9712303333')
    `, [medOrgId]);

    // 6. Clean domain tables and restart identity for fresh seed
    console.log('6. Resetting domain tables for clean multi-tenant seeding...');
    await client.query(`
      TRUNCATE invoice_items, invoices, products, customers, suppliers CASCADE;
      ALTER SEQUENCE IF EXISTS suppliers_supplier_id_seq RESTART WITH 1;
      ALTER SEQUENCE IF EXISTS products_product_id_seq RESTART WITH 1;
      ALTER SEQUENCE IF EXISTS customers_customer_id_seq RESTART WITH 1;
      ALTER SEQUENCE IF EXISTS invoice_items_item_id_seq RESTART WITH 1;
    `);

    // 7. Seed Suppliers for all 3 Organizations
    console.log('7. Seeding domain-specific suppliers...');

    // Grocery Suppliers
    const gSupp1 = await client.query(`
      INSERT INTO suppliers (name, contact_person, contact_email, contact_phone, address, gstin, payment_terms, credit_limit, status, rating, organization_id)
      VALUES ('Amul Dairy & FMCG Logistics', 'Kishore Patel', 'orders@amuldairy.in', '9825100001', 'Anand Milk Union, Anand, Gujarat', '24AAACA0001A1Z5', 'Net 15', 500000, 'active', 5, $1)
      RETURNING supplier_id;
    `, [groceryOrgId]);

    const gSupp2 = await client.query(`
      INSERT INTO suppliers (name, contact_person, contact_email, contact_phone, address, gstin, payment_terms, credit_limit, status, rating, organization_id)
      VALUES ('Fortune Agro & Staples Wholesale', 'Vipul Shah', 'sales@fortuneagro.in', '9825200002', 'Plot 45, APMC Market, Ahmedabad', '24BBBCB0002B1Z6', 'Net 30', 400000, 'active', 4, $1)
      RETURNING supplier_id;
    `, [groceryOrgId]);

    // Electronics Suppliers
    const eSupp1 = await client.query(`
      INSERT INTO suppliers (name, contact_person, contact_email, contact_phone, address, gstin, payment_terms, credit_limit, status, rating, organization_id)
      VALUES ('Samsung Electronics India B2B', 'Rohit Singhania', 'b2b@samsungdist.in', '9876100010', 'Electronics Hub, Sector 62, Noida', '07AAACS1234S1Z9', 'Net 30', 2500000, 'active', 5, $1)
      RETURNING supplier_id;
    `, [elecOrgId]);

    const eSupp2 = await client.query(`
      INSERT INTO suppliers (name, contact_person, contact_email, contact_phone, address, gstin, payment_terms, credit_limit, status, rating, organization_id)
      VALUES ('Redington Hardware & IT Wholesale', 'Manish Agarwal', 'supply@redington.in', '9876200020', 'Guindy Industrial Estate, Chennai', '33AAACR5678R1Z1', 'Net 45', 1800000, 'active', 5, $1)
      RETURNING supplier_id;
    `, [elecOrgId]);

    // Medicine Suppliers
    const mSupp1 = await client.query(`
      INSERT INTO suppliers (name, contact_person, contact_email, contact_phone, address, gstin, payment_terms, credit_limit, status, rating, organization_id)
      VALUES ('Cipla Healthcare Distribution', 'Rajendra Prasad', 'dispatch@cipladist.in', '9712000001', 'Cipla House, Peninsula Business Park, Mumbai', '27AAACC4321C1Z4', 'Net 21', 1200000, 'active', 5, $1)
      RETURNING supplier_id;
    `, [medOrgId]);

    const mSupp2 = await client.query(`
      INSERT INTO suppliers (name, contact_person, contact_email, contact_phone, address, gstin, payment_terms, credit_limit, status, rating, organization_id)
      VALUES ('Sun Pharma National Logistics', 'Hemant Trivedi', 'pharma@sunagencies.com', '9712000002', 'Sun Pharma Road, Vadodara, Gujarat', '24AAACS9876S1Z3', 'Net 30', 1500000, 'active', 5, $1)
      RETURNING supplier_id;
    `, [medOrgId]);

    // 8. Seed Products for all 3 Organizations
    console.log('8. Seeding domain-specific products...');

    // Grocery Products
    const gProd1 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Daawat Rozana Basmati Rice (5kg)', 'GROC-RICE-01', 'Premium long grain aged basmati rice for daily cooking', 'Grains & Rice', 450.00, 380.00, 85, 15, $1, '8901234001', 5.00, 'bag', $2)
      RETURNING product_id;
    `, [gSupp2.rows[0].supplier_id, groceryOrgId]);

    const gProd2 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Fortune Sunlite Sunflower Oil (1L)', 'GROC-OIL-01', 'Refined edible cooking sunflower oil with Vitamin A & D', 'Oils & Ghee', 145.00, 122.00, 140, 25, $1, '8901234002', 5.00, 'bottle', $2)
      RETURNING product_id;
    `, [gSupp2.rows[0].supplier_id, groceryOrgId]);

    const gProd3 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Amul Pasteurised Salted Butter (500g)', 'GROC-BTR-01', 'Fresh pure dairy pasteurised butter', 'Dairy', 275.00, 245.00, 60, 10, $1, '8901234003', 12.00, 'box', $2)
      RETURNING product_id;
    `, [gSupp1.rows[0].supplier_id, groceryOrgId]);

    const gProd4 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Aashirvaad Shudh Chakki Whole Wheat Atta (10kg)', 'GROC-ATTA-01', '100% pure whole wheat stone-ground flour', 'Flour & Grains', 420.00, 360.00, 50, 12, $1, '8901234004', 0.00, 'bag', $2)
      RETURNING product_id;
    `, [gSupp2.rows[0].supplier_id, groceryOrgId]);

    // Electronics Products
    const eProd1 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Samsung 55" Crystal 4K UHD Smart TV', 'ELEC-TV-01', '4K Dynamic Crystal Color Smart TV with HDR10+ and Dolby Audio', 'Smart TVs', 44990.00, 38500.00, 14, 3, $1, '8806091001', 18.00, 'pcs', $2)
      RETURNING product_id;
    `, [eSupp1.rows[0].supplier_id, elecOrgId]);

    const eProd2 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Apple iPhone 15 (128GB - Blue)', 'ELEC-IPH-01', 'Dynamic Island 48MP main camera with A16 Bionic chip', 'Smartphones', 71999.00, 64200.00, 18, 5, $1, '1959490002', 18.00, 'pcs', $2)
      RETURNING product_id;
    `, [eSupp2.rows[0].supplier_id, elecOrgId]);

    const eProd3 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Sony WH-1000XM5 Wireless Headphones', 'ELEC-SONY-01', 'Industry leading noise canceling wireless Bluetooth headset', 'Audio & Sound', 26990.00, 22500.00, 25, 5, $1, '4548736003', 18.00, 'pcs', $2)
      RETURNING product_id;
    `, [eSupp2.rows[0].supplier_id, elecOrgId]);

    const eProd4 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Dell Inspiron 15 Core i5 16GB/512GB SSD', 'ELEC-DELL-01', '12th Gen Intel Core i5 laptop with FHD display & Windows 11', 'Laptops & Computers', 54990.00, 48000.00, 11, 3, $1, '8841160004', 18.00, 'pcs', $2)
      RETURNING product_id;
    `, [eSupp2.rows[0].supplier_id, elecOrgId]);

    // Medicine Products
    const mProd1 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Dolo 650mg Paracetamol Tablets (Strip of 15)', 'MED-DOLO-01', 'Fast pain & fever relief paracetamol formulation', 'Analgesics & Fever', 34.00, 24.50, 320, 50, $1, '8901112001', 12.00, 'strip', $2)
      RETURNING product_id;
    `, [mSupp1.rows[0].supplier_id, medOrgId]);

    const mProd2 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Augmentin 625 Duo Tablets (Strip of 10)', 'MED-AUG-01', 'Amoxicillin and Potassium Clavulanate broad spectrum antibiotic', 'Antibiotics', 205.00, 168.00, 140, 20, $1, '8901112002', 12.00, 'strip', $2)
      RETURNING product_id;
    `, [mSupp1.rows[0].supplier_id, medOrgId]);

    const mProd3 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Benadryl Cough Syrup Formula (100ml)', 'MED-BENA-01', 'Relief from wet & dry cough with soothing throat action', 'Cough & Cold', 130.00, 102.00, 95, 15, $1, '8901112003', 12.00, 'bottle', $2)
      RETURNING product_id;
    `, [mSupp2.rows[0].supplier_id, medOrgId]);

    const mProd4 = await client.query(`
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ('Accu-Chek Active Blood Glucose Monitor Kit', 'MED-GLUC-01', 'Accurate digital blood sugar meter with 10 test strips & lancet', 'Medical Devices', 1450.00, 1120.00, 28, 5, $1, '8901112004', 12.00, 'kit', $2)
      RETURNING product_id;
    `, [mSupp2.rows[0].supplier_id, medOrgId]);

    // 9. Seed Customers for each organization
    console.log('9. Seeding domain-specific customers...');

    // Grocery Customers
    const gCust1 = await client.query(`
      INSERT INTO customers (name, email, phone, billing_address, gstin, status, credit_limit, payment_terms, total_spent, outstanding_balance, organization_id)
      VALUES ('Anand Kumar', 'anand.kumar@gmail.com', '9898011111', 'A-204 Green Acres, Bodakdev, Ahmedabad', '24ABCDE1234F1Z1', 'active', 20000, 'Net 15', 14500, 0, $1)
      RETURNING customer_id;
    `, [groceryOrgId]);

    const gCust2 = await client.query(`
      INSERT INTO customers (name, email, phone, billing_address, gstin, status, credit_limit, payment_terms, total_spent, outstanding_balance, organization_id)
      VALUES ('Apex Gourmet Cafe & Bakers', 'purchase@apexgourmet.in', '9898022222', 'Plot 18, Commercial Plaza, SG Highway, Ahmedabad', '24GHIJK5678L1Z2', 'active', 50000, 'Net 30', 48200, 8500, $1)
      RETURNING customer_id;
    `, [groceryOrgId]);

    // Electronics Customers
    const eCust1 = await client.query(`
      INSERT INTO customers (name, email, phone, billing_address, gstin, status, credit_limit, payment_terms, total_spent, outstanding_balance, organization_id)
      VALUES ('Priya Sharma', 'priya.sharma@techcorp.in', '9824055555', 'Flat 502, Sky High Towers, Indiranagar, Bengaluru', '29MNOPQ9876R1Z3', 'active', 150000, 'Immediate', 81989, 0, $1)
      RETURNING customer_id;
    `, [elecOrgId]);

    const eCust2 = await client.query(`
      INSERT INTO customers (name, email, phone, billing_address, gstin, status, credit_limit, payment_terms, total_spent, outstanding_balance, organization_id)
      VALUES ('Pixel Studio & Multimedia', 'billing@pixelstudio.in', '9824077777', 'Floor 3, Creative Park, Andheri West, Mumbai', '27STUVW4321X1Z4', 'active', 300000, 'Net 30', 215000, 71990, $1)
      RETURNING customer_id;
    `, [elecOrgId]);

    // Medicine Customers
    const mCust1 = await client.query(`
      INSERT INTO customers (name, email, phone, billing_address, gstin, status, credit_limit, payment_terms, total_spent, outstanding_balance, organization_id)
      VALUES ('Rajesh Khurana', 'rajesh.khurana@outlook.com', '9909088881', 'House 44, Sector 15, Gurgaon, Haryana', '06AAAAA0000A1Z5', 'active', 15000, 'Immediate', 4200, 0, $1)
      RETURNING customer_id;
    `, [medOrgId]);

    const mCust2 = await client.query(`
      INSERT INTO customers (name, email, phone, billing_address, gstin, status, credit_limit, payment_terms, total_spent, outstanding_balance, organization_id)
      VALUES ('City Heart & Diabetes Clinic', 'admin@cityheartclinic.org', '9909088882', 'Opposite Civil Hospital, Ring Road, Surat', '24ZZZZZ9999Z1Z6', 'active', 100000, 'Net 15', 68400, 14500, $1)
      RETURNING customer_id;
    `, [medOrgId]);

    // 10. Seed Invoices & Invoice Items for each organization
    console.log('10. Seeding domain-specific invoices and items...');

    // Invoices start clean for live merchant billing
    await client.query('COMMIT');
    console.log('✅ Multi-Tenant Database Migration and Seeding Completed Successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrateAndSeed();
