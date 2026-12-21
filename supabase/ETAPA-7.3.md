# Tragolandia Web · Etapa 7.3

El panel corre en la aplicación local. La base de datos de tragolandia-web ya tiene la migración `20261220234532_site_management.sql`. No debe volver a ejecutarse. La aplicación publicada conserva su versión anterior. Guardar en el panel local conectado a Supabase sí modifica datos reales que puede leer la web publicada.

## Guía del panel

| Ruta | Flujo |
| --- | --- |
| /admin/multimedia | Busca por nombre o producto. Filtra por tipo, uso y temporada. Revisa los usos antes de cambiar la foto. Activa «Permitir uso público al vincular» para que aparezca como opción en los selectores. |
| /admin/productos | Reutiliza la foto de la biblioteca en un producto o en sus variantes. El identificador se conserva al reemplazar el archivo. El logotipo está protegido. |
| /admin/promociones | Crea una promoción o duplica una como borrador. Configura el contenido, los medios, la posición, los participantes y la vigencia. Comprueba la vista previa, activa la publicación y confirma. Para archivar, pulsa «Archivar promoción» y guarda. |
| /admin/inicio | Ajusta el orden y la visibilidad de las secciones. Edita el aviso y añade banners con vigencia y temporada. Los destacados se guardan por separado mediante tg_save_catalog. |
| /admin/negocio | Configura los datos públicos y horarios. El número de WhatsApp incluye el código de país. El teléfono visible es independiente. No escribas información privada en estos campos. |
| /admin/servicio | Habilita recogida y reparto por separado. Define los importes en MXN, la cobertura y el aviso. Al desactivar ambos servicios se bloquea el envío de pedidos. |
| /admin/musica | Selecciona un MP3 publicado, configura el nombre y el volumen inicial. El visitante inicia la reproducción con un gesto. El dispositivo puede reservarse el control de volumen. |

## Reglas que afectan al cliente

- La hora se evalúa en America/Mexico_City. Las fechas finales son exclusivas. Una franja que cruza medianoche pertenece al día de apertura. Una excepción por fecha sustituye todo el día, incluida la madrugada. El estado manual tiene prioridad sobre el cierre temporal y el horario. El indicador informa, las modalidades de entrega controlan los pedidos.
- Se toma un solo beneficio por carrito, el de mayor ahorro. Los precios se calculan en centavos. El descuento fijo y el precio promocional se aplican por unidad. El 2×1 requiere dos unidades de la misma opción. Los paquetes requieren las cantidades de todos sus participantes. Cuando hay varias opciones elegibles se toman primero las de mayor precio. Las promociones informativas como Patito premiado no descuentan automáticamente.
- El mínimo de entrega y el umbral de envío gratis se evalúan sobre el total de productos con descuento. Un costo vacío se cotiza por WhatsApp y cero equivale a envío gratis. La cobertura se comunica como texto, sin geocodificación.
- Antes de abrir WhatsApp, /api/catalog/verify vuelve a leer precios, existencias, promociones, modalidad y entrega. La comprobación recibe identificadores, opciones, cantidades y modalidad. Si cambian los datos pertinentes, se pide revisar el resumen. No se envían nombres o domicilios a Supabase para cotizar.
- Al guardar se invalida la etiqueta tg-catalog. Las lecturas de tienda comparten intervalos de hasta dos minutos. Si una promoción se inicia con la página ya abierta puede requerir actualizar la vista. La comprobación final consulta datos frescos.

## Multimedia y seguridad

La biblioteca incluye las 32 referencias originales. Los archivos locales conservan sus rutas. El espacio mostrado corresponde a archivos de Storage actualmente vinculados en la biblioteca. No mide todo el consumo del proyecto.

