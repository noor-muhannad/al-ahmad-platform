import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const encoder = new TextEncoder();

function base64Url(bytes) {
  return Buffer.from(bytes).toString("base64url");
}

async function hmac(keyBytes, dataBytes) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, dataBytes));
}

function concat(...parts) {
  return new Uint8Array(Buffer.concat(parts.map((part) => Buffer.from(part))));
}

async function loadWorkerPushHelpers() {
  const source = await readFile(new URL("../server/sites-worker.js", import.meta.url), "utf8");
  const moduleSource = `${source}\nexport { createVapidToken, encryptPushPayload };`;
  return import(`data:text/javascript;base64,${Buffer.from(moduleSource).toString("base64")}`);
}

test("production web push payload encrypts and decrypts as aes128gcm", async () => {
  const { encryptPushPayload } = await loadWorkerPushHelpers();
  const receiverKeys = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const receiverPublic = new Uint8Array(await crypto.subtle.exportKey("raw", receiverKeys.publicKey));
  const authSecret = crypto.getRandomValues(new Uint8Array(16));
  const expected = { title: "تنبيه عاجل", body: "بلاغ توهان للحاج علي" };
  const encrypted = await encryptPushPayload({ p256dh: base64Url(receiverPublic), auth: base64Url(authSecret) }, expected);

  const salt = encrypted.slice(0, 16);
  assert.equal(new DataView(encrypted.buffer, encrypted.byteOffset + 16, 4).getUint32(0), 4096);
  const senderKeyLength = encrypted[20];
  const senderPublic = encrypted.slice(21, 21 + senderKeyLength);
  const ciphertext = encrypted.slice(21 + senderKeyLength);
  const senderKey = await crypto.subtle.importKey("raw", senderPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: senderKey }, receiverKeys.privateKey, 256));
  const prkKey = await hmac(authSecret, sharedSecret);
  const keyInfo = concat(encoder.encode("WebPush: info"), new Uint8Array([0]), receiverPublic, senderPublic);
  const ikm = await hmac(prkKey, concat(keyInfo, new Uint8Array([1])));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(encoder.encode("Content-Encoding: aes128gcm"), new Uint8Array([0, 1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(encoder.encode("Content-Encoding: nonce"), new Uint8Array([0, 1])))).slice(0, 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]);
  const plaintext = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, ciphertext));

  assert.equal(plaintext.at(-1), 2);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(plaintext.slice(0, -1))), expected);
});

test("production VAPID token is signed with the configured P-256 key", async () => {
  const { createVapidToken } = await loadWorkerPushHelpers();
  const keys = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const privateJwk = await crypto.subtle.exportKey("jwk", keys.privateKey);
  const token = await createVapidToken("https://web.push.apple.com/example", {
    AL_AHMAD_VAPID_PRIVATE_JWK: JSON.stringify(privateJwk),
    AL_AHMAD_VAPID_SUBJECT: "mailto:support@alahmad.app"
  });
  const [header, payload, signature] = token.split(".");
  const valid = await crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    keys.publicKey,
    Buffer.from(signature, "base64url"),
    encoder.encode(`${header}.${payload}`)
  );
  assert.equal(valid, true);
  assert.equal(JSON.parse(Buffer.from(payload, "base64url")).aud, "https://web.push.apple.com");
});
