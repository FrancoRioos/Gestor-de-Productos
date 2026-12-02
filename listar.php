
<?php

header("Content-Type: application/json; charset=utf-8");

include("conexion.php");

try {
    $sql = "SELECT id, nombre, precio, costo, stock
            FROM productos
            ORDER BY id DESC";

    $resultado = mysqli_query($link, $sql);

    $productos = [];

    while ($fila = mysqli_fetch_assoc($resultado)) {
        $productos[] = $fila;
    }

    echo json_encode(
        $productos,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );

    mysqli_free_result($resultado);

} catch (mysqli_sql_exception $e) {
    error_log($e->getMessage());

    http_response_code(500);
    echo json_encode([
        "error" => "No se pudieron cargar los productos"
    ]);
}

?>
