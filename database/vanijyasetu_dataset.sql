--
-- PostgreSQL database dump
--

\restrict C0BA649ucIWA8UY8n79IWI6ubqSGzartVcbihRbT6CbaOc0D96vdnPmgHtk9JiA

-- Dumped from database version 18.3
-- Dumped by pg_dump version 18.3

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.suppliers DROP CONSTRAINT IF EXISTS suppliers_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.products DROP CONSTRAINT IF EXISTS products_supplier_id_fkey;
ALTER TABLE IF EXISTS ONLY public.products DROP CONSTRAINT IF EXISTS products_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.invoices DROP CONSTRAINT IF EXISTS invoices_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.invoices DROP CONSTRAINT IF EXISTS invoices_customer_id_fkey;
ALTER TABLE IF EXISTS ONLY public.invoice_items DROP CONSTRAINT IF EXISTS invoice_items_product_id_fkey;
ALTER TABLE IF EXISTS ONLY public.invoice_items DROP CONSTRAINT IF EXISTS invoice_items_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.invoice_items DROP CONSTRAINT IF EXISTS invoice_items_invoice_id_fkey;
ALTER TABLE IF EXISTS ONLY public.customers DROP CONSTRAINT IF EXISTS customers_organization_id_fkey;
DROP INDEX IF EXISTS public.idx_suppliers_org;
DROP INDEX IF EXISTS public.idx_products_org;
DROP INDEX IF EXISTS public.idx_invoices_org;
DROP INDEX IF EXISTS public.idx_invoice_items_org;
DROP INDEX IF EXISTS public.idx_customers_org;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS unique_org_user;
ALTER TABLE IF EXISTS ONLY public.suppliers DROP CONSTRAINT IF EXISTS suppliers_pkey;
ALTER TABLE IF EXISTS ONLY public.products DROP CONSTRAINT IF EXISTS products_sku_key;
ALTER TABLE IF EXISTS ONLY public.products DROP CONSTRAINT IF EXISTS products_pkey;
ALTER TABLE IF EXISTS ONLY public.organizations DROP CONSTRAINT IF EXISTS organizations_pkey;
ALTER TABLE IF EXISTS ONLY public.organizations DROP CONSTRAINT IF EXISTS organizations_code_key;
ALTER TABLE IF EXISTS ONLY public.invoices DROP CONSTRAINT IF EXISTS invoices_pkey;
ALTER TABLE IF EXISTS ONLY public.invoice_items DROP CONSTRAINT IF EXISTS invoice_items_pkey;
ALTER TABLE IF EXISTS ONLY public.customers DROP CONSTRAINT IF EXISTS customers_pkey;
ALTER TABLE IF EXISTS public.users ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.suppliers ALTER COLUMN supplier_id DROP DEFAULT;
ALTER TABLE IF EXISTS public.products ALTER COLUMN product_id DROP DEFAULT;
ALTER TABLE IF EXISTS public.organizations ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.invoice_items ALTER COLUMN item_id DROP DEFAULT;
ALTER TABLE IF EXISTS public.customers ALTER COLUMN customer_id DROP DEFAULT;
DROP SEQUENCE IF EXISTS public.users_id_seq;
DROP TABLE IF EXISTS public.users;
DROP SEQUENCE IF EXISTS public.suppliers_supplier_id_seq;
DROP TABLE IF EXISTS public.suppliers;
DROP SEQUENCE IF EXISTS public.products_product_id_seq;
DROP TABLE IF EXISTS public.products;
DROP SEQUENCE IF EXISTS public.organizations_id_seq;
DROP TABLE IF EXISTS public.organizations;
DROP TABLE IF EXISTS public.invoices;
DROP SEQUENCE IF EXISTS public.invoice_items_item_id_seq;
DROP TABLE IF EXISTS public.invoice_items;
DROP SEQUENCE IF EXISTS public.customers_customer_id_seq;
DROP TABLE IF EXISTS public.customers;
SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: customers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.customers (
    customer_id integer NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(255),
    phone character varying(50),
    billing_address text,
    gstin character varying(50),
    status character varying(50) DEFAULT 'active'::character varying,
    credit_limit numeric(12,2) DEFAULT 0.00,
    payment_terms character varying(50),
    total_spent numeric(12,2) DEFAULT 0.00,
    outstanding_balance numeric(12,2) DEFAULT 0.00,
    organization_id integer
);


