# 🏭 CNC Expert Client

Aplikasi web untuk monitoring dan analisis performa mesin CNC dengan sistem expert berbasis Fuzzy Logic.

## 🚀 Quick Start

### 1️⃣ Clone Repository

```bash
git clone <repository-url>
cd cnc-expert-client
```

### 2️⃣ Install Dependencies

```bash
npm install
```

### 3️⃣ Setup Database

1. Buka [Supabase Dashboard](https://app.supabase.com)
2. Buat project baru atau gunakan yang sudah ada
3. Buka **SQL Editor**
4. Copy-paste isi file `supabase/complete_schema.sql`
5. Klik **RUN** untuk execute

**Lihat panduan lengkap:** [`supabase/README.md`](./supabase/README.md)

### 4️⃣ Setup Environment Variables

1. **Copy template file:**
   ```bash
   cp .env.example .env
   ```

2. **Edit file `.env`** dan isi dengan credentials Supabase Anda:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

3. **Cara mendapatkan credentials:**
   - Login ke [Supabase Dashboard](https://app.supabase.com)
   - Pilih project Anda
   - **Settings** → **API**
   - Copy **Project URL** dan **anon public key**

### 5️⃣ Run Development Server

```bash
npm run dev
```

Aplikasi akan berjalan di `http://localhost:5173`

---

## 📁 Struktur Project

```
cnc-expert-client/
├── src/
│   ├── components/       # React components
│   ├── lib/             # Supabase client & utilities
│   ├── pages/           # Page components
│   └── App.tsx          # Main app component
├── supabase/
│   ├── complete_schema.sql   # ⭐ Database schema lengkap
│   ├── README.md            # 📖 Panduan setup database
│   └── ...
├── .env.example         # Template environment variables
├── .gitignore          # Git ignore rules
└── package.json        # Dependencies
```

---

## 🎯 Fitur Utama

### 📊 **Dashboard Analytics**
- Real-time monitoring performa mesin
- KPI metrics (efficiency, gap rate, problem rate)
- Charts & visualisasi data

### 📝 **NC Sheet Management**
- Input data program CNC
- Auto-calculate gap rate & feed rate
- Document numbering otomatis (NC-2025-0001)

### 🧠 **Expert System**
- Fuzzy Logic analysis
- Performance scoring (0-100)
- Problem detection & categorization
- Predictive insights

### 🔧 **Master Data**
- Machines management
- Cutting parameters
- Tolerance settings
- Problem categories

---

## 🗄️ Database Schema

### **Tabel Utama:**

- **`machines`** - Master data mesin CNC
- **`nc_headers`** - Header dokumen NC (per shift/hari)
- **`nc_details`** - Detail program CNC & cutting parameters
- **`master_programs`** - Learning system untuk prediksi waktu
- **`problem_categories`** - Kategori masalah (Machine/Man/Material/Method)
- **`master_problems`** - Master data masalah
- **`tolerance_settings`** - Threshold untuk fuzzy logic
- **`cutting_parameters_master`** - Parameter cutting optimal
- **`tool_usage`** - Tracking penggunaan tool

**Lihat detail:** [`supabase/README.md`](./supabase/README.md)

---

## 🛠️ Tech Stack

- **Frontend:** React + TypeScript + Vite
- **Styling:** Tailwind CSS
- **Database:** Supabase (PostgreSQL)
- **Charts:** Chart.js / Recharts
- **State Management:** React Hooks

---

## 📋 Development

### **Available Scripts:**

```bash
# Development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### **Environment Variables:**

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL | `https://xxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon public key | `eyJhbGci...` |

> ⚠️ **Jangan commit file `.env`** - File ini sudah ada di `.gitignore`

---

## 🔒 Security

### **Row Level Security (RLS)**

Database menggunakan RLS policies untuk security:

- **Development:** Permissive policies (allow all)
- **Production:** Harus diubah ke role-based atau user-based

**Contoh production policy:**
```sql
-- Hanya user authenticated yang bisa akses
CREATE POLICY "Authenticated users only" 
ON public.nc_headers FOR SELECT 
USING (auth.role() = 'authenticated');
```

---

## 🐛 Troubleshooting

### **Error: "new row violates row-level security policy"**
→ RLS policies belum dibuat. Jalankan `supabase/complete_schema.sql`

### **Error: "relation does not exist"**
→ Tabel belum dibuat. Pastikan schema SQL sudah dijalankan

### **Data tidak muncul di aplikasi**
→ Cek file `.env`, pastikan URL dan key sudah benar

### **Auto-numbering tidak jalan**
→ Trigger belum aktif. Cek dengan query:
```sql
SELECT * FROM information_schema.triggers 
WHERE trigger_name = 'trigger_set_document_number';
```

---

## 📚 Documentation

- [Database Setup Guide](./supabase/README.md)
- [Supabase Documentation](https://supabase.com/docs)
- [React Documentation](https://react.dev)
- [Vite Documentation](https://vitejs.dev)

---

## 🤝 Contributing

1. Fork repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

---

## 📝 License

[MIT License](LICENSE)

---

## 👥 Authors

- Your Name - Initial work

---

## 🙏 Acknowledgments

- Supabase for the amazing backend platform
- React team for the awesome framework
- All contributors who helped with this project

---

**Made with ❤️ for CNC Manufacturing Excellence**
