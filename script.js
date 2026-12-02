
let productos = [];
let productoEditado = null;

const nombre = document.getElementById("nombre");
const precio = document.getElementById("precio");
const stock = document.getElementById("stock");
const costo = document.getElementById("costo");

const formulario = document.getElementById("formulario");
const agregar = document.getElementById("agregar");
const listarProductos = document.getElementById("productos");
const buscar = document.getElementById("buscar");
const productosPocoStock = document.getElementById("productosPocoStock");
const productosSinStock = document.getElementById("productosSinStock");

const sidebar = document.getElementById("sidebar");
const btnMenu = document.getElementById("btnMenu");
const tituloSeccion = document.getElementById("tituloSeccion");

const totalProductos = document.getElementById("totalProductos");
const totalStock = document.getElementById("totalStock");
const valorInventario = document.getElementById("valorInventario");


function escaparHTML(valor) {
    const caracteres = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    };

    return String(valor).replace(/[&<>"']/g, function(caracter) {
        return caracteres[caracter];
    });
}


const nombresSecciones = {
    dashboard: "Dashboard",
    inventario: "Productos",
    agregar: "Agregar producto",
    ventas: "Ventas y ganancias"
};

// NAVEGACIÓN ENTRE SECCIONES

function cambiarSeccion(seccion) {
    const seccionDestino = document.getElementById("seccion-" + seccion);

    if (!seccionDestino) {
        return;
    }

    document.querySelectorAll(".seccion-admin").forEach(function(elemento) {
        elemento.classList.remove("activa");
    });

    seccionDestino.classList.add("activa");

    document.querySelectorAll(".nav-item").forEach(function(boton) {
        boton.classList.toggle(
            "active",
            boton.dataset.seccion === seccion
        );
    });

    tituloSeccion.textContent = nombresSecciones[seccion];

    sidebar.classList.remove("abierto");

    if (seccion === "agregar") {
        nombre.focus();
    }
}


document.querySelectorAll(".nav-item").forEach(function(boton) {
    boton.addEventListener("click", function() {
        cambiarSeccion(this.dataset.seccion);
    });
});


document.querySelectorAll("[data-ir-seccion]").forEach(function(boton) {
    boton.addEventListener("click", function() {
        cambiarSeccion(this.dataset.irSeccion);
    });
});


btnMenu.addEventListener("click", function() {
    sidebar.classList.toggle("abierto");
});


// FORMULARIO: AGREGAR Y EDITAR


formulario.addEventListener("submit", function(event) {
    event.preventDefault();

    const nombreProducto = nombre.value.trim();
    const precioProducto = Number(precio.value);
    const costoProducto = Number(costo.value);
    const stockProducto = Number(stock.value);

    if (nombreProducto === "") {
        alert("Ingrese un nombre");
        nombre.focus();
        return;
    }

    if (precio.value === "" || !Number.isFinite(precioProducto) || precioProducto <= 0) {
        alert("El precio debe ser mayor a 0");
        precio.focus();
        return;
    }

    if (costo.value === "" || !Number.isFinite(costoProducto) || costoProducto < 0) {
        alert("El costo debe ser mayor o igual a 0");
        costo.focus();
        return;
    }

    if (stock.value === "" || !Number.isInteger(stockProducto) || stockProducto < 0) {
        alert("El stock debe ser un número entero y no puede ser negativo");
        stock.focus();
        return;
    }

    const productoExistente = productos.find(function(producto) {
        return producto.nombre.trim().toLowerCase() === nombreProducto.toLowerCase()
            && Number(producto.id) !== Number(productoEditado);
    });

    if (productoExistente) {
        alert("Ese producto ya existe");
        nombre.focus();
        return;
    }

    const datos = new FormData();

    datos.append("nombre", nombreProducto);
    datos.append("precio", precioProducto);
    datos.append("costo", costoProducto);
    datos.append("stock", stockProducto);

    let url = "crear.php";

    if (productoEditado !== null) {
        datos.append("id", productoEditado);
        url = "editar.php";
    }

    agregar.disabled = true;

    fetch(url, {
        method: "POST",
        body: datos
    })
    .then(async function(respuesta) {
        let resultado;

        try {
            resultado = await respuesta.json();
        } catch (error) {
            throw new Error("El servidor devolvió una respuesta inválida.");
        }

        if (!respuesta.ok) {
            throw new Error(
                resultado.error || "No se pudo guardar el producto."
            );
        }

        if (resultado.error) {
            throw new Error(resultado.error);
        }

        return resultado;
    })
    .then(function(resultado) {
        alert(resultado.mensaje || "Producto guardado correctamente");

        formulario.reset();
        productoEditado = null;
        actualizarBotonFormulario();

        return cargarProductos();
    })
    .then(function() {
        cambiarSeccion("inventario");
    })
    .catch(function(error) {
        console.error("Error al guardar el producto:", error);
        alert(error.message || "No se pudo guardar el producto.");
    })
    .finally(function() {
        agregar.disabled = false;
    });
});



