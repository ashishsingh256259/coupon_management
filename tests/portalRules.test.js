import test from 'node:test';
import assert from 'node:assert/strict';
import {validAmount,toCents,activeOffer,eligibleOffer,adminAllowed} from '../src/portalRules.js';
const offer={code:'SAVE20',active:true,expires_at:null,used_count:0,usage_limit:1,min_order_cents:10000};
test('valid amounts use whole paisa and positive bounded totals',()=>{for(const a of ['', '0','-1','1.001','Infinity','10000001'])assert.equal(validAmount(a),false);assert.equal(validAmount('100.05'),true);assert.equal(toCents('100.05'),10005)});
test('inactive and expired offers are not eligible',()=>{assert.equal(activeOffer({...offer,active:false}),false);assert.equal(activeOffer({...offer,expires_at:'2020-01-01T00:00:00Z'}),false)});
test('minimum order, usage limit and prior redemption checked',()=>{assert.equal(eligibleOffer(offer,'99',new Set()),false);assert.equal(eligibleOffer(offer,'100',new Set()),true);assert.equal(eligibleOffer(offer,'100',new Set(['SAVE20'])),false);assert.equal(eligibleOffer({...offer,used_count:1},'100',new Set()),false)});
test('admin view fails closed for every other role',()=>{assert.equal(adminAllowed('admin'),true);for(const role of ['customer','ADMIN',null,undefined])assert.equal(adminAllowed(role),false)});
