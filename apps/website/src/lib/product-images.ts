/** Photos available in /public/img/products. To add a new photo, put the file there and add its name here. */
export const PRODUCT_IMAGES = [
  "blue-ocean-soda", "choco-chill", "comfort-latte", "energy-kick", "matcha-calm",
  "mocha-mood", "signature-blend", "sparkling-citrus", "strawberry-fizz", "vanilla-calm",
].map((n) => ({ label: n.replace(/-/g, " "), path: `/img/products/${n}.jpg` }));
