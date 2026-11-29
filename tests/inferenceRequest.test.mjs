import test from 'node:test';
import assert from 'node:assert/strict';
import { waitForInference } from '../src/inferenceRequest.mjs';

test('returns real operation values and errors without rewriting them', async () => {
  const controller = new AbortController();
  const receipt = {text:'Actual operation result',source:'in_cloud'};
  assert.equal(await waitForInference(Promise.resolve(receipt),controller.signal),receipt);
  const failure = new Error('Provider failure');
  await assert.rejects(waitForInference(Promise.reject(failure),controller.signal), e=>e===failure);
});

test('a stalled native model cannot prevent cancellation or hide a timeout', async () => {
  for (const reason of [new DOMException('Stopped','AbortError'),new DOMException('Timed out','TimeoutError')]) {
    const controller = new AbortController();
    const waiting = waitForInference(new Promise(()=>{}),controller.signal);
    controller.abort(reason);
    await assert.rejects(waiting,e=>e===reason);
  }
});

test('already cancelled operations and late SDK failures are safely observed', async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(waitForInference(Promise.reject(new Error('Late failure')),controller.signal),{name:'AbortError'});
  const later = new AbortController();
  let fail;
  const pending = waitForInference(new Promise((_,reject)=>{fail=reject;}),later.signal);
  later.abort();
  await assert.rejects(pending,{name:'AbortError'});
  fail(new Error('Ignored late failure'));
});
