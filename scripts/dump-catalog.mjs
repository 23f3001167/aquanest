import fs from 'node:fs';
import { products } from '../server/src/data/catalog.js';

fs.writeFileSync('scripts/catalog.json', JSON.stringify(products, null, 2));
console.log(`wrote ${products.length} products`);
