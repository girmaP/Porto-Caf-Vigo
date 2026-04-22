module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const items = Array.isArray(body.items) ? body.items : [];
    const origin = body.origin || `https://${req.headers.host}`;

    if (!items.length) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'El carrito está vacío.' }));
      return;
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;

    if (!secretKey || !publishableKey) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Faltan las claves de Stripe en las variables de entorno.' }));
      return;
    }

    const params = new URLSearchParams();
    params.append('mode', 'payment');
    params.append('success_url', `${origin}/pago-exito.html?session_id={CHECKOUT_SESSION_ID}`);
    params.append('cancel_url', `${origin}/pago-cancelado.html`);
    params.append('billing_address_collection', 'auto');
    params.append('phone_number_collection[enabled]', 'true');
    params.append('payment_method_types[0]', 'card');
    params.append('metadata[source]', 'portocafe-web');
    params.append('metadata[fulfillment]', 'pickup');

    items.forEach((item, index) => {
      const amount = Math.round(Number(item.price || 0) * 100);
      const quantity = Math.max(1, Number(item.qty || 1));
      params.append(`line_items[${index}][price_data][currency]`, 'eur');
      params.append(`line_items[${index}][price_data][product_data][name]`, item.name || `Producto ${index + 1}`);
      params.append(`line_items[${index}][price_data][unit_amount]`, String(amount));
      params.append(`line_items[${index}][quantity]`, String(quantity));
    });

    const stripeResponse = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params.toString()
    });

    const data = await stripeResponse.json();

    if (!stripeResponse.ok) {
      res.statusCode = stripeResponse.status;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: data?.error?.message || 'No se pudo crear la sesión de pago.' }));
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ sessionId: data.id, publishableKey }));
  } catch (error) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Error interno al preparar el pago.' }));
  }
};
