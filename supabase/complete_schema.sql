-- ============================================
-- COMPLETE DATABASE SCHEMA WITH RLS & SEED DATA
-- ============================================
-- This file contains:
-- 1. Complete table definitions (from exported schema)
-- 2. All RLS policies for security
-- 3. Initial seed data
-- Run this in Supabase SQL Editor to setup the complete database

-- ============================================
-- PART 1: DROP AND CREATE SCHEMA
-- ============================================

-- Drop existing tables (if any) in correct order
DROP TABLE IF EXISTS public.tool_usage CASCADE;
DROP TABLE IF EXISTS public.nc_details CASCADE;
DROP TABLE IF EXISTS public.nc_headers CASCADE;
DROP TABLE IF EXISTS public.master_problems CASCADE;
DROP TABLE IF EXISTS public.problem_categories CASCADE;
DROP TABLE IF EXISTS public.master_programs CASCADE;
DROP TABLE IF EXISTS public.cutting_parameters_master CASCADE;
DROP TABLE IF EXISTS public.tolerance_settings CASCADE;
DROP TABLE IF EXISTS public.machines CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS public.set_document_number() CASCADE;
DROP FUNCTION IF EXISTS public.generate_document_number() CASCADE;

-- ============================================
-- PART 2: CREATE TABLES
-- ============================================

-- MACHINES TABLE
CREATE TABLE public.machines (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	code text NOT NULL,
	"name" text NOT NULL,
	model text NULL,
	created_at timestamptz DEFAULT now() NULL,
	CONSTRAINT machines_code_key UNIQUE (code),
	CONSTRAINT machines_pkey PRIMARY KEY (id)
);

-- MASTER_PROGRAMS TABLE
CREATE TABLE public.master_programs (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	program_name text NOT NULL,
	default_plan_time int8 NULL,
	average_actual_time int8 NULL,
	history_count int4 DEFAULT 1 NULL,
	last_updated timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
	CONSTRAINT master_programs_pkey PRIMARY KEY (id),
	CONSTRAINT master_programs_program_name_key UNIQUE (program_name)
);

-- PROBLEM_CATEGORIES TABLE
CREATE TABLE public.problem_categories (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
	CONSTRAINT problem_categories_name_key UNIQUE (name),
	CONSTRAINT problem_categories_pkey PRIMARY KEY (id)
);

-- TOLERANCE_SETTINGS TABLE
CREATE TABLE public.tolerance_settings (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	"name" text DEFAULT 'Default'::text NOT NULL,
	description text NULL,
	gap_excellent_max numeric DEFAULT 5 NULL,
	gap_good_max numeric DEFAULT 10 NULL,
	gap_warning_max numeric DEFAULT 25 NULL,
	feed_optimal_min numeric DEFAULT 95 NULL,
	feed_optimal_max numeric DEFAULT 105 NULL,
	feed_acceptable_min numeric DEFAULT 80 NULL,
	feed_acceptable_max numeric DEFAULT 120 NULL,
	score_excellent_min numeric DEFAULT 90 NULL,
	score_good_min numeric DEFAULT 75 NULL,
	score_fair_min numeric DEFAULT 50 NULL,
	is_active bool DEFAULT true NULL,
	created_at timestamptz DEFAULT now() NULL,
	updated_at timestamptz DEFAULT now() NULL,
	CONSTRAINT tolerance_settings_pkey PRIMARY KEY (id)
);
CREATE INDEX idx_tolerance_active ON public.tolerance_settings USING btree (is_active);

-- CUTTING_PARAMETERS_MASTER TABLE
CREATE TABLE public.cutting_parameters_master (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	material_type text NOT NULL,
	tool_type text NOT NULL,
	tool_category text NULL,
	optimal_rpm_min int4 NULL,
	optimal_rpm_max int4 NULL,
	optimal_feed_min numeric NULL,
	optimal_feed_max numeric NULL,
	optimal_depth_min numeric NULL,
	optimal_depth_max numeric NULL,
	recommended_by text DEFAULT 'System'::text NULL,
	confidence_score numeric DEFAULT 0 NULL,
	created_at timestamptz DEFAULT now() NULL,
	CONSTRAINT cutting_parameters_master_pkey PRIMARY KEY (id)
);

