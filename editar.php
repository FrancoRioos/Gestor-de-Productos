

<?php

header("Content-Type: application/json; charset=utf-8");

include("conexion.php");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "error" => "Método no permitido"
    ]);
    exit;
}

$id = isset($_POST["id"]) && is_string($_POST["id"])
    ? filter_var($_POST["id"], FILTER_VALIDATE_INT)
    : false;

$nombre = isset($_POST["nombre"]) && is_string($_POST["nombre"])
    ? trim($_POST["nombre"])
    : "";

$precio = isset($_POST["precio"]) && is_string($_POST["precio"])
    ? $_POST["precio"]
    : "";

$costo = isset($_POST["costo"]) && is_string($_POST["costo"])
    ? $_POST["costo"]
    : "";

$stock = isset($_POST["stock"]) && is_string($_POST["stock"])
    ? $_POST["stock"]
    : "";

if ($id === false || $id < 1) {
    http_response_code(400);
    echo json_encode([
        "error" => "ID de producto inválido"
    ]);
    exit;
}

if ($nombre === "") {
    http_response_code(400);
    echo json_encode([
        "error" => "El nombre es obligatorio"
    ]);
    exit;
}

if (!is_numeric($precio) || !is_finite((float)$precio) || (float)$precio <= 0) {
    http_response_code(400);
    echo json_encode([
        "error" => "El precio debe ser mayor a 0"
    ]);
    exit;
}

if (!is_numeric($costo) || !is_finite((float)$costo) || (float)$costo < 0) {
    http_response_code(400);
    echo json_encode([
        "error" => "El costo debe ser mayor o igual a 0"
    ]);
    exit;
}

if (filter_var($stock, FILTER_VALIDATE_INT) === false || (int)$stock < 0) {
    http_response_code(400);
    echo json_encode([
        "error" => "El stock debe ser un entero mayor o igual a 0"
    ]);
    exit;
}

$precio = (float)$precio;
$costo = (float)$costo;
$stock = (int)$stock;

try {
    $sql = "UPDATE productos
            SET nombre = ?, precio = ?, costo = ?, stock = ?
            WHERE id = ?";

    $stmt = mysqli_prepare($link, $sql);

    mysqli_stmt_bind_param(
        $stmt,
        "sddii",
        $nombre,
        $precio,
        $costo,
        $stock,
        $id
    );

    mysqli_stmt_execute($stmt);

    if (mysqli_stmt_affected_rows($stmt) === 0) {
        $consulta = mysqli_prepare(
            $link,
            "SELECT id FROM productos WHERE id = ?"
        );

        mysqli_stmt_bind_param($consulta, "i", $id);
        mysqli_stmt_execute($consulta);
        mysqli_stmt_store_result($consulta);

        if (mysqli_stmt_num_rows($consulta) === 0) {
            http_response_code(404);

            echo json_encode([
                "error" => "El producto no existe"
            ]);

            mysqli_stmt_close($consulta);
            mysqli_stmt_close($stmt);
            exit;
        }

        mysqli_stmt_close($consulta);
    }

    echo json_encode([
        "mensaje" => "Producto editado correctamente"
    ]);

    mysqli_stmt_close($stmt);

} catch (mysqli_sql_exception $e) {
    error_log($e->getMessage());

    http_response_code(500);

    echo json_encode([
        "error" => "No se pudo editar el producto"
    ]);
}

?>
