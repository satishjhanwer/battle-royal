import { pick } from 'lodash';
import bcrypt from 'bcryptjs';
import express from 'express';
import User from '../models/user';
import { createJWT } from '../utils/token-generator';
import {
  tokenMiddleware,
  verifyJWTMiddleware
} from '../middlewares/token-middleware';

const userRouter = express.Router();

userRouter
  .route('/')
  .get(tokenMiddleware, verifyJWTMiddleware, (req, res) => {
    User.find({})
      .select('-password')
      .then(
        (doc) => res.status(200).json(doc),
        (err) => res.status(400).send(err)
      )
      .catch((err) => res.status(400).send(err));
  })
  .post(async (req, res, next) => {
    const body = pick(req.body, ['email', 'password', 'name']);
    const user = new User(body);
    try {
      await user.save();
      res.json({ message: 'User added successfully!!!' });
    } catch (err) {
      next(err);
    }
  });

userRouter.route('/login').post(async (req, res, next) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  try {
    const user = await User.findOne({ email });
    if (user && bcrypt.compareSync(password, user.password)) {
      const token = createJWT({ id: user._id });
      return res.json({ token: token });
    }
    return res.status(401).json({ error: 'Invalid email or password' });
  } catch (err) {
    return next(err);
  }
});

export default userRouter;
