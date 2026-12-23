// The Vercel Marketplace integration may use either prefix.
const endpoint = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(...command) {
  const response = await fetch(endpoint(), {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw Error('Redis request failed');
  const data = await response.json();
  if (data.error) throw Error('Redis command failed');
  return data.result;
}

const sessionKey = hash => 'colinde:session:' + hash;
const choiceKey = 'colinde:song';
const channel = 'colinde:changes';

export const store = {
  ready: () => Boolean(endpoint() && token()),
  async allowLogin(bucket) {
    return await redis('EVAL', `
      local n = redis.call('INCR', KEYS[1])
      if n == 1 then redis.call('EXPIRE', KEYS[1], 60) end
      return n`, 1, 'login:' + bucket) <= 8;
  },
  async login(hash, lifetime, bucket) {
    await redis('EVAL', `
      redis.call('DEL', KEYS[2])
      return redis.call('SET', KEYS[1], '1', 'EX', ARGV[1])`,
    2, sessionKey(hash), 'login:' + bucket, lifetime);
  },
  async authorized(hash) {
    return await redis('EXISTS', sessionKey(hash)) === 1;
  },
  logout(hash) {
    return redis('DEL', sessionKey(hash));
  },
  select(hash, id) {
    // Check this device's session and publish the shared selection atomically.
    return redis('EVAL', `
      if redis.call('EXISTS', KEYS[1]) == 0 then return 0 end
      if redis.call('GET', KEYS[2]) ~= ARGV[1] then
        redis.call('SET', KEYS[2], ARGV[1])
        redis.call('PUBLISH', ARGV[2], 'changed')
      end
      return 1`, 2, sessionKey(hash), choiceKey, id, channel);
  },
  async follow(signal, update) {
    // Subscribe before reading the initial value to avoid missing changes.
    // The phone never sees Redis credentials or an unrestricted channel.
    const response = await fetch(endpoint() + '/subscribe/' + channel, {
      method: 'POST', signal,
      headers: { Authorization: 'Bearer ' + token(), Accept: 'text/event-stream' },
    });
    if (!response.ok) throw Error('Subscription failed');
    let pending = '';
    for await (const part of response.body.pipeThrough(new TextDecoderStream())) {
      const lines = (pending + part).split('\n');
      pending = lines.pop();
      if (lines.some(line => /^data:\s*(subscribe|message),/.test(line))) {
        update(await redis('GET', choiceKey));
      }
    }
  },
};
