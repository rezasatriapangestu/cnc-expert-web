# 🚀 Panduan Setup Database Supabase

## ✅ Yang Sudah Lengkap di `complete_schema.sql`

File ini sudah mencakup **SEMUA** yang diperlukan:

### 1. **Schema Lengkap** ✓
- ✅ 9 tabel utama (machines, nc_headers, nc_details, dll)
- ✅ Semua kolom enhanced (tool_type, rpm, feed_value, dll)
- ✅ Foreign keys & constraints
- ✅ Indexes untuk performa

### 2. **Functions & Triggers** ✓
- ✅ `generate_document_number()` - Auto-generate nomor dokumen
- ✅ `set_document_number()` - Trigger untuk auto-numbering
- ✅ Format: `NC-2025-0001`, `NC-2025-0002`, dst

### 3. **Row Level Security (RLS)** ✓
- ✅ RLS enabled di semua tabel
- ✅ Policies untuk SELECT, INSERT, UPDATE, DELETE
- ✅ **PERMISSIVE** untuk development (allow all)
- ⚠️ **PRODUCTION**: Perlu diubah ke role-based policies

### 4. **Seed Data** ✓
- ✅ 4 Problem Categories (Machine, Man, Material, Method)
- ✅ 12 Master Problems
- ✅ 1 Default Tolerance Setting
- ✅ 3 Sample Machines

---

## 📋 Cara Menggunakan

### **Step 1: Buka Supabase SQL Editor**
1. Login ke [Supabase Dashboard](https://app.supabase.com)
2. Pilih project Anda
3. Klik **SQL Editor** di sidebar kiri
4. Klik **New Query**

### **Step 2: Copy & Paste**
1. Buka file `complete_schema.sql`
2. Copy **SELURUH ISI** file
3. Paste ke SQL Editor

### **Step 3: Run Query**
1. Klik tombol **RUN** atau tekan `Ctrl+Enter`
2. Tunggu sampai selesai (±5-10 detik)
3. Cek output di bagian **Results**

### **Step 4: Verifikasi**
Anda akan melihat output seperti ini:
```
========================================
✅ DATABASE SETUP COMPLETED SUCCESSFULLY
========================================

📊 TABLES CREATED: 9
   ✓ machines
   ✓ nc_headers
   ✓ nc_details
   ✓ master_programs
   ✓ problem_categories
   ✓ master_problems
   ✓ tolerance_settings
   ✓ cutting_parameters_master
   ✓ tool_usage

🔒 RLS POLICIES CREATED: 36

📦 SEED DATA INSERTED:
   • Problem Categories: 4
   • Master Problems: 12
   • Tolerance Settings: 1
   • Sample Machines: 3
```

---

## 🔧 Konfigurasi Aplikasi

### **Step 1: Setup Environment Variables**

1. **Copy file template:**
   ```bash
   cp .env.example .env
   ```
   
   Atau di Windows PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```

2. **Edit file `.env`** yang baru dibuat

3. **Isi dengan credentials Supabase Anda:**

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### **Step 2: Dapatkan Credentials dari Supabase**

**Cara mendapatkan credentials:**
1. Buka [Supabase Dashboard](https://app.supabase.com)
2. Pilih project Anda
3. Klik **Settings** (⚙️) → **API**
4. Copy **Project URL** → paste ke `VITE_SUPABASE_URL`
5. Copy **anon public** key → paste ke `VITE_SUPABASE_ANON_KEY`

> ⚠️ **PENTING:** 
> - File `.env` sudah ada di `.gitignore` - jangan commit ke Git!
> - Hanya commit file `.env.example` sebagai template
> - Setiap developer harus membuat `.env` sendiri dari template

---

## 🎯 Testing

Setelah setup selesai, test aplikasi:

```bash
npm run dev
```

Aplikasi seharusnya bisa:
- ✅ Membaca data dari Supabase
- ✅ Menambah data baru
- ✅ Update data
- ✅ Delete data
- ✅ Auto-generate document number

---

## ⚠️ Catatan Penting

### **RLS Policies - Development vs Production**

**Saat ini (Development):**
```sql
-- Semua user bisa akses semua data
CREATE POLICY "Enable read access for all users" 
ON public.machines FOR SELECT USING (true);
```

**Production (Recommended):**
```sql
-- Hanya user yang authenticated
CREATE POLICY "Enable read access for authenticated users" 
ON public.machines FOR SELECT 
USING (auth.role() = 'authenticated');

-- Atau berdasarkan user_id
CREATE POLICY "Users can only see their own data" 
ON public.nc_headers FOR SELECT 
USING (auth.uid() = user_id);
```

### **Jika Perlu Reset Database**

Jika ada masalah dan ingin reset:
1. Jalankan `complete_schema.sql` lagi
2. Script akan DROP semua tabel lama
3. Lalu CREATE ulang dengan data fresh

---

## 📚 Struktur Tabel Utama

### **nc_headers** (Header Dokumen)
- `document_number` - Auto-generated (NC-2025-0001)
- `machine_code` - Kode mesin
- `date` - Tanggal operasi
- `status` - Planned/Ongoing/Finished
- `performance_score` - Skor fuzzy logic (0-100)

### **nc_details** (Detail Program)
- `program_name` - Nama program CNC
- `plan_time` / `actual_time` - Waktu (detik)
- `gap_rate` - Selisih % waktu
- `tool_type`, `rpm`, `feed_value` - Parameter cutting
- `problem_category` / `problem_description` - Masalah

### **master_programs** (Learning System)
- Auto-update `average_actual_time` dari history
- Digunakan untuk prediksi waktu

### **tolerance_settings** (Threshold Fuzzy)
- `gap_excellent_max` - ≤5% = excellent
- `gap_good_max` - ≤10% = good
- `score_excellent_min` - ≥90 = excellent

---

## 🐛 Troubleshooting

### **Error: "new row violates row-level security policy"**
→ RLS policies belum dibuat. Jalankan ulang `complete_schema.sql`

### **Error: "relation does not exist"**
→ Tabel belum dibuat. Pastikan query berhasil dijalankan

### **Data tidak muncul di aplikasi**
→ Cek `.env` file, pastikan URL dan key sudah benar

### **Auto-numbering tidak jalan**
→ Trigger belum aktif. Cek dengan:
```sql
SELECT * FROM information_schema.triggers 
WHERE trigger_name = 'trigger_set_document_number';
```

---

## ✅ Checklist Setup

- [ ] File `complete_schema.sql` sudah dijalankan di Supabase
- [ ] Verifikasi output menunjukkan 9 tables created
- [ ] File `.env` sudah dikonfigurasi dengan benar
- [ ] `npm run dev` berjalan tanpa error
- [ ] Bisa create/read/update/delete data dari aplikasi

---

**🎉 Selamat! Database Anda siap digunakan!**
