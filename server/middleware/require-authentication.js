const User = require('../models/user');

async function requireAuthentication(request, response, next) {
  if (!request.session.userId) {
    return response.status(401).json({ error: 'Authentication required' });
  }

  try {
    const user = await User.findById(request.session.userId).select('-password');

    if (!user) {
      request.session.destroy(() => {});
      return response.status(401).json({ error: 'Authentication required' });
    }

    if (user.isActive === false) {
      return response.status(403).json({ error: 'Account is disabled' });
    }

    request.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = requireAuthentication;