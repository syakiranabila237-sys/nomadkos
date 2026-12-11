<?php
require_once __DIR__ . "/../config/cors.php";
require_once __DIR__ . "/../config/database.php";

try {
    $pdo = getDbConnection();
    $method = $_SERVER["REQUEST_METHOD"] ?? "GET";

    $rawInput = file_get_contents("php://input");
    $data = json_decode($rawInput, true);
    if (!is_array($data)) {
        $data = $_POST;
    }

    if ($method === "GET") {
        $sql = "SELECT * FROM bookings";
        $params = [];

        if (!empty($_GET["email"])) {
            $sql .= " WHERE LOWER(email) = LOWER(:email)";
            $params[":email"] = trim($_GET["email"]);
        }

        $sql .= " ORDER BY id DESC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $bookings = $stmt->fetchAll();

        echo json_encode([
            "success" => true,
            "data" => $bookings
        ]);
        exit;
    }

    if ($method === "POST") {
        $fullName = trim((string)($data["full_name"] ?? $data["customer_name"] ?? $data["name"] ?? ""));
        $email = trim((string)($data["email"] ?? ""));
        $phone = trim((string)($data["phone"] ?? $data["whatsapp"] ?? ""));
        $kostName = trim((string)($data["kost_name"] ?? $data["kost"] ?? ""));
        $city = trim((string)($data["city"] ?? $data["area"] ?? ""));
        $roomType = trim((string)($data["room_type"] ?? $data["type"] ?? "Standard Cozy"));
        $checkIn = trim((string)($data["check_in"] ?? $data["move_in_date"] ?? ""));
        $durationMonths = (int)($data["duration_months"] ?? $data["duration"] ?? 1);
        $notes = trim((string)($data["notes"] ?? $data["message"] ?? ""));
        $status = trim((string)($data["status"] ?? "Pending"));

        if ($durationMonths < 1) {
            $durationMonths = 1;
        }

        // Jika kost_id dikirim dan kost_name/city/room_type belum lengkap, ambil dari tabel kosts
        if (!empty($data["kost_id"])) {
            $kostStmt = $pdo->prepare("SELECT name, city, room_type FROM kosts WHERE id = :id LIMIT 1");
            $kostStmt->execute([":id" => (int)$data["kost_id"]]);
            $kostRow = $kostStmt->fetch();
            if ($kostRow) {
                if ($kostName === "") $kostName = (string)$kostRow["name"];
                if ($city === "") $city = (string)$kostRow["city"];
                if ($roomType === "") $roomType = (string)$kostRow["room_type"];
            }
        }

        if ($fullName === "" || $email === "" || $phone === "" || $kostName === "" || $city === "" || $checkIn === "") {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "Data booking belum lengkap. Pastikan full_name, email, phone, kost_name, city, dan check_in terisi."
            ]);
            exit;
        }

        $stmt = $pdo->prepare("
            INSERT INTO bookings (
                full_name, email, phone, kost_name, city, room_type, check_in, duration_months, notes, status
            ) VALUES (
                :full_name, :email, :phone, :kost_name, :city, :room_type, :check_in, :duration_months, :notes, :status
            )
        ");

        $stmt->execute([
            ":full_name" => $fullName,
            ":email" => $email,
            ":phone" => $phone,
            ":kost_name" => $kostName,
            ":city" => $city,
            ":room_type" => $roomType,
            ":check_in" => $checkIn,
            ":duration_months" => $durationMonths,
            ":notes" => $notes,
            ":status" => $status !== "" ? $status : "Pending"
        ]);

        $newId = (int)$pdo->lastInsertId();
        $fetchStmt = $pdo->prepare("SELECT * FROM bookings WHERE id = :id");
        $fetchStmt->execute([":id" => $newId]);
        $created = $fetchStmt->fetch();

        http_response_code(201);
        echo json_encode([
            "success" => true,
            "message" => "Booking berhasil disimpan ke SQLite.",
            "data" => $created
        ]);
        exit;
    }

    if ($method === "PUT" || $method === "PATCH") {
        $id = (int)($data["id"] ?? $_GET["id"] ?? 0);
        $status = trim((string)($data["status"] ?? ""));

        $allowedStatuses = ["Pending", "Menunggu", "Dikonfirmasi", "Ditolak"];
        if ($id <= 0 || !in_array($status, $allowedStatuses, true)) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "ID tidak valid atau status tidak dikenali (gunakan Pending, Menunggu, Dikonfirmasi, atau Ditolak)."
            ]);
            exit;
        }

        $checkStmt = $pdo->prepare("SELECT id FROM bookings WHERE id = :id");
        $checkStmt->execute([":id" => $id]);
        if (!$checkStmt->fetch()) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "Data booking dengan ID tersebut tidak ditemukan."
            ]);
            exit;
        }

        $updateStmt = $pdo->prepare("UPDATE bookings SET status = :status WHERE id = :id");
        $updateStmt->execute([
            ":status" => $status,
            ":id" => $id
        ]);

        $fetchStmt = $pdo->prepare("SELECT * FROM bookings WHERE id = :id");
        $fetchStmt->execute([":id" => $id]);
        $updated = $fetchStmt->fetch();

        echo json_encode([
            "success" => true,
            "message" => "Status booking berhasil diperbarui.",
            "data" => $updated
        ]);
        exit;
    }

    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method tidak diizinkan."
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Terjadi kesalahan pada server: " . $e->getMessage()
    ]);
}