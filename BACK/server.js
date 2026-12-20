const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3001;

// --- Middleware ---
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(express.json());

// --- Database Connection ---
const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
  : new Pool({ user: 'postgres', host: 'localhost', database: 'invo', password: 'SAIYAM', port: 5432 });

// Test DB connection
pool.connect((err, client, release) => {
  if (err) {
    return console.error('Error acquiring client', err.stack);
  }
  client.query('SELECT NOW()', (err, result) => {
    release();
    if (err) {
      return console.error('Error executing query', err.stack);
    }
    console.log('Successfully connected to database at:', result.rows[0].now);
  });
});

// --- API Endpoints ---

// ==========================================
// 1. ORGANIZATIONS & AUTHENTICATION APIs
// ==========================================

// GET All Organizations
app.get('/api/organizations', async (req, res) => {
  console.log('GET /api/organizations - Fetching organizations list...');
  try {
    const { rows } = await pool.query(
      'SELECT id, code, name, type, description FROM organizations ORDER BY id ASC'
    );
    res.json(rows);
  } catch (err) {
    console.error('Error in /api/organizations:', err.message);
    res.status(500).json({ error: 'Server error fetching organizations' });
  }
});

// POST Login (Database-Driven Authentication)
app.post('/api/login', async (req, res) => {
  const { organizationId, username, password, role } = req.body;
  console.log(`POST /api/login - OrgId: ${organizationId}, Username: ${username}, Role: ${role}`);

  if (!organizationId || !username || !password) {
    return res.status(400).json({ error: 'Organization, username, and password are required' });
  }

  try {
    let query = `
      SELECT u.id, u.username, u.name, u.role, u.email, u.phone,
             o.id as organization_id, o.name as organization_name, o.code as organization_code, o.type as organization_type
      FROM users u
      JOIN organizations o ON u.organization_id = o.id
      WHERE u.organization_id = $1 AND LOWER(u.username) = LOWER($2) AND u.password = $3
    `;
    const params = [organizationId, username, password];

    if (role) {
      query += ` AND u.role = $4`;
      params.push(role);
    }

    const { rows } = await pool.query(query, params);

    if (rows.length === 0) {
      return res.status(401).json({
        error: 'Invalid credentials or role mismatch for the selected organization.'
      });
    }

    const row = rows[0];
    const userData = {
      id: row.id,
      username: row.username,
      name: row.name,
      role: row.role,
      email: row.email,
      phone: row.phone,
      organizationId: row.organization_id,
      organizationName: row.organization_name,
      organizationCode: row.organization_code,
      organizationType: row.organization_type,
      loginTime: new Date().toISOString()
    };

    console.log(`Login successful for ${row.name} in org ${row.organization_name}`);
    res.json({
      success: true,
      user: userData
    });
  } catch (err) {
    console.error('Login error in /api/login:', err.message);
    res.status(500).json({ error: 'Server error during authentication' });
  }
});

// ==========================================
// 2. INVOICES APIs (Multi-Tenant Scoped)
// ==========================================

// GET Invoices (Filtered by Organization)
app.get('/api/invoices', async (req, res) => {
  const orgId = req.query.organizationId ? parseInt(req.query.organizationId, 10) : null;
  console.log(`GET /api/invoices - OrgId: ${orgId || 'All'}`);

  const client = await pool.connect();
  try {
    let invoiceQuery = `
      SELECT 
        i.invoice_id, 
        i.invoice_date, 
        COALESCE(i.due_date, i.invoice_date + INTERVAL '30 days') as due_date, 
        i.grand_total, 
        i.status, 
        i.organization_id,
        c.name as customer_name
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.customer_id
    `;
    const params = [];
    if (orgId) {
      invoiceQuery += ` WHERE i.organization_id = $1`;
      params.push(orgId);
    }
    invoiceQuery += ` ORDER BY i.invoice_date DESC`;

    const invoiceRes = await client.query(invoiceQuery, params);

    // Fetch items scoped to the organization's invoices
    let itemsQuery = `
      SELECT ii.* FROM invoice_items ii
      JOIN invoices i ON ii.invoice_id = i.invoice_id
    `;
    const itemsParams = [];
    if (orgId) {
      itemsQuery += ` WHERE i.organization_id = $1`;
      itemsParams.push(orgId);
    }

    const itemsRes = await client.query(itemsQuery, itemsParams);
    
    // Group items by invoice_id
    const itemsMap = new Map();
    itemsRes.rows.forEach(item => {
      if (!itemsMap.has(item.invoice_id)) {
        itemsMap.set(item.invoice_id, []);
      }
      itemsMap.get(item.invoice_id).push({
        item_id: item.item_id,
        product_id: item.product_id,
        item_name: item.item_name,
        quantity: item.quantity,
        price: parseFloat(item.price),
        tax: parseFloat(item.tax)
      });
    });

    const invoices = invoiceRes.rows.map(row => ({
      id: row.invoice_id,
      customer: row.customer_name || 'N/A',
      date: row.invoice_date,
      dueDate: row.due_date,
      amount: parseFloat(row.grand_total), 
      status: row.status,
      organizationId: row.organization_id,
      items: itemsMap.get(row.invoice_id) || []
    }));
    
    res.json(invoices);
  } catch (err) {
    console.error('Error in /api/invoices:', err.message);
    res.status(500).json({ error: 'Server error fetching invoices' });
  } finally {
    client.release();
  }
});

