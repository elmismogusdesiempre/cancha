# CANCHA.
MVP multideporte local-first, HTML/CSS/JS sin Supabase.

## Demo
Abrir el portal, Club demo > Marcadores > Abrir pantalla en otra pestaña. En Mis reservas, abrir QR / acceso de DEMO11 y simular escaneo. La pantalla recibe equipos y reloj automáticamente vía storage event. El operador registra puntos y finaliza. Ruta /marcador?court=1 (IDs 1–4). El QR usa qrcodejs CDN; sin conexión muestra enlace. No hay validación horaria ni autenticación real; los datos son ficticios y solo se comparten dentro del mismo navegador/origen. No usar en producción con datos personales. Pagos simulados, WhatsApp abre mensaje manual, inventario/membresías/academia/torneos son registros básicos. Marcador genérico por puntos, no reglas de tenis. Próxima etapa: Supabase Auth, RLS, reservas transaccionales, Realtime, QR firmado y pagos reales.
