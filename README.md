# CANCHA.

Demo SaaS multideporte de Club Norte, Bogotá. Aplicación estática en HTML, CSS y JavaScript, desplegada en el proyecto Vercel existente.

- [Portal](https://cancha-nu.vercel.app/)
- [Marcador público de Pádel Central](https://cancha-nu.vercel.app/marcador?court=1)
- [Ruta con club y cancha](https://cancha-nu.vercel.app/marcador/norte/1)

## Demostración comercial

1. En **Deportista**, elige una cancha, fecha, duración y horario. Confirma con un nombre ficticio. Puedes publicar plazas en **Equipos y jugadores**.
2. Abre **Mis reservas → QR / acceso** para generar el QR. Para empezar enseguida usa **Simular escaneo / iniciar**, o cambia a **Operador → Validar acceso**, introduce el código y marca **Modo DEMO**.
3. Abre la pantalla pública en otra pestaña del mismo navegador. En **Operador → Marcadores**, registra los puntos y finaliza. El resultado aparece en la reserva.
4. Explora **Agenda** para consultar el día, la semana o el mes. El día permite crear reservas por cancha y media hora. El operador puede reservar cuatro semanas consecutivas, bloquear espacios y registrar pagos.
5. En **Propietario** están el mapa de ocupación y el restablecimiento de datos. El importe por hora está en COP. Los horarios del demo están en la zona horaria de Bogotá.

El QR funciona sin CDN. El escaneo por cámara requiere HTTPS o localhost, permiso del dispositivo y un navegador compatible. También se puede pegar un enlace o escribir el código. En modo normal, el acceso se valida desde la tolerancia anterior al inicio hasta el fin de la reserva. El navegador guarda el check-in y rechaza el mismo código si ya se utilizó.

## Arquitectura

- `assets/`, `js/app.js` y `js/operations.js` contienen la presentación y los flujos operativos.
- `js/booking.js` gestiona disponibilidad, precios por media hora y check-in. `js/scoring.js` contiene las reglas de fútbol, tenis, pádel, bádminton y puntos configurables.
- `js/repository.js` encapsula la persistencia. Conserva la clave legada del demo y adapta reservas previas de 60 minutos. Las mutaciones se serializan con Web Locks cuando el navegador ofrece la API. BroadcastChannel y eventos de almacenamiento notifican a pestañas del mismo origen.
- `js/demo.js` contiene los datos ficticios. La organización `demo` y el club `norte` identifican el ámbito actual del repositorio. El marcador acepta la ruta histórica y la ruta con club y cancha.
- `manifest.webmanifest` y `sw.js` habilitan la instalación y el funcionamiento sin conexión después de una primera visita completa. Para un nuevo release cambia el nombre del caché en `sw.js` cuando cambien los recursos del shell. La app ofrece activar la actualización cuando está lista.
- Las licencias de los componentes QR se conservan en `vendor/`.

Para un backend futuro, el repositorio es el punto de sustitución. El modelo deberá incluir organizaciones, clubes, canchas, disciplinas, usuarios y roles, clientes, reservas, participantes, equipos, pagos, partidos, eventos, marcadores, productos, inventario, membresías, entrenadores, clases, torneos y auditoría. El aislamiento efectivo debe verificarse en cada repositorio/backend con identificadores de organización y club y políticas del servidor.

## Pruebas

Ejecuta `node --test` para comprobar solapamientos, tarifas por franja, ventanas de acceso, reutilización de códigos, desempates y bádminton. Para servir localmente con las mismas rutas de producción, usa Vercel Dev o un servidor estático que reescriba las dos rutas de marcador hacia `index.html`.

## Alcance de esta versión

La demo usa datos ficticios, pagos simulados, perfiles de demostración y persistencia local. Cada navegador mantiene sus propios datos. En un televisor independiente, el marcador requerirá un backend para seguir un partido controlado en otro dispositivo. La cámara física y la instalación nativa deben verificarse en el equipo de presentación.

Inventario, membresías, academia y torneos son registros básicos. Quedan pendientes operaciones completas de esos módulos, caja por turnos y gastos, lista de espera, promociones, analítica ampliada y configuración multiclub. La app todavía no implementa autenticación, autorización ni aislamiento multitenant efectivo. Supabase queda pendiente de autorización.
