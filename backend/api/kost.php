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
        $sql = "SELECT * FROM kosts WHERE 1=1";
        $params = [];

        if (!empty($_GET["owner_email"])) {
            $sql .= " AND LOWER(COALESCE(owner_email, '')) = LOWER(:owner_email)";
            $params[":owner_email"] = trim($_GET["owner_email"]);
        }

        if (!empty($_GET["owner_id"])) {
            $sql .= " AND owner_id = :owner_id";
            $params[":owner_id"] = (int)$_GET["owner_id"];
        }

        if (!empty($_GET["city"]) && strtolower(trim($_GET["city"])) !== "semua") {
            $sql .= " AND LOWER(city) = LOWER(:city)";
            $params[":city"] = trim($_GET["city"]);
        }

        $sql .= " ORDER BY id DESC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $kosts = $stmt->fetchAll();

        echo json_encode([
            "success" => true,
            "data" => $kosts
        ]);
        exit;
    }

    if ($method === "POST") {
        $name = trim((string)($data["name"] ?? ""));
        $city = trim((string)($data["city"] ?? ""));
        $address = trim((string)($data["address"] ?? ""));
        $price = (int)($data["price"] ?? 0);
        $roomType = trim((string)($data["room_type"] ?? "Standard Cozy"));
        $availableRooms = (int)($data["available_rooms"] ?? 1);
        $facilities = trim((string)($data["facilities"] ?? "Wi-Fi, Kasur, Lemari"));
        $imageUrl = trim((string)($data["image_url"] ?? ""));
        $description = trim((string)($data["description"] ?? ""));
        $ownerEmail = trim((string)($data["owner_email"] ?? ""));
        $ownerId = !empty($data["owner_id"]) ? (int)$data["owner_id"] : null;

        if ($ownerId === null && $ownerEmail !== "") {
            $uStmt = $pdo->prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(:email) LIMIT 1");
            $uStmt->execute([":email" => $ownerEmail]);
            $uRow = $uStmt->fetch();
            if ($uRow) {
                $ownerId = (int)$uRow["id"];
            }
        } elseif ($ownerId !== null && $ownerEmail === "") {
            $uStmt = $pdo->prepare("SELECT email FROM users WHERE id = :id LIMIT 1");
            $uStmt->execute([":id" => $ownerId]);
            $uRow = $uStmt->fetch();
            if ($uRow) {
                $ownerEmail = (string)$uRow["email"];
            }
        }

        if ($imageUrl === "") {
            $imageUrl = "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80";
        }

        if ($name === "" || $city === "" || $address === "" || $price <= 0) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "Nama kos, kota, alamat, dan harga wajib diisi dengan benar."
            ]);
            exit;
        }

        if ($availableRooms < 0) {
            $availableRooms = 0;
        }

        $stmt = $pdo->prepare("
            INSERT INTO kosts (
                owner_id, owner_email, name, city, address, price, room_type, available_rooms, facilities, image_url, description
            ) VALUES (
                :owner_id, :owner_email, :name, :city, :address, :price, :room_type, :available_rooms, :facilities, :image_url, :description
            )
        ");

        $stmt->execute([
            ":owner_id" => $ownerId,
            ":owner_email" => $ownerEmail !== "" ? $ownerEmail : null,
            ":name" => $name,
            ":city" => $city,
            ":address" => $address,
            ":price" => $price,
            ":room_type" => $roomType !== "" ? $roomType : "Standard Cozy",
            ":available_rooms" => $availableRooms,
            ":facilities" => $facilities !== "" ? $facilities : "Wi-Fi, Kasur",
            ":image_url" => $imageUrl,
            ":description" => $description !== "" ? $description : "Hunian kos nyaman."
        ]);

        $newId = (int)$pdo->lastInsertId();
        $fetchStmt = $pdo->prepare("SELECT * FROM kosts WHERE id = :id");
        $fetchStmt->execute([":id" => $newId]);
        $created = $fetchStmt->fetch();

        http_response_code(201);
        echo json_encode([
            "success" => true,
            "message" => "Kos baru berhasil ditambahkan.",
            "data" => $created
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