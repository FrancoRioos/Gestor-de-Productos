
<?php

header("Content-Type: application/json; charset=utf-8");

include("conexion.php");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["error" => "Método no permitido"]);
    exit;
}

$nombre = isset($_POST["nombre"]) && is_string($_POST["nombre"])
    ? trim($_POST["nombre"])
    : "";

$precio = isset($_POST["precio"]) && is_string($_POST["precio"])
    ? $_POST["precio"]
    : "";

$stock = isset($_POST["stock"]) && is_string($_POST["stock"])
    ? $_POST["stock"]
    : "";

$costo = isset($_POST["costo"]) && is_string($_POST["costo"])
    ? $_POST["costo"]
    : "";

if ($nombre === "") {
    http_response_code(400);
    echo json_encode(["error" => "El nombre es obligatorio"]);
    exit;
}

if (!is_numeric($precio) || !is_finite((float)$precio) || (float)$precio <= 0) {
    http_response_code(400);
    echo json_encode(["error" => "El precio debe ser mayor a 0"]);
    exit;
}

if (!is_numeric($costo) || !is_finite((float)$costo) || (float)$costo < 0) {
    http_response_code(400);
    echo json_encode(["error" => "El costo debe ser mayor o igual a 0"]);
    exit;
}

if (filter_var($stock, FILTER_VALIDATE_INT) === false || (int)$stock < 0) {
    http_response_code(400);
    echo json_encode(["error" => "El stock debe ser un entero mayor o igual a 0"]);
    exit;
}

$precio = (float)$precio;
$costo = (float)$costo;
$stock = (int)$stock;

try {
    $sql = "INSERT INTO productos (nombre, precio, costo, stock)
            VALUES (?, ?, ?, ?)";

    $stmt = mysqli_prepare($link, $sql);
    mysqli_stmt_bind_param($stmt, "sddi", $nombre, $precio, $costo, $stock);
    mysqli_stmt_execute($stmt);

    echo json_encode([
        "mensaje" => "Producto agregado correctamente"
    ]);

    mysqli_stmt_close($stmt);

} catch (mysqli_sql_exception $e) {
    error_log($e->getMessage());

    http_response_code(500);
    echo json_encode([
        "error" => "No se pudo agregar el producto"
    ]);
}

?>

