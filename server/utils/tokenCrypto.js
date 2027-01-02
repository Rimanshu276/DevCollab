const crypto = require("crypto");

const getKey = () => Buffer.from(process.env.TOKEN_ENCRYPTION_KEY, "hex");

const encrypt = (text) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((p) => p.toString("hex")).join(":");
};

const decrypt = (stored) => {
  const [iv, tag, data] = stored.split(":").map((p) => Buffer.from(p, "hex"));
  const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
};

module.exports = { encrypt, decrypt };