import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeCart,subtotal,addItem} from '../storefront/cart-core.mjs';
const catalog=[{id:'shirt',variants:[{id:'small',price:3500,available:true},{id:'large',price:4000,available:true},{id:'sold',price:5000,available:false}]}];
test('cart ignores stale, sold out, malformed and fractional entries',()=>{assert.deepEqual(normalizeCart([null,{productId:'gone'},{productId:'shirt',variantId:'sold',quantity:1},{productId:'shirt',variantId:'small',quantity:1.5}],catalog),[])});
test('totals use catalog prices, ignoring stored prices',()=>{const cart=normalizeCart([{productId:'shirt',variantId:'large',quantity:2,price:1}],catalog);assert.equal(subtotal(cart,catalog),8000)});
test('personalizations remain separate; matching items merge and cap quantity',()=>{let cart=[];addItem(cart,{productId:'shirt',variantId:'small',quantity:2,notes:'Ana'});addItem(cart,{productId:'shirt',variantId:'small',quantity:1,notes:'Ben'});addItem(cart,{productId:'shirt',variantId:'small',quantity:99,notes:'Ana'});assert.equal(cart.length,2);assert.equal(cart[0].quantity,99);assert.equal(cart[1].notes,'Ben')});