// ACTUALIZAR BOTÓN DEL FORMULARIO

function actualizarBotonFormulario() {
    if (productoEditado !== null) {
        agregar.innerHTML = '<i class="bi bi-pencil me-1"></i> Guardar cambios';
    } else {
        agregar.innerHTML = '<i class="bi bi-plus-lg me-1"></i> Agregar producto';
    }
}


// MOSTRAR PRODUCTOS

function mostrarProductos(lista = productos) {
    listarProductos.innerHTML = "";

    if (lista.length === 0) {
        listarProductos.innerHTML = `
            <div class="col-12">
                <div class="text-center py-5">
                    <i class="bi bi-inbox fs-1 text-secondary"></i>
                    <h3 class="h5 mt-3">No hay productos para mostrar</h3>
                    <p class="text-secondary small mb-0">
                        Probá con otra búsqueda o agregá un producto nuevo.
                    </p>
                </div>
            </div>
        `;

        return;
    }

    lista.forEach(function(producto) {
        listarProductos.innerHTML += `
            <div class="col-12 col-md-6 col-xl-4">
                <div class="card producto-card border-0 shadow-sm h-100">
                    <div class="card-body">

                        <div class="d-flex justify-content-between align-items-start mb-4">
                            <div>
                                <span class="text-secondary small">PRODUCTO</span>
                                <h3 class="h5 fw-semibold mt-1 mb-0">
                                    ${escaparHTML(producto.nombre)}
                                </h3>
                            </div>

                            <div class="icono-panel">
                                <i class="bi bi-box-seam"></i>
                            </div>
                        </div>

                        <div class="mb-4">
                            <span class="text-secondary small">Precio</span>
                            <div class="fs-4 fw-semibold mt-1">
                                $${Number(producto.precio).toLocaleString("es-AR")}
                            </div>
                        </div>

                        <div class="d-flex justify-content-between align-items-center">
                            <span class="text-secondary small">Stock</span>
                            <span class="badge text-bg-light border px-3 py-2">
                                ${producto.stock} unidades
                            </span>
                        </div>

                    </div>

                    <div class="card-footer px-4 pb-4 pt-3">
                        <div class="d-flex gap-2">

                            <button
                                type="button"
                                class="btn btn-outline-dark btn-sm flex-fill btn-editar"
                                data-id="${producto.id}">
                                <i class="bi bi-pencil me-1"></i>
                                Editar
                            </button>

                            <button
                                type="button"
                                class="btn btn-outline-danger btn-sm flex-fill btn-eliminar"
                                data-id="${producto.id}">
                                <i class="bi bi-trash me-1"></i>
                                Eliminar
                            </button>

                        </div>
                    </div>
                </div>
            </div>
        `;
    });
}


// EVENTOS DE LOS BOTONES DE PRODUCTOS

listarProductos.addEventListener("click", function(event) {
    const botonEditar = event.target.closest(".btn-editar");
    const botonEliminar = event.target.closest(".btn-eliminar");

    if (botonEditar) {
        editarProducto(botonEditar.dataset.id);
    }

    if (botonEliminar) {
        eliminarProducto(botonEliminar.dataset.id);
    }
});


