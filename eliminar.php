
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

if ($id === false || $id < 1) {
    http_response_code(400);

    echo json_encode([
        "error" => "ID de producto inválido"
    ]);

    exit;
}

try {
    $sql = "DELETE FROM productos WHERE id = ?";

    $stmt = mysqli_prepare($link, $sql);

    mysqli_stmt_bind_param($stmt, "i", $id);

    mysqli_stmt_execute($stmt);

    if (mysqli_stmt_affected_rows($stmt) === 0) {
        http_response_code(404);

        echo json_encode([
            "error" => "El producto no existe"
        ]);

        mysqli_stmt_close($stmt);
        exit;
    }

    echo json_encode([
        "mensaje" => "Producto eliminado correctamente"
    ]);

    mysqli_stmt_close($stmt);

} catch (mysqli_sql_exception $e) {
    error_log($e->getMessage());

    http_response_code(500);

    echo json_encode([
        "error" => "No se pudo eliminar el producto"
    ]);
}

?>