-- NC_HEADERS TABLE
CREATE TABLE public.nc_headers (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	machine_code text NULL,
	"date" date NOT NULL,
	status text DEFAULT 'Planned'::text NULL,
	performance_score numeric NULL,
	created_at timestamptz DEFAULT now() NULL,
	updated_at timestamptz DEFAULT now() NULL,
	document_number text NOT NULL,
	CONSTRAINT nc_headers_document_number_key UNIQUE (document_number),
	CONSTRAINT nc_headers_pkey PRIMARY KEY (id)
);

-- MASTER_PROBLEMS TABLE
CREATE TABLE public.master_problems (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	category_id uuid NULL,
	description text NOT NULL,
	created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
	CONSTRAINT master_problems_pkey PRIMARY KEY (id),
	CONSTRAINT master_problems_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.problem_categories(id) ON DELETE CASCADE
);

-- NC_DETAILS TABLE
CREATE TABLE public.nc_details (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	header_id uuid NULL,
	program_number text NULL,
	program_name text NULL,
	plan_time int4 NULL,
	actual_time int4 NULL,
	gap_rate numeric NULL,
	feed_rate numeric NULL,
	problem_category text NULL,
	problem_description text NULL,
	created_at timestamptz DEFAULT now() NULL,
	remark text NULL,
	tool_type text NULL,
	tool_category text NULL,
	tool_method text NULL,
	tool_stock numeric NULL,
	tool_number text NULL,
	tool_dia numeric NULL,
	tool_rc text NULL,
	tool_lmin numeric NULL,
	cutting_depth numeric NULL,
	cutting_step numeric NULL,
	rpm int4 NULL,
	feed_value numeric NULL,
	tool_g54 text NULL,
	tool_d1 text NULL,
	tool_h1 text NULL,
	gap_time int4 NULL,
	CONSTRAINT nc_details_pkey PRIMARY KEY (id),
	CONSTRAINT nc_details_header_id_fkey FOREIGN KEY (header_id) REFERENCES public.nc_headers(id) ON DELETE CASCADE
);

-- TOOL_USAGE TABLE
CREATE TABLE public.tool_usage (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	detail_id uuid NULL,
	tool_type text NOT NULL,
	tool_category text NULL,
	tool_diameter numeric NULL,
	usage_count int4 DEFAULT 1 NULL,
	total_cutting_time numeric DEFAULT 0 NULL,
	estimated_life_remaining numeric DEFAULT 100 NULL,
	last_used timestamptz DEFAULT now() NULL,
	created_at timestamptz DEFAULT now() NULL,
	CONSTRAINT tool_usage_pkey PRIMARY KEY (id),
	CONSTRAINT tool_usage_detail_id_fkey FOREIGN KEY (detail_id) REFERENCES public.nc_details(id) ON DELETE CASCADE
);

-- ============================================
-- PART 3: CREATE FUNCTIONS
-- ============================================

CREATE OR REPLACE FUNCTION public.generate_document_number()
 RETURNS text
 LANGUAGE plpgsql
AS $function$
DECLARE
    current_year TEXT;
    next_number INT;
    doc_number TEXT;
BEGIN
    current_year := TO_CHAR(NOW(), 'YYYY');
    
    -- Get the next number for this year
    SELECT COALESCE(MAX(
        CAST(
            SUBSTRING(document_number FROM 'NC-' || current_year || '-(\\d+)')
            AS INTEGER
        )
    ), 0) + 1
    INTO next_number
    FROM nc_headers
    WHERE document_number LIKE 'NC-' || current_year || '-%';
    
    -- Format: NC-YYYY-0001
    doc_number := 'NC-' || current_year || '-' || LPAD(next_number::TEXT, 4, '0');
    
    RETURN doc_number;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_document_number()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF NEW.document_number IS NULL OR NEW.document_number = '' THEN
        NEW.document_number := generate_document_number();
    END IF;
    RETURN NEW;
END;
$function$;

