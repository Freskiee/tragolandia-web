# Tragolandia Web · Supabase · Etapa 7.1

La versión local incorpora el [panel de administración y las pruebas de la etapa 7.1](ETAPA-7.1.md). La tienda consulta Supabase desde el servidor. El catálogo de src/data/menu.ts queda como respaldo de consulta. La web publicada sigue en la versión anterior. Consulta el [informe de integración, pruebas y reversión](ETAPA-6.3.md).

## Configuración y destino

- En el panel de Supabase, verificar el nombre del proyecto **tragolandia-web**, su organización y su identificador (Project ref). Comprobar que el identificador pertenezca a la URL del proyecto y confirmar el destino antes de realizar cualquier cambio. Central Pets queda fuera de esta migración.
- `.env.example` contiene solo los nombres de la URL pública y la clave publicable. Los valores locales están en `.env.local`, excluido de Git. La clave publicable corresponde al mismo proyecto. Nunca colocar contraseñas, claves secretas ni `service_role` en variables `NEXT_PUBLIC_*`.
- La URL y la clave publicable sirven para el acceso a los datos permitidos por las políticas. Aplicar migraciones requiere una sesión autorizada del propietario en el proyecto confirmado. No hace falta compartir esa sesión ni sus credenciales.
- Los scripts incluidos no leen esas variables, no vinculan proyectos y no escriben en red.

## Modelo de datos

| Tablas | Relación y propósito |
| --- | --- |
| `tg_categories`, `tg_subcategories` | Una categoría admite varias subcategorías. La clave compuesta impide asociar una subcategoría de otra familia. |
| `tg_products`, `tg_product_categories` | Cada producto conserva su ID y slug, categoría principal, estado de publicación, disponibilidad, alcohol y marca de destacado. La tabla intermedia lo enlaza a categorías adicionales sin duplicarlo. |
| `tg_seasons` | Un cambio de estación controla todos los productos y promociones vinculados. Permite inicio y fin opcionales. Ambos ciclos existentes conservan su configuración local. |
| `tg_variants`, `tg_presentations` | Las variantes se identifican por producto y opción, como Pacífico y Miller. Usan el precio del producto. Las presentaciones de helado llevan sus propios precios. La primera presentación determina el precio inicial. |
| `tg_ingredients`, `tg_product_ingredients` | Índice auxiliar compartido de componentes. La fuente de verdad sigue siendo el texto literal de la ficha, con sus observaciones, alternativas y la marca de información pendiente. Revisar el índice antes de usarlo para filtros de ingredientes. |
| `tg_media`, `tg_business_media` | Un recurso puede compartirse entre categorías, productos y sabores. El vínculo con el negocio incluye logotipo, canción, fotos del local y reels. Los videos de preparación se asocian al producto. |
| `tg_promotions`, `tg_promotion_products` | Texto y vigencia de promociones, con asociación opcional a productos. Patito premiado conserva el texto publicado en el sitio. |
| `tg_business`, `tg_hours` | Contacto, redes, ubicación y horarios públicos. El cierre de viernes y sábado a la 01:00 corresponde al día siguiente. |
| `tg_private.admins` | Lista de usuarios autorizados por UUID de Supabase Auth. Solo el responsable de la base puede conceder o revocar acceso. Ninguna cuenta se da de alta al importar. |

El precio se expresa en MXN. Las 94 filas de producto generan 125 fichas visibles y 145 opciones de compra. Los 35 sabores de cuatro familias sin alcohol conservan sus propias claves de carrito y sus referencias fotográficas.

## Pruebas locales reproducibles

Con las dependencias instaladas, desde la raíz del proyecto y con Node.js 22.14 o compatible, ejecutar `npm run catalog:test`. La prueba crea PostgreSQL en memoria con PGlite y simula Auth y Storage. Aplica las migraciones, importa dos veces y compara los datos leídos con el catálogo original, incluidos precios, fotos, variantes, versiones con y sin alcohol e ingredientes. Comprueba accesos anónimos, usuarios sin permisos, administradores y permisos revocados.

Solo para actualizar el respaldo de una instalación nueva, `npm run catalog:seed` regenera únicamente `supabase/seed.sql`. Revisar el cambio y repetir la prueba. El archivo generado es para inicializar bases vacías y no sincroniza la copia remota. El script toma las categorías y recetas de los datos locales. Los horarios, la galería y Patito premiado reflejan la versión de la web al preparar la importación. Si estos contenidos cambian, actualizar también el generador.

## Referencia para reproducir la importación en una base nueva

**No repetir la carga inicial en el proyecto actual.** En la etapa 6.2 se aplicaron las cuatro migraciones y se ejecutó la carga una vez. Los archivos de migración locales llevan los mismos números que el historial remoto. El contenido SQL se conserva íntegro. Las futuras modificaciones se deben registrar en migraciones nuevas. La consulta de solo lectura `supabase/tests/permissions.sql` permite repetir la auditoría de permisos sobre las 16 tablas.

Los pasos siguientes describen el procedimiento para una base vacía identificada y autorizada por separado.

1. Revisar las tablas, permisos y políticas preexistentes, especialmente en Storage. Mantener `tg_private` fuera de los esquemas expuestos a la API. Aplicar una sola vez las seis migraciones de `supabase/migrations` en orden de nombre. Crean tablas, políticas, permisos de almacenamiento y la consulta `public.tg_catalog()`. La quinta restringe la ejecución directa de `public.rls_auto_enable()` cuando existe. La sexta permite a los usuarios autenticados consultar si su propia cuenta tiene permisos de administración.
2. Ejecutar `supabase/seed.sql` como carga inicial. Es transaccional y omite las claves existentes. No actualiza cambios anteriores ni elimina filas. No ejecutar `supabase/tests/local-only.sql` en Supabase. Ese archivo simula servicios únicamente para la prueba en memoria.
3. Comparar la lectura de `tg_catalog()` como visitante con el catálogo local. Verificar promociones, horarios, subcategorías, archivos y una muestra de productos desactivados. La función hereda los permisos del solicitante. La disponibilidad de compra se distingue de la publicación para que un producto agotado pueda seguir visible.
4. Cuando hagan falta fotos nuevas, crear el bucket **privado** `tragolandia-images`. Limitarlo a fotos optimizadas (WebP, AVIF, JPEG o PNG). Usar rutas como `catalog/nombre-version.webp`. Las políticas exigen que los archivos visibles tengan una referencia publicada y activa. Validar las políticas reales y preparar la entrega de las fotos privadas antes de cambiar la fuente de datos. Los videos, la canción y las imágenes actuales se mantienen en `public/`. No se cargan binarios en la base.
5. La primera cuenta administradora de Tragolandia ya fue autorizada por UUID verificado en la etapa 7.1. Una instalación nueva requiere autorizar el UUID de su propio administrador en tg_private.admins desde la sesión del propietario. Iniciar sesión por sí solo no otorga permisos de edición.

## Referencias

- [Control de acceso por fila en Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Claves de API](https://supabase.com/docs/guides/api/api-keys)
- [Permisos de Storage](https://supabase.com/docs/guides/storage/security/access-control)
