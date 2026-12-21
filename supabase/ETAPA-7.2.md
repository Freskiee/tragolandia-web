# Tragolandia · Catálogo administrativo 7.2

## Uso

Entra en /admin con una cuenta de Supabase Auth autorizada en tg_private.admins. Desde la barra lateral se abren Productos, Categorías y Temporadas. En pantallas pequeñas, abre la navegación con el botón del encabezado. El código del panel corre localmente hasta que se apruebe un despliegue. Guardar con la configuración real actualiza el catálogo remoto que consulta la tienda.

- **Productos**. Busca por nombre, ingrediente, grupo o variante. Combina categoría, subcategoría, temporada, disponibilidad y tipo. El estado rápido abre una revisión. Ocultar mantiene la ficha y sus referencias. La disponibilidad del producto puede estar restringida adicionalmente por su categoría, subcategoría o temporada.
- **Creación y duplicación**. Cada ficha nueva recibe un identificador distinto y queda sin publicar por defecto. Revisa nombre, tipo, categoría, fechas e imagen. Duplicar conserva las referencias fotográficas, desactiva el destacado y deja el vídeo de preparación en el original. No dupliques La Mamalona para cambiar de cerveza. Utiliza sus variantes.
- **Receta**. El texto visible y el índice de ingredientes son campos distintos. Edita ambos cuando corresponda. Al retirar un ingrediente se exige confirmar la baja y la receta final. La confirmación se renueva si vuelves a editar.
- **Opciones**. Una ficha tiene precio base, variantes con precio común o presentaciones con precios propios. Se conserva el orden de las opciones. Un cambio de nombre de opción equivale a retirar su referencia anterior y dar de alta otra. Revisa la advertencia antes de confirmar. Si las variantes aparecen como fichas separadas, completa todos sus nombres de ficha. Pueden usar la foto principal o una propia.
- **Fotos**. Se seleccionan de la biblioteca de imágenes locales publicadas. Los vasos sin imagen conservan un icono temporal. No hay cargas ni cambios a Storage.
- **Categorías**. Usa la pestaña Subcategorías para los grupos dependientes. La categoría principal de una subcategoría pertenece a su clave. Para cambiarla crea el grupo de destino, reasigna los productos y desactiva el anterior. El tipo de una categoría existente queda protegido. La migración admite nuevas categorías de bebida con y sin alcohol. Se conservan Helados y Botanas.
- **Orden**. Los números menores aparecen primero. En caso de empate el catálogo usa el identificador. Las secciones públicas siguen separando bebidas con alcohol, bebidas sin alcohol y alimentos.
- **Temporadas**. Cada producto puede estar en una temporada. Primero retíralo de la anterior para cambiar su asignación. El inicio es inclusivo y el final exclusivo, en America/Mexico_City. Sin fechas, manda el estado activo y publicado. Para reutilizar una temporada cambia sus fechas y reactívala.
- **Guardado**. Revisa la vista previa, marca cada confirmación individual y pulsa Guardar cambios. Si se produce un conflicto, revisa la ficha que abriste y lo guardado en la otra sesión. Decide qué valor conservar por campo en conflicto. Las listas se eligen completas. El borrador combinado vuelve a edición y requiere nueva revisión. Se conserva en memoria mientras el editor permanezca abierto.

## Implementación y seguridad

El archivo vigente es supabase/migrations/20261220094903_admin_catalog.sql. La versión original revisada era 20261220092146. Supabase registró la versión 20261220094903. Ambas tienen SHA-256 2C973DE009B1302E1ED3971E4127AE7D1D764FF7039C078A77B1F256ACCB17EB. Las siete entradas del directorio coinciden con el historial de tragolandia-web. La migración ya está aplicada. No repetirla.

El layout y la lectura del catálogo verifican la sesión y el rol en el servidor. La lectura usa tg_admin_catalog. La única escritura del panel está en src/app/admin/catalog-actions.ts. Comprueba nuevamente la cuenta y el rol, valida la ficha, compara las confirmaciones, llama a tg_save_catalog y caduca la etiqueta tg-catalog con updateTag. Las operaciones de precio individual envían solo ID, precio y nombre de presentación cuando corresponde, además de la ficha original que protege la concurrencia. Ante stale_catalog se vuelve a leer la versión actual. No se hacen reintentos automáticos. La protección de la RPC requiere que los administradores eviten ediciones simultáneas por SQL directo.

Las ediciones realizadas en una instancia invalidan la caché de esa instancia. Otras instancias de la tienda mantienen su lectura por intervalos de 120 segundos. El carrito valida cada pedido consultando los importes y disponibilidad sin caché. La consulta declara la relación tg_products_category_id_fkey para evitar ambigüedad entre categorías principales y adicionales.

## Validación

Se probaron altas, cambios y conflictos con Next.js, Chromium, una réplica PostgreSQL en memoria, autenticación simulada y las funciones SQL reales. Las comprobaciones sobre el catálogo de producción utilizaron lecturas. Las capturas proceden del entorno aislado. Las pruebas de anchura incluyen 320, 375, 390, 768, 1024, 1280 y 1440 px. No se probó en un iPhone físico.

Se verificaron permisos de 16 tablas, las 30 políticas públicas y dos de Storage, las funciones con permisos del invocador y la ausencia de permiso de ejecución anónimo. Se conservaron las 15 tablas de datos públicas y los 344 vínculos de ingredientes. El respaldo previo contiene los datos del catálogo, las seis migraciones previas y los metadatos de permisos. No contiene credenciales, datos privados de Auth ni binarios.

Para comprobar las reglas públicas sin red usa npm run catalog:public. Para revisar los tipos y compilar usa npx tsc --noEmit, npm run lint y npm run build. Los ensayos de escritura no deben apuntar a la base de producción.