-- ============================================
-- PART 4: CREATE TRIGGERS
-- ============================================

CREATE TRIGGER trigger_set_document_number 
BEFORE INSERT ON public.nc_headers 
FOR EACH ROW 
EXECUTE FUNCTION set_document_number();

-- ============================================
-- PART 5: ENABLE RLS ON ALL TABLES
-- ============================================

ALTER TABLE public.machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nc_headers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nc_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tolerance_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cutting_parameters_master ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tool_usage ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PART 6: CREATE RLS POLICIES
-- ============================================
-- NOTE: These are PERMISSIVE policies for development
-- For production, restrict based on user roles/authentication

-- MACHINES POLICIES
CREATE POLICY "Enable read access for all users" ON public.machines
    FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.machines
    FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON public.machines
    FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON public.machines
    FOR DELETE USING (true);

-- NC_HEADERS POLICIES
CREATE POLICY "Enable read access for all users" ON public.nc_headers
    FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.nc_headers
    FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON public.nc_headers
    FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON public.nc_headers
    FOR DELETE USING (true);

-- NC_DETAILS POLICIES
CREATE POLICY "Enable read access for all users" ON public.nc_details
    FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.nc_details
    FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON public.nc_details
    FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON public.nc_details
    FOR DELETE USING (true);

-- MASTER_PROGRAMS POLICIES
CREATE POLICY "Enable all operations on master_programs" ON public.master_programs
    FOR ALL USING (true) WITH CHECK (true);

-- PROBLEM_CATEGORIES POLICIES
CREATE POLICY "Enable all access for problem_categories" ON public.problem_categories
    FOR ALL USING (true) WITH CHECK (true);

-- MASTER_PROBLEMS POLICIES
CREATE POLICY "Enable all access for master_problems" ON public.master_problems
    FOR ALL USING (true) WITH CHECK (true);

-- TOLERANCE_SETTINGS POLICIES
CREATE POLICY "Enable read access for all users" ON public.tolerance_settings
    FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON public.tolerance_settings
    FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON public.tolerance_settings
    FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON public.tolerance_settings
    FOR DELETE USING (true);

-- CUTTING_PARAMETERS_MASTER POLICIES
CREATE POLICY "Enable read access for all users" ON public.cutting_parameters_master
    FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON public.cutting_parameters_master
    FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON public.cutting_parameters_master
    FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON public.cutting_parameters_master
    FOR DELETE USING (true);

-- TOOL_USAGE POLICIES
CREATE POLICY "Enable read access for all users" ON public.tool_usage
    FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON public.tool_usage
    FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON public.tool_usage
    FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON public.tool_usage
    FOR DELETE USING (true);

-- ============================================
-- PART 7: SEED INITIAL DATA
-- ============================================

-- Seed Problem Categories
INSERT INTO public.problem_categories (name) 
VALUES 
    ('Machine'),
    ('Man'),
    ('Material'),
    ('Method');

-- Seed Master Problems
WITH
    cat_machine AS (SELECT id FROM public.problem_categories WHERE name = 'Machine' LIMIT 1),
    cat_man AS (SELECT id FROM public.problem_categories WHERE name = 'Man' LIMIT 1),
    cat_material AS (SELECT id FROM public.problem_categories WHERE name = 'Material' LIMIT 1),
    cat_method AS (SELECT id FROM public.problem_categories WHERE name = 'Method' LIMIT 1)

INSERT INTO public.master_problems (category_id, description)
SELECT id, 'Tool Broken' FROM cat_machine
UNION ALL SELECT id, 'Coolant Empty' FROM cat_machine
UNION ALL SELECT id, 'Spindle Overload' FROM cat_machine
UNION ALL SELECT id, 'Machine Breakdown' FROM cat_machine
UNION ALL SELECT id, 'Operator Break' FROM cat_man
UNION ALL SELECT id, 'Setup Error' FROM cat_man
UNION ALL SELECT id, 'Operator Skill Issue' FROM cat_man
UNION ALL SELECT id, 'Hard Material' FROM cat_material
UNION ALL SELECT id, 'Raw Material Defect' FROM cat_material
UNION ALL SELECT id, 'Material Out of Spec' FROM cat_material
UNION ALL SELECT id, 'Wrong Cutting Parameters' FROM cat_method
UNION ALL SELECT id, 'Program Error' FROM cat_method;

