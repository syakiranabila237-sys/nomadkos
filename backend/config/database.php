<?php
function getDbConnection(): PDO {
    $dbPath = __DIR__ . "/../database/nomadkos.sqlite";
    $dbDir = dirname($dbPath);

    if (!is_dir($dbDir)) {
        mkdir($dbDir, 0777, true);
    }

    $pdo = new PDO("sqlite:" . $dbPath);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec("PRAGMA foreign_keys = ON;");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('pencari_kos', 'owner_kos'))
        );

        CREATE TABLE IF NOT EXISTS kosts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            owner_id INTEGER,
            owner_email TEXT,
            name TEXT NOT NULL,
            city TEXT NOT NULL,
            address TEXT NOT NULL,
            price INTEGER NOT NULL,
            room_type TEXT NOT NULL,
            available_rooms INTEGER NOT NULL DEFAULT 1,
            facilities TEXT NOT NULL,
            image_url TEXT NOT NULL,
            description TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            kost_name TEXT NOT NULL,
            city TEXT NOT NULL,
            room_type TEXT NOT NULL,
            check_in TEXT NOT NULL,
            duration_months INTEGER NOT NULL DEFAULT 1,
            notes TEXT,
            status TEXT NOT NULL DEFAULT 'Pending',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
    ");

    // Pastikan kolom owner_id & owner_email ada jika database lama sudah dibuat sebelumnya
    $kostColumns = $pdo->query("PRAGMA table_info(kosts)")->fetchAll();
    $colNames = array_column($kostColumns, "name");
    if (!in_array("owner_id", $colNames, true)) {
        $pdo->exec("ALTER TABLE kosts ADD COLUMN owner_id INTEGER;");
    }
    if (!in_array("owner_email", $colNames, true)) {
        $pdo->exec("ALTER TABLE kosts ADD COLUMN owner_email TEXT;");
    }

    $userCount = (int) $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
    if ($userCount === 0) {
        $stmt = $pdo->prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)");
        $stmt->execute([
            "Nabila Pencari Kos",
            "pencari@nomadkos.id",
            password_hash("user123", PASSWORD_DEFAULT),
            "pencari_kos"
        ]);
        $stmt->execute([
            "Owner NomadKos",
            "owner@nomadkos.id",
            password_hash("owner123", PASSWORD_DEFAULT),
            "owner_kos"
        ]);
    }

    $ownerStmt = $pdo->prepare("SELECT id, email FROM users WHERE email = :email LIMIT 1");
    $ownerStmt->execute([":email" => "owner@nomadkos.id"]);
    $defaultOwner = $ownerStmt->fetch();
    $defaultOwnerId = $defaultOwner ? (int)$defaultOwner["id"] : null;
    $defaultOwnerEmail = $defaultOwner ? (string)$defaultOwner["email"] : "owner@nomadkos.id";

    $kostCount = (int) $pdo->query("SELECT COUNT(*) FROM kosts")->fetchColumn();
    if ($kostCount === 0) {
        $insert = $pdo->prepare("
            INSERT INTO kosts (owner_id, owner_email, name, city, address, price, room_type, available_rooms, facilities, image_url, description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $samples = [
            [
                $defaultOwnerId,
                $defaultOwnerEmail,
                "Kos Melati Panam",
                "Pekanbaru",
                "Jl. HR. Soebrantas, Panam, Pekanbaru",
                550000,
                "Standard Cozy",
                4,
                "Wi-Fi, Kasur, Meja Belajar, Lemari Kayu, Kipas Angin",
                "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80",
                "Kamar kos rapi dan tenang dekat area kampus dengan pencahayaan alami."
            ],
            [
                $defaultOwnerId,
                $defaultOwnerEmail,
                "Kos Sudirman Residence",
                "Pekanbaru",
                "Jl. Jend. Sudirman, Pekanbaru",
                950000,
                "Deluxe Studio",
                2,
                "Wi-Fi Ngebut, AC, Kamar Mandi Dalam, Meja Kerja",
                "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
                "Akses strategis ke pusat kota, cocok untuk mahasiswa dan pekerja."
            ],
            [
                $defaultOwnerId,
                $defaultOwnerEmail,
                "Kos Setiabudi Asri",
                "Medan",
                "Jl. Dr. Mansyur / Setiabudi, Medan",
                700000,
                "Standard Cozy",
                5,
                "Wi-Fi, Kasur, Meja Belajar, Parkir Motor, Dapur Bersama",
                "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80",
                "Suasana bersih dan nyaman dekat area kuliner dan kampus."
            ],
            [
                $defaultOwnerId,
                $defaultOwnerEmail,
                "Kos Cikarang Living",
                "Bekasi",
                "Jl. Ki Hajar Dewantara, Jababeka, Cikarang",
                1200000,
                "Executive Loft",
                3,
                "Wi-Fi, AC, Kamar Mandi Dalam, Water Heater, Balkon",
                "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80",
                "Hunian nyaman dengan sirkulasi udara lega dekat kawasan kampus."
            ]
        ];

        foreach ($samples as $row) {
            $insert->execute($row);
        }
    }

    return $pdo;
}