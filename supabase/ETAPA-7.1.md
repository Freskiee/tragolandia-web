# Tragolandia Web · Etapa 7.1

La autenticación y la estructura del panel están listas para revisión local en [localhost:3000/admin](http://localhost:3000/admin). Usa el correo y la contraseña que configuraste en Supabase Auth. El panel muestra el resumen y los datos de tu cuenta. Las funciones de edición quedan para las siguientes etapas.

## Cambios en el proyecto

- La tienda conserva sus rutas, el encabezado, la navegación, el carrito y la música. El grupo interno `src/app/(tienda)` separa sus componentes del área administrativa sin cambiar las URL públicas.
- El área `/admin` tiene barra lateral, navegación adaptable, resumen de solo lectura, accesos al sitio, avisos y estados de carga. En `/admin/cuenta` se muestran el correo y el rol. El botón de cierre solicita confirmación.
- Los indicadores se consultan con la sesión del administrador y respetan publicación, actividad, categoría, subcategoría y vigencia. Ante una consulta fallida o incompleta se ofrece reintentar. El resumen no contiene cifras de ventas ni de pedidos.
- En la revisión remota se contaron **94 productos disponibles**, 10 categorías, 1 promoción y 2 temporadas activas. La prueba local conservó las 145 opciones de compra y los 32 recursos de la carta.

## Operaciones remotas autorizadas

1. Se comprobó la correspondencia de la URL local y el proyecto **tragolandia-web**. Tras probarla en PostgreSQL aislado se aplicó la migración `20261220084836_admin_access.sql`. La función `public.tg_is_admin()` devuelve un booleano para la propia sesión, usa los privilegios del solicitante y delega en `tg_private.is_admin()`. No recibe identificadores de terceros. La solicitud anónima devolvió HTTP 401.
2. Se desactivó el alta pública. La configuración devuelta por Supabase Auth confirmó el bloqueo de registros, el acceso por correo habilitado y el inicio anónimo desactivado.
3. Se validó el UUID que proporcionaste contra una cuenta de Auth con correo confirmado. Se activó únicamente su fila en `tg_private.admins`. Quedó **1 administrador activo y 0 adicionales**. La contraseña y el UUID no se incluyeron en la aplicación ni en las capturas.
4. Permanecen protegidas por RLS las 16 tablas y se conservan las 30 políticas. El asesor de seguridad mantuvo el aviso informativo previo de la tabla privada de administradores sin políticas de acceso directo. No se tocaron catálogo, archivos ni políticas de Storage.

## Cómo se protege el acceso

- La comprobación preliminar en `src/proxy.ts` redirige las visitas sin cookie y permite refrescar sesiones. La decisión de autorización se toma en el servidor en `src/lib/admin/session.ts`, con validación del usuario por Auth y consulta de su rol activo. La base mantiene sus propias políticas. El rol no depende de metadatos editables por el usuario.
- Las cookies están limitadas a `/admin`, son HttpOnly y SameSite Lax, y llevan Secure en producción. Se fijó una duración de ocho horas por emisión para el panel y quince minutos para recuperación. La renovación de sesión puede extender el acceso. Las páginas privadas se sirven sin caché compartida. La sesión administrativa no se guarda en localStorage.
- Para recuperar la contraseña, entra en [Recuperar acceso](http://localhost:3000/admin/recuperar). Abre el correo en el mismo navegador y perfil. El servidor intercambia el código PKCE, verifica los permisos y permite guardar una contraseña de 12 a 128 caracteres. La recuperación usa cookies distintas y no abre el panel automáticamente. Se solicita el cierre global de sesiones al cambiar la contraseña.
- La web utiliza la URL y clave publicable ya configuradas. La variable de servidor `ADMIN_SITE_URL` se configuró localmente con `http://localhost:3000`, que corresponde al Site URL actual. Para un futuro despliegue habrá que establecer el origen HTTPS real y permitir la ruta exacta `/admin/confirmar` en Auth. No se cambió la lista de redirecciones remota.
- Documentación consultada de Supabase sobre [validación del usuario](https://supabase.com/docs/reference/javascript/auth-getuser), [sesiones del servidor](https://supabase.com/docs/guides/auth/server-side/advanced-guide), [contraseñas](https://supabase.com/docs/guides/auth/passwords) y [redirecciones](https://supabase.com/docs/guides/auth/redirect-urls).

## Pruebas realizadas

- **Compilación**. Pasaron TypeScript, ESLint, `npm run build`, `git diff --check`, `npm run catalog:public` y `npm run catalog:test`. Los scripts de prueba mostraron los avisos de Node por la ejecución de TypeScript. La instalación conservó avisos de compatibilidad de complementos de ESLint.
- **Base aislada**. En PGlite se ejecutaron las migraciones y se comprobó la lectura y escritura con visitante, usuario común, administrador y administrador revocado. El rol público no puede ejecutar la nueva función. Un usuario común o revocado obtiene falso. Únicamente el administrador activo obtiene verdadero.
- **Chrome aislado**. Se usó una copia de la compilación con respuestas simuladas de Supabase Auth y datos de la carta comprobada. Se ensayaron contraseña incorrecta, usuario sin permisos, acceso válido, navegación, cierre y cancelación, sesión de recuperación separada, enlace inválido, contraseñas distintas, cambio exitoso, revocación de rol y fallo del servicio de permisos. No se envió correo real ni se inició sesión con tu cuenta.
- **Diseño y accesibilidad**. Se probaron anchos de 320 a 1440 píxeles, incluidas vistas de tablet. Se corrigió un desbordamiento a 320 píxeles, el recorte del logotipo y el nombre accesible de la cuenta. Los análisis automáticos de axe no detectaron infracciones en acceso, resumen, cuenta, recuperación ni nueva contraseña. Las vistas móviles fueron emuladas.
- **Servidor local conectado**. Al abrir el panel y la cuenta sin sesión, Chrome llegó a la pantalla de acceso. La comprobación final no registró errores del navegador. Se verificó que el menú público continuaba conectado. La revisión de 18 archivos JavaScript del navegador no encontró la clave configurada ni indicadores de credenciales privilegiadas. El archivo local de variables está excluido de Git.
- **Tienda pública**. Se repitió el recorrido móvil con el reproductor, el carrito persistente y las versiones con y sin alcohol. El enlace de WhatsApp de cuatro productos sumó $500 MXN. Se interceptó antes del envío.

## Pendiente de revisión

Prueba tu primer inicio de sesión personalmente en el navegador local. La entrega de correo real y la experiencia en teléfonos físicos quedan por confirmar. Si el servidor local está apagado, arráncalo con `npm run dev` en el proyecto. No compartas contraseñas, códigos ni enlaces de recuperación.

La etapa se detiene en 7.1. No se habilitó la edición de productos, promociones, multimedia ni configuración. No se hizo push ni despliegue, ni se contrataron servicios.
