# IVA Chile para AliExpress

Extensión para Chrome, Brave y Microsoft Edge que muestra el precio del artículo con el **19 % de IVA chileno estimado** junto al precio que ves en AliExpress. Por ejemplo, para un artículo de **$9.990 CLP** aparece **$11.888 con IVA estimado**.

![Ficha de AliExpress con el precio original de $2.536 y la etiqueta de la extensión de $3.018 con IVA estimado](docs/ficha-aliexpress.png)

## Instalación

1. Descarga `ali-iva-chile-v0.1.1.zip` desde la [última versión](https://github.com/Nicox59/ali-iva-chile/releases/latest) y descomprímelo. Si tienes el repositorio clonado, puedes usar directamente su carpeta `extension`.
2. Escribe `chrome://extensions` en Chrome, `brave://extensions` en Brave o `edge://extensions` en Edge.
3. Activa **Modo de desarrollador**, pulsa **Cargar descomprimida** y selecciona la carpeta que contiene `manifest.json`.
4. Abre o recarga AliExpress. Para ver valores en pesos chilenos, elige **Chile** como destino y **CLP** como moneda en AliExpress.

## Qué calcula

- Aplica el factor **1,19** al precio de los artículos reconocidos en la portada, las recomendaciones de **Seguro que te gusta**, los resultados y las fichas. Trabaja en CLP y USD y conserva la moneda de origen.
- Actualiza la estimación cuando cambia el precio de una variante o aparecen nuevas tarjetas. Omite los precios donde detecta un aviso de IVA incluido.
- Calcula sobre el precio visible, incluidos descuentos que AliExpress ya refleje en ese precio. El envío, los cupones del pedido y otros cargos se determinan al pagar. Por ejemplo, una oferta para nuevos compradores solo sirve si tu cuenta cumple sus condiciones.
- El [SII indica que AliExpress aplica el IVA al comprar los bienes cubiertos por el régimen de ventas remotas](https://www.sii.cl/noticias/2025/021025noti02smn.htm). Confirma siempre el importe en el resumen del pedido, especialmente cuando hay envío pagado o el producto supera el límite del régimen.

## Permisos y privacidad

La extensión se ejecuta solo en `aliexpress.com` y sus subdominios y evita el carrito y el pago. Lee los precios que muestra la página y calcula la etiqueta en el navegador. Funciona sin cuenta propia, dependencias externas, almacenamiento ni envío de datos.

## Desarrollo

La carpeta `extension` contiene la extensión Manifest V3 y se puede cargar directamente. `money.js` interpreta y calcula los importes. `content.js` detecta los precios de AliExpress, actualiza las etiquetas y deja los precios de la página disponibles para comparar.

Con Node.js, ejecuta las pruebas de cálculo desde la raíz del repositorio:

```sh
node --test tests/money.test.cjs
```

Proyecto independiente de AliExpress.
