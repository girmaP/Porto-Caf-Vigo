
# PortoCafé · versión moderna impactante

Proyecto estático revisado para:
- eliminar imágenes antiguas
- usar una línea visual brunch/café premium más coherente
- añadir ticker superior
- hero más potente
- slider automático
- grid tipo Instagram
- CTAs refinados
- animación suave al hacer scroll

## Abrir en local
Con Live Server o:
python -m http.server 3000

## Demo funcional
- favoritos: localStorage
- carrito/pedidos: localStorage
- reservas: localStorage
- panel interno: /admin/index.html


## Stripe
- Endpoint serverless: `/api/create-checkout-session`
- Variables necesarias en Vercel: `STRIPE_SECRET_KEY` y `STRIPE_PUBLISHABLE_KEY`
- El carrito incluye integración preparada para Stripe y recogida en local.
- Páginas añadidas: `pago-exito.html` y `pago-cancelado.html`
