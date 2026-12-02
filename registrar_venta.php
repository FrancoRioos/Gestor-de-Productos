
<?php

header("Content-Type: application/json; charset=utf-8");
include("conexion.php");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["error" => "Método no permitido"]);
    exit;
}

$productoId = filter_var(
    $_POST["producto_id"] ?? null,
    FILTER_VALIDATE_INT
);

$cantidad = filter_var(
    $_POST["cantidad"] ?? null,
    FILTER_VALIDATE_INT
);

$precioEntrada = $_POST["precio"] ?? null;

if (!$productoId || $productoId < 1) {
    http_response_code(400);
    echo json_encode(["error" => "Seleccioná un producto válido"]);
    exit;
}

if ($cantidad === false || $cantidad < 1) {
    http_response_code(400);
    echo json_encode(["error" => "La cantidad debe ser un entero mayor a 0"]);
    exit;
}

if (
    !is_string($precioEntrada) ||
    !is_numeric($precioEntrada) ||
    !is_finite((float)$precioEntrada) ||
    (float)$precioEntrada <= 0
) {
    http_response_code(400);
    echo json_encode(["error" => "El precio de venta debe ser mayor a 0"]);
    exit;
}

$precioVenta = (float)$precioEntrada;

try {
    mysqli_begin_transaction($link);

    // Obtener el producto y su costo actual.
    $sqlProducto = "
        SELECT id, nombre, costo
        FROM productos
        WHERE id = ?
    ";

    $stmtProducto = mysqli_prepare($link, $sqlProducto);
    mysqli_stmt_bind_param($stmtProducto, "i", $productoId);
    mysqli_stmt_execute($stmtProducto);

    $resultado = mysqli_stmt_get_result($stmtProducto);
    $producto = mysqli_fetch_assoc($resultado);

    mysqli_stmt_close($stmtProducto);

    if (!$producto) {
        mysqli_rollback($link);
        http_response_code(404);
        echo json_encode(["error" => "El producto no existe"]);
        exit;
    }

    $nombreProducto = $producto["nombre"];
    $costoUnitario = (float)$producto["costo"];

    $subtotal = $precioVenta * $cantidad;
    $ganancia = ($precioVenta - $costoUnitario) * $cantidad;

    // Crear la venta.
    $sqlVenta = "
        INSERT INTO ventas (total, ganancia_bruta)
        VALUES (?, ?)
    ";

    $stmtVenta = mysqli_prepare($link, $sqlVenta);
    mysqli_stmt_bind_param(
        $stmtVenta,
        "dd",
        $subtotal,
        $ganancia
    );
    mysqli_stmt_execute($stmtVenta);

    $ventaId = mysqli_insert_id($link);
    mysqli_stmt_close($stmtVenta);

    // Guardar el detalle con los valores históricos.
    $sqlDetalle = "
        INSERT INTO detalle_ventas (
            venta_id,
            producto_id,
            nombre_producto,
            cantidad,
            costo_unitario,
            precio_unitario,
            subtotal,
            ganancia_bruta
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ";

    $stmtDetalle = mysqli_prepare($link, $sqlDetalle);

    mysqli_stmt_bind_param(
        $stmtDetalle,
        "iisidddd",
        $ventaId,
        $productoId,
        $nombreProducto,
        $cantidad,
        $costoUnitario,
        $precioVenta,
        $subtotal,
        $ganancia
    );

    mysqli_stmt_execute($stmtDetalle);
    mysqli_stmt_close($stmtDetalle);

    mysqli_commit($link);

    echo json_encode([
        "mensaje" => "Venta registrada correctamente",
        "venta_id" => $ventaId,
        "total" => $subtotal,
        "ganancia_bruta" => $ganancia
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    mysqli_rollback($link);
    error_log($e->getMessage());

    http_response_code(500);
    echo json_encode([
        "error" => "No se pudo registrar la venta"
    ], JSON_UNESCAPED_UNICODE);
}

?>
