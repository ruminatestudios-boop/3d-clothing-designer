# 3D clothing designer for Shopify

Let customers design their own T-shirt, sweatshirt, hoodie or fight shorts in 3D, then add it to the cart. Free, and one line to paste.

**[Try it](https://pritesh.online/designer)** · **[Add it to your store](https://pritesh.online/designer/setup)**

![The designer inside a test shop](screenshot.png)

## What customers can do

- Turn the garment round and tap any part to change its colour
- Add their own graphic, or words, on the front, back and sleeves
- Resize and move the design
- Pick a size and add it to the cart

## Add it to your Shopify store

1. Open the [setup page](https://pritesh.online/designer/setup), type in your product's address and copy the line.
2. In Shopify, go to **Online Store > Themes > Customize**.
3. Add a **Custom Liquid** section, paste the line and save.

```html
<script src="https://pritesh.online/designer/embed.js" data-product="custom-tee" data-garment="tee"></script>
```

| Setting | What it does |
|---|---|
| `data-product` | The last part of your product's address. Not needed on that product's own page. |
| `data-garment` | `tee`, `sweat`, `hoodie` or `shorts`. Use commas for more than one. |

Sizes, price and cart are your store's own. Under the item in each order you get the colours, the words, the customer's graphic, and a picture of the front and back. If the artwork fails to upload, the item is taken back out of the cart.

**Good to know**

- Tested in a mock shop so far, not yet in a real store. Try it on a copy of your theme and place a test order first. Found a problem? Please open an issue.
- Orders placed with your theme's own "Buy it now" button skip the designer.
- You still need someone to print or make the finished design.

## Run it yourself

No packages to install, just [Node](https://nodejs.org) 18 or newer.

```bash
node serve.cjs
```

Then open `http://localhost:4820/designer`, or `http://localhost:4820/shop` for the test shop.

To host your own copy, upload `index.html`, `embed.js` and `setup.html` to one folder on any website. The setup page then gives out lines that point to your copy.

## Change it

| File | What's in it |
|---|---|
| `src/tops.js` | The shape of the T-shirt, sweatshirt and hoodie, made in code (no 3D model files) |
| `src/shorts.js` | The fight shorts |
| `src/draw.js` | How graphics and words are drawn |
| `src/app.js` | Products, colours, controls and the cart |
| `src/page.html` | The page and its style |

Run `node build.mjs` after a change to rebuild `index.html`.

Built with [three.js](https://threejs.org). [MIT licence](LICENSE): free to use, change and sell.
