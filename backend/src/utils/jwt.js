const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

const signToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
      algorithm: 'HS256',
    }
  );

const verifyJwt = (token) => jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });

module.exports = { signToken, verifyJwt };