// ELIMINAR PRODUCTO

function eliminarProducto(id) {
    if (!confirm("¿Estás seguro de que querés eliminar este producto?")) {
        return;
    }

    const datos = new FormData();
    datos.append("id", id);

    fetch("eliminar.php", {
        method: "POST",
        body: datos
    })

.then(async function(respuesta) {
    let datos;

    try {
        datos = await respuesta.json();
    } catch (error) {
        throw new Error("El servidor devolvió una respuesta inválida.");
    }

    if (!respuesta.ok) {
        throw new Error(
            datos.error || "No se pudo eliminar el producto."
        );
    }

    return datos;
    })

    .then(function(respuesta) {
        if (respuesta.error) {
            throw new Error(respuesta.error);
        }

        return cargarProductos();
    })
    .catch(function(error) {
        console.error("Error al eliminar el producto:", error);
        alert("No se pudo eliminar el producto. Revisá la consola y la conexión con el servidor.");
    });
}


// BUSCAR PRODUCTOS

buscar.addEventListener("input", function() {
    const texto = buscar.value.trim().toLowerCase();

    const resultados = productos.filter(function(producto) {
        return producto.nombre.toLowerCase().includes(texto);
    });

    mostrarProductos(resultados);
});


// EDITAR PRODUCTO

function editarProducto(id) {
    const producto = productos.find(function(producto) {
        return Number(producto.id) === Number(id);
    });

    if (!producto) {
        alert("No se encontró el producto seleccionado");
        return;
    }

    productoEditado = id;

    nombre.value = producto.nombre.trim();
    precio.value = producto.precio;
    costo.value = producto.costo ?? 0;
    stock.value = producto.stock;

    actualizarBotonFormulario();
    cambiarSeccion("agregar");
    nombre.focus();
}


// ACTUALIZAR INDICADORES DEL DASHBOARD

function actualizarIndicadores() {
    const cantidad = productos.length;

    const unidades = productos.reduce(function(total, producto) {
        return total + Number(producto.stock);
    }, 0);

    const valor = productos.reduce(function(total, producto) {
        return total + Number(producto.precio) * Number(producto.stock);
    }, 0);

    totalProductos.textContent = cantidad.toLocaleString("es-AR");
    totalStock.textContent = unidades.toLocaleString("es-AR");

    valorInventario.textContent = valor.toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS",
        maximumFractionDigits: 2
    });

    mostrarProductosPocoStock();
    mostrarProductosSinStock();
}


function mostrarProductosPocoStock() {
    const productosEnAlerta = productos.filter(function(producto) {
        const stock = Number(producto.stock);
        return stock >= 1 && stock <= 5;
    });

    if (productosEnAlerta.length === 0) {
        productosPocoStock.innerHTML = `
            <div class="alert alert-success mb-0">
                <i class="bi bi-check-circle me-2"></i>
                No hay productos con poco stock.
            </div>
        `;
        return;
    }

    productosPocoStock.innerHTML = productosEnAlerta.map(function(producto) {
        return `
            <div class="d-flex justify-content-between align-items-center gap-3 border-bottom py-3">
                <div>
                    <strong>${producto.nombre}</strong>
                    <div class="text-secondary small">
                        Necesita reposición
                    </div>
                </div>

                <span class="badge text-bg-warning">
                    ${Number(producto.stock)} unidades
                </span>
            </div>
        `;
    }).join("");
}


function mostrarProductosSinStock() {
    const productosAgotados = productos.filter(function(producto) {
        return Number(producto.stock) === 0;
    });

    if (productosAgotados.length === 0) {
        productosSinStock.innerHTML = `
            <div class="alert alert-success mb-0">
                <i class="bi bi-check-circle me-2"></i>
                No hay productos sin existencias.
            </div>
        `;
        return;
    }

    productosSinStock.innerHTML = productosAgotados.map(function(producto) {
        return `
            <div class="d-flex justify-content-between align-items-center gap-3 border-bottom py-3">
                <div>
                    <strong>${producto.nombre}</strong>
                    <div class="text-secondary small">
                        Producto agotado
                    </div>
                </div>

                <span class="badge text-bg-danger">
                    0 unidades
                </span>
            </div>
        `;
    }).join("");
}




