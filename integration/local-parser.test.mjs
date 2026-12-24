import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { localParser } from './local-parser.mjs';

test('local parsing only calls loopback for opted-in same-origin uploads', async (t) => {
  const previous = process.env.TR_PARSER_MODEL;
  t.after(() => {
    if (previous === undefined) delete process.env.TR_PARSER_MODEL;
    else process.env.TR_PARSER_MODEL = previous;
  });
  let handler;
  localParser({
    middlewares: {
      use: (path, fn) => {
        assert.equal(path, '/recruitment-parser');
        handler = fn;
      },
    },
  });
  async function request(origin = 'http://localhost:5176') {
    const req = Readable.from([
      JSON.stringify({ kind: 'cv', text: 'Example Candidate', fields: ['name'] }),
    ]);
    req.method = 'POST';
    req.headers = { origin, host: 'localhost:5176', 'content-type': 'application/json' };
    const res = {
      statusCode: 200,
      setHeader() {},
      end(body) {
        this.body = body;
      },
    };
    await handler(req, res);
    return res;
  }
  const call = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'http://127.0.0.1:11434/api/generate');
    const input = JSON.parse(init.body);
    assert.equal(input.model, 'test-model');
    assert.ok(input.prompt.includes('Example Candidate'));
    return Response.json({ response: '{"name":"Example Candidate"}' });
  });
  delete process.env.TR_PARSER_MODEL;
  assert.equal((await request()).statusCode, 403);
  process.env.TR_PARSER_MODEL = 'test-model';
  assert.equal((await request('https://other.example')).statusCode, 403);
  assert.equal(call.mock.callCount(), 0);
  assert.deepEqual(JSON.parse((await request()).body), { name: 'Example Candidate' });
  assert.equal(call.mock.callCount(), 1);
});
