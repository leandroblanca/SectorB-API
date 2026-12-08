# SectorB API

Backend de SectorB, una aplicación de reservas para una barbería. La API administra usuarios, barberos, servicios y turnos. Está desarrollada con Node.js, Express y MongoDB Atlas y usa JWT para la autenticación.

- [Aplicación publicada](https://sectorb.vercel.app/)
- [Repositorio del frontend](https://github.com/leandroblanca/SectorB)
- [API publicada](https://sectorbapi.vercel.app/)

## Ejecutar en local

1. Instalá las dependencias con `npm ci`.
2. Creá un archivo `.env` en la raíz y configurá las variables de abajo.
3. Ejecutá `npm run dev`. La API estará disponible en `http://localhost:3000` por defecto.

| Variable | Uso |
| --- | --- |
| `MONGODB_URI` | Cadena de conexión a MongoDB Atlas. |
| `JWT_SECRET` | Clave privada para firmar y verificar las sesiones. |
| `PORT` | Puerto local opcional. El valor predeterminado es `3000`. |
| `MP_TEST_ACCESS_TOKEN` | Token de Mercado Pago para las señas de prueba. |
| `MP_WEBHOOK_SECRET` | Secreto de firma del webhook de Mercado Pago en Vercel. |
| `BOOKING_RETURN_URL` | URL del frontend para volver a la pantalla de reserva después del checkout. |
| `RESEND_API_KEY` | Clave de Resend para enviar avisos de señas aprobadas. |
| `BOOKING_EMAIL_FROM` | Dirección remitente habilitada en Resend. |
| `BOOKING_EMAIL_TO` | Dirección que recibe el aviso de una seña aprobada. |

Cargá las credenciales solo en tu entorno local o en las variables del proyecto en Vercel.

## Reservas

Los turnos del día quedan pendientes de confirmación y se solicitan sin seña. Las reservas de clientes para fechas posteriores usan una seña ficticia de $1.000 ARS con Mercado Pago en modo de prueba. SectorB no ofrece turnos los domingos.