// CARGAR PRODUCTOS DESDE MYSQL

function cargarProductos() {
    
     return fetch("listar.php")
    .then(async function(respuesta) {
        let datos;

        try {
            datos = await respuesta.json();
        } catch (error) {
            throw new Error("El servidor devolvió una respuesta inválida.");
        }

        if (!respuesta.ok) {
            throw new Error(
                datos.error || "No se pudieron cargar los productos."
            );
        }

        return datos;
        })

        .then(function(datos) {
            if (!Array.isArray(datos)) {
                throw new Error("La respuesta de listar.php no es una lista de productos");
            }

            productos = datos;

            cargarOpcionesProductosVenta();
            actualizarIndicadores();

            const texto = buscar.value.trim().toLowerCase();

            const resultados = productos.filter(function(producto) {
                return producto.nombre.toLowerCase().includes(texto);
            });

            mostrarProductos(resultados);
        })
        .catch(function(error) {
            console.error("Error al cargar los productos:", error);
            listarProductos.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-warning mb-0">
                        No se pudieron cargar los productos.
                        Verificá que Apache y MySQL estén funcionando.
                    </div>
                </div>
            `;

            throw error;
        });
}


// INICIAR PANEL

cambiarSeccion("dashboard");

cargarProductos().catch(function() {
    console.error("No se pudo inicializar el inventario");
});


const exportarInventario = document.getElementById("exportarInventario");

if (exportarInventario) {
    exportarInventario.addEventListener("click", function() {
        descargarCSV(productos, "inventario_completo.csv");
    });
}

const exportarBusqueda = document.getElementById("exportarBusqueda");


if (exportarBusqueda) {
    exportarBusqueda.addEventListener("click", function() {
        const texto = buscar.value.trim().toLowerCase();

        const resultados = productos.filter(function(producto) {
            return producto.nombre.toLowerCase().includes(texto);
        });

        descargarCSV(resultados, "resultados_busqueda.csv");
    });
}



function descargarCSV(lista, nombreArchivo, tipo = "productos") {
    if (lista.length === 0) {
        alert("No hay datos para exportar.");
        return;
    }

    const columnas = tipo === "ventas"
        ? ["Fecha", "Producto", "Cantidad", "Total", "Ganancia bruta"]
        : ["ID", "Nombre", "Costo", "Precio", "Stock"];

    function escaparCSV(valor) {
        const texto = String(valor ?? "");
        return '"' + texto.replace(/"/g, '""') + '"';
    }

    const filas = lista.map(function(item) {
        const valores = tipo === "ventas"
            ? [
                item.fecha,
                item.producto,
                item.cantidad,
                item.total,
                item.ganancia
            ]
            : [
                item.id,
                item.nombre,
                item.costo ?? "",
                item.precio,
                item.stock
            ];

        return valores.map(escaparCSV).join(";");
    });

    const contenido = "\uFEFF" + [
        columnas.map(escaparCSV).join(";"),
        ...filas
    ].join("\r\n");

    const archivo = new Blob(
        [contenido],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");

    enlace.href = url;
    enlace.download = nombreArchivo;

    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    URL.revokeObjectURL(url);
}




/* =========================================
   REGISTRO E HISTORIAL DE VENTAS
========================================= */

const formularioVenta = document.getElementById("formularioVenta");
const productoVenta = document.getElementById("productoVenta");
const cantidadVenta = document.getElementById("cantidadVenta");
const precioVenta = document.getElementById("precioVenta");
const guardarVenta = document.getElementById("guardarVenta");

const totalVentaEstimado = document.getElementById("totalVentaEstimado");
const gananciaVentaEstimada = document.getElementById("gananciaVentaEstimada");

const totalVendido = document.getElementById("totalVendido");
const gananciaTotal = document.getElementById("gananciaTotal");
const cantidadVentas = document.getElementById("cantidadVentas");
const tablaVentas = document.getElementById("tablaVentas");

const formatoARS = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

function cargarOpcionesProductosVenta() {
    const seleccionAnterior = productoVenta.value;

    productoVenta.innerHTML =
        '<option value="">Seleccioná un producto</option>';

    productos.forEach(function(producto) {
        const opcion = document.createElement("option");

        opcion.value = producto.id;
        opcion.textContent =
            producto.nombre + " — " + formatoARS.format(Number(producto.precio));

        productoVenta.appendChild(opcion);
    });

    if (productos.some(function(producto) {
        return String(producto.id) === seleccionAnterior;
    })) {
        productoVenta.value = seleccionAnterior;
    }

    actualizarEstimacionVenta();
}

function actualizarEstimacionVenta() {
    const producto = productos.find(function(item) {
        return String(item.id) === productoVenta.value;
    });

    const cantidad = Number(cantidadVenta.value);
    const precio = Number(precioVenta.value);

    if (
        !producto ||
        !Number.isInteger(cantidad) ||
        cantidad < 1 ||
        precioVenta.value === "" ||
        !Number.isFinite(precio) ||
        precio <= 0
    ) {
        totalVentaEstimado.textContent = formatoARS.format(0);
        gananciaVentaEstimada.textContent = formatoARS.format(0);
        return;
    }

    const costo = Number(producto.costo);
    const total = precio * cantidad;
    const ganancia = (precio - costo) * cantidad;

    totalVentaEstimado.textContent = formatoARS.format(total);
    gananciaVentaEstimada.textContent = formatoARS.format(ganancia);
}

productoVenta.addEventListener("change", function() {
    const producto = productos.find(function(item) {
        return String(item.id) === productoVenta.value;
    });

    precioVenta.value = producto ? producto.precio : "";
    actualizarEstimacionVenta();
});

cantidadVenta.addEventListener("input", actualizarEstimacionVenta);
precioVenta.addEventListener("input", actualizarEstimacionVenta);

formularioVenta.addEventListener("submit", async function(event) {
    event.preventDefault();

    const productoId = productoVenta.value;
    const cantidad = Number(cantidadVenta.value);
    const precio = Number(precioVenta.value);

    if (!productoId) {
        alert("Seleccioná un producto.");
        productoVenta.focus();
        return;
    }

    if (!Number.isInteger(cantidad) || cantidad < 1) {
        alert("La cantidad debe ser un entero mayor a 0.");
        cantidadVenta.focus();
        return;
    }

    if (!Number.isFinite(precio) || precio <= 0) {
        alert("El precio de venta debe ser mayor a 0.");
        precioVenta.focus();
        return;
    }

    const datos = new FormData();
    datos.append("producto_id", productoId);
    datos.append("cantidad", String(cantidad));
    datos.append("precio", String(precio));

    guardarVenta.disabled = true;

    try {
        const respuesta = await fetch("registrar_venta.php", {
            method: "POST",
            body: datos
        });

        let resultado;

        try {
            resultado = await respuesta.json();
        } catch (error) {
            throw new Error("El servidor devolvió una respuesta inválida.");
        }

        if (!respuesta.ok || resultado.error) {
            throw new Error(resultado.error || "No se pudo registrar la venta.");
        }

        alert(resultado.mensaje || "Venta registrada correctamente.");

        formularioVenta.reset();
        cantidadVenta.value = "1";
        actualizarEstimacionVenta();

        await cargarVentas();

    } catch (error) {
        console.error("Error al registrar la venta:", error);
        alert(error.message || "No se pudo registrar la venta.");
    } finally {
        guardarVenta.disabled = false;
    }
});

async function cargarVentas() {
    const respuesta = await fetch("listar_ventas.php");

    let datos;

    try {
        datos = await respuesta.json();
    } catch (error) {
        throw new Error("No se pudo interpretar la respuesta del historial.");
    }

    if (!respuesta.ok || datos.error) {
        throw new Error(datos.error || "No se pudieron cargar las ventas.");
    }

    totalVendido.textContent = formatoARS.format(
        Number(datos.indicadores.total_vendido)
    );

    gananciaTotal.textContent = formatoARS.format(
        Number(datos.indicadores.ganancia_total)
    );

    cantidadVentas.textContent = Number(
        datos.indicadores.cantidad_ventas
    ).toLocaleString("es-AR");

    if (datos.ventas.length === 0) {
        tablaVentas.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-secondary py-4">
                    Todavía no hay ventas registradas.
                </td>
            </tr>
        `;
        return;
    }

    tablaVentas.innerHTML = datos.ventas.map(function(venta) {
        const fecha = String(venta.fecha || "").replace(" ", "T");
        const fechaFormateada = fecha
            ? new Date(fecha).toLocaleString("es-AR")
            : "Sin fecha";

        return `
            <tr>
                <td>${escaparHTML(fechaFormateada)}</td>
                <td>${escaparHTML(venta.nombre_producto)}</td>
                <td>${Number(venta.cantidad).toLocaleString("es-AR")}</td>
                <td>${formatoARS.format(Number(venta.subtotal))}</td>
                <td>${formatoARS.format(Number(venta.ganancia_bruta))}</td>
            </tr>
        `;
    }).join("");
}


cargarVentas().catch(function(error) {
    console.error("Error al cargar el historial:", error);
});


const exportarVentas = document.getElementById("exportarVentas");

if (exportarVentas) {
    exportarVentas.addEventListener("click", async function() {
        try {
            const respuesta = await fetch("listar_ventas.php");
            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.error || "No se pudieron cargar las ventas"
                );
            }

            if (!Array.isArray(datos.ventas) || datos.ventas.length === 0) {
                alert("No hay ventas para exportar.");
                return;
            }

            const ventasCSV = datos.ventas.map(function(venta) {
                return {
                    fecha: venta.fecha,
                    producto: venta.nombre_producto,
                    cantidad: venta.cantidad,
                    total: venta.subtotal,
                    ganancia: venta.ganancia_bruta
                };
            });

            descargarCSV(ventasCSV, "historial_ventas.csv", "ventas");

        } catch (error) {
            console.error("Error al exportar las ventas:", error);
            alert("No se pudo exportar el historial de ventas.");
        }
    });
}