La aplicación configura un máximo propio de 4 000 000 bytes por objeto. El [plan gratuito](https://supabase.com/pricing) incluye 1 GB de Storage. El [límite global del plan](https://supabase.com/docs/guides/storage/uploads/file-limits) es 50 MB por objeto. Se eligió un límite menor para contener tráfico y usar [cargas estándar](https://supabase.com/docs/guides/storage/uploads/standard-uploads).

- JPG, PNG o WebP estáticos. Se comprueban formato y dimensiones. Sharp orienta la foto y la ajusta sin recorte ni ampliación a un máximo de 1920 px por lado, con salida WebP y transparencia. Las imágenes grandes se reducen en el dispositivo. La conversión de HEIC depende del navegador. Si falla, se debe elegir JPG o PNG.
- MP4 H.264 hasta 1080p o MP3. Se inspeccionan cabeceras, no se transcodifica video. Se conservan los videos y la canción locales, incluso si superan el límite de nuevas cargas.
- El bucket privado tragolandia-assets admite image/webp, video/mp4 y audio/mpeg. El nombre se deriva del SHA-256 del archivo procesado. No se sobrescriben objetos ni se eliminan archivos mediante el panel. Una sustitución actualiza el mismo registro. Versiones antiguas o subidas interrumpidas pueden permanecer privadas y consumir espacio. Revisar las referencias antes de cualquier limpieza manual.
- Las vistas previas usan la sesión administrativa. La ruta pública obtiene un enlace firmado de 120 segundos según RLS. Una URL ya firmada puede seguir sirviendo el objeto hasta vencer. Los archivos estáticos originales siguen siendo públicos por su ruta conocida.
- El servidor comprueba origen, sesión, permisos y formulario. tg_save_site comprueba la administración, comparte el bloqueo transaccional de tg_save_catalog y valida la revisión del sitio. Una edición concurrente conserva el formulario en pantalla y permite comparar con otra pestaña. No se deben descartar los datos hasta haberlos revisado.
- Las configuraciones guardadas en tg_business son públicas. Un aviso programado puede leerse por API antes de hacerse visible en la portada. No guardar secretos. Los borradores de promociones están filtrados por RLS.

## Respaldo y recuperación

El respaldo previo fuera del repositorio contiene las 15 tablas públicas, las siete migraciones previas, inventario de permisos, huellas y manifiesto SHA-256. No es una copia de Auth ni de contraseñas. Se restauró en una base efímera y se comprobó el catálogo antes y después de ensayar la reversión.

Para recuperar la web, priorizar volver a la aplicación anterior sin alterar los datos. La relación entre promociones e imagen de 7.2 sigue disponible. Antes de revertir una versión que ya haya usado 7.3, revisar promociones, nuevos archivos y configuración, porque el código anterior no aplica los nuevos descuentos o rutas. Conservar copia actualizada antes de cualquier intervención.

El archivo `revert-site-before-use.sql` es un guion de contingencia separado de las migraciones. Solo sirve antes de usar las funciones nuevas, requiere revisión y autorización y se detiene cuando detecta datos nuevos. No elimina el bucket ni modifica el historial remoto. Una vez en uso, corregir hacia delante conservando los datos. No aplicar automáticamente.

## Evidencia de la revisión

- Next.js compilado, TypeScript y ESLint correctos. Git conserva cambios locales pendientes de esta etapa y de las anteriores.
- Pruebas aisladas con PostgreSQL en memoria, Auth y Storage simulados. Se guardaron las seis secciones, se verificaron roles, archivos en uso, conflictos, fechas especiales, cruce de medianoche, descuentos, servicio y mensaje de WhatsApp interceptado.
- La API pública real respondió con 94 productos, 32 medios, siete días y Patito premiado. La tienda local conectada verificó el pedido de dos unidades por 260 MXN, sin envío definido y sin enviar mensajes. La canción empezó en pausa y respondió a reproducir y pausar.
- RLS continúa en las 16 tablas de aplicación. Se conservaron las políticas existentes. La función de escritura no está disponible para anon y comprueba el rol del usuario autenticado. El asesor informa de la tabla privada de administradores sin políticas directas y advierte que la protección de contraseñas filtradas no está habilitada. No se alteró Auth.
- La revisión móvil se realizó en Chrome con dimensiones de iPhone, sin dispositivo físico. No se subieron archivos a la nube, no se realizaron pedidos y no se publicaron cambios.