-- Seed Default Tolerance Settings
INSERT INTO public.tolerance_settings (
    name, 
    description, 
    gap_excellent_max,
    gap_good_max,
    gap_warning_max,
    feed_optimal_min,
    feed_optimal_max,
    feed_acceptable_min,
    feed_acceptable_max,
    score_excellent_min,
    score_good_min,
    score_fair_min,
    is_active
) 
VALUES (
    'Default Tolerance',
    'Standard tolerance settings for CNC operations',
    5, 10, 25, 95, 105, 80, 120, 90, 75, 50, true
);

-- Seed Sample Machines
INSERT INTO public.machines (code, name, model)
VALUES
    ('M001', 'CNC Milling Machine 1', 'HAAS VF-2'),
    ('M002', 'CNC Milling Machine 2', 'HAAS VF-3'),
    ('M003', 'CNC Lathe 1', 'HAAS ST-20');

-- ============================================
-- PART 8: VERIFICATION & SUCCESS MESSAGE
-- ============================================

DO $$
DECLARE
    table_count INTEGER;
    policy_count INTEGER;
    cat_count INTEGER;
    prob_count INTEGER;
    tol_count INTEGER;
    mach_count INTEGER;
BEGIN
    -- Count tables
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables
    WHERE table_schema = 'public' 
    AND table_type = 'BASE TABLE'
    AND table_name IN (
        'machines', 'nc_headers', 'nc_details', 'master_programs',
        'problem_categories', 'master_problems', 'tolerance_settings',
        'cutting_parameters_master', 'tool_usage'
    );
    
    -- Count policies
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies
    WHERE schemaname = 'public';
    
    -- Count seed data
    SELECT COUNT(*) INTO cat_count FROM public.problem_categories;
    SELECT COUNT(*) INTO prob_count FROM public.master_problems;
    SELECT COUNT(*) INTO tol_count FROM public.tolerance_settings WHERE is_active = true;
    SELECT COUNT(*) INTO mach_count FROM public.machines;
    
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '✅ DATABASE SETUP COMPLETED SUCCESSFULLY';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE '📊 TABLES CREATED: %', table_count;
    RAISE NOTICE '   ✓ machines';
    RAISE NOTICE '   ✓ nc_headers';
    RAISE NOTICE '   ✓ nc_details';
    RAISE NOTICE '   ✓ master_programs';
    RAISE NOTICE '   ✓ problem_categories';
    RAISE NOTICE '   ✓ master_problems';
    RAISE NOTICE '   ✓ tolerance_settings';
    RAISE NOTICE '   ✓ cutting_parameters_master';
    RAISE NOTICE '   ✓ tool_usage';
    RAISE NOTICE '';
    RAISE NOTICE '🔒 RLS POLICIES CREATED: %', policy_count;
    RAISE NOTICE '';
    RAISE NOTICE '📦 SEED DATA INSERTED:';
    RAISE NOTICE '   • Problem Categories: %', cat_count;
    RAISE NOTICE '   • Master Problems: %', prob_count;
    RAISE NOTICE '   • Tolerance Settings: %', tol_count;
    RAISE NOTICE '   • Sample Machines: %', mach_count;
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '⚠️  IMPORTANT NOTES:';
    RAISE NOTICE '========================================';
    RAISE NOTICE '1. RLS policies are PERMISSIVE (allow all)';
    RAISE NOTICE '   For production: restrict by user roles';
    RAISE NOTICE '';
    RAISE NOTICE '2. Make sure your .env has:';
    RAISE NOTICE '   VITE_SUPABASE_URL=your_supabase_url';
    RAISE NOTICE '   VITE_SUPABASE_ANON_KEY=your_anon_key';
    RAISE NOTICE '';
    RAISE NOTICE '3. Application is ready to run!';
    RAISE NOTICE '   Run: npm run dev';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
END $$;