ALTER TABLE public.customers OWNER TO postgres;

--
-- Name: customers_customer_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.customers_customer_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.customers_customer_id_seq OWNER TO postgres;

--
-- Name: customers_customer_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.customers_customer_id_seq OWNED BY public.customers.customer_id;


--
-- Name: invoice_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.invoice_items (
    item_id integer NOT NULL,
    invoice_id character varying(100),
    product_id integer,
    item_name character varying(255) NOT NULL,
    quantity integer NOT NULL,
    price numeric(10,2) NOT NULL,
    tax numeric(10,2) NOT NULL,
    organization_id integer
);


ALTER TABLE public.invoice_items OWNER TO postgres;

--
-- Name: invoice_items_item_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.invoice_items_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.invoice_items_item_id_seq OWNER TO postgres;

--
-- Name: invoice_items_item_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.invoice_items_item_id_seq OWNED BY public.invoice_items.item_id;


--
-- Name: invoices; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.invoices (
    invoice_id character varying(100) NOT NULL,
    customer_id integer,
    invoice_date date DEFAULT CURRENT_DATE NOT NULL,
    due_date date,
    status character varying(50) DEFAULT 'pending'::character varying,
    sub_total numeric(12,2) DEFAULT 0.00,
    gst_total numeric(12,2) DEFAULT 0.00,
    grand_total numeric(12,2) DEFAULT 0.00,
    organization_id integer
);


ALTER TABLE public.invoices OWNER TO postgres;

