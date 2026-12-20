const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const validator = require('validator');

const User = require('../models/user');
const { recordActivity } = require('../services/activity-service');

async function recordActivitySafely(activity) {
  try {
    await recordActivity(activity);
  } catch {
  }
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

function validateRegistrationInput(name, email, password) {
  if (!name || !validator.isLength(name, { min: 2, max: 100 })) {
    return 'Name must be between 2 and 100 characters';
  }

  if (!email || !validator.isEmail(email)) {
    return 'A valid email address is required';
  }

  if (!password || !validator.isLength(password, { min: 8, max: 128 })) {
    return 'Password must be between 8 and 128 characters';
  }

  return null;
}

async function register(request, response, next) {
  const name = typeof request.body.name === 'string' ? request.body.name.trim() : '';
  const email = typeof request.body.email === 'string' ? request.body.email.trim().toLowerCase() : '';
  const password = typeof request.body.password === 'string' ? request.body.password : '';
  const validationError = validateRegistrationInput(name, email, password);

  if (validationError) {
    return response.status(400).json({ error: validationError });
  }

  try {
    const existingUser = await User.exists({ email });

    if (existingUser) {
      return response.status(409).json({ error: 'An account with that email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: passwordHash });
    await recordActivitySafely({ actor: user._id, action: 'register' });

    return response.status(201).json({
      message: 'Registration successful',
      user: publicUser(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ error: 'An account with that email already exists' });
    }

    return next(error);
  }
}

async function login(request, response, next) {
  const email = typeof request.body.email === 'string' ? request.body.email.trim().toLowerCase() : '';
  const password = typeof request.body.password === 'string' ? request.body.password : '';

  if (!validator.isEmail(email) || !password) {
    return response.status(401).json({ error: 'Invalid email or password' });
  }

  try {
    const user = await User.findOne({ email }).select('+password');
    const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;

    if (!passwordMatches) {
      return response.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.isActive === false) {
      return response.status(403).json({ error: 'Account is disabled' });
    }

    request.session.regenerate((sessionError) => {
      if (sessionError) {
        return next(sessionError);
      }

      request.session.userId = user._id.toString();
      request.session.save(async (saveError) => {
        if (saveError) {
          return next(saveError);
        }

        await recordActivitySafely({ actor: user._id, action: 'login' });

        return response.status(200).json({
          message: 'Login successful',
          user: publicUser(user)
        });
      });
    });
  } catch (error) {
    return next(error);
  }
}

function logout(request, response, next) {
  if (!request.session) {
    return response.status(204).send();
  }

  const userId = request.session.userId;

  request.session.destroy(async (error) => {
    if (error) {
      return next(error);
    }

    if (mongoose.isValidObjectId(userId)) {
      await recordActivitySafely({ actor: userId, action: 'logout' });
    }

    response.clearCookie('securecloud.sid');
    return response.status(204).send();
  });
}

function currentUser(request, response) {
  return response.status(200).json({ user: publicUser(request.user) });
}

module.exports = { register, login, logout, currentUser };