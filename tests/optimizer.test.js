import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,transition,totalDiscount,savings} from '../src/engine.js';
import {bestCombination,applyCombination,offerEligibility} from '../src/optimizer.js';
test('finds exact optimal eligible combination, not greedy',()=>{
 const state={...initialState(),coupons:{A40:{discount:40,limit:1,used:0,minOrder:0,expired:false},B60:{discount:60,limit:1,used:0,minOrder:0,expired:false},C70:{discount:70,limit:1,used:0,minOrder:0,expired:false}}};
 const plan=bestCombination(state);assert.equal(plan.discount,100);assert.deepEqual(plan.codes,['A40','B60']);
});
test('respects existing discount and never reapplies coupon',()=>{const state=transition(initialState(),{type:'apply',code:'SAVE20'}).state;const p=bestCombination(state);assert.ok(p.discount<=100);assert.ok(!p.codes.includes('SAVE20'));assert.equal(offerEligibility(state,'SAVE20').eligible,false);});
test('rejects expired, exhausted and minimum order offers',()=>{let s=initialState();s={...s,order:100,coupons:{...s.coupons,OFF15:{...s.coupons.OFF15,used:1}}};const p=bestCombination(s);for(const code of ['DEAL30','OFF15','VIP40','NEW50'])assert.ok(!p.codes.includes(code));});
test('atomic application rolls back all when later coupon is invalid',()=>{const s=initialState();const r=applyCombination(s,['SAVE20','MISSING']);assert.equal(r.ok,false);assert.equal(r.state,s);assert.equal(s.stack.length,0);assert.equal(s.coupons.SAVE20.used,0);});
test('optimizer application matches actual engine savings',()=>{const s=initialState(),p=bestCombination(s),r=applyCombination(s,p.codes);assert.equal(r.ok,true);assert.equal(totalDiscount(r.state),p.discount);assert.equal(savings(r.state),p.savings);assert.equal(s.stack.length,0);});
test('one paisa rounding and empty catalog',()=>{const s={...initialState(),order:.01,coupons:{HALF50:{discount:50,limit:1,used:0,minOrder:0,expired:false}}};const p=bestCombination(s);assert.equal(p.savings,.01);assert.equal(p.payable,0);assert.deepEqual(bestCombination({...s,coupons:{}}).codes,[]);});
test('ties prefer fewer coupons',()=>{const c=discount=>({discount,limit:1,used:0,minOrder:0,expired:false});const s={...initialState(),coupons:{A40:c(40),B60:c(60),C100:c(100)}};assert.deepEqual(bestCombination(s).codes,['C100']);});
