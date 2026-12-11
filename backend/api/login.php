<?php
require_once __DIR__ . "/../config/cors.php";
require_once __DIR__ . "/../config/database.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method tidak diizinkan."]);
    exit;
}

$input = json_decode(file_get_contents("php://input"), true) ?? [];
$email = trim($input["email"] ?? "");
$password = (string) ($input["password"] ?? "");
$role = trim($input["role"] ?? "");

if ($email === "" || $password === "") {
    http_response_code(422);
    echo json_encode(["success" => false, "message" => "Email dan password wajib diisi."]);
    exit;
}

try {
    $pdo = getDbConnection();
    $stmt = $pdo->prepare("SELECT id, name, email, password, role FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1");
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user["password"])) {
        http_response_code(401);
        echo json_encode(["success" => false, "message" => "Email atau password salah."]);
        exit;
    }

    if ($role !== "" && $user["role"] !== $role) {
        http_response_code(403);
        echo json_encode([
            "success" => false,
            "message" => "Akun ini terdaftar sebagai " . $user["role"] . "."
        ]);
        exit;
    }

    unset($user["password"]);
    echo json_encode([
        "success" => true,
        "message" => "Login berhasil.",
        "user" => $user
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Kesalahan server."]);
}