const formularioImportarCSV = document.getElementById("formularioImportarCSV");
const archivoCSV = document.getElementById("archivoCSV");
const btnImportarCSV = document.getElementById("btnImportarCSV");

if (formularioImportarCSV) {
    formularioImportarCSV.addEventListener("submit", async function(evento) {
        evento.preventDefault();

        if (!archivoCSV.files.length) {
            alert("Seleccioná un archivo CSV.");
            return;
        }

        const confirmar = confirm(
            "Se agregarán los productos nuevos. Los existentes no se modificarán. ¿Continuar?"
        );

        if (!confirmar) return;

        const datosFormulario = new FormData();
        datosFormulario.append("archivoCSV", archivoCSV.files[0]);

        btnImportarCSV.disabled = true;
        btnImportarCSV.textContent = "Importando...";

        try {
            const respuesta = await fetch("importar_csv.php", {
                method: "POST",
                body: datosFormulario
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(datos.error || "No se pudo importar el archivo.");
            }

            await cargarProductos();

            let mensaje =
                "Importación finalizada.\n\n" +
                "Productos agregados: " + datos.importados + "\n" +
                "Productos omitidos: " + datos.omitidos;

            if (datos.errores && datos.errores.length > 0) {
                mensaje += "\n\nDetalles:\n" +
                    datos.errores.slice(0, 10).join("\n");

                if (datos.errores.length > 10) {
                    mensaje += "\n... y " +
                        (datos.errores.length - 10) +
                        " errores más.";
                }
            }

            alert(mensaje);
            formularioImportarCSV.reset();

        } catch (error) {
            console.error("Error al importar CSV:", error);
            alert(error.message || "Ocurrió un error al importar.");
        } finally {
            btnImportarCSV.disabled = false;
            btnImportarCSV.innerHTML =
                '<i class="bi bi-upload me-1"></i> Importar productos';
        }
    });
}


