const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
const port = 3000;
// Middleware
app.use(cors()); // Mengizinkan UI/Frontend mengakses backend
app.use(express.json()); // Membaca data berformat JSON dari request

// Konfigurasi Koneksi Database
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root', // User default XAMPP
  password: '', // Kosongkan jika default
  database: 'db_toko_besar' // Database dari jobsheet sebelumnya
});

// Cek Koneksi Database
db.connect((err) => {
  if (err) {
    console.error('Koneksi Database Gagal:', err);
  } else {
    console.log('Berhasil Terhubung ke Database db_toko_besar!');
  }
});

// ==========================================
// ENDPOINT API CRUD TABEL PELANGGAN
// ==========================================

// 1. READ: Menampilkan Semua Data Pelanggan (GET)
app.get('/api/pelanggan', (req, res) => {
  const sql = "SELECT * FROM tbl_pelanggan ORDER BY id_pelanggan DESC";

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    res.json({
      message: "Berhasil mengambil data",
      data: results
    });
  });
});

// 2. CREATE: Menambah Data Pelanggan Baru (POST)
app.post('/api/pelanggan', (req, res) => {
  const { nama_pelanggan, kota } = req.body;

  const sql = "INSERT INTO tbl_pelanggan (nama_pelanggan, kota) VALUES (?, ?)";

  db.query(sql, [nama_pelanggan, kota], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    res.json({
      message: "Data pelanggan berhasil ditambahkan!",
      id: results.insertId
    });
  });
});

// 3. UPDATE: Mengubah Data Pelanggan (PUT)
app.put('/api/pelanggan/:id', (req, res) => {
  const id_pelanggan = req.params.id;
  const { nama_pelanggan, kota } = req.body;

  const sql = "UPDATE tbl_pelanggan SET nama_pelanggan = ?, kota = ? WHERE id_pelanggan = ?";

  db.query(sql, [nama_pelanggan, kota, id_pelanggan], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    res.json({
      message: "Data pelanggan berhasil diupdate!"
    });
  });
});

// 4. DELETE: Menghapus Data Pelanggan (DELETE)
app.delete('/api/pelanggan/:id', (req, res) => {
  const id_pelanggan = req.params.id;

  const sql = "DELETE FROM tbl_pelanggan WHERE id_pelanggan = ?";

  db.query(sql, [id_pelanggan], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    res.json({
      message: "Data pelanggan berhasil dihapus!"
    });
  });
});
// Jalankan Server

// ==========================================
// ENDPOINT API CRUD TABEL TRANSAKSI (PRAKTIKUM 5)
// ==========================================


// 1. READ TRANSAKSI: Mengambil data transaksi beserta nama pelanggan (JOIN) dengan Limit & Offset
app.get('/api/transaksi', (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20; // Default limit 20 baris agar ringan jika data mencapai 100.000
    const offset = (page - 1) * limit;


    // Query menghitung total seluruh record
    const countSql = "SELECT COUNT(*) AS total FROM tbl_transaksi";
   
    // Query mengambil data transaksi terhubung dengan tbl_pelanggan
    const sql = `
        SELECT
            t.id_transaksi,
            DATE_FORMAT(t.tanggal, '%Y-%m-%d') AS tanggal,
            t.id_pelanggan,
            COALESCE(p.nama_pelanggan, 'Pelanggan Tidak Ditemukan') AS nama_pelanggan,
            COALESCE(p.kota, '-') AS kota,
            t.total_belanja
        FROM tbl_transaksi t
        LEFT JOIN tbl_pelanggan p ON t.id_pelanggan = p.id_pelanggan
        ORDER BY t.id_transaksi DESC
        LIMIT ? OFFSET ?
    `;


    db.query(countSql, (err, countResult) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        const totalRecords = countResult[0].total;
        const totalPages = Math.ceil(totalRecords / limit);


        db.query(sql, [limit, offset], (err, results) => {
            if (err) return res.status(500).json({ success: false, error: err.message });
            res.json({
                success: true,
                message: "Berhasil mengambil data transaksi",
                page,
                limit,
                totalRecords,
                totalPages,
                data: results
            });
        });
    });
});


// 1b. STATISTIK RINGKAS TRANSAKSI
app.get('/api/transaksi/stats', (req, res) => {
    const sql = `
        SELECT
            COUNT(*) AS total_transaksi,
            COALESCE(SUM(total_belanja), 0) AS total_omset,
            COALESCE(AVG(total_belanja), 0) AS rata_rata
        FROM tbl_transaksi
    `;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        res.json({ success: true, data: results[0] });
    });
});


// 2. CREATE TRANSAKSI: Menambah Data Transaksi Baru (POST)
app.post('/api/transaksi', (req, res) => {
    const { tanggal, id_pelanggan, total_belanja } = req.body;


    if (!tanggal || !id_pelanggan || total_belanja === undefined || total_belanja === null) {
        return res.status(400).json({
            success: false,
            message: "Tanggal, ID Pelanggan, dan Total Belanja wajib diisi!"
        });
    }


    const sql = "INSERT INTO tbl_transaksi (tanggal, id_pelanggan, total_belanja) VALUES (?, ?, ?)";
    db.query(sql, [tanggal, id_pelanggan, total_belanja], (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        res.status(201).json({
            success: true,
            message: "Transaksi baru berhasil disimpan!",
            id_transaksi: results.insertId
        });
    });
});


// 3. UPDATE TRANSAKSI: Mengubah Data Transaksi (PUT)
app.put('/api/transaksi/:id', (req, res) => {
    const id_transaksi = req.params.id;
    const { tanggal, id_pelanggan, total_belanja } = req.body;


    if (!tanggal || !id_pelanggan || total_belanja === undefined || total_belanja === null) {
        return res.status(400).json({
            success: false,
            message: "Tanggal, ID Pelanggan, dan Total Belanja wajib diisi!"
        });
    }


    const sql = "UPDATE tbl_transaksi SET tanggal = ?, id_pelanggan = ?, total_belanja = ? WHERE id_transaksi = ?";
    db.query(sql, [tanggal, id_pelanggan, total_belanja, id_transaksi], (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
       
        if (results.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: `Transaksi dengan ID #${id_transaksi} tidak ditemukan!`
            });
        }


        res.json({
            success: true,
            message: "Data transaksi berhasil diperbarui!"
        });
    });
});


// 4. DELETE TRANSAKSI: Menghapus Data Transaksi (DELETE)
app.delete('/api/transaksi/:id', (req, res) => {
    const id_transaksi = req.params.id;
    const sql = "DELETE FROM tbl_transaksi WHERE id_transaksi = ?";


    db.query(sql, [id_transaksi], (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
       
        if (results.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: `Transaksi dengan ID #${id_transaksi} tidak ditemukan!`
            });
        }


        res.json({
            success: true,
            message: "Data transaksi berhasil dihapus!"
        });
    });
});


// Duplicate transaction routes removed. The CRUD routes for transaksi are already defined earlier in this file.
app.listen(port, () => {
  console.log(`🚀 Server berjalan di http://localhost:${port}`);
});