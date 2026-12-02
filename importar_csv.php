
<?php

header("Content-Type: application/json; charset=utf-8");
include("conexion.php");

function responder($estado, $datos) {
    http_response_code($estado);
    echo json_encode(
        $datos,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    responder(405, ["error" => "Método no permitido"]);
}

if (!isset($_FILES["archivoCSV"]) ||
    $_FILES["archivoCSV"]["error"] !== UPLOAD_ERR_OK) {
    responder(400, ["error" => "No se pudo recibir el archivo CSV"]);
}

$archivo = $_FILES["archivoCSV"]["tmp_name"];

if (!is_uploaded_file($archivo)) {
    responder(400, ["error" => "El archivo recibido no es válido"]);
}

$handle = fopen($archivo, "r");

if ($handle === false) {
    responder(400, ["error" => "No se pudo leer el archivo"]);
}

$encabezados = fgetcsv($handle, 0, ";");

if ($encabezados === false) {
    fclose($handle);
    responder(400, ["error" => "El archivo está vacío"]);
}

// Eliminar el BOM UTF-8 que puede agregar Excel.
$encabezados[0] = preg_replace('/^\xEF\xBB\xBF/', '', $encabezados[0]);

$encabezados = array_map(
    function ($valor) {
        return strtolower(trim($valor));
    },
    $encabezados
);

$requeridos = ["nombre", "costo", "precio", "stock"];

foreach ($requeridos as $columna) {
    if (!in_array($columna, $encabezados, true)) {
        fclose($handle);
        responder(400, [
            "error" => "Falta la columna obligatoria: " . $columna
        ]);
    }
}

$posiciones = array_flip($encabezados);

$importados = 0;
$omitidos = 0;
$errores = [];
$numeroFila = 1;

try {
    mysqli_begin_transaction($link);

    $consultaDuplicado = mysqli_prepare(
        $link,
        "SELECT id FROM productos WHERE LOWER(TRIM(nombre)) = LOWER(TRIM(?)) LIMIT 1"
    );

    $consultaInsertar = mysqli_prepare(
        $link,
        "INSERT INTO productos (nombre, costo, precio, stock) VALUES (?, ?, ?, ?)"
    );

    while (($fila = fgetcsv($handle, 0, ";")) !== false) {
        $numeroFila++;

        if (count($fila) === 1 && trim($fila[0]) === "") {
            continue;
        }

        $nombre = trim($fila[$posiciones["nombre"]] ?? "");
        $costoTexto = trim($fila[$posiciones["costo"]] ?? "");
        $precioTexto = trim($fila[$posiciones["precio"]] ?? "");
        $stockTexto = trim($fila[$posiciones["stock"]] ?? "");

        if ($nombre === "") {
            $errores[] = "Fila $numeroFila: falta el nombre.";
            $omitidos++;
            continue;
        }

        if (
            $costoTexto === "" ||
            !is_numeric($costoTexto) ||
            !is_finite((float)$costoTexto) ||
            (float)$costoTexto < 0
        ) {
            $errores[] = "Fila $numeroFila: costo inválido.";
            $omitidos++;
            continue;
        }

        if (
            $precioTexto === "" ||
            !is_numeric($precioTexto) ||
            !is_finite((float)$precioTexto) ||
            (float)$precioTexto <= 0
        ) {
            $errores[] = "Fila $numeroFila: precio inválido.";
            $omitidos++;
            continue;
        }

        if (
            filter_var($stockTexto, FILTER_VALIDATE_INT) === false ||
            (int)$stockTexto < 0
        ) {
            $errores[] = "Fila $numeroFila: stock inválido.";
            $omitidos++;
            continue;
        }

        mysqli_stmt_bind_param(
            $consultaDuplicado,
            "s",
            $nombre
        );

        mysqli_stmt_execute($consultaDuplicado);
        $resultadoDuplicado = mysqli_stmt_get_result($consultaDuplicado);

        if (mysqli_num_rows($resultadoDuplicado) > 0) {
            $errores[] = "Fila $numeroFila: el producto '$nombre' ya existe.";
            $omitidos++;
            mysqli_free_result($resultadoDuplicado);
            continue;
        }

        mysqli_free_result($resultadoDuplicado);

        $costo = (float)$costoTexto;
        $precio = (float)$precioTexto;
        $stock = (int)$stockTexto;

        mysqli_stmt_bind_param(
            $consultaInsertar,
            "sddi",
            $nombre,
            $costo,
            $precio,
            $stock
        );

        mysqli_stmt_execute($consultaInsertar);
        $importados++;
    }

    mysqli_commit($link);

    mysqli_stmt_close($consultaDuplicado);
    mysqli_stmt_close($consultaInsertar);
    fclose($handle);

    responder(200, [
        "mensaje" => "Importación finalizada",
        "importados" => $importados,
        "omitidos" => $omitidos,
        "errores" => $errores
    ]);

} catch (Throwable $e) {
    mysqli_rollback($link);
    error_log($e->getMessage());

    fclose($handle);

    responder(500, [
        "error" => "Ocurrió un error al importar los productos. No se guardaron los cambios."
    ]);
}
?>