// POST a new Invoice (Tagged with Organization)
app.post('/api/invoices', async (req, res) => {
  const { invoice_id, customerId, invoice_date, due_date, status, items, organizationId } = req.body;
  console.log(`POST /api/invoices - Invoice ${invoice_id} for Org ${organizationId}`);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const invoiceQuery = `
      INSERT INTO invoices (invoice_id, customer_id, invoice_date, due_date, status, sub_total, gst_total, grand_total, organization_id)
      VALUES ($1, $2, $3, $4, $5, 0, 0, 0, $6)
      RETURNING *
    `;
    await client.query(invoiceQuery, [
      invoice_id, 
      customerId, 
      invoice_date || new Date(), 
      due_date || null, 
      status || 'pending', 
      organizationId || null
    ]);

    let sub_total = 0;
    let gst_total = 0;

    if (Array.isArray(items)) {
      for (const item of items) {
        const itemQuery = `
          INSERT INTO invoice_items (invoice_id, product_id, item_name, quantity, price, tax, organization_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;
        await client.query(itemQuery, [
          invoice_id,
          item.product_id || item.productId || null,
          item.item_name || item.name,
          item.quantity || 1,
          item.price || 0,
          item.tax || 0,
          organizationId || null
        ]);
        
        sub_total += ((item.quantity || 1) * (item.price || 0));
        gst_total += (item.tax || 0);
      }
    }
    
    const grand_total = sub_total + gst_total;

    const updateQuery = `
      UPDATE invoices
      SET sub_total = $1, gst_total = $2, grand_total = $3
      WHERE invoice_id = $4
    `;
    await client.query(updateQuery, [sub_total, gst_total, grand_total, invoice_id]);

    await client.query('COMMIT');

    const finalQuery = `
      SELECT 
        i.invoice_id, i.invoice_date, i.due_date, i.grand_total, i.status, i.organization_id,
        c.name as customer_name
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.customer_id
      WHERE i.invoice_id = $1
    `;
    const { rows } = await client.query(finalQuery, [invoice_id]);
    
    const newInvoice = {
      id: rows[0].invoice_id,
      customer: rows[0].customer_name || 'N/A',
      date: rows[0].invoice_date,
      dueDate: rows[0].due_date,
      amount: parseFloat(rows[0].grand_total),
      status: rows[0].status,
      organizationId: rows[0].organization_id,
      items: items || []
    };

    res.status(201).json(newInvoice); 
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error in POST /api/invoices:', err.message);
    res.status(500).json({ error: 'Failed to create invoice' });
  } finally {
    client.release();
  }
});

// PUT Update Invoice
app.put('/api/invoices/:id', async (req, res) => {
  const { id } = req.params;
  const { customerId, customer_id, invoice_date, due_date, status, items, organizationId } = req.body;
  const custId = customerId || customer_id || null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Update main invoice record
    const updateInvoiceQuery = `
      UPDATE invoices
      SET customer_id = COALESCE($1, customer_id),
          invoice_date = COALESCE($2, invoice_date),
          due_date = COALESCE($3, due_date),
          status = COALESCE($4, status)
      WHERE invoice_id = $5
      RETURNING *
    `;
    const invRes = await client.query(updateInvoiceQuery, [
      custId,
      invoice_date || null,
      due_date || null,
      status || null,
      id
    ]);

    let sub_total = 0;
    let gst_total = 0;

    if (Array.isArray(items) && items.length > 0) {
      await client.query('DELETE FROM invoice_items WHERE invoice_id = $1', [id]);
      for (const item of items) {
        const itemQuery = `
          INSERT INTO invoice_items (invoice_id, product_id, item_name, quantity, price, tax, organization_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;
        await client.query(itemQuery, [
          id,
          item.product_id || item.productId || null,
          item.item_name || item.name,
          item.quantity || 1,
          item.price || 0,
          item.tax || 0,
          organizationId || (invRes.rows[0]?.organization_id) || null
        ]);

        sub_total += ((item.quantity || 1) * (item.price || 0));
        gst_total += (item.tax || 0);
      }

      const grand_total = sub_total + gst_total;
      await client.query(
        'UPDATE invoices SET sub_total = $1, gst_total = $2, grand_total = $3 WHERE invoice_id = $4',
        [sub_total, gst_total, grand_total, id]
      );
    }

    await client.query('COMMIT');

    const finalQuery = `
      SELECT 
        i.invoice_id, i.invoice_date, i.due_date, i.grand_total, i.status, i.organization_id,
        c.name as customer_name
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.customer_id
      WHERE i.invoice_id = $1
    `;
    const { rows } = await client.query(finalQuery, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const updatedInvoice = {
      id: rows[0].invoice_id,
      customer: rows[0].customer_name || 'N/A',
      date: rows[0].invoice_date,
      dueDate: rows[0].due_date,
      amount: parseFloat(rows[0].grand_total),
      status: rows[0].status,
      organizationId: rows[0].organization_id,
      items: items || []
    };

    res.json(updatedInvoice);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error in PUT /api/invoices/:id:', err.message);
    res.status(500).json({ error: 'Failed to update invoice' });
  } finally {
    client.release();
  }
});

// DELETE All Invoices (or scoped to organization)
app.delete('/api/invoices', async (req, res) => {
  const orgId = req.query.organizationId ? parseInt(req.query.organizationId, 10) : null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (orgId) {
      await client.query('DELETE FROM invoice_items WHERE invoice_id IN (SELECT invoice_id FROM invoices WHERE organization_id = $1)', [orgId]);
      await client.query('DELETE FROM invoices WHERE organization_id = $1', [orgId]);
    } else {
      await client.query('DELETE FROM invoice_items');
      await client.query('DELETE FROM invoices');
    }
    await client.query('COMMIT');
    res.json({ success: true, message: 'All invoices deleted' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error in DELETE /api/invoices:', err.message);
    res.status(500).json({ error: 'Failed to delete all invoices' });
  } finally {
    client.release();
  }
});

// DELETE Invoice
app.delete('/api/invoices/:id', async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM invoice_items WHERE invoice_id = $1', [id]);
    await client.query('DELETE FROM invoices WHERE invoice_id = $1', [id]);
    await client.query('COMMIT');
    res.json({ success: true, message: 'Invoice deleted' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error in DELETE /api/invoices:', err.message);
    res.status(500).json({ error: 'Failed to delete invoice' });
  } finally {
    client.release();
  }
});

// ==========================================
// 3. CUSTOMERS APIs (Multi-Tenant Scoped)
// ==========================================

// GET Customers
app.get('/api/customers', async (req, res) => {
  const orgId = req.query.organizationId ? parseInt(req.query.organizationId, 10) : null;
  console.log(`GET /api/customers - OrgId: ${orgId || 'All'}`);

  try {
    let query = 'SELECT * FROM customers';
    const params = [];
    if (orgId) {
      query += ' WHERE organization_id = $1';
      params.push(orgId);
    }
    query += ' ORDER BY customer_id ASC';

    const { rows } = await pool.query(query, params);
    const customers = rows.map(row => ({
      id: row.customer_id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      address: row.billing_address,
      gstin: row.gstin,
      status: row.status,
      creditLimit: parseFloat(row.credit_limit || 0),
      paymentTerms: row.payment_terms,
      totalSpent: parseFloat(row.total_spent || 0),
      outstandingBalance: parseFloat(row.outstanding_balance || 0),
      organizationId: row.organization_id
    }));
    res.json(customers);
  } catch (err) {
    console.error('Error in /api/customers:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST Customer
app.post('/api/customers', async (req, res) => {
  const { name, email, phone, address, gstin, status, creditLimit, paymentTerms, organizationId } = req.body;
  try {
    const query = `
      INSERT INTO customers (name, email, phone, billing_address, gstin, status, credit_limit, payment_terms, organization_id)
      VALUES ($1, $2, $3, $4, $5, COALESCE($6, 'active'), COALESCE($7, 0), $8, $9)
      RETURNING *
    `;
    const { rows } = await pool.query(query, [
      name, email, phone, address, gstin, status, creditLimit, paymentTerms, organizationId
    ]);
    const row = rows[0];
    res.status(201).json({
      id: row.customer_id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      address: row.billing_address,
      gstin: row.gstin,
      status: row.status,
      creditLimit: parseFloat(row.credit_limit || 0),
      paymentTerms: row.payment_terms,
      totalSpent: parseFloat(row.total_spent || 0),
      outstandingBalance: parseFloat(row.outstanding_balance || 0),
      organizationId: row.organization_id
    });
  } catch (err) {
    console.error('Error in POST /api/customers:', err.message);
    res.status(500).json({ error: 'Failed to create customer' });
  }
});

// PUT Customer (Update details or clear balance / dues)
app.put('/api/customers/:id', async (req, res) => {
  const { id } = req.params;
  const {
    name,
    email,
    phone,
    address,
    gstin,
    status,
    creditLimit,
    paymentTerms,
    totalSpent,
    outstandingBalance
  } = req.body;

  try {
    const query = `
      UPDATE customers
      SET name = COALESCE($1, name),
          email = COALESCE($2, email),
          phone = COALESCE($3, phone),
          billing_address = COALESCE($4, billing_address),
          gstin = COALESCE($5, gstin),
          status = COALESCE($6, status),
          credit_limit = COALESCE($7, credit_limit),
          payment_terms = COALESCE($8, payment_terms),
          total_spent = COALESCE($9, total_spent),
          outstanding_balance = COALESCE($10, outstanding_balance)
      WHERE customer_id = $11
      RETURNING *
    `;

    const { rows } = await pool.query(query, [
      name,
      email,
      phone,
      address,
      gstin,
      status,
      creditLimit !== undefined ? parseFloat(creditLimit) : null,
      paymentTerms,
      totalSpent !== undefined ? parseFloat(totalSpent) : null,
      outstandingBalance !== undefined ? parseFloat(outstandingBalance) : null,
      id
    ]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const row = rows[0];
    res.json({
      id: row.customer_id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      address: row.billing_address,
      gstin: row.gstin,
      status: row.status,
      creditLimit: parseFloat(row.credit_limit || 0),
      paymentTerms: row.payment_terms,
      totalSpent: parseFloat(row.total_spent || 0),
      outstandingBalance: parseFloat(row.outstanding_balance || 0),
      organizationId: row.organization_id
    });
  } catch (err) {
    console.error('Error in PUT /api/customers/:id:', err.message);
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

// DELETE Customer
app.delete('/api/customers/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM customers WHERE customer_id = $1', [id]);
    res.json({ success: true, message: 'Customer deleted' });
  } catch (err) {
    console.error('Error in DELETE /api/customers:', err.message);
    res.status(500).json({ error: 'Failed to delete customer' });
  }
});

// ==========================================
// 4. PRODUCTS APIs (Multi-Tenant Scoped)
// ==========================================

const defaultOrgProducts = {
  1: [
    { name: 'Daawat Rozana Basmati Rice (5kg)', sku: 'GROC-RICE-01', description: 'Premium medium-grain aromatic basmati rice for daily cooking', category: 'Grains & Rice', price: 450, costPrice: 380, quantity: 45, reorderLevel: 15, barcode: '8901234001', unit: 'bag' },
    { name: 'Fortune Sunlite Sunflower Oil (1L)', sku: 'GROC-OIL-01', description: 'Refined sunflower edible cooking oil enriched with vitamins A & D', category: 'Oils & Ghee', price: 145, costPrice: 122, quantity: 120, reorderLevel: 25, barcode: '8901234002', unit: 'bottle' },
    { name: 'Amul Pasteurised Salted Butter (500g)', sku: 'GROC-BTR-01', description: 'Pure dairy salted table butter made from fresh cream', category: 'Dairy', price: 275, costPrice: 245, quantity: 48, reorderLevel: 10, barcode: '8901234003', unit: 'box' },
    { name: 'Aashirvaad Shudh Chakki Whole Wheat Atta (10kg)', sku: 'GROC-ATTA-01', description: '100% whole wheat stone-ground chakki flour with natural dietary fiber', category: 'Flour & Grains', price: 420, costPrice: 360, quantity: 35, reorderLevel: 12, barcode: '8901234004', unit: 'bag' },
    { name: 'Tata Salt Vacuum Evaporated (1kg)', sku: 'GROC-SALT-01', description: 'Iodized cooking salt for daily kitchen use and seasoning', category: 'Spices & Seasoning', price: 28, costPrice: 22, quantity: 85, reorderLevel: 20, barcode: '8901234005', unit: 'pack' },
    { name: 'Maggi 2-Minute Masala Noodles (Pack of 12)', sku: 'GROC-MAG-01', description: 'Classic Indian instant snack noodles with authentic spice tastemaker', category: 'Snacks & Instant Food', price: 168, costPrice: 140, quantity: 8, reorderLevel: 15, barcode: '8901234006', unit: 'pack' },
    { name: 'Surf Excel Easy Wash Detergent (1kg)', sku: 'GROC-DET-01', description: 'Super fast stain removing laundry detergent washing powder', category: 'Household & Cleaning', price: 140, costPrice: 115, quantity: 0, reorderLevel: 10, barcode: '8901234007', unit: 'pack' },
    { name: 'Amul Taaza Homogenised Toned Milk (1L)', sku: 'GROC-MLK-01', description: 'Long life UHT treated toned milk pack with no preservatives', category: 'Dairy', price: 74, costPrice: 62, quantity: 60, reorderLevel: 15, barcode: '8901234008', unit: 'pack' }
  ],
  2: [
    { name: 'Samsung 55" Crystal 4K UHD Smart TV', sku: 'ELEC-TV-01', description: 'Dynamic Crystal Color HDR smart television with built-in voice assistant', category: 'Smart TVs', price: 44990, costPrice: 38500, quantity: 50, reorderLevel: 3, barcode: '8806091001', unit: 'pcs' },
    { name: 'Apple iPhone 15 (128GB - Blue)', sku: 'ELEC-IPH-01', description: 'Dynamic Island 48MP main camera with A16 Bionic flagship processor', category: 'Smartphones', price: 71999, costPrice: 64200, quantity: 18, reorderLevel: 5, barcode: '1959490002', unit: 'pcs' },
    { name: 'Sony WH-1000XM5 Wireless Headphones', sku: 'ELEC-SONY-01', description: 'Industry-leading noise canceling wireless Bluetooth headphones', category: 'Audio & Sound', price: 26990, costPrice: 22500, quantity: 75, reorderLevel: 5, barcode: '4548736003', unit: 'pcs' },
    { name: 'Dell Inspiron 15 Core i5 16GB/512GB SSD', sku: 'ELEC-DELL-01', description: '12th Gen Intel Core i5 laptop with FHD anti-glare display & Windows 11', category: 'Laptops & Computers', price: 54990, costPrice: 48000, quantity: 11, reorderLevel: 3, barcode: '8841160004', unit: 'pcs' },
    { name: 'Apple iPad Air 64GB WiFi Space Grey', sku: 'ELEC-IPAD-01', description: '10.9-inch Liquid Retina display powered by Apple M1 silicone chip', category: 'Tablets & iPads', price: 44999, costPrice: 39000, quantity: 3, reorderLevel: 5, barcode: '1942520005', unit: 'pcs' },
    { name: 'Logitech MX Master 3S Wireless Mouse', sku: 'ELEC-LOGI-01', description: 'Quiet clicks 8K DPI any-surface ergonomic performance mouse', category: 'Accessories', price: 8995, costPrice: 7200, quantity: 22, reorderLevel: 6, barcode: '0978550006', unit: 'pcs' },
    { name: 'Boat Airdopes 141 True Wireless Earbuds', sku: 'ELEC-BOAT-01', description: '42H total playtime ENx noise isolation with fast charging', category: 'Audio & Sound', price: 1299, costPrice: 850, quantity: 0, reorderLevel: 15, barcode: '8907370007', unit: 'pcs' },
    { name: 'SanDisk Extreme 1TB Portable External SSD', sku: 'ELEC-SAND-01', description: 'Up to 1050MB/s USB 3.2 Gen 2 rugged NVMe high-speed storage', category: 'Storage Devices', price: 9499, costPrice: 7800, quantity: 14, reorderLevel: 4, barcode: '6196590008', unit: 'pcs' }
  ],
  3: [
    { name: 'Dolo 650mg Paracetamol Tablets (Strip of 15)', sku: 'MED-DOLO-01', description: 'Fast analgesic pain & anti-pyretic fever relief paracetamol formulation', category: 'Analgesics & Fever', price: 34, costPrice: 24.5, quantity: 320, reorderLevel: 50, barcode: '8901112001', unit: 'strip' },
    { name: 'Augmentin 625 Duo Tablets (Strip of 10)', sku: 'MED-AUG-01', description: 'Amoxicillin and Potassium Clavulanate antibacterial prescription medicine', category: 'Antibiotics', price: 205, costPrice: 168, quantity: 140, reorderLevel: 20, barcode: '8901112002', unit: 'strip' },
    { name: 'Benadryl Cough Syrup Formula (100ml)', sku: 'MED-BENA-01', description: 'Soothing dry cough syrup relief formulation for chest congestion', category: 'Cough & Cold', price: 130, costPrice: 102, quantity: 95, reorderLevel: 15, barcode: '8901112003', unit: 'bottle' },
    { name: 'Accu-Chek Active Blood Glucose Monitor Kit', sku: 'MED-GLUC-01', description: 'Digital accurate glucometer test kit with 10 sterile lancets and test strips', category: 'Medical Devices', price: 1450, costPrice: 1120, quantity: 28, reorderLevel: 5, barcode: '8901112004', unit: 'kit' },
    { name: 'Amoxicillin 500mg Antibiotic Capsules (Strip of 10)', sku: 'MED-AMOX-01', description: 'Broad-spectrum antibiotic medication for respiratory and dental infections', category: 'Antibiotics', price: 85, costPrice: 62, quantity: 6, reorderLevel: 20, barcode: '8901112005', unit: 'strip' },
    { name: 'Omron Digital Automatic Blood Pressure Monitor', sku: 'MED-OMR-01', description: 'Intellisense clinical upper-arm digital hypertension pressure monitor', category: 'Diagnostic Equipment', price: 2150, costPrice: 1750, quantity: 16, reorderLevel: 4, barcode: '8901112006', unit: 'pcs' },
    { name: 'Volini Pain Relief Fast Spray (100g)', sku: 'MED-VOLI-01', description: 'Instant deep penetrating micro-gel joint and muscular pain relief spray', category: 'Pain Relief', price: 165, costPrice: 128, quantity: 0, reorderLevel: 15, barcode: '8901112007', unit: 'bottle' },
    { name: 'Dettol Antiseptic Disinfectant Liquid (500ml)', sku: 'MED-DET-01', description: 'Proven antiseptic liquid disinfectant for wound first aid and hygiene', category: 'Antiseptics & First Aid', price: 195, costPrice: 158, quantity: 65, reorderLevel: 12, barcode: '8901112008', unit: 'bottle' }
  ]
};

async function autoSeedProductsForOrg(orgId) {
  const targetOrg = parseInt(orgId, 10) || 1;
  const items = defaultOrgProducts[targetOrg] || defaultOrgProducts[1];
  try {
    for (const item of items) {
      await pool.query(
        `INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, barcode, tax_rate, unit, organization_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT DO NOTHING`,
        [item.name, item.sku, item.description, item.category, item.price, item.costPrice, item.quantity, item.reorderLevel, item.barcode, 18, item.unit, targetOrg]
      );
    }
    console.log(`Auto-seeded ${items.length} products for org ${targetOrg}`);
  } catch (err) {
    console.error('Error during auto-seeding products:', err.message);
  }
}

// GET Products
app.get('/api/products', async (req, res) => {
  const orgId = req.query.organizationId ? parseInt(req.query.organizationId, 10) : null;
  console.log(`GET /api/products - OrgId: ${orgId || 'All'}`);

  try {
    let query = 'SELECT * FROM products';
    const params = [];
    if (orgId) {
      query += ' WHERE organization_id = $1';
      params.push(orgId);
    }
    query += ' ORDER BY product_id ASC';

    let { rows } = await pool.query(query, params);

    // If no products exist in database for this org, automatically seed them
    // if (rows.length === 0 && orgId) {
    //   console.log(`Database has 0 products for org ${orgId}. Automatically inserting database values...`);
    //   await autoSeedProductsForOrg(orgId);
    //   const recheck = await pool.query(query, params);
    //   rows = recheck.rows;
    // }

    const products = rows.map(row => ({
      id: row.product_id,
      name: row.name,
      sku: row.sku,
      description: row.description,
      price: parseFloat(row.unit_price || 0),
      costPrice: parseFloat(row.cost_price || 0),
      quantity: parseInt(row.stock_quantity || 0, 10),
      supplierId: row.supplier_id,
      barcode: row.barcode,
      unit: row.unit,
      category: row.category,
      reorderLevel: parseInt(row.reorder_level || 10, 10),
      taxRate: parseFloat(row.tax_rate || 18),
      organizationId: row.organization_id
    }));
    res.json(products);
  } catch (err) {
    console.error('Error in /api/products:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST Product
app.post('/api/products', async (req, res) => {
  const { 
    name, sku, description, category, price, costPrice, 
    quantity, reorderLevel, supplierId, barcode, taxRate, unit, organizationId 
  } = req.body;

  try {
    const query = `
      INSERT INTO products (name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `;
    const { rows } = await pool.query(query, [
      name, sku, description, category, price || 0, costPrice || 0,
      quantity || 0, reorderLevel || 10, supplierId || null, barcode || null,
      taxRate || 18, unit || 'pcs', organizationId
    ]);
    const row = rows[0];
    res.status(201).json({
      id: row.product_id,
      name: row.name,
      sku: row.sku,
      description: row.description,
      price: parseFloat(row.unit_price || 0),
      costPrice: parseFloat(row.cost_price || 0),
      quantity: parseInt(row.stock_quantity || 0, 10),
      supplierId: row.supplier_id,
      barcode: row.barcode,
      unit: row.unit,
      category: row.category,
      reorderLevel: parseInt(row.reorder_level || 10, 10),
      taxRate: parseFloat(row.tax_rate || 18),
      organizationId: row.organization_id
    });
  } catch (err) {
    console.error('Error in POST /api/products:', err.message);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT (Update) Product
app.put('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  const { 
    name, sku, description, category, price, costPrice, 
    quantity, reorderLevel, supplierId, barcode, taxRate, unit 
  } = req.body;

  console.log(`PUT /api/products/${id} - Updating product...`);

  try {
    const query = `
      UPDATE products 
      SET 
        name = COALESCE($1, name),
        sku = COALESCE($2, sku),
        description = COALESCE($3, description),
        category = COALESCE($4, category),
        unit_price = COALESCE($5, unit_price),
        cost_price = COALESCE($6, cost_price),
        stock_quantity = COALESCE($7, stock_quantity),
        reorder_level = COALESCE($8, reorder_level),
        supplier_id = COALESCE($9, supplier_id),
        barcode = COALESCE($10, barcode),
        tax_rate = COALESCE($11, tax_rate),
        unit = COALESCE($12, unit)
      WHERE product_id = $13
      RETURNING *
    `;
    
    const { rows } = await pool.query(query, [
      name, sku, description, category, price, costPrice,
      quantity, reorderLevel, supplierId, barcode, taxRate, unit,
      id
    ]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const row = rows[0];
    const updatedProduct = {
      id: row.product_id,
      name: row.name,
      sku: row.sku,
      description: row.description,
      category: row.category,
      price: parseFloat(row.unit_price),
      costPrice: parseFloat(row.cost_price),
      quantity: parseInt(row.stock_quantity, 10),
      reorderLevel: parseInt(row.reorder_level, 10),
      supplierId: row.supplier_id,
      barcode: row.barcode,
      taxRate: parseFloat(row.tax_rate),
      unit: row.unit,
      organizationId: row.organization_id
    };

    res.json(updatedProduct);
  } catch (err) {
    console.error('Error in /api/products/:id:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE Product
app.delete('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM products WHERE product_id = $1', [id]);
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    console.error('Error in DELETE /api/products:', err.message);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// ==========================================
// 5. SUPPLIERS APIs (Multi-Tenant Scoped)
// ==========================================

// GET Suppliers
app.get('/api/suppliers', async (req, res) => {
  const orgId = req.query.organizationId ? parseInt(req.query.organizationId, 10) : null;
  console.log(`GET /api/suppliers - OrgId: ${orgId || 'All'}`);

  try {
    let query = 'SELECT * FROM suppliers';
    const params = [];
    if (orgId) {
      query += ' WHERE organization_id = $1';
      params.push(orgId);
    }
    query += ' ORDER BY supplier_id ASC';

    const { rows } = await pool.query(query, params);
    const suppliers = rows.map(row => ({
      id: row.supplier_id, 
      name: row.name,
      contactPerson: row.contact_person,
      contactEmail: row.contact_email,
      contactPhone: row.contact_phone,
      address: row.address,
      gstin: row.gstin,
      paymentTerms: row.payment_terms,
      creditLimit: parseFloat(row.credit_limit || 0),
      status: row.status,
      rating: parseInt(row.rating || 5, 10),
      organizationId: row.organization_id
    }));
    res.json(suppliers);
  } catch (err) {
    console.error('Error in /api/suppliers:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST Supplier
app.post('/api/suppliers', async (req, res) => {
  const { name, contactPerson, contactEmail, contactPhone, address, gstin, paymentTerms, creditLimit, status, rating, organizationId } = req.body;
  try {
    const query = `
      INSERT INTO suppliers (name, contact_person, contact_email, contact_phone, address, gstin, payment_terms, credit_limit, status, rating, organization_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, 0), COALESCE($9, 'active'), COALESCE($10, 5), $11)
      RETURNING *
    `;
    const { rows } = await pool.query(query, [
      name, contactPerson, contactEmail, contactPhone, address, gstin, paymentTerms, creditLimit, status, rating, organizationId
    ]);
    const row = rows[0];
    res.status(201).json({
      id: row.supplier_id, 
      name: row.name,
      contactPerson: row.contact_person,
      contactEmail: row.contact_email,
      contactPhone: row.contact_phone,
      address: row.address,
      gstin: row.gstin,
      paymentTerms: row.payment_terms,
      creditLimit: parseFloat(row.credit_limit || 0),
      status: row.status,
      rating: parseInt(row.rating || 5, 10),
      organizationId: row.organization_id
    });
  } catch (err) {
    console.error('Error in POST /api/suppliers:', err.message);
    res.status(500).json({ error: 'Failed to create supplier' });
  }
});

// DELETE Supplier
app.delete('/api/suppliers/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM suppliers WHERE supplier_id = $1', [id]);
    res.json({ success: true, message: 'Supplier deleted' });
  } catch (err) {
    console.error('Error in DELETE /api/suppliers:', err.message);
    res.status(500).json({ error: 'Failed to delete supplier' });
  }
});

// ==========================================
// 6. DASHBOARD STATS API (Multi-Tenant Scoped)
// ==========================================

app.get('/api/dashboard', async (req, res) => {
  const orgId = req.query.organizationId ? parseInt(req.query.organizationId, 10) : null;
  console.log(`GET /api/dashboard - OrgId: ${orgId || 'All'}`);

  const client = await pool.connect();
  try {
    const dashboardQuery = `
      SELECT 
        COALESCE(SUM(CASE WHEN i.status = 'paid' THEN i.grand_total ELSE 0 END), 0) as total_revenue,
        COUNT(i.invoice_id)::int as total_invoices,
        (SELECT COUNT(*)::int FROM customers WHERE status = 'active' ${orgId ? 'AND organization_id = $1' : ''}) as active_customers,
        COALESCE(SUM(CASE WHEN i.status != 'paid' THEN i.grand_total ELSE 0 END), 0) as pending_payments,
        COUNT(CASE WHEN i.due_date < CURRENT_DATE AND i.status != 'paid' THEN 1 END)::int as overdue_invoices
      FROM invoices i
      ${orgId ? 'WHERE i.organization_id = $1' : ''}
    `;
    const params = orgId ? [orgId] : [];
    const { rows } = await client.query(dashboardQuery, params);
    const data = rows[0];
    
    // Growth calculation
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const prevThirtyDays = new Date(thirtyDaysAgo);
    prevThirtyDays.setDate(prevThirtyDays.getDate() - 30);

    let growthQuery = `
      SELECT 
        COALESCE(SUM(CASE WHEN i.invoice_date >= $1 THEN i.grand_total ELSE 0 END), 0)::numeric as current_revenue,
        COUNT(CASE WHEN i.invoice_date >= $1 THEN 1 END)::int as current_invoices,
        COALESCE(SUM(CASE WHEN i.invoice_date >= $2 AND i.invoice_date < $1 THEN i.grand_total ELSE 0 END), 0)::numeric as prev_revenue,
        COUNT(CASE WHEN i.invoice_date >= $2 AND i.invoice_date < $1 THEN 1 END)::int as prev_invoices
      FROM invoices i
      WHERE 1=1
    `;
    const growthParams = [thirtyDaysAgo, prevThirtyDays];
    if (orgId) {
      growthQuery += ` AND i.organization_id = $3`;
      growthParams.push(orgId);
    }

    const growthRes = await client.query(growthQuery, growthParams);
    const growthData = growthRes.rows[0];

    const revenueGrowth = growthData.prev_revenue > 0 ? ((growthData.current_revenue - growthData.prev_revenue) / growthData.prev_revenue * 100) : 0;
    const invoicesGrowth = growthData.prev_invoices > 0 ? ((growthData.current_invoices - growthData.prev_invoices) / growthData.prev_invoices * 100) : 0;
    const customersGrowth = 5.0;
    
    res.json({
      totalRevenue: Number(data.total_revenue),
      totalInvoices: data.total_invoices,
      activeCustomers: data.active_customers,
      pendingPayments: Number(data.pending_payments),
      overdueInvoices: data.overdue_invoices,
      revenueGrowth: Number(revenueGrowth.toFixed(1)),
      invoicesGrowth: Number(invoicesGrowth.toFixed(1)),
      customersGrowth: customersGrowth
    });
  } catch (err) {
    console.error('Dashboard query error:', err.message);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// --- Start Server ---
app.listen(port, () => {
  console.log(`API server running on http://localhost:${port}`);
});