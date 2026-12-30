import jwt from 'jsonwebtoken';

const TOKEN_SECRET = process.env.TOKEN_SECRET;
if (!TOKEN_SECRET) {
  throw new Error('TOKEN_SECRET environment variable is required');
}

const createJWT = (obj) => jwt.sign(obj, TOKEN_SECRET, { expiresIn: 86400 });

const verifyJWT = (token, callback) =>
  jwt.verify(token, TOKEN_SECRET, callback);

module.exports = {
  createJWT,
  verifyJWT
};
