import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || "escala-medica-secret-key-2024";
const AUTH_EMAIL = "arnobiomachadolote@gmail.com";
// Password hash for "Amf010526"
const AUTH_PASSWORD_HASH = bcrypt.hashSync("Amf010526", 10);

const db = new Database("escala.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS doctors (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    crm TEXT NOT NULL,
    specialty TEXT NOT NULL,
    status TEXT NOT NULL,
    avatar TEXT NOT NULL,
    gender TEXT DEFAULT 'M'
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  INSERT OR IGNORE INTO settings (key, value) VALUES ('active_doctor_id', '1');

  CREATE TABLE IF NOT EXISTS shifts (
    id TEXT PRIMARY KEY,
    unit TEXT NOT NULL,
    floor TEXT NOT NULL,
    type TEXT NOT NULL,
    startTime TEXT NOT NULL,
    endTime TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS shift_assignments (
    shift_id TEXT,
    doctor_id TEXT,
    FOREIGN KEY(shift_id) REFERENCES shifts(id),
    FOREIGN KEY(doctor_id) REFERENCES doctors(id),
    PRIMARY KEY(shift_id, doctor_id)
  );
`);

// Migration: Add gender column if it doesn't exist
try {
  const tableInfo = db.prepare("PRAGMA table_info(doctors)").all() as any[];
  const hasGender = tableInfo.some(col => col.name === 'gender');
  if (!hasGender) {
    db.exec("ALTER TABLE doctors ADD COLUMN gender TEXT DEFAULT 'M'");
  }
} catch (e) {
  console.error("Migration error:", e);
}

// Migration: Ensure shifts table has all columns
try {
  const tableInfo = db.prepare("PRAGMA table_info(shifts)").all() as any[];
  const requiredCols = ['id', 'unit', 'floor', 'type', 'startTime', 'endTime', 'date', 'status'];
  requiredCols.forEach(colName => {
    if (!tableInfo.some(col => col.name === colName)) {
      db.exec(`ALTER TABLE shifts ADD COLUMN ${colName} TEXT NOT NULL DEFAULT ''`);
    }
  });
} catch (e) {
  console.error("Migration error (shifts):", e);
}

// Seed data if empty
const doctorCount = db.prepare("SELECT COUNT(*) as count FROM doctors").get() as { count: number };
if (doctorCount.count === 0) {
  const insertDoc = db.prepare("INSERT INTO doctors (id, name, crm, specialty, status, avatar, gender) VALUES (?, ?, ?, ?, ?, ?, ?)");
  const docs = [
    ['1', 'Sarah Jenkins', '123456-SP', 'Cardiologista', 'available', 'https://lh3.googleusercontent.com/aida-public/AB6AXuDQX_rdiyfVUS4ubmcGI8jCWpX8HzmdXjBL6c8kudgU4APd9RJ7VgU0M5sAtz1bC7woyLSwMQimQBySJQYmHjbUEn0fcv-7BOPM79GZN0Iex5W0IAd55J1fNTUN1g0ROSNGl2A0VLqU6e2J3WhFo68Zw7R_fFpXeYp4W8BxnaxruT9z94PBYVvmmPZN1WlpQ2nnBa-HHMlFTHNs-nMVbDF4jcnC70IGqB5x_jeS-KSURAYi_UZE16t6z4kFflC2hQk9wLw7IiD0XTI', 'F'],
    ['2', 'Marcus Thorne', '987654-RJ', 'Pediatra', 'on-shift', 'https://lh3.googleusercontent.com/aida-public/AB6AXuAuBfqthMU5stV5mOUi3Lnd4N-KabuqLMNLPHfziOKSmwfGwSpnhecEXtQ8wW46L3Bz3JF1Xu28iXMJuFU6Xk9uZV9NMpHMvlG1gTBNHEYTciCHmQ9z9fR_RrcBwHm1yp2GeMIcGjBo1Kt-dGFs2w1vjM4Lc8kShli7MDO2DSYnEZArmSVMj7y8qV2-_MhIGLDhLqUVbmVj0oV3nTM2EU0XdIEv3g0O1dG5KYISwKG_aXt1LvGkLsKsTsWhOx-ereYtU5LFg8IhE30', 'M'],
    ['3', 'Elena Rodriguez', '456789-MG', 'Neurologista', 'off-duty', 'https://lh3.googleusercontent.com/aida-public/AB6AXuAKArxhWcX8FKwmbxVO9JLstWwGUJWdRjpHDoKOv9o0s2Exa7uySkc5DuzSBi9G5jedzoVthea7xymboqH16fq8tU6O8f18DJzK_KBW0PYnKRSTW9CLGdqaoa-u36zTFyC2-joGwnZ185lsX9X3XXqdFkKFal-KJG-md_OfrYbWDf4HWDd0RhxUvA4ejOUfRenxHbo2T3pc3UlLaBIdzIMqHvDwWpvEymK137ePmXmvvjHsVUsaZ2LXzLBoLN2d6BzNP4u5zlcP40w', 'F'],
    ['4', 'James Wilson', '159357-SP', 'Clínico Geral', 'available', 'https://lh3.googleusercontent.com/aida-public/AB6AXuDh5EEptwi_dKOt3LPMC1u8ewOUrN7tIhT-8IH2iq5uS5Wfz58wuCH7XHf_1Vpm8Kab0OQwCXunHlsDH_nD4b0F3Mmu405CKYdCKKfHSGaJXEL3FM8HiuuGVWpyexqQzyybtmvF_QOJH-IhvJOGnGNOhBSHRCS5hb9GNwep_p3_YbIbm48qNmTnAKDrPw1XpBhGFGPcOsx9i6eiOEeeGGcV244tn2G7Sx8Yyv4Uo-JmpC4tEXlANAu7TXz3WT2dYHUzJT1k-9E9r_M', 'M'],
    ['5', 'Maria Garcia', '852369-SC', 'Cirurgiã', 'on-shift', 'https://lh3.googleusercontent.com/aida-public/AB6AXuA6iZDjv3l27RdYRFZLmKhzuBpALYIl850YOcG9T41d-I4o2znGPWVGC-itp_MmIPjgghHymEfw2wKUdGlfdI7im6R-EmnSf_mY8cosVyH1UnjhdH8cLJYY9Ac1gHb5a4UAZOiXZcyXxQos0BI-ORxVhRs8lxDi_RNYm9oO9UsxNCyMPHOQI82uMVZP0gGNrhCySzSEHGK6fet-Ip6z8tF8wGxVfwYVPyBeFqB5wLgJgJ7Brl7r3R6QJdzfH3TiX6s9tW9rlTsYAdA', 'F']
  ];
  docs.forEach(d => insertDoc.run(...d));

  const insertShift = db.prepare("INSERT INTO shifts (id, unit, floor, type, startTime, endTime, date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  const today = new Date().toISOString().slice(0, 10);
  insertShift.run('1', 'Unidade de Emergência', "St. Mary's General • 4º Andar", 'T3', '20:00', '08:00', today, 'stable');

  const insertAssignment = db.prepare("INSERT INTO shift_assignments (shift_id, doctor_id) VALUES (?, ?)");
  ['1', '2', '3'].forEach(id => insertAssignment.run('1', id));
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));
  app.use(cookieParser());

  // Auth Middleware
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.cookies.auth_token;
    if (!token) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (err) {
      res.clearCookie("auth_token");
      return res.status(401).json({ error: "Unauthorized" });
    }
  };

  // Auth Routes
  app.post("/api/login", (req, res) => {
    const { email, password } = req.body;

    if (email === AUTH_EMAIL && bcrypt.compareSync(password, AUTH_PASSWORD_HASH)) {
      const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: "24h" });
      res.cookie("auth_token", token, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      });
      return res.json({ success: true, user: { email } });
    }

    res.status(401).json({ error: "Credenciais inválidas" });
  });

  app.post("/api/logout", (req, res) => {
    res.clearCookie("auth_token");
    res.json({ success: true });
  });

  app.get("/api/me", (req, res) => {
    const token = req.cookies.auth_token;
    if (!token) return res.json(null);
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      res.json(decoded);
    } catch (err) {
      res.json(null);
    }
  });

  // Protected API Routes
  app.get("/api/doctors", authenticate, (req, res) => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const doctors = db.prepare("SELECT * FROM doctors").all() as any[];
      
      // Get doctors on shift today
      const onShiftToday = db.prepare(`
        SELECT DISTINCT doctor_id FROM shift_assignments sa
        JOIN shifts s ON sa.shift_id = s.id
        WHERE s.date = ?
      `).all(today) as { doctor_id: string }[];
      
      const onShiftIds = new Set(onShiftToday.map(d => d.doctor_id));
      
      const doctorsWithStatus = doctors.map(doc => ({
        ...doc,
        status: onShiftIds.has(doc.id) ? 'on-shift' : 'available'
      }));
      
      res.json(doctorsWithStatus);
    } catch (error) {
      console.error("Error fetching doctors:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/doctors", authenticate, (req, res) => {
    try {
      const { id, name, crm, specialty, status, avatar, gender } = req.body;
      const insert = db.prepare("INSERT INTO doctors (id, name, crm, specialty, status, avatar, gender) VALUES (?, ?, ?, ?, ?, ?, ?)");
      insert.run(id, name, crm, specialty, status, avatar, gender || 'M');
      res.status(201).json({ success: true });
    } catch (error) {
      console.error("Error creating doctor:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/doctors/:id", authenticate, (req, res) => {
    try {
      const { id } = req.params;
      const { name, crm, specialty, status, avatar, gender } = req.body;
      const update = db.prepare("UPDATE doctors SET name = ?, crm = ?, specialty = ?, status = ?, avatar = ?, gender = ? WHERE id = ?");
      update.run(name, crm, specialty, status, avatar, gender || 'M', id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating doctor:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/doctors/:id", authenticate, (req, res) => {
    try {
      const { id } = req.params;
      db.prepare("DELETE FROM shift_assignments WHERE doctor_id = ?").run(id);
      db.prepare("DELETE FROM doctors WHERE id = ?").run(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting doctor:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/shifts", authenticate, (req, res) => {
    try {
      const shifts = db.prepare("SELECT * FROM shifts ORDER BY date ASC").all() as any[];
      const shiftsWithTeam = shifts.map(shift => {
        const team = db.prepare(`
          SELECT d.* FROM doctors d
          JOIN shift_assignments sa ON d.id = sa.doctor_id
          WHERE sa.shift_id = ?
        `).all(shift.id);
        return { ...shift, team };
      });
      res.json(shiftsWithTeam);
    } catch (error) {
      console.error("Error fetching shifts:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/shifts", authenticate, (req, res) => {
    try {
      const { id, unit, floor, type, startTime, endTime, date, status, doctorIds } = req.body;
      
      if (!startTime || !endTime) {
        return res.status(400).json({ error: "Horários de início e fim são obrigatórios" });
      }

      const insertShift = db.prepare("INSERT INTO shifts (id, unit, floor, type, startTime, endTime, date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
      insertShift.run(id, unit, floor, type, startTime, endTime, date, status);
      
      if (doctorIds && doctorIds.length > 0) {
        const insertAssignment = db.prepare("INSERT INTO shift_assignments (shift_id, doctor_id) VALUES (?, ?)");
        doctorIds.forEach((docId: string) => insertAssignment.run(id, docId));
      }
      res.status(201).json({ success: true });
    } catch (error) {
      console.error("Error creating shift:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/shifts/:id", authenticate, (req, res) => {
    try {
      const { id } = req.params;
      const { unit, floor, type, startTime, endTime, date, status, doctorIds } = req.body;
      
      const update = db.prepare("UPDATE shifts SET unit = ?, floor = ?, type = ?, startTime = ?, endTime = ?, date = ?, status = ? WHERE id = ?");
      update.run(unit, floor, type, startTime, endTime, date, status, id);
      
      // Update assignments: delete old and insert new
      db.prepare("DELETE FROM shift_assignments WHERE shift_id = ?").run(id);
      if (doctorIds && doctorIds.length > 0) {
        const insertAssignment = db.prepare("INSERT INTO shift_assignments (shift_id, doctor_id) VALUES (?, ?)");
        doctorIds.forEach((docId: string) => insertAssignment.run(id, docId));
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating shift:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/shifts/:id", authenticate, (req, res) => {
    try {
      const { id } = req.params;
      db.prepare("DELETE FROM shift_assignments WHERE shift_id = ?").run(id);
      db.prepare("DELETE FROM shifts WHERE id = ?").run(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting shift:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/active-doctor", authenticate, (req, res) => {
    try {
      const setting = db.prepare("SELECT value FROM settings WHERE key = 'active_doctor_id'").get() as { value: string };
      if (!setting) return res.json(null);
      
      const doctor = db.prepare("SELECT * FROM doctors WHERE id = ?").get(setting.value);
      res.json(doctor);
    } catch (error) {
      console.error("Error fetching active doctor:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/active-doctor", authenticate, (req, res) => {
    try {
      const { doctorId } = req.body;
      db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('active_doctor_id', ?)").run(doctorId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error setting active doctor:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/stats", authenticate, (req, res) => {
    try {
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const month = req.query.month as string || currentMonth; // YYYY-MM
      
      // Get all shifts for the month with their assignments in one query
      const data = db.prepare(`
        SELECT 
          s.id as shift_id, 
          s.startTime, 
          s.endTime, 
          s.date, 
          s.type,
          sa.doctor_id
        FROM shifts s
        LEFT JOIN shift_assignments sa ON s.id = sa.shift_id
        WHERE s.date LIKE ?
      `).all(`${month}%`) as any[];

      const doctorStats: Record<string, number> = {};
      const weeklyData = [
        { name: 'Semana 1', hours: 0 },
        { name: 'Semana 2', hours: 0 },
        { name: 'Semana 3', hours: 0 },
        { name: 'Semana 4', hours: 0 },
      ];

      const distribution = {
        'Diurnos': 0,
        'Noturnos': 0,
        'Sobreaviso': 0
      };

      const processedShifts = new Set<string>();

      data.forEach(row => {
        // Parse times and calculate duration
        const startTimeStr = row.startTime || "00:00";
        const endTimeStr = row.endTime || "00:00";
        
        const [startH, startM] = startTimeStr.split(':').map(val => parseInt(val) || 0);
        const [endH, endM] = endTimeStr.split(':').map(val => parseInt(val) || 0);
        
        let duration = (endH + endM/60) - (startH + startM/60);
        if (duration < 0) duration += 24; // Handle overnight shifts
        if (isNaN(duration)) duration = 0;

        // Add to doctor stats if assigned
        if (row.doctor_id) {
          doctorStats[row.doctor_id] = (doctorStats[row.doctor_id] || 0) + duration;
        }

        // Add to weekly and distribution stats (only once per shift)
        if (!processedShifts.has(row.shift_id)) {
          processedShifts.add(row.shift_id);
          
          // Weekly stats
          const dateParts = (row.date || "").split('-');
          const dayPart = dateParts[2];
          if (dayPart) {
            const day = parseInt(dayPart);
            if (!isNaN(day)) {
              const weekIndex = Math.min(Math.floor((day - 1) / 7), 3);
              if (weekIndex >= 0) {
                // Count how many doctors are in this shift for total weekly hours
                const doctorsInShift = data.filter(r => r.shift_id === row.shift_id && r.doctor_id).length;
                weeklyData[weekIndex].hours += duration * doctorsInShift;
              }
            }
          }

          // Distribution stats
          if (row.type === 'T3') {
            distribution['Noturnos']++;
          } else {
            distribution['Diurnos']++;
          }
        }
      });

      const doctors = db.prepare("SELECT id, name FROM doctors").all() as any[];
      const doctorHours = doctors.map(d => ({
        id: d.id,
        name: d.name,
        hours: Math.round(doctorStats[d.id] || 0)
      })).sort((a, b) => b.hours - a.hours);

      res.json({
        totalHours: Math.round(doctorHours.reduce((acc, curr) => acc + curr.hours, 0)),
        growth: 12,
        doctorHours,
        distribution: [
          { name: 'Diurnos', value: distribution['Diurnos'], color: '#ec5b13' },
          { name: 'Noturnos', value: distribution['Noturnos'], color: '#f97316' },
          { name: 'Sobreaviso', value: distribution['Sobreaviso'], color: '#cbd5e1' },
        ],
        weekly: weeklyData.map(w => ({ ...w, hours: Math.round(w.hours) }))
      });
    } catch (error) {
      console.error("Error calculating stats:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
