
<?php

header("Content-Type: application/json; charset=utf-8");
include("conexion.php");

try {
    $sqlIndicadores = "
        SELECT
            COALESCE(SUM(total), 0) AS total_vendido,
            COALESCE(SUM(ganancia_bruta), 0) AS ganancia_total,
            COUNT(*) AS cantidad_ventas
        FROM ventas
    ";

    $resultadoIndicadores = mysqli_query($link, $sqlIndicadores);
    $indicadores = mysqli_fetch_assoc($resultadoIndicadores);
    mysqli_free_result($resultadoIndicadores);

    $sqlVentas = "
        SELECT
            v.id AS venta_id,
            v.fecha,
            d.nombre_producto,
            d.cantidad,
            d.subtotal,
            d.ganancia_bruta
        FROM ventas v
        INNER JOIN detalle_ventas d ON d.venta_id = v.id
        ORDER BY v.id DESC, d.id DESC
    ";

    $resultadoVentas = mysqli_query($link, $sqlVentas);
    $ventas = [];

    while ($fila = mysqli_fetch_assoc($resultadoVentas)) {
        $ventas[] = $fila;
    }

    mysqli_free_result($resultadoVentas);

    echo json_encode([
        "indicadores" => $indicadores,
        "ventas" => $ventas
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

} catch (Throwable $e) {
    error_log($e->getMessage());

    http_response_code(500);
    echo json_encode([
        "error" => "No se pudieron cargar las ventas"
    ], JSON_UNESCAPED_UNICODE);
}

?>