--
-- Name: organizations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.organizations (
    id integer NOT NULL,
    code character varying(50) NOT NULL,
    name character varying(255) NOT NULL,
    type character varying(100) NOT NULL,
    description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.organizations OWNER TO postgres;

--
-- Name: organizations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.organizations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.organizations_id_seq OWNER TO postgres;

--
-- Name: organizations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.organizations_id_seq OWNED BY public.organizations.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.products (
    product_id integer NOT NULL,
    name character varying(255) NOT NULL,
    sku character varying(100) NOT NULL,
    description text,
    category character varying(100),
    unit_price numeric(10,2) NOT NULL,
    cost_price numeric(10,2) NOT NULL,
    stock_quantity integer DEFAULT 0 NOT NULL,
    reorder_level integer DEFAULT 10,
    supplier_id integer,
    barcode character varying(100),
    tax_rate numeric(5,2) DEFAULT 18.00,
    unit character varying(50) DEFAULT 'pcs'::character varying,
    organization_id integer
);


ALTER TABLE public.products OWNER TO postgres;

--
-- Name: products_product_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.products_product_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.products_product_id_seq OWNER TO postgres;

--
-- Name: products_product_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.products_product_id_seq OWNED BY public.products.product_id;


--
-- Name: suppliers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.suppliers (
    supplier_id integer NOT NULL,
    name character varying(255) NOT NULL,
    contact_person character varying(255),
    contact_email character varying(255),
    contact_phone character varying(50),
    address text,
    gstin character varying(50),
    payment_terms character varying(50),
    credit_limit numeric(12,2) DEFAULT 0.00,
    status character varying(50) DEFAULT 'active'::character varying,
    rating integer,
    organization_id integer,
    CONSTRAINT suppliers_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


ALTER TABLE public.suppliers OWNER TO postgres;

--
-- Name: suppliers_supplier_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.suppliers_supplier_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.suppliers_supplier_id_seq OWNER TO postgres;

--
-- Name: suppliers_supplier_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.suppliers_supplier_id_seq OWNED BY public.suppliers.supplier_id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id integer NOT NULL,
    organization_id integer NOT NULL,
    username character varying(100) NOT NULL,
    password character varying(255) NOT NULL,
    name character varying(100) NOT NULL,
    role character varying(50) DEFAULT 'admin'::character varying NOT NULL,
    email character varying(255),
    phone character varying(20),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: customers customer_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers ALTER COLUMN customer_id SET DEFAULT nextval('public.customers_customer_id_seq'::regclass);


--
-- Name: invoice_items item_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoice_items ALTER COLUMN item_id SET DEFAULT nextval('public.invoice_items_item_id_seq'::regclass);


--
-- Name: organizations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.organizations ALTER COLUMN id SET DEFAULT nextval('public.organizations_id_seq'::regclass);


--
-- Name: products product_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products ALTER COLUMN product_id SET DEFAULT nextval('public.products_product_id_seq'::regclass);


--
-- Name: suppliers supplier_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suppliers ALTER COLUMN supplier_id SET DEFAULT nextval('public.suppliers_supplier_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.customers (customer_id, name, email, phone, billing_address, gstin, status, credit_limit, payment_terms, total_spent, outstanding_balance, organization_id) FROM stdin;
1	Anand Kumar	anand.kumar@gmail.com	9898011111	A-204 Green Acres, Bodakdev, Ahmedabad	24ABCDE1234F1Z1	active	20000.00	Net 15	14500.00	0.00	1
2	Apex Gourmet Cafe & Bakers	purchase@apexgourmet.in	9898022222	Plot 18, Commercial Plaza, SG Highway, Ahmedabad	24GHIJK5678L1Z2	active	50000.00	Net 30	48200.00	8500.00	1
3	Priya Sharma	priya.sharma@techcorp.in	9824055555	Flat 502, Sky High Towers, Indiranagar, Bengaluru	29MNOPQ9876R1Z3	active	150000.00	Immediate	81989.00	0.00	2
4	Pixel Studio & Multimedia	billing@pixelstudio.in	9824077777	Floor 3, Creative Park, Andheri West, Mumbai	27STUVW4321X1Z4	active	300000.00	Net 30	215000.00	71990.00	2
5	Rajesh Khurana	rajesh.khurana@outlook.com	9909088881	House 44, Sector 15, Gurgaon, Haryana	06AAAAA0000A1Z5	active	15000.00	Immediate	4200.00	0.00	3
6	City Heart & Diabetes Clinic	admin@cityheartclinic.org	9909088882	Opposite Civil Hospital, Ring Road, Surat	24ZZZZZ9999Z1Z6	active	100000.00	Net 15	68400.00	14500.00	3
\.


--
-- Data for Name: invoice_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.invoice_items (item_id, invoice_id, product_id, item_name, quantity, price, tax, organization_id) FROM stdin;
\.


--
-- Data for Name: invoices; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.invoices (invoice_id, customer_id, invoice_date, due_date, status, sub_total, gst_total, grand_total, organization_id) FROM stdin;
\.


--
-- Data for Name: organizations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.organizations (id, code, name, type, description, created_at) FROM stdin;
1	grocery	FreshMart Supermarket	Grocery & Daily Needs	Daily essentials, fresh produce, dairy, staples, and FMCG supplies	2026-10-18 15:56:50.721716
2	electronics	Voltix Electronics & Gadgets	Consumer Electronics & IT	Laptops, smartphones, audio systems, smart TVs, and tech accessories	2026-10-18 15:56:50.721716
3	medicine	MediCare Pharmacy & Healthcare	Pharmacy & Medical Supplies	Prescription medicines, healthcare products, medical devices, and wellness items	2026-10-18 15:56:50.721716
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.products (product_id, name, sku, description, category, unit_price, cost_price, stock_quantity, reorder_level, supplier_id, barcode, tax_rate, unit, organization_id) FROM stdin;
1	Daawat Rozana Basmati Rice (5kg)	GROC-RICE-01	Premium long grain aged basmati rice for daily cooking	Grains & Rice	450.00	380.00	26	15	2	8901234001	5.00	bag	1
3	Amul Pasteurised Salted Butter (500g)	GROC-BTR-01	Fresh pure dairy pasteurised butter	Dairy	275.00	245.00	48	10	1	8901234003	12.00	box	1
18	Logitech MX Master 3S Wireless Mouse	ELEC-LOGI-01	Quiet clicks 8K DPI any-surface ergonomic mouse	Accessories	8995.00	7200.00	22	6	10	0978550006	18.00	pcs	2
19	Boat Airdopes 141 True Wireless Earbuds	ELEC-BOAT-01	42H total playtime ENx noise cancellation	Audio & Sound	1299.00	850.00	0	15	9	8907370007	18.00	pcs	2
2	Fortune Sunlite Sunflower Oil (1L)	GROC-OIL-01	Refined edible cooking sunflower oil with Vitamin A & D	Oils & Ghee	145.00	122.00	100	25	2	8901234002	5.00	bottle	1
13	Tata Salt Vacuum Evaporated (1kg)	GROC-SALT-01	Iodized cooking salt for daily kitchen use	Spices & Seasoning	28.00	22.00	85	20	7	8901234005	18.00	pack	1
14	Maggi 2-Minute Masala Noodles (Pack of 12)	GROC-MAG-01	Classic Indian instant snack with tastemaker	Snacks & Instant Food	168.00	140.00	8	15	8	8901234006	18.00	pack	1
20	SanDisk Extreme 1TB Portable External SSD	ELEC-SAND-01	Up to 1050MB/s USB 3.2 Gen 2 rugged storage	Storage Devices	9499.00	7800.00	14	4	10	6196590008	18.00	pcs	2
9	Dolo 650mg Paracetamol Tablets (Strip of 15)	MED-DOLO-01	Fast pain & fever relief paracetamol formulation	Analgesics & Fever	34.00	24.50	320	50	5	8901112001	12.00	strip	3
10	Augmentin 625 Duo Tablets (Strip of 10)	MED-AUG-01	Amoxicillin and Potassium Clavulanate broad spectrum antibiotic	Antibiotics	205.00	168.00	140	20	11	8901112002	12.00	strip	3
15	Surf Excel Easy Wash Detergent (1kg)	GROC-DET-01	Powerful stain removing washing powder	Household & Cleaning	140.00	115.00	0	10	8	8901234007	18.00	pack	1
16	Amul Taaza Homogenised Toned Milk (1L)	GROC-MLK-01	Long life UHT treated toned milk pack	Dairy	74.00	62.00	60	15	1	8901234008	18.00	pack	1
5	Samsung 55" Crystal 4K UHD Smart TV	ELEC-TV-01	4K Dynamic Crystal Color Smart TV with HDR10+ and Dolby Audio	Smart TVs	44990.00	38500.00	50	3	3	8806091001	18.00	pcs	2
11	Benadryl Cough Syrup Formula (100ml)	MED-BENA-01	Relief from wet & dry cough with soothing throat action	Cough & Cold	130.00	102.00	95	15	6	8901112003	12.00	bottle	3
6	Apple iPhone 15 (128GB - Blue)	ELEC-IPH-01	Dynamic Island 48MP main camera with A16 Bionic chip	Smartphones	71999.00	64200.00	18	5	4	1959490002	18.00	pcs	2
7	Sony WH-1000XM5 Wireless Headphones	ELEC-SONY-01	Industry leading noise canceling wireless Bluetooth headset	Audio & Sound	26990.00	22500.00	75	5	9	4548736003	18.00	pcs	2
8	Dell Inspiron 15 Core i5 16GB/512GB SSD	ELEC-DELL-01	12th Gen Intel Core i5 laptop with FHD display & Windows 11	Laptops & Computers	54990.00	48000.00	11	3	10	8841160004	18.00	pcs	2
17	Apple iPad Air 64GB WiFi Space Grey	ELEC-IPAD-01	10.9-inch Liquid Retina display with M1 chip	Tablets & iPads	44999.00	39000.00	3	5	4	1942520005	18.00	pcs	2
12	Accu-Chek Active Blood Glucose Monitor Kit	MED-GLUC-01	Accurate digital blood sugar meter with 10 test strips & lancet	Medical Devices	1450.00	1120.00	28	5	12	8901112004	12.00	kit	3
21	Amoxicillin 500mg Antibiotic Capsules (Strip of 10)	MED-AMOX-01	Broad-spectrum antibiotic prescription medication	Antibiotics	85.00	62.00	6	20	5	8901112005	18.00	strip	3
22	Omron Digital Automatic Blood Pressure Monitor	MED-OMR-01	Intellisense technology upper arm clinical BP monitor	Diagnostic Equipment	2150.00	1750.00	16	4	12	8901112006	18.00	pcs	3
23	Volini Pain Relief Fast Spray (100g)	MED-VOLI-01	Instant joint and muscular pain spray	Pain Relief	165.00	128.00	0	15	6	8901112007	18.00	bottle	3
24	Dettol Antiseptic Disinfectant Liquid (500ml)	MED-DET-01	Proven disinfectant for wound care and first aid	Antiseptics & First Aid	195.00	158.00	65	12	6	8901112008	18.00	bottle	3
4	Aashirvaad Shudh Chakki Whole Wheat Atta (10kg)	GROC-ATTA-01	100% pure whole wheat stone-ground flour	Flour & Grains	420.00	360.00	20	12	2	8901234004	0.00	bag	1
\.


--
-- Data for Name: suppliers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.suppliers (supplier_id, name, contact_person, contact_email, contact_phone, address, gstin, payment_terms, credit_limit, status, rating, organization_id) FROM stdin;
1	Amul Dairy & FMCG Logistics	Kishore Patel	orders@amuldairy.in	9825100001	Amul Dairy Compound, Anand, Gujarat	24AAACA0001A1Z5	Net 15	500000.00	active	5	1
2	Adani Wilmar & Fortune Agro Wholesale	Vipul Shah	sales@adaniwilmar.in	9825200002	Fortune House, Mithakhali Six Roads, Ahmedabad	24BBBCB0002B1Z6	Net 30	400000.00	active	4	1
7	Tata Consumer Products & Spices Hub	Naveen Rao	b2b@tataconsumer.com	9825300003	Tata Tea & Salt Distribution Center, Kheda	24AACCT1234T1Z2	Net 30	350000.00	active	5	1
8	Nestle & HUL FMCG Distributors	Anand Kulkarni	distributors@fmcghub.in	9825400004	FMCG Logistics Park, Changodar, Ahmedabad	24AABCN5678N1Z9	Net 21	600000.00	active	5	1
3	Samsung Electronics India B2B	Rohit Singhania	b2b@samsungdist.in	9876100010	Electronics Hub, Sector 62, Noida, UP	07AAACS1234S1Z9	Net 30	2500000.00	active	5	2
4	Redington & Apple Distribution Hub	Manish Agarwal	apple-supply@redington.in	9876200020	Guindy Industrial Estate, Chennai, Tamil Nadu	33AAACR5678R1Z1	Net 45	3000000.00	active	5	2
9	Sony & boAt Audio Visual Logistics	Vikram Joshi	orders@audiovisiondist.in	9876300030	Infinity Audio Park, Malad West, Mumbai	27AAACB9012B1Z4	Net 30	1500000.00	active	5	2
10	Ingram Micro IT & Peripherals Hub	Siddharth Sen	commercial@ingrammicro.in	9876400040	Cyber City Warehouse, Gurgaon, Haryana	06AAACI3456I1Z8	Net 30	2000000.00	active	5	2
5	Cipla & Micro Labs Healthcare Distribution	Rajendra Prasad	dispatch@cipladist.in	9712000001	Cipla House, Peninsula Business Park, Mumbai	27AAACC4321C1Z4	Net 21	1200000.00	active	5	3
11	GlaxoSmithKline (GSK) Pharma Logistics	Sunil Deshmukh	orders@gskpharma.in	9712100002	Dr. Annie Besant Road, Worli, Mumbai	27AAACG7890G1Z5	Net 30	1500000.00	active	5	3
6	Sun Pharma & Reckitt Healthcare	Hemant Trivedi	pharma@sunagencies.com	9712200003	Sun Pharma Road, Vadodara, Gujarat	24AAACS9876S1Z3	Net 30	1800000.00	active	5	3
12	Roche & Omron Medical Devices Distribution	Karan Mehra	devices@medtechsupply.in	9712300004	Medical Diagnostics Hub, Okhla Phase 3, New Delhi	07AAACR4567R1Z6	Net 45	2200000.00	active	5	3
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, organization_id, username, password, name, role, email, phone, created_at) FROM stdin;
1	1	admin	grocery123	Ramesh Sharma (Store Owner)	admin	ramesh@freshmart.in	9825101111	2026-10-18 15:56:50.721716
2	1	cashier	cashier123	Sunil Verma (Billing Desk)	cashier	sunil@freshmart.in	9825101112	2026-10-18 15:56:50.721716
3	1	stock_manager	stock123	Pooja Patel (Inventory Head)	stock_manager	pooja@freshmart.in	9825101113	2026-10-18 15:56:50.721716
4	2	admin	electro123	Vikram Mehta (Managing Director)	admin	vikram@voltix.in	9876202221	2026-10-18 15:56:50.721716
5	2	cashier	cashier123	Amit Shah (POS Sales)	cashier	amit@voltix.in	9876202222	2026-10-18 15:56:50.721716
6	2	stock_manager	stock123	Kunal Roy (Warehouse Lead)	stock_manager	kunal@voltix.in	9876202223	2026-10-18 15:56:50.721716
7	3	admin	pharma123	Dr. Arvind Joshi (Chief Pharmacist)	admin	dr.joshi@medicare.in	9712303331	2026-10-18 15:56:50.721716
8	3	cashier	cashier123	Deepak Tiwari (Chemist Cashier)	cashier	deepak@medicare.in	9712303332	2026-10-18 15:56:50.721716
9	3	stock_manager	stock123	Neha Gupta (Drug Stock Controller)	stock_manager	neha@medicare.in	9712303333	2026-10-18 15:56:50.721716
\.


--
-- Name: customers_customer_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.customers_customer_id_seq', 7, true);


--
-- Name: invoice_items_item_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.invoice_items_item_id_seq', 34, true);


--
-- Name: organizations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.organizations_id_seq', 3, true);


--
-- Name: products_product_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.products_product_id_seq', 24, true);


--
-- Name: suppliers_supplier_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.suppliers_supplier_id_seq', 12, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 9, true);


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (customer_id);


--
-- Name: invoice_items invoice_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_pkey PRIMARY KEY (item_id);


--
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (invoice_id);


--
-- Name: organizations organizations_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_code_key UNIQUE (code);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (product_id);


--
-- Name: products products_sku_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_sku_key UNIQUE (sku);


--
-- Name: suppliers suppliers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_pkey PRIMARY KEY (supplier_id);


--
-- Name: users unique_org_user; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT unique_org_user UNIQUE (organization_id, username);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_customers_org; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_customers_org ON public.customers USING btree (organization_id);


--
-- Name: idx_invoice_items_org; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_invoice_items_org ON public.invoice_items USING btree (organization_id);


--
-- Name: idx_invoices_org; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_invoices_org ON public.invoices USING btree (organization_id);


--
-- Name: idx_products_org; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_products_org ON public.products USING btree (organization_id);


--
-- Name: idx_suppliers_org; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_suppliers_org ON public.suppliers USING btree (organization_id);


--
-- Name: customers customers_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: invoice_items invoice_items_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(invoice_id) ON DELETE CASCADE;


--
-- Name: invoice_items invoice_items_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: invoice_items invoice_items_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(product_id) ON DELETE SET NULL;


--
-- Name: invoices invoices_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(customer_id) ON DELETE SET NULL;


--
-- Name: invoices invoices_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: products products_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: products products_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(supplier_id) ON DELETE SET NULL;


--
-- Name: suppliers suppliers_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: users users_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict C0BA649ucIWA8UY8n79IWI6ubqSGzartVcbihRbT6CbaOc0D96vdnPmgHtk9JiA